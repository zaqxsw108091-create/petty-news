import { useEffect, useState } from 'react';
import { today } from 'data/news';

/** 이보다 늦게 도착한 첫 데이터는 화면에 끼워 넣지 않는다 (누르려던 버튼이 밀려 잘못 눌리는 것을 막는다) */
const FIRST_PAINT_DEADLINE_MS = 3000;

const cache = new Map<string, { day: string; value: unknown }>();

/**
 * 서버 데이터를 마운트할 때마다 조회한다. 실패(null)하면 이전 값을 유지한다.
 * 마지막 값을 기억해 두어, 다른 화면에 다녀와도 영역이 사라졌다 나타나지 않는다.
 * load는 렌더마다 바뀌지 않는 함수여야 한다.
 */
export function useLiveData<T>(key: string, load: () => Promise<T | null>): T | null {
  const [value, setValue] = useState<T | null>(() => {
    const cached = cache.get(key);
    return cached?.day === today() ? (cached.value as T) : null;
  });
  const [hadCache] = useState(value !== null);

  useEffect(() => {
    let cancelled = false;
    const startedAt = Date.now();
    load().then((next) => {
      if (next === null) return;
      cache.set(key, { day: today(), value: next });
      if (cancelled) return;
      if (hadCache || Date.now() - startedAt <= FIRST_PAINT_DEADLINE_MS) setValue(next);
    });
    return () => {
      cancelled = true;
    };
  }, [key, load, hadCache]);

  return value;
}
