/**
 * Supabase 연결 정보.
 *
 * anon key는 공개 전제 키(RLS로 보호됨)라 소스에
 * 그대로 두어도 노출 문제가 되지 않으므로, 이 파일 한 곳에만 모아둔다.
 */
export const SUPABASE_URL = 'https://mjqcdstxibcjubsrbtow.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qcWNkc3R4aWJjanVic3JidG93Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc1Njg0NTgsImV4cCI6MjEwMzE0NDQ1OH0.j7I3Vd0fNdTaIzp32eXdQmHctwN_ZsSviB5OOwykNu8';

/**
 * Supabase fetch 타임아웃. 무료 프로젝트는 한동안 요청이 없으면 첫 응답이 7초 이상 걸리기도 한다.
 * 모든 요청은 화면을 막지 않으므로, 제보가 유실되지 않도록 넉넉히 기다린다.
 */
export const SUPABASE_FETCH_TIMEOUT_MS = 15000;
