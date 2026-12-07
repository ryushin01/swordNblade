// Ant Design 테마 설정의 타입입니다.
import type { ThemeConfig } from 'antd';

/*
 * 레퍼런스(bencho.dev)에서 getComputedStyle·CSS 변수로 읽은 값입니다. 우리 브랜드 색으로 바꾸지 않습니다.
 * --ink #17181a, --ink-2 #3c3b37, --ink-3 #5c5b56, --ink-4 #6f6e68, --ink-5 #85847e, --rule #17181a29,
 * 카드·칩 바탕 rgba(23, 24, 26, 0.06)(--wash), 마우스를 올린 칩 rgba(23, 24, 26, 0.1).
 */
// 테마에 쓰는 색 상수입니다. 숫자가 클수록 옅은 글자색(INK_2~5), RULE은 선, WASH는 옅은 바탕입니다.
const INK = '#17181a';
const INK_2 = '#3c3b37';
const INK_3 = '#5c5b56';
const INK_4 = '#6f6e68';
const INK_5 = '#85847e';
const RULE = 'rgba(23, 24, 26, 0.16)';
const WASH = 'rgba(23, 24, 26, 0.06)';
const WASH_HOVER = 'rgba(23, 24, 26, 0.1)';
const WASH_ACTIVE = 'rgba(23, 24, 26, 0.13)';

/**
 * 어드민 테마. 흰 바탕, #17181a 글자, 알약 모양 버튼, 반지름 28px의 옅은 판으로 된 단색 구성입니다.
 * 앱(_app/query-client)과 Storybook이 같은 값을 써서 스토리의 접근성 검사가 실제 화면과 같게 됩니다.
 */
export const ADMIN_THEME: ThemeConfig = {
  // token: 모든 컴포넌트에 적용되는 기본값(색·모서리·크기)입니다.
  token: {
    // 영문·숫자는 Lexend Deca(저장소 파일, _app/layout의 next/font/local, --font-lexend)이고 한글은 펴진고딕(--font-pyeojin, KS X 1001 서브셋)입니다.
    fontFamily:
      'var(--font-lexend, "Lexend Deca"), "Lexend Deca", var(--font-pyeojin, "Pyeojin Gothic"), "Helvetica Neue", Helvetica, Arial, "Apple SD Gothic Neo", Pretendard, "Malgun Gothic", sans-serif',
    colorText: INK,
    colorTextHeading: INK,
    colorPrimary: INK,
    colorInfo: INK,
    colorLink: INK,
    colorLinkHover: INK_2,
    colorLinkActive: INK,
    colorSuccess: '#15803d',
    colorError: '#cf1322',
    colorTextSecondary: INK_3,
    colorTextDescription: INK_3,
    colorTextTertiary: INK_4,
    colorTextPlaceholder: INK_5,
    colorBorder: RULE,
    colorBorderSecondary: 'rgba(23, 24, 26, 0.08)',
    colorSplit: 'rgba(23, 24, 26, 0.08)',
    colorBgLayout: '#ffffff',
    colorFillTertiary: WASH,
    colorFillSecondary: 'rgba(23, 24, 26, 0.08)',
    borderRadius: 12,
    borderRadiusLG: 28,
    borderRadiusSM: 8,
    controlHeight: 40,
    controlHeightSM: 32,
    controlOutline: 'rgba(23, 24, 26, 0.35)',
    controlOutlineWidth: 2,
    boxShadowSecondary: '0 0 0 1px rgba(23, 24, 26, 0.06), 0 2px 10px rgba(23, 24, 26, 0.06)',
  },
  // components: 특정 컴포넌트에만 적용하는 값입니다.
  components: {
    Button: {
      // 반지름을 아주 크게(999) 주면 알약 모양 버튼이 됩니다.
      borderRadius: 999,
      borderRadiusLG: 999,
      borderRadiusSM: 999,
      fontWeight: 500,
      paddingInline: 16,
      primaryShadow: 'none',
      defaultShadow: 'none',
      dangerShadow: 'none',
      defaultBg: WASH,
      defaultBorderColor: 'transparent',
      defaultColor: INK_2,
      defaultHoverBg: WASH_HOVER,
      defaultHoverBorderColor: 'transparent',
      defaultHoverColor: INK,
      defaultActiveBg: WASH_ACTIVE,
      defaultActiveBorderColor: 'transparent',
      defaultActiveColor: INK,
    },
    Card: {
      colorBgContainer: WASH,
      colorBorderSecondary: 'transparent',
      headerFontSize: 16,
    },
    Table: {
      colorBgContainer: 'transparent',
      headerBg: 'transparent',
      headerSplitColor: 'transparent',
      headerColor: INK_3,
      rowHoverBg: 'rgba(23, 24, 26, 0.04)',
      headerSortActiveBg: 'transparent',
      headerSortHoverBg: 'rgba(23, 24, 26, 0.04)',
      bodySortBg: 'transparent',
      borderColor: 'rgba(23, 24, 26, 0.08)',
    },
    Tag: {
      defaultBg: '#ffffff',
    },
    Alert: {
      colorInfoBg: WASH,
      colorInfoBorder: 'transparent',
    },
  },
};
