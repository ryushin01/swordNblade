// 화면에서 찾기와 기다리기입니다.
import { screen, waitFor } from '@testing-library/react';
// 실제 사용자처럼 입력·클릭합니다.
import userEvent from '@testing-library/user-event';

// Node용 Mock 서버입니다.
import { createMockServer } from '@snb/mocks/node';

// 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { SignupForm } from './signup-form';

const { server, db } = createMockServer();

// 서버를 켜고, 테스트마다 되돌리고, 끝나면 끕니다.
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  server.resetHandlers();
  db.reset();
});
afterAll(() => {
  server.close();
});

// 네 칸을 올바르게 채웁니다. 이메일만 바꿔 쓸 수 있습니다.
const fill = async (user: ReturnType<typeof userEvent.setup>, email = 'new@example.com') => {
  await user.type(screen.getByLabelText(/^이름/), '홍길동');
  await user.type(screen.getByLabelText(/^이메일/), email);
  await user.type(screen.getByLabelText(/^비밀번호( \(|$)/, { selector: 'input' }), 'sword1234');
  await user.type(screen.getByLabelText(/^비밀번호 확인/, { selector: 'input' }), 'sword1234');
};

describe('SignupForm', () => {
  it('틀린 칸을 오류 요약에 모으고 초점을 옮긴다', async () => {
    renderWithProviders(<SignupForm next="/account" />);
    const user = userEvent.setup();
    // 비밀번호만 너무 짧게 적고 제출합니다.
    await user.type(screen.getByLabelText(/^비밀번호( \(|$)/, { selector: 'input' }), 'short');
    await user.click(screen.getByRole('button', { name: '가입하기' }));

    // 오류 요약이 뜨고 초점이 갑니다.
    const alert = await screen.findByRole('alert');
    await waitFor(() => expect(alert).toHaveFocus());
    // 빈 이름, 서로 다른 비밀번호 확인이 요약에 모이고 비밀번호 칸이 잘못된 입력으로 표시됩니다.
    expect(screen.getByRole('link', { name: /이름: 이름을 입력해 주세요/ })).toHaveAttribute('href', '#signup-name');
    expect(screen.getByRole('link', { name: /비밀번호 확인: 비밀번호가 서로 다릅니다/ })).toBeInTheDocument();
    expect(screen.getByLabelText(/^비밀번호( \(|$)/, { selector: 'input' })).toHaveAttribute('aria-invalid', 'true');
  });

  it('두 번 눌러도 한 번만 가입한다', async () => {
    renderWithProviders(<SignupForm next="/account" />);
    const user = userEvent.setup();
    await fill(user);
    // 가입 버튼을 빠르게 두 번 누릅니다.
    await user.dblClick(screen.getByRole('button', { name: '가입하기' }));

    // 세션도 회원도 하나만 만들어져야 합니다.
    await waitFor(() => expect(db.read().sessions).toHaveLength(1));
    expect(db.read().users?.filter((item) => item.email === 'new@example.com')).toHaveLength(1);
  });

  it('이미 가입한 이메일이면 이메일 칸에 알린다', async () => {
    // 같은 이메일의 회원을 미리 넣어 둡니다.
    db.write((state) => ({
      ...state,
      users: [
        {
          id: 'u-1',
          email: 'taken@example.com',
          name: '회원',
          createdAt: '2026-11-08T00:00:00.000Z',
          passwordHash: 'x',
        },
      ],
    }));
    renderWithProviders(<SignupForm next="/account" />);
    const user = userEvent.setup();
    await fill(user, 'taken@example.com');

    await user.click(screen.getByRole('button', { name: '가입하기' }));
    // 요약의 링크가 이메일 칸을 가리키며 "이미 가입한 이메일"이라고 알립니다.
    expect(await screen.findByRole('link', { name: /이미 가입한 이메일/ })).toHaveAttribute('href', '#signup-email');
  });
});
