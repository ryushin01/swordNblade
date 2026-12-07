// 'use client': 확인 단계와 초점 이동이 있어 클라이언트 컴포넌트입니다.
'use client';

// useEffect: 그린 뒤 실행, useRef: 요소를 가리키거나 값을 기억, useState: 상태.
import { useEffect, useRef, useState } from 'react';
// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';
// 토스트 알림입니다.
import { toast } from 'sonner';

// 중복 제출을 막는 잠금 훅입니다(공용 패키지).
import { useSubmitLock } from '@snb/react-kit';

// 내 주문 취소 요청 훅입니다.
import { useCancelOrder } from '@/entities/session';
// shadcn/ui 버튼입니다.
import { Button } from '@/shared/ui';

/**
 * 주문 취소입니다. 되돌릴 수 없는 동작이라 한 번 더 확인합니다.
 * 초점은 확인 버튼으로 옮기고, 그만두면 처음 버튼으로 돌립니다(버튼이 바뀌어도 키보드 사용자가 위치를 잃지 않게).
 */
export function CancelOrder({ orderId }: { orderId: string }) {
  // 'Account' 묶음의 번역입니다.
  const t = useTranslations('Account');
  // 취소 요청입니다.
  const cancel = useCancelOrder();
  // 확인 단계를 보여 주는 중인지입니다.
  const [confirming, setConfirming] = useState(false);
  // 취소에 실패했는지입니다.
  const [failed, setFailed] = useState(false);
  // 중복 요청을 막는 잠금입니다.
  const lock = useSubmitLock();
  // 처음의 '주문 취소' 버튼을 가리킵니다.
  const openRef = useRef<HTMLButtonElement>(null);
  // '취소 확정' 버튼을 가리킵니다.
  const confirmRef = useRef<HTMLButtonElement>(null);
  // 직전 렌더에서 확인 단계였는지 기억합니다. 처음 그릴 때는 초점을 옮기지 않으려고 씁니다.
  const wasConfirming = useRef(false);

  // confirming이 바뀐 뒤(새 버튼이 화면에 그려진 뒤) 초점을 옮깁니다.
  useEffect(() => {
    // 확인 단계가 열렸으면 확인 버튼으로,
    if (confirming) confirmRef.current?.focus();
    // 확인 단계에서 돌아왔으면 처음 버튼으로 옮깁니다.
    else if (wasConfirming.current) openRef.current?.focus();
    // 다음 비교를 위해 지금 상태를 기억합니다.
    wasConfirming.current = confirming;
  }, [confirming]);

  // 취소를 확정합니다.
  const submit = () => {
    // 이미 요청 중이면 무시합니다. 두 번 취소되면 재고가 두 번 돌아가기 때문입니다.
    if (!lock.acquire()) return;
    setFailed(false);
    cancel.mutate(orderId, {
      onSuccess: () => {
        // 성공을 토스트로 알립니다.
        toast.success(t('cancelDone'));
        // 이 영역이 사라지므로 초점을 주문 목록 제목으로 옮깁니다.
        document.getElementById('account-orders')?.focus();
      },
      // 실패하면 잠금을 풀어 다시 시도할 수 있게 하고 안내를 보여 줍니다. (성공하면 영역이 사라지므로 풀 필요가 없습니다.)
      onError: () => {
        lock.release();
        setFailed(true);
      },
    });
  };

  // 확인 단계가 아니면 '주문 취소' 버튼만 보여 줍니다.
  if (!confirming) {
    return (
      <p>
        <Button
          // React 19: Button은 함수 컴포넌트지만 ref를 일반 prop으로 받아 안쪽 <button>에 전달합니다(forwardRef 불필요).
          ref={openRef}
          type="button"
          variant="outline"
          className="min-h-11 rounded-sm"
          onClick={() => setConfirming(true)}
        >
          {t('cancelOpen')}
        </Button>
      </p>
    );
  }

  // 확인 단계입니다.
  return (
    <div className="grid gap-2">
      {/* 정말 취소할지 묻습니다. */}
      <p className="text-sm">{t('cancelQuestion')}</p>
      {/* 실패 안내입니다. */}
      {failed ? (
        <p role="alert" className="text-sm text-danger">
          {t('cancelFailed')}
        </p>
      ) : null}
      <p className="flex flex-wrap gap-2">
        <Button
          ref={confirmRef}
          type="button"
          className="min-h-11 rounded-sm"
          // 요청 중에는 버튼을 비활성화합니다.
          disabled={cancel.isPending}
          onClick={submit}
        >
          {t('cancelConfirm')}
        </Button>
        {/* '그대로 두기'를 누르면 확인 단계를 닫습니다. */}
        <Button type="button" variant="outline" className="min-h-11 rounded-sm" onClick={() => setConfirming(false)}>
          {t('cancelBack')}
        </Button>
      </p>
    </div>
  );
}
