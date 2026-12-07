// 화면에서 찾기와 기다리기입니다.
import { screen, waitFor } from '@testing-library/react';
// 실제 사용자처럼 입력·클릭합니다.
import userEvent from '@testing-library/user-event';

// Mock 서버와 같은 방식으로 비밀번호를 해시하는 함수입니다.
import { hashPassword } from '@snb/mocks';
// Node용 Mock 서버입니다.
import { createMockServer } from '@snb/mocks/node';

// 제공자로 감싸 그리는 도우미입니다.
import { renderWithProviders } from '@/shared/lib/test';

// 테스트 대상입니다.
import { LoginForm } from './login-form';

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

// Mock 데이터에 회원 한 명을 넣어 둡니다. 비밀번호는 해시로 저장됩니다.
const addMember = async () => {
  const email = 'member@example.com';
  const passwordHash = await hashPassword(email, 'sword1234');
  db.write((state) => ({
    ...state,
    users: [{ id: 'u-1', email, name: '회원', createdAt: '2026-11-08T00:00:00.000Z', passwordHash }],
  }));
};

describe('LoginForm', () => {
  it('비밀번호가 틀리면 어느 칸인지 밝히지 않고 알린다', async () => {
    await addMember();
    renderWithProviders(<LoginForm next="/account" />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^이메일/), 'member@example.com');
    // 비밀번호 칸은 '비밀번호 보기' 버튼과 이름이 비슷해, 정규식과 selector로 input만 고릅니다.
    await user.type(screen.getByLabelText(/^비밀번호( \(|$)/, { selector: 'input' }), 'wrong1234');
    await user.click(screen.getByRole('button', { name: '로그인' }));

    // 오류 요약이 뜨고 초점이 갑니다. 문구는 이메일·비밀번호 중 무엇이 틀렸는지 밝히지 않습니다(계정 존재 여부를 알려 주지 않으려고).
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('이메일 또는 비밀번호가 맞지 않습니다.');
    await waitFor(() => expect(alert).toHaveFocus());
  });

  it('두 번 눌러도 세션을 하나만 만든다', async () => {
    await addMember();
    renderWithProviders(<LoginForm next="/account" />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^이메일/), 'member@example.com');
    await user.type(screen.getByLabelText(/^비밀번호( \(|$)/, { selector: 'input' }), 'sword1234');
    // 로그인 버튼을 빠르게 두 번 누릅니다.
    await user.dblClick(screen.getByRole('button', { name: '로그인' }));

    // 세션은 하나만 만들어져야 합니다.
    await waitFor(() => expect(db.read().sessions).toHaveLength(1));
  });

  it('비밀번호 보기 버튼은 눌림 상태를 알린다', async () => {
    renderWithProviders(<LoginForm next="/account" />);
    const user = userEvent.setup();
    // 보기 버튼을 이름으로 찾습니다.
    const toggle = screen.getByRole('button', { name: '비밀번호 보기' });
    // 처음에는 눌리지 않은 상태이고,
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggle);
    // 누르면 눌린 상태가 되며 비밀번호가 글자로 보입니다.
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText(/^비밀번호( \(|$)/, { selector: 'input' })).toHaveAttribute('type', 'text');
  });
});
