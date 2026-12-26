import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { loadArchive } from 'data/archive';
import { publishReport } from 'data/publish';
import { latestWeek, publishStreak } from 'data/weekly';
import { NationalTicker } from 'components/NationalTicker';
import { TodaySummary } from 'components/TodaySummary';
import {
  CATEGORIES,
  CATEGORY_LABEL,
  CHANNEL_NAME,
  CHANNEL_SLOGAN,
  CLOSING,
  DAILY_PUBLISH_LIMIT,
  PRIVACY_NOTE,
  countPublishedOn,
  createFollowup,
  specialOfToday,
  today,
  yesterday,
  type Article,
  type Category,
  type LastPicks,
} from 'data/news';
import { useNavigation } from '../router';

type ReportCategory = Exclude<Category, 'CUSTOM'>;

/** 6개 제보 버튼을 2열로 배치하기 위한 행 단위 그룹 */
const CATEGORY_ROWS: ReportCategory[][] = [];
for (let i = 0; i < CATEGORIES.length; i += 2) {
  CATEGORY_ROWS.push(CATEGORIES.slice(i, i + 2));
}

/** 화면이 다시 보일 때 날짜를 재확인하기 위한 이벤트. 백그라운드에서는 자정 타이머가 늦거나 빠질 수 있다 */
const RESUME_EVENTS = ['visibilitychange', 'pageshow', 'focus'] as const;

/** 자정을 넘기면 오늘 날짜 문자열을 다시 계산해, 화면을 켜둔 채로 있어도 잠금이 자동으로 풀리게 한다 */
function useTodayDate(): string {
  const [todayStr, setTodayStr] = useState(() => today());

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    const timer = setTimeout(() => setTodayStr(today()), nextMidnight.getTime() - now.getTime());
    return () => clearTimeout(timer);
  }, [todayStr]);

  useEffect(() => {
    const recheck = () => setTodayStr(today());
    // visibilitychange는 document에서 발생해 window까지 올라온다
    RESUME_EVENTS.forEach((name) => window.addEventListener(name, recheck));
    return () => RESUME_EVENTS.forEach((name) => window.removeEventListener(name, recheck));
  }, []);

  return todayStr;
}

interface HomePageProps {
  lastPicks: LastPicks;
  setLastPicks: (picks: LastPicks) => void;
}

export function HomePage({ lastPicks, setLastPicks }: HomePageProps) {
  const navigation = useNavigation();
  const { restoreScroll } = navigation;
  const [archive, setArchive] = useState<Article[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const isPublishingRef = useRef(false);
  const todayStr = useTodayDate();

  useEffect(() => {
    let cancelled = false;
    loadArchive().then((items) => {
      if (cancelled) return;
      setArchive(items);
      setIsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 내용이 채워져 화면 길이가 정해진 뒤에 떠나기 전 스크롤 위치로 되돌린다
  useLayoutEffect(() => {
    if (isLoaded) restoreScroll();
  }, [isLoaded, restoreScroll]);

  // archive는 항상 최신이 앞에 오도록 저장되므로(publishToArchive), 오늘 날짜 중
  // 첫 매치가 곧 오늘 가장 최근에 발행한 기사다.
  const todayArticle = archive.find((a) => a.date === todayStr);
  const todayCount = countPublishedOn(archive, todayStr);
  const remainingCount = DAILY_PUBLISH_LIMIT - todayCount;
  const isLimitReached = remainingCount <= 0;

  // SPEC 6.4: 어제 기록이 여러 건이면 가장 최근 것 기준
  const yesterdayArticle = archive.find((a) => a.date === yesterday());
  const followupText = useMemo(
    () => (yesterdayArticle ? createFollowup(yesterdayArticle) : null),
    [yesterdayArticle?.id]
  );

  const latestArticle = archive[0];
  let latestLabel = '지난 속보';
  if (latestArticle?.date === todayStr) latestLabel = '오늘의 속보';
  else if (latestArticle?.date === yesterday()) latestLabel = '어제의 속보';

  const streak = publishStreak(archive);
  const week = latestWeek(archive);

  const handleReport = async (category: ReportCategory) => {
    // ref로 동기 잠금을 걸어야 한다: state는 배치되어 연타 시 두 번째 탭도 통과할 수 있다
    if (isPublishingRef.current) return;
    isPublishingRef.current = true;
    setIsPublishing(true);
    try {
      const { archive: nextArchive, published } = await publishReport(category, lastPicks);
      setArchive(nextArchive);
      if (!published) return;
      setLastPicks(published.picks);
      navigation.navigate({ name: 'article', article: published.article });
    } finally {
      isPublishingRef.current = false;
      setIsPublishing(false);
    }
  };

  return (
    <main className="page home">
      <h1 className="channel-name">{CHANNEL_NAME}</h1>
      <p className="channel-slogan">{CHANNEL_SLOGAN}</p>

      <NationalTicker />
      <TodaySummary key={todayStr} />

      {followupText && (
        <section className="followup">
          <div className="followup-label">어제의 후속 보도</div>
          <p className="followup-text">{followupText}</p>
        </section>
      )}

      {latestArticle && (
        <button
          type="button"
          className="latest-row"
          onClick={() => navigation.navigate({ name: 'article', article: latestArticle })}
        >
          {`${latestLabel} · "${latestArticle.headline}"`}
        </button>
      )}

      {streak.days >= 2 && (
        <p className="streak">
          {streak.days}일{streak.isCapped && ' 이상'} 연속 보도 중
        </p>
      )}

      {isLimitReached ? (
        <section className="closing">
          <p>{CLOSING.line1}</p>
          <p>{CLOSING.line2}</p>
          {todayArticle && (
            <button
              type="button"
              className="outline-button review-button"
              onClick={() => navigation.navigate({ name: 'article', article: todayArticle })}
            >
              오늘의 속보 다시 보기
            </button>
          )}
        </section>
      ) : (
        <>
          <p className="prompt">오늘의 제보를 기다립니다</p>
          <p className="remaining-notice">오늘 {remainingCount}번 더 제보할 수 있습니다</p>
          <div className="grid">
            {CATEGORY_ROWS.map((row, rowIndex) => (
              <div className="grid-row" key={rowIndex}>
                {row.map((category) => (
                  <button
                    key={category}
                    type="button"
                    className="outline-button report-button"
                    onClick={() => handleReport(category)}
                    disabled={isPublishing}
                  >
                    {CATEGORY_LABEL[category]}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <button
            type="button"
            className="outline-button weekday-button"
            onClick={() => handleReport('WEEKDAY')}
            disabled={isPublishing}
          >
            {specialOfToday().homeLabel}
          </button>
          <button
            type="button"
            className="outline-button custom-button"
            onClick={() => navigation.navigate({ name: 'report' })}
            disabled={isPublishing}
          >
            ✎ 직접 제보하기
          </button>
        </>
      )}

      <button type="button" className="text-link archive-link" onClick={() => navigation.navigate({ name: 'archive' })}>
        지난 속보 보관함
      </button>

      {week && (
        <button type="button" className="text-link archive-link" onClick={() => navigation.navigate({ name: 'weekly' })}>
          {week.title}
        </button>
      )}

      <p className="privacy-note">{PRIVACY_NOTE}</p>
    </main>
  );
}
