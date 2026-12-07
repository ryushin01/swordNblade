// 'use client': 파일을 고르고 올리는 동작이 있어 클라이언트 컴포넌트입니다.
'use client';

// ChangeEvent: 입력 변경 이벤트의 타입, useState: 상태.
import { type ChangeEvent, useState } from 'react';
// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';
// 토스트 알림을 띄우는 함수입니다.
import { toast } from 'sonner';

// 중복 제출을 막는 잠금 훅입니다(공용 패키지).
import { useSubmitLock } from '@snb/react-kit';

// 프로필 사진을 바꾸는 요청 훅입니다.
import { useUpdateAvatar } from '@/entities/session';
// 사진을 256px 정사각으로 줄이는 함수입니다.
import { resizeAvatar } from '@/shared/lib/resize-avatar';
// 프로필 사진과 버튼입니다.
import { Avatar, Button } from '@/shared/ui';

// 회원 타입입니다.
import type { User } from '@snb/domain';

/**
 * 프로필 사진 고르기·지우기입니다. 파일 입력은 네이티브(<input type="file">) 그대로 써서 키보드와 화면 낭독기로 쓸 수 있습니다.
 */
export function AvatarField({ user }: { user: User }) {
  // 'Account' 묶음의 번역입니다.
  const t = useTranslations('Account');
  // 사진 바꾸기 요청입니다.
  const update = useUpdateAvatar();
  // 실패했는지입니다. 실패 안내를 보여 주는 데 씁니다.
  const [failed, setFailed] = useState(false);
  // 요청이 진행 중인지 표시하는 "잠금"입니다. state가 아니라 ref인 이유: 빠르게 두 번 눌러도 다음 렌더를 기다리지 않고 즉시 막기 위해서입니다.
  const lock = useSubmitLock();

  // 사진을 저장합니다(null이면 지우기).
  const save = (file: Blob | null) => {
    // 이미 진행 중이면 무시합니다(중복 요청 방지).
    if (!lock.acquire()) return;
    // 이전 실패 안내를 지웁니다.
    setFailed(false);
    update.mutate(file, {
      // 성공하면 토스트로 알립니다.
      onSuccess: () => toast.success(t('avatarSaved')),
      // 실패하면 안내를 보여 줍니다.
      onError: () => setFailed(true),
      // 성공·실패와 상관없이 끝나면 잠금을 풉니다.
      onSettled: () => {
        lock.release();
      },
    });
  };

  // 파일을 고르면 불립니다.
  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    // 고른 파일 중 첫 번째입니다. 없을 수 있어 `?.`로 읽습니다.
    const file = event.target.files?.[0];
    // 입력값을 비웁니다. 비우지 않으면 같은 파일을 다시 골랐을 때 change 이벤트가 나지 않습니다.
    event.target.value = '';
    // 파일이 있으면 줄인 뒤 저장합니다.
    if (file) save(await resizeAvatar(file));
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* 지금 사진(없으면 이름 첫 글자)입니다. */}
      <Avatar src={user.avatarUrl} name={user.name} className="size-16" />
      <div className="grid gap-1.5">
        {/* 파일 입력의 레이블입니다. */}
        <label htmlFor="account-avatar" className="text-sm">
          {t('avatarLabel')}
        </label>
        <input
          id="account-avatar"
          type="file"
          // 이미지 파일만 고르게 합니다.
          accept="image/*"
          // 아래 도움말을 입력과 연결합니다.
          aria-describedby="account-avatar-hint"
          // 올리는 중에는 다시 고르지 못하게 합니다.
          disabled={update.isPending}
          // async 함수는 Promise를 돌려주므로 void로 "기다리지 않음"을 표시합니다.
          onChange={(event) => void handleFile(event)}
          className="min-h-11 max-w-full text-sm"
        />
        <p id="account-avatar-hint" className="text-sm text-ink-muted">
          {t('avatarHint')}
        </p>
        {/* 실패하면 바로 읽히도록 role="alert"로 알립니다. */}
        {failed ? (
          <p role="alert" className="text-sm text-danger">
            {t('avatarFailed')}
          </p>
        ) : null}
      </div>
      {/* 사진이 있을 때만 지우기 버튼을 보여 줍니다. */}
      {user.avatarUrl ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 rounded-sm"
          disabled={update.isPending}
          onClick={() => save(null)}
        >
          {t('avatarRemove')}
        </Button>
      ) : null}
    </div>
  );
}
