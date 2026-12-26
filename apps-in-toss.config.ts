import { defineConfig } from '@apps-in-toss/web-framework/config';

// SDK 3.x (WebView) 설정. brand(표시 이름·아이콘)는 3.x에서 설정 파일이 아니라 콘솔에서 관리한다.
export default defineConfig({
  appName: 'pettynews',
  webView: {},
  // 화면마다 자체 '보도국으로'/'뒤로' 링크가 있어 토스 뒤로가기 버튼은 끈다 (동시 노출 시 검수 반려 대상)
  navigationBar: {
    withTitle: true,
    withBackButton: false,
    withHomeButton: false,
    theme: 'light',
  },
  permissions: [],
  webBundleDir: 'dist',
});
