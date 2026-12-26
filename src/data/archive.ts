import { Storage } from '@apps-in-toss/web-framework';
import { isCategory, type Article } from './news';

// SPEC 7.1
const ARCHIVE_KEY = 'pettynews:archive';
export const MAX_ARCHIVE_SIZE = 100;

function isArticle(value: unknown): value is Article {
  if (typeof value !== 'object' || value === null) return false;
  const a = value as Record<string, unknown>;
  return (
    typeof a.id === 'string' &&
    typeof a.date === 'string' &&
    isCategory(a.category) &&
    typeof a.headline === 'string' &&
    typeof a.subtitle === 'string' &&
    typeof a.anchor === 'string' &&
    typeof a.expertName === 'string' &&
    typeof a.expertOrg === 'string' &&
    typeof a.expertLine === 'string' &&
    typeof a.ticker === 'string'
  );
}

/** 저장소 접근 자체가 실패하면 throw한다. 내용이 깨져 있으면 빈 배열로 본다 */
async function readArchive(): Promise<Article[]> {
  const raw = await Storage.getItem(ARCHIVE_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isArticle) : [];
  } catch {
    return [];
  }
}

/** 로컬 보관함을 읽는다. 실패하면 빈 배열로 폴백해 앱은 정상 동작한다 */
export async function loadArchive(): Promise<Article[]> {
  try {
    return await readArchive();
  } catch {
    return [];
  }
}

async function saveArchive(articles: Article[]): Promise<void> {
  try {
    await Storage.setItem(ARCHIVE_KEY, JSON.stringify(articles.slice(0, MAX_ARCHIVE_SIZE)));
  } catch {
    // 저장 실패해도 화면은 정상 동작해야 한다 (SPEC 8.3과 동일한 원칙)
  }
}

/**
 * 새 속보를 보관함 맨 앞에 추가하고(최대 100건) 갱신된 목록을 돌려준다.
 *
 * 화면이 들고 있는 목록이 아니라 저장소를 다시 읽어 그 위에 얹는다. 화면이 보관함을 다 읽기 전에
 * 발행하면 빈 목록으로 기존 기록을 덮어쓸 수 있기 때문이다. 저장소를 읽지 못했다면 같은 이유로
 * 저장하지 않고 화면에만 반영한다.
 */
export async function publishToArchive(known: Article[], article: Article): Promise<Article[]> {
  let stored: Article[];
  try {
    stored = await readArchive();
  } catch {
    return [article, ...known].slice(0, MAX_ARCHIVE_SIZE);
  }
  const next = [article, ...stored].slice(0, MAX_ARCHIVE_SIZE);
  await saveArchive(next);
  return next;
}
