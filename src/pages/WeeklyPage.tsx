import { useEffect, useState } from 'react';
import { SaveNotice } from 'components/SaveNotice';
import { renderWeeklyCard } from 'components/shareCard';
import { loadArchive } from 'data/archive';
import { ANCHOR_IMAGE } from 'data/characterImages';
import { ANCHOR_NAME, ANCHOR_TITLE, CHANNEL_NAME, EMPTY_ARCHIVE, categoryName } from 'data/news';
import { WEEKLY_ANCHOR_LINE, latestWeek, type WeekSummary } from 'data/weekly';
import { useSaveAndShare } from 'hooks/useSaveAndShare';
import { useNavigation } from '../router';

export function WeeklyPage() {
  const navigation = useNavigation();
  // undefined면 아직 읽는 중
  const [week, setWeek] = useState<WeekSummary | null>();

  useEffect(() => {
    let cancelled = false;
    loadArchive().then((items) => {
      if (!cancelled) setWeek(latestWeek(items));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="page weekly">
      <div className="top-home-link-row">
        <button type="button" className="text-link home-link" onClick={navigation.goHome}>
          보도국으로
        </button>
      </div>
      {week === null && <div className="empty">{EMPTY_ARCHIVE}</div>}
      {week && <WeeklyReport week={week} />}
    </main>
  );
}

function WeeklyReport({ week }: { week: WeekSummary }) {
  const { saveStatus, saveAndShare } = useSaveAndShare(
    () => renderWeeklyCard(week),
    `pettynews-weekly-${Date.now()}.png`,
    `${week.headline} — ${CHANNEL_NAME}`
  );

  return (
    <>
      <header className="top-bar">
        <span className="top-bar-channel">{week.title}</span>
        <span className="time">{week.period}</span>
      </header>
      <section className="headline-block">
        <h1 className="headline">{week.headline}</h1>
      </section>
      {week.counts.map(({ category, n }) => (
        <div key={category} className="weekly-row">
          <span>{categoryName(category)}</span>
          <span className="weekly-count">{n}번</span>
        </div>
      ))}
      <section className="comment-row">
        <div className="comment-author-row">
          <img className="avatar-image" src={ANCHOR_IMAGE.uri} alt="" />
          <span className="comment-author">
            {ANCHOR_TITLE} {ANCHOR_NAME}
          </span>
        </div>
        <p className="comment-line">{WEEKLY_ANCHOR_LINE}</p>
      </section>
      <SaveNotice status={saveStatus} />
      <div className="action-row">
        <button type="button" className="outline-button action-button" onClick={saveAndShare} disabled={saveStatus === 'saving'}>
          {saveStatus === 'saving' ? '저장 중…' : '저장하고 공유하기'}
        </button>
      </div>
    </>
  );
}
