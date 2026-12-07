// 'use client': 오류 경계는 클라이언트 컴포넌트여야 합니다(Next.js 규칙).
'use client';

// 그린 뒤 실행하는 훅입니다.
import { useEffect } from 'react';
// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';

// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// shadcn/ui 버튼입니다.
import { Button } from '@/shared/ui';

// 오류를 모니터링(Sentry)으로 보내는 함수입니다.
import { reportError } from '../monitoring';

// 오류 화면이 받는 props입니다. 전체 오류 화면(GlobalError)도 같은 모양을 씁니다.
export interface ErrorScreenProps {
  // 던져진 값입니다. 클라이언트에서 던진 값은 Error가 아닐 수도 있어 unknown으로 받습니다.
  error: unknown;
  // 오류가 난 화면을 다시 받아 그립니다(Next.js 16.4 오류 경계가 넘겨 주는 함수).
  retry: () => void;
}

/**
 * 화면을 그리다 난 오류를 알리는 화면입니다(app/[locale]/error.tsx).
 * 머리글·바닥글은 그대로 두고 404 화면과 같은 모양으로 알리며, 다시 시도하거나 검의 회랑으로 돌아갈 수 있게 합니다.
 * 오류는 모니터링(Sentry, DSN이 있을 때)으로 보냅니다.
 */
export function RouteError({ error, retry }: ErrorScreenProps) {
  // 'Error'와 'Common' 묶음의 번역을 읽습니다.
  const t = useTranslations('Error');
  const common = useTranslations('Common');

  // 오류가 생기면(바뀌면) 모니터링으로 보냅니다. 렌더 중에 바깥으로 보내는 일(부수 효과)은 effect에서 합니다.
  useEffect(() => {
    reportError(error);
  }, [error]);

  return (
    <div className="grid justify-items-center gap-4 px-4 py-32 text-center">
      {/* 작은 머리말('오류')입니다. */}
      <p className="small-caps text-sm text-accent">{t('eyebrow')}</p>
      {/* 화면의 제목(h1)입니다. 화면마다 h1은 하나만 둡니다. */}
      <h1 className="text-carved text-3xl">{t('title')}</h1>
      {/* 무슨 일이 있었고 무엇을 할 수 있는지 알려 줍니다. */}
      <p className="max-w-md text-ink-muted">{t('body')}</p>
      <p className="flex flex-wrap items-center justify-center gap-4">
        {/* 다시 시도 버튼입니다. min-h-11(44px)로 누르기 좋게 합니다. */}
        <Button type="button" variant="outline" className="min-h-11 rounded-sm" onClick={() => retry()}>
          {t('retry')}
        </Button>
        {/* 첫 화면(검의 회랑)으로 돌아가는 링크입니다. */}
        <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
          {common('backToWall')}
        </Link>
      </p>
    </div>
  );
}
