import type { SaveStatus } from 'hooks/useSaveAndShare';

export function SaveNotice({ status }: { status: SaveStatus }) {
  if (status === 'saved') return <p className="save-notice">이미지를 저장했어요.</p>;
  if (status === 'error') return <p className="save-notice">저장에 실패했어요. 다시 시도해주세요.</p>;
  return null;
}
