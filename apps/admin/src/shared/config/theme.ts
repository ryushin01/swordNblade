import type { ThemeConfig } from 'antd';

/** 흰 바탕에 rgba(23, 24, 26, 0.06)을 얹은 옅은 회색 판(카드·기본 버튼·안내). */
const SURFACE_TINT = '#f1f1f1';
const SURFACE_HOVER = '#e7e7e6';
const SURFACE_ACTIVE = '#dededd';
const MUTED = '#5c5b56';

/**
 * 어드민 테마. 흰 바탕, 거의 검은 글자(#17181a), 알약 모양 버튼, 크게 둥근 회색 판으로 된 단색 구성입니다.
 * 글자색은 흰 바탕과 회색 판(#f1f1f1) 모두에서 명도 대비 4.5:1을 넘깁니다(보조 글자 #5c5b56은 회색 판에서 6.0:1).
 * 앱(_app/query-client)과 Storybook이 같은 값을 써서 스토리의 접근성 검사가 실제 화면과 같게 됩니다.
 */
export const ADMIN_THEME: ThemeConfig = {
  token: {
    // 기기에 있는 글꼴만 씁니다(바깥 요청 없음).
    fontFamily:
      'Inter, Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Helvetica Neue", "Malgun Gothic", Arial, sans-serif',
    colorText: '#17181a',
    colorTextHeading: '#17181a',
    colorPrimary: '#17181a',
    colorInfo: '#17181a',
    colorLink: '#17181a',
    colorLinkHover: '#3c3b37',
    colorLinkActive: '#000000',
    colorError: '#cf1322',
    colorTextSecondary: MUTED,
    colorTextDescription: MUTED,
    colorTextPlaceholder: '#6b6a65',
    colorBorder: '#d6d6d3',
    colorBorderSecondary: '#e6e6e3',
    colorSplit: 'rgba(23, 24, 26, 0.08)',
    colorBgLayout: '#ffffff',
    colorFillTertiary: 'rgba(23, 24, 26, 0.06)',
    colorFillSecondary: 'rgba(23, 24, 26, 0.08)',
    borderRadius: 12,
    borderRadiusLG: 28,
    borderRadiusSM: 8,
    controlHeight: 40,
    controlHeightSM: 32,
    controlOutline: 'rgba(23, 24, 26, 0.14)',
    boxShadowSecondary: '0 16px 40px -12px rgba(23, 24, 26, 0.18), 0 0 0 1px rgba(23, 24, 26, 0.06)',
  },
  components: {
    Button: {
      borderRadius: 999,
      borderRadiusLG: 999,
      borderRadiusSM: 999,
      fontWeight: 500,
      paddingInline: 18,
      primaryShadow: 'none',
      defaultShadow: 'none',
      dangerShadow: 'none',
      defaultBg: SURFACE_TINT,
      defaultBorderColor: SURFACE_TINT,
      defaultColor: '#3c3b37',
      defaultHoverBg: SURFACE_HOVER,
      defaultHoverBorderColor: SURFACE_HOVER,
      defaultHoverColor: '#17181a',
      defaultActiveBg: SURFACE_ACTIVE,
      defaultActiveBorderColor: SURFACE_ACTIVE,
      defaultActiveColor: '#17181a',
    },
    Card: {
      colorBgContainer: SURFACE_TINT,
      colorBorderSecondary: SURFACE_TINT,
      headerFontSize: 16,
    },
    Table: {
      colorBgContainer: 'transparent',
      headerBg: 'transparent',
      headerSplitColor: 'transparent',
      headerColor: MUTED,
      rowHoverBg: 'rgba(23, 24, 26, 0.04)',
      headerSortActiveBg: 'transparent',
      headerSortHoverBg: 'rgba(23, 24, 26, 0.06)',
      bodySortBg: 'transparent',
      borderColor: 'rgba(23, 24, 26, 0.08)',
    },
    Tag: {
      defaultBg: '#ffffff',
    },
    Alert: {
      colorInfoBg: SURFACE_TINT,
      colorInfoBorder: SURFACE_TINT,
    },
  },
};
