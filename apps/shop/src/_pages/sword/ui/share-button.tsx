// 'use client': 브라우저의 공유·클립보드 기능을 쓰므로 클라이언트 컴포넌트입니다.
'use client';

// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';
// 공유 아이콘입니다.
import { Share2 } from 'lucide-react';
// 토스트 알림입니다.
import { toast } from 'sonner';

// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';

/**
 * 이 도검 주소를 공유합니다. 공유 시트(휴대폰 등)가 있으면 그것을 열고, 없으면 주소를 복사해 알림으로 알립니다.
 * 공유 시트를 닫은 것(AbortError)은 실패로 보지 않습니다. 검색 조건 같은 주소 뒤 값은 빼고 도검 주소만 보냅니다.
 */
export function ShareButton({ title, text, className }: { title: string; text: string; className?: string }) {
  // 'Share' 묶음의 번역입니다.
  const t = useTranslations('Share');

  // 버튼을 누르면 실행됩니다.
  const share = async () => {
    // 출처(https://사이트)와 경로만 이어 붙입니다. ?뒤와 #뒤는 뺍니다.
    const url = `${window.location.origin}${window.location.pathname}`;
    // 공유 기능(Web Share API)이 있는 브라우저인지 확인합니다. 없는 브라우저에서 부르면 오류가 나므로 먼저 확인합니다.
    if (typeof navigator.share === 'function') {
      try {
        // 운영체제의 공유 시트를 엽니다.
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        // 사용자가 공유 시트를 그냥 닫은 경우입니다. 아무것도 하지 않습니다.
        if (error instanceof DOMException && error.name === 'AbortError') return;
        // 그 밖의 이유로 공유 시트를 열지 못했으면 아래의 주소 복사로 넘어갑니다.
      }
    }
    try {
      // 주소를 클립보드에 복사하고 알립니다.
      await navigator.clipboard.writeText(url);
      toast.success(t('copied'));
    } catch {
      // 복사도 못 하면(권한 거부 등) 실패를 알립니다.
      toast.error(t('failed'));
    }
  };

  return (
    <button
      type="button"
      // async 함수의 결과(Promise)를 기다리지 않는다는 표시로 void를 붙입니다.
      onClick={() => void share()}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 rounded-sm border border-line px-4 text-sm hover:bg-wall-raised',
        className,
      )}
    >
      {/* 아이콘은 장식이고, 옆의 글자가 버튼 이름입니다. */}
      <Share2 aria-hidden="true" className="size-4" strokeWidth={1.5} />
      {t('button')}
    </button>
  );
}
