import { renderToString } from 'react-dom/server';
import { render, screen } from '@testing-library/react';

import { useRouteId } from './route-id';
import { ROUTE_ID_PLACEHOLDER } from './route-id-placeholder';

function Probe({ id }: { id: string }) {
  return <p>{`[${useRouteId(id)}]`}</p>;
}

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
