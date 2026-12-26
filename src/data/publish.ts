import { loadArchive, publishToArchive } from './archive';
import {
  DAILY_PUBLISH_LIMIT,
  countPublishedOn,
  createArticle,
  today,
  type Article,
  type Category,
  type LastPicks,
} from './news';
import { submitReport } from './reports';

interface PublishResult {
  archive: Article[];
  /** 하루 제한에 걸려 발행하지 못했으면 null */
  published: { article: Article; picks: LastPicks } | null;
}

/** 속보 발행. 홈 버튼과 직접 제보가 함께 쓴다. 하루 제한은 저장소의 최신 기록으로 판정한다 */
export async function publishReport(category: Category, lastPicks: LastPicks, customText?: string): Promise<PublishResult> {
  const current = await loadArchive();
  if (countPublishedOn(current, today()) >= DAILY_PUBLISH_LIMIT) return { archive: current, published: null };

  // 서버에는 카테고리 코드만 보낸다(customText는 절대 넘기지 않는다).
  // 로컬 속보와 무관하게 조용히 실패해야 하므로 await하지 않는다
  void submitReport(category);

  const published = createArticle(category, lastPicks, customText);
  const archive = await publishToArchive(current, published.article);
  return { archive, published };
}
