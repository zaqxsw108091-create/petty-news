/**
 * Supabase 연동 — 전국 제보 전송/수신.
 *
 * 원칙: 이 파일의 함수는 절대 throw하지 않는다. 실패하면 null/undefined를 돌려주고
 * 조용히 끝난다. 재시도도 하지 않는다. 로컬 속보 로직(data/news.ts, data/archive.ts)은
 * 이 파일을 몰라도 정상 동작해야 한다.
 */
import { SUPABASE_ANON_KEY, SUPABASE_FETCH_TIMEOUT_MS, SUPABASE_URL } from 'config/supabase';
import { isCategory, type Category } from './news';

async function request(path: string, init: RequestInit = {}): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SUPABASE_FETCH_TIMEOUT_MS);
  try {
    return await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      signal: controller.signal,
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** 응답이 객체 배열이면 그 배열을, 아니면 null을 돌려준다 */
async function requestRows(path: string, init?: RequestInit): Promise<Record<string, unknown>[] | null> {
  const response = await request(path, init);
  if (!response || !response.ok) return null;
  try {
    const json: unknown = await response.json();
    if (!Array.isArray(json)) return null;
    return json.filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object');
  } catch {
    return null;
  }
}

/**
 * 제보 카테고리를 서버에 기록한다. 카테고리 코드 외에는 아무것도 보내지 않는다
 * (시각은 DB의 created_at 기본값으로 기록됨). CUSTOM(직접 제보)도 코드만 보낸다.
 * keepalive: 제보 직후 미니앱을 닫아도 전송이 끊기지 않게 한다.
 */
export async function submitReport(category: Category): Promise<void> {
  if (!isCategory(category)) return;
  await request('reports', { method: 'POST', body: JSON.stringify({ category }), keepalive: true });
}

/** 이 시간 안에 들어온 제보만 티커에서 "방금"이라고 말한다 */
const JUST_NOW_MS = 60 * 60 * 1000;

export interface RecentReport {
  category: Category;
  isJustNow: boolean;
}

/** 최근 제보 목록(최신순). 조회에 실패하면 null */
export async function fetchRecentReports(): Promise<RecentReport[] | null> {
  const rows = await requestRows('reports?select=category,created_at&order=created_at.desc&limit=30');
  if (!rows) return null;
  const reports: RecentReport[] = [];
  for (const { category, created_at } of rows) {
    if (!isCategory(category)) continue;
    const age = Date.now() - Date.parse(String(created_at));
    reports.push({ category, isJustNow: age < JUST_NOW_MS });
  }
  return reports;
}

export interface CategoryCount {
  category: Category;
  n: number;
}

/** 카테고리별 집계 숫자가 이 값을 넘으면 표시하지 않는다(비현실적인 값으로 간주) */
export const MAX_DISPLAYABLE_COUNT = 100_000_000; // 1억

/** Supabase가 한 번에 돌려주는 기본 최대 행 수 */
const MAX_ROWS = 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function kstMidnight(): string {
  const start = Math.floor((Date.now() + KST_OFFSET_MS) / DAY_MS) * DAY_MS - KST_OFFSET_MS;
  return new Date(start).toISOString();
}

/**
 * 오늘(한국 시간 0시 이후) 카테고리별 집계. 오늘 제보가 없으면 빈 배열, 조회에 실패하면 null.
 *
 * "오늘"의 기준이 DB 시간대 설정에 좌우되지 않도록 자정 이후 행을 받아 직접 센다.
 * 하루 제보가 한 번에 받을 수 있는 행 수를 넘으면 DB 집계 함수(today_counts)로 넘어간다.
 */
export async function fetchTodayCounts(): Promise<CategoryCount[] | null> {
  const rows = await requestRows(`reports?select=category&created_at=gte.${kstMidnight()}&limit=${MAX_ROWS}`);
  if (!rows) return null;
  if (rows.length >= MAX_ROWS) return fetchTodayCountsFromRpc();

  const counts = new Map<Category, number>();
  for (const { category } of rows) {
    if (isCategory(category)) counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  return [...counts].map(([category, n]) => ({ category, n }));
}

async function fetchTodayCountsFromRpc(): Promise<CategoryCount[] | null> {
  const rows = await requestRows('rpc/today_counts', { method: 'POST', body: '{}' });
  if (!rows) return null;
  const counts: CategoryCount[] = [];
  for (const { category, n: rawN } of rows) {
    const n = typeof rawN === 'number' ? rawN : typeof rawN === 'string' ? Number(rawN) : NaN;
    if (isCategory(category) && Number.isFinite(n) && n >= 0) counts.push({ category, n });
  }
  return counts;
}
