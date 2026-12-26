import { useEffect, useLayoutEffect, useState } from 'react';
import { loadArchive } from 'data/archive';
import { EMPTY_ARCHIVE, categoryName, type Article } from 'data/news';
import { useNavigation } from '../router';

export function ArchivePage() {
  const navigation = useNavigation();
  const { restoreScroll } = navigation;
  // null이면 아직 읽는 중. 이때 '소식이 없습니다'를 잠깐 보여주지 않는다
  const [articles, setArticles] = useState<Article[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadArchive().then((items) => {
      if (cancelled) return;
      setArticles([...items].sort((a, b) => b.date.localeCompare(a.date)));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 목록이 채워진 뒤에 떠나기 전 스크롤 위치로 되돌린다
  useLayoutEffect(() => {
    if (articles) restoreScroll();
  }, [articles, restoreScroll]);

  return (
    <main className="page archive">
      <header className="archive-header">
        <button type="button" className="text-link home-link" onClick={navigation.goHome}>
          보도국으로
        </button>
        {articles && articles.length > 0 && <p className="archive-count">지금까지 {articles.length}건 보도</p>}
      </header>

      {articles?.length === 0 && <div className="empty">{EMPTY_ARCHIVE}</div>}
      {articles && articles.length > 0 && (
        <ul className="archive-list">
          {articles.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="archive-row"
                onClick={() => navigation.navigate({ name: 'article', article: item })}
              >
                <span className="archive-date">{item.date}</span>
                <span className="archive-headline">{item.headline}</span>
                <span className="archive-category">{categoryName(item.category)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
