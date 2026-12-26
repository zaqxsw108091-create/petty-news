import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchTodayCounts, MAX_DISPLAYABLE_COUNT, type CategoryCount } from 'data/reports';
import { SUMMARY_LIST_LABEL, type Category } from 'data/news';
import { useLiveData } from 'hooks/useLiveData';
import { useReducedMotion } from 'hooks/useReducedMotion';

function formatCount(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

const COUNT_UP_MS = 900;

type Counts = Partial<Record<Category, number>>;

function toCounts(rows: CategoryCount[]): Counts {
  return Object.fromEntries(rows.map(({ category, n }) => [category, n]));
}

/**
 * 홈 화면 상단 오늘의 집계. 카테고리별 건수를 많은 순으로 나열하고 숫자는
 * 카운트업 애니메이션으로 보여준다. 오늘 제보가 없으면 없다고 알리고, 조회에 실패하거나
 * 최댓값이 1억을 넘으면 아무것도 렌더링하지 않는다. 건수가 0인 카테고리는 표시하지 않는다.
 */
export function TodaySummary() {
  const reduceMotion = useReducedMotion();
  const counts = useLiveData('today-counts', fetchTodayCounts);
  const rows = useMemo(() => {
    if (!counts || counts.some((c) => c.n > MAX_DISPLAYABLE_COUNT)) return null;
    return counts.filter((c) => c.n > 0).sort((a, b) => b.n - a.n);
  }, [counts]);
  // 기억해 둔 집계로 시작하면 0부터 다시 세지 않는다
  const [displayN, setDisplayN] = useState<Counts>(() => (rows ? toCounts(rows) : {}));
  const shownRef = useRef<Counts>(displayN);

  useEffect(() => {
    if (!rows) return;
    if (reduceMotion) {
      const done = toCounts(rows);
      shownRef.current = done;
      setDisplayN(done);
      return;
    }
    const from: Counts = { ...shownRef.current };
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_UP_MS);
      const next: Counts = {};
      rows.forEach(({ category, n }) => {
        const a = from[category] ?? 0;
        next[category] = a + (n - a) * t;
      });
      shownRef.current = next;
      setDisplayN(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [rows, reduceMotion]);

  if (!rows) return null;

  return (
    <div className="today-summary">
      <div className="today-summary-title">오늘의 집계</div>
      {rows.length === 0 && <p className="today-summary-empty">아직 오늘 접수된 제보가 없습니다</p>}
      {rows.map(({ category }) => (
        <div key={category} className="today-summary-row">
          <span>{SUMMARY_LIST_LABEL[category]}</span>
          <span className="today-summary-count">{formatCount(displayN[category] ?? 0)}명</span>
        </div>
      ))}
    </div>
  );
}
