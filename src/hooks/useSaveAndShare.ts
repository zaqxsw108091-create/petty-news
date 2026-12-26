import { useState } from 'react';
import { getTossShareLink, saveBase64Data, share } from '@apps-in-toss/web-framework';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/** 이미지를 저장한 뒤 앱 링크를 붙인 메시지로 공유 시트를 연다 */
export function useSaveAndShare(render: () => Promise<string>, fileName: string, message: string) {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');

  const saveAndShare = async () => {
    if (saveStatus === 'saving') return;
    setSaveStatus('saving');
    try {
      await saveBase64Data({ data: await render(), fileName, mimeType: 'image/png' });
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
      return;
    }
    // 링크를 못 만들면 글만 공유한다
    const link = await getTossShareLink('intoss://pettynews').catch(() => null);
    // 공유 시트는 곁들이는 기능이라, 취소해도 이미지 저장은 이미 끝났으므로 조용히 무시한다
    await share({ message: link ? `${message}\n${link}` : message }).catch(() => undefined);
  };

  return { saveStatus, saveAndShare };
}
