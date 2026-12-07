// 서버 렌더 결과(HTML 문자열)를 확인할 때 씁니다.
import { renderToString } from 'react-dom/server';
// 서버가 준 '지금'(now)을 넣어 주는 제공자입니다.
import { NextIntlClientProvider } from 'next-intl';
// act: 타이머처럼 React 바깥에서 일어난 변화를 화면에 반영시킨 뒤 다음 줄로 넘어가게 합니다.
import { act, render, screen } from '@testing-library/react';

import { useNow } from './use-now';

// 훅의 값을 글자로 보여 주는 작은 컴포넌트입니다.
function Probe() {
  return <p>{useNow()}</p>;
}

// ISO 날짜를 밀리초 숫자(문자열)로 바꿉니다. 화면 글자와 비교하려고 씁니다.
const at = (iso: string) => String(Date.parse(iso));

// 가짜 타이머를 쓴 테스트 뒤에는 진짜 타이머로 되돌립니다.
afterEach(() => {
  vi.useRealTimers();
});

describe('useNow', () => {
  it('서버 렌더에서는 next-intl의 요청 시각을 분 단위로 쓴다(hydrate 값과 같게)', () => {
    // 서버가 10:00:42에 요청을 받았다고 가정합니다.
    const html = renderToString(
      <NextIntlClientProvider locale="ko" now={new Date('2026-11-13T10:00:42Z')} timeZone="Asia/Seoul">
        <Probe />
      </NextIntlClientProvider>,
    );
    // 초를 버린 10:00:00으로 그려야 합니다.
    expect(html).toContain(at('2026-11-13T10:00:00Z'));
  });

  it('브라우저에서는 자기 시계를 쓰고, 분이 바뀌면 다시 그린다', () => {
    // 시계와 타이머를 가짜로 바꿔, 시간을 마음대로 넘길 수 있게 합니다.
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    // 브라우저 시계를 10:00:30으로 맞춥니다.
    vi.setSystemTime(new Date('2026-11-13T10:00:30Z'));
    render(
      // 서버 시각은 일부러 엉뚱한 값(2020년)으로 줍니다. 브라우저에서는 쓰이지 않아야 합니다.
      <NextIntlClientProvider locale="ko" now={new Date('2020-01-01T00:00:00Z')} timeZone="Asia/Seoul">
        <Probe />
      </NextIntlClientProvider>,
    );
    // 브라우저 시계의 10:00으로 그립니다.
    expect(screen.getByText(at('2026-11-13T10:00:00Z'))).toBeInTheDocument();
    // 30초를 넘겨 10:01이 되게 합니다.
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    // 분이 바뀌어 다시 그렸는지 봅니다.
    expect(screen.getByText(at('2026-11-13T10:01:00Z'))).toBeInTheDocument();
  });
});
