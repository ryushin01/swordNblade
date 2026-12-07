// 주소에서 번호를 읽는 훅 테스트입니다. renderToString으로 서버 렌더 결과도 확인합니다.
import { renderToString } from 'react-dom/server';
import { render, screen } from '@testing-library/react';

import { useRouteId } from './route-id';
import { ROUTE_ID_PLACEHOLDER } from './route-id-placeholder';

// 훅의 값을 글자로 보여 주는 작은 컴포넌트입니다.
function Probe({ id }: { id: string }) {
  return <p>{`[${useRouteId(id)}]`}</p>;
}

// 테스트마다 주소를 되돌립니다.
afterEach(() => {
  window.history.pushState({}, '', '/');
});

describe('useRouteId', () => {
  it('라우트가 실제 번호를 주면 그대로 쓴다', () => {
    window.history.pushState({}, '', '/orders/ignored');
    render(<Probe id="ord-1" />);
    expect(screen.getByText('[ord-1]')).toBeInTheDocument();
  });

  it('자리표시이면 브라우저 주소의 마지막 마디를 번호로 읽는다(주소 부호화 해제)', () => {
    window.history.pushState({}, '', '/orders/ord%20%EA%B0%80');
    render(<Probe id={ROUTE_ID_PLACEHOLDER} />);
    expect(screen.getByText('[ord 가]')).toBeInTheDocument();
  });

  it('서버가 그린 HTML에서는 자리표시일 때 번호를 모르는 것으로(빈 문자열) 그려 hydrate가 어긋나지 않는다', () => {
    expect(renderToString(<Probe id={ROUTE_ID_PLACEHOLDER} />)).toContain('[]');
    expect(renderToString(<Probe id="ord-1" />)).toContain('[ord-1]');
  });
});
