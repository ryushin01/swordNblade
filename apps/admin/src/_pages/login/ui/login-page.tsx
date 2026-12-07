// 'use client': 폼 제출과 상태를 다루는 클라이언트 컴포넌트입니다.
'use client';

// useState: 오류 문구를 기억합니다. useTransition: 요청이 진행 중인지 알려 줍니다.
import { useState, useTransition } from 'react';
// 로그인 뒤 이동하는 데 씁니다.
import { useRouter } from 'next/navigation';
// Ant Design의 알림 띠·버튼·카드·배치·폼·입력·글자입니다.
import { Alert, Button, Card, Flex, Form, Input, Typography } from 'antd';

// 화면에 공개하는 데모 계정입니다. 하위 경로로 가져와 도검 시드가 번들에 따라오지 않게 합니다.
import { ADMIN_DEMO_ACCOUNT } from '@snb/mocks/admin-account';
// 중복 제출을 막는 잠금 훅입니다(공용 패키지).
import { useSubmitLock } from '@snb/react-kit';

// API 클라이언트와 실패 응답 오류 클래스입니다.
import { api, ApiRequestError } from '@/shared/api';
// 로그인 토큰을 저장하는 함수입니다.
import { setAdminToken } from '@/shared/lib';

// 폼의 값 모양입니다.
interface Credentials {
  email: string;
  password: string;
}

/**
 * 어드민 로그인 화면입니다. 포트폴리오 데모라 계정을 화면에 공개하고 "데모 계정으로 로그인" 버튼을 둡니다.
 */
export function LoginPage() {
  // 이동 도구입니다.
  const router = useRouter();
  // Ant Design 폼 객체입니다. 값 읽기·검사를 폼이 맡습니다.
  const [form] = Form.useForm<Credentials>();
  // 오류 문구입니다.
  const [error, setError] = useState<string | null>(null);
  // useTransition: "시간이 걸리는 일"을 맡기면 그 일이 끝날 때까지 pending을 true로 알려 주는 훅입니다.
  // 진행 여부를 state로 직접 켜고 끄지 않아도 되고, 요청이 어떻게 끝나든(성공·실패) 표시가 남지 않습니다.
  const [pending, startTransition] = useTransition();
  // 빠른 연속 클릭을 막는 잠금입니다. pending은 다음 렌더에야 바뀌므로, 같은 프레임의 두 번째 클릭은 잠금이 즉시 막습니다.
  const lock = useSubmitLock();

  // 로그인을 시도합니다. 폼 제출과 데모 버튼이 함께 씁니다.
  const submit = (values: Credentials) => {
    // 이미 요청 중이면 무시합니다.
    if (!lock.acquire()) return;
    setError(null);
    // 비동기 함수를 넘기면(React 19) 그 함수가 끝날 때까지 pending이 true입니다.
    startTransition(async () => {
      try {
        // Mock API에 로그인합니다.
        const { token } = await api.adminLogin(values);
        // 토큰을 저장하면 껍데기(AdminShell)가 로그인 상태로 바뀝니다.
        setAdminToken(token);
        // 대시보드로 갑니다. replace라 뒤로 가기로 로그인 화면에 돌아오지 않습니다.
        router.replace('/');
      } catch (cause) {
        // 실패하면 잠금을 풀고 오류를 보여 줍니다. (성공하면 화면을 떠나므로 풀지 않습니다.)
        lock.release();
        setError(cause instanceof ApiRequestError ? cause.message : '로그인하지 못했습니다. 다시 시도해 주세요.');
      }
    });
  };

  return (
    // 로그인 화면은 껍데기의 <main>이 없으므로 여기서 직접 둡니다.
    <main className="admin-login">
      <Card>
        <Typography.Title level={1}>어드민 로그인</Typography.Title>
        {/* 데모 계정 안내입니다. */}
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          title="포트폴리오용 데모 계정입니다."
          description={`이메일 ${ADMIN_DEMO_ACCOUNT.email} · 비밀번호 ${ADMIN_DEMO_ACCOUNT.password}`}
        />
        {/* 오류가 있으면 role="alert"로 바로 읽히게 알립니다. */}
        {error ? <Alert role="alert" type="error" showIcon style={{ marginBottom: 16 }} title={error} /> : null}
        {/* onFinish는 검사를 통과했을 때만 값과 함께 불립니다. layout="vertical"은 레이블을 칸 위에 둡니다. */}
        <Form<Credentials> form={form} layout="vertical" requiredMark onFinish={(values) => void submit(values)}>
          {/* Form.Item이 레이블과 입력을 연결하고, rules로 검사합니다. */}
          <Form.Item name="email" label="이메일" rules={[{ required: true, message: '이메일을 입력해 주세요.' }]}>
            {/* 비밀번호 관리자가 아이디 칸으로 알아보게 합니다. */}
            <Input type="email" autoComplete="username" />
          </Form.Item>
          <Form.Item
            name="password"
            label="비밀번호"
            rules={[{ required: true, message: '비밀번호를 입력해 주세요.' }]}
          >
            {/* 보기 버튼(눈 아이콘)은 끕니다. */}
            <Input.Password autoComplete="current-password" visibilityToggle={false} />
          </Form.Item>
          <Flex gap={8} wrap>
            {/* htmlType="submit": 누르면 폼이 제출됩니다. loading이면 돌아가는 표시와 함께 눌리지 않습니다. */}
            <Button type="primary" htmlType="submit" loading={pending}>
              로그인
            </Button>
            {/* 데모 계정 값으로 바로 로그인합니다. */}
            <Button disabled={pending} onClick={() => submit(ADMIN_DEMO_ACCOUNT)}>
              데모 계정으로 로그인
            </Button>
          </Flex>
        </Form>
      </Card>
    </main>
  );
}
