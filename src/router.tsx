import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Article } from 'data/news';

export type Screen =
  | { name: 'home' }
  | { name: 'article'; article: Article }
  | { name: 'archive' }
  | { name: 'report' }
  | { name: 'weekly' };

interface Navigation {
  navigate: (screen: Screen) => void;
  goBack: () => void;
  /** 쌓인 화면을 모두 걷어내고 홈으로 돌아간다 */
  goHome: () => void;
  /** 이 화면을 떠나기 전의 스크롤 위치로 되돌린다. 내용을 비동기로 채우는 화면이 채운 직후에 부른다 */
  restoreScroll: () => void;
}

const NavigationContext = createContext<Navigation | null>(null);

export function useNavigation(): Navigation {
  const nav = useContext(NavigationContext);
  if (!nav) throw new Error('useNavigation must be used inside <Router>');
  return nav;
}

interface HistoryState {
  idx: number;
}

function readIdx(state: unknown): number {
  const idx = (state as HistoryState | null)?.idx;
  return typeof idx === 'number' ? idx : 0;
}

/** `intoss://pettynews/archive`처럼 경로를 붙인 링크로 바로 열 수 있는 화면 */
const LINKABLE_SCREENS: Record<string, Screen> = {
  '/archive': { name: 'archive' },
  '/report': { name: 'report' },
  '/weekly': { name: 'weekly' },
};

/**
 * 진입 경로로 첫 스택을 만든다. 링크로 들어와도 홈을 밑에 깔아, 뒤로가기를 누르면 홈으로 간다.
 * 모르는 경로는 홈으로 연다. history를 건드리므로 앱이 뜰 때 한 번만 실행해야 한다.
 */
function createInitialStack(): Screen[] {
  const home: Screen = { name: 'home' };
  const linked = LINKABLE_SCREENS[window.location.pathname.replace(/\/+$/, '')];
  window.history.scrollRestoration = 'manual';
  window.history.replaceState({ idx: 0 } satisfies HistoryState, '', `/${window.location.search}`);
  if (!linked) return [home];
  window.history.pushState({ idx: 1 } satisfies HistoryState, '');
  return [home, linked];
}

const initialStack = createInitialStack();

/**
 * 아주 작은 화면 스택 라우터. 브라우저 history에 화면마다 항목을 쌓아,
 * 토스 상단 뒤로가기 버튼/제스처가 곧 이전 화면으로 이동하게 한다.
 * stack[0]은 항상 홈이다.
 */
export function Router({ children }: { children: (screen: Screen) => ReactNode }) {
  const [stack, setStack] = useState<Screen[]>(initialStack);
  const [index, setIndex] = useState(initialStack.length - 1);
  const indexRef = useRef(index);
  indexRef.current = index;

  const stackLengthRef = useRef(stack.length);
  stackLengthRef.current = stack.length;

  // 화면(스택 위치)별 스크롤 위치
  const scrollRef = useRef<number[]>([]);
  // 최신 WebView의 scrollTo는 Promise를 돌려준다. 이펙트 정리 함수로 오인되지 않게 값을 반환하지 않는다
  const restoreScroll = useCallback(() => {
    window.scrollTo(0, scrollRef.current[indexRef.current] ?? 0);
  }, []);
  useLayoutEffect(restoreScroll, [index, restoreScroll]);

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      scrollRef.current[indexRef.current] = window.scrollY;
      setIndex(Math.min(readIdx(e.state), stackLengthRef.current - 1));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((screen: Screen) => {
    const nextIdx = indexRef.current + 1;
    scrollRef.current[indexRef.current] = window.scrollY;
    scrollRef.current[nextIdx] = 0;
    setStack((prev) => [...prev.slice(0, nextIdx), screen]);
    setIndex(nextIdx);
    window.history.pushState({ idx: nextIdx } satisfies HistoryState, '');
  }, []);

  const goBack = useCallback(() => {
    if (indexRef.current > 0) window.history.back();
  }, []);

  const goHome = useCallback(() => {
    if (indexRef.current > 0) window.history.go(-indexRef.current);
  }, []);

  const nav = useMemo(() => ({ navigate, goBack, goHome, restoreScroll }), [navigate, goBack, goHome, restoreScroll]);
  const screen = stack[index] ?? stack[0] ?? { name: 'home' as const };

  return <NavigationContext.Provider value={nav}>{children(screen)}</NavigationContext.Provider>;
}
