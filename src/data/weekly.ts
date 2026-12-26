import { MAX_ARCHIVE_SIZE } from './archive';
import { formatDate, today, type Article, type Category } from './news';

/** 폰에 저장된 보관함만으로 계산한다. 서버로는 아무것도 보내지 않는다 */
export interface WeekSummary {
  title: string;
  /** 예: 12.21 ~ 12.27 */
  period: string;
  headline: string;
  counts: { category: Category; n: number }[];
}

export const WEEKLY_ANCHOR_LINE = '"이상, 별일 없는 한 주였습니다."';

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** 월요일부터 일요일까지. weeksAgo가 0이면 이번 주 */
function summarizeWeek(articles: Article[], weeksAgo: number): WeekSummary | null {
  const now = new Date();
  const monday = addDays(now, -((now.getDay() + 6) % 7) - weeksAgo * 7);
  const from = formatDate(monday);
  const to = formatDate(addDays(monday, 6));

  const counts = new Map<Category, number>();
  let total = 0;
  for (const { date, category } of articles) {
    if (date < from || date > to) continue;
    counts.set(category, (counts.get(category) ?? 0) + 1);
    total += 1;
  }
  if (total === 0) return null;

  const name = weeksAgo === 0 ? '이번 주' : '지난주';
  const short = (date: string) => date.slice(5).replace('-', '.');
  return {
    title: `${name} 하찮은 결산`,
    period: `${short(from)} ~ ${short(to)}`,
    headline: `한 시민, ${name} ${total}건을 해내`,
    counts: [...counts].map(([category, n]) => ({ category, n })).sort((a, b) => b.n - a.n),
  };
}

/** 이번 주 결산. 이번 주 기록이 아직 없으면 지난주 것. 둘 다 없으면 null */
export function latestWeek(articles: Article[]): WeekSummary | null {
  return summarizeWeek(articles, 0) ?? summarizeWeek(articles, 1);
}

/** 오늘(오늘 아직 발행 전이면 어제)까지 하루도 빠짐없이 발행한 날 수 */
export function publishStreak(articles: Article[]): { days: number; isCapped: boolean } {
  const dates = new Set(articles.map((a) => a.date));
  const now = new Date();
  const start = dates.has(today()) ? 0 : 1;
  let days = 0;
  while (dates.has(formatDate(addDays(now, -start - days)))) days += 1;
  // 보관함은 최대 건수까지만 남으므로, 꽉 찬 보관함 끝까지 이어졌다면 실제로는 더 길 수 있다
  return { days, isCapped: articles.length >= MAX_ARCHIVE_SIZE && days === dates.size };
}
