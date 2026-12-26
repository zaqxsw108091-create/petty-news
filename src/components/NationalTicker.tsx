import { fetchRecentReports } from 'data/reports';
import { NATION_TICKER_LABEL } from 'data/news';
import { useLiveData } from 'hooks/useLiveData';
import { Marquee } from './Marquee';

const SEPARATOR = '     ·     ';

/**
 * 홈 화면 상단 전국 티커. Supabase에서 최근 제보의 카테고리 코드와 시각만 받아
 * NATION_TICKER_LABEL로 로컬 문장 매핑해서 흘려보낸다. 오래된 제보는 "방금/오늘"을 떼고 보여준다.
 * 데이터가 없거나(오프라인 포함) 검증에 실패하면 아무것도 렌더링하지 않는다.
 */
export function NationalTicker() {
  const reports = useLiveData('recent-reports', fetchRecentReports);
  if (!reports || reports.length === 0) return null;

  const text = reports
    .map(({ category, isJustNow }) => {
      const label = NATION_TICKER_LABEL[category];
      return isJustNow ? label : label.replace(/ (방금|오늘)(?= )/, '');
    })
    .join(SEPARATOR);

  return (
    <div className="national-ticker">
      <Marquee text={text} />
    </div>
  );
}
