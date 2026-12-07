// renderToString: 컴포넌트를 "서버처럼" HTML 문자열로 그립니다. 서버 렌더 결과를 확인할 때 씁니다.
import { renderToString } from 'react-dom/server';
// render: 가짜 브라우저에 그리기, screen: 그려진 화면에서 요소 찾기.
import { render, screen } from '@testing-library/react';

import { useRouteId } from './route-id';
import { ROUTE_ID_PLACEHOLDER } from './route-id-placeholder';

// 훅은 컴포넌트 안에서만 부를 수 있으므로, 결과를 글자로 보여 주는 작은 컴포넌트를 만듭니다.
function Probe({ id }: { id: string }) {
  return <p>{`[${useRouteId(id)}]`}</p>;
}

// 테스트마다 주소를 '/'로 되돌립니다.
afterEach(() => {
  window.history.pushState({}, '', '/');
});

describe('useRouteId', () => {
  it('라우트가 실제 번호를 주면 그대로 쓴다', () => {
    // 주소가 달라도 라우트가 준 번호가 우선입니다.
    window.history.pushState({}, '', '/orders/ignored');
    render(<Probe id="ord-1" />);
    expect(screen.getByText('[ord-1]')).toBeInTheDocument();
  });

  it('자리표시이면 브라우저 주소의 마지막 마디를 번호로 읽는다(주소 부호화 해제)', () => {
    // 한글·공백이 부호화된 주소입니다(%20 = 공백, %EA%B0%80 = '가').
    window.history.pushState({}, '', '/orders/ord%20%EA%B0%80');
    render(<Probe id={ROUTE_ID_PLACEHOLDER} />);
    expect(screen.getByText('[ord 가]')).toBeInTheDocument();
  });

  it('서버가 그린 HTML에서는 자리표시일 때 번호를 모르는 것으로(빈 문자열) 그려 hydrate가 어긋나지 않는다', () => {
    // 서버에는 주소가 없으므로 빈 문자열로 그려야 브라우저 첫 화면과 같아집니다.
    expect(renderToString(<Probe id={ROUTE_ID_PLACEHOLDER} />)).toContain('[]');
    expect(renderToString(<Probe id="ord-1" />)).toContain('[ord-1]');
  });
});
