// 'use client': 찜 상태를 브라우저 저장소에서 읽고 바꾸므로 클라이언트 컴포넌트입니다.
'use client';

// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';
// 하트 아이콘입니다.
import { Heart } from 'lucide-react';

// 찜 저장소와 불러오기 훅입니다.
import { useWishlistHydrated, useWishlistStore } from '@/entities/wishlist';
// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';

/**
 * 찜하기를 켜고 끄는 버튼입니다. 글자는 그대로 두고 aria-pressed와 하트 채움으로 상태를 알립니다(색만으로 구분하지 않음).
 */
export function WishlistButton({ swordId, className }: { swordId: string; className?: string }) {
  // 'Wishlist' 묶음의 번역입니다.
  const t = useTranslations('Wishlist');
  // 저장된 찜 목록을 불러왔는지입니다.
  const hydrated = useWishlistHydrated();
  // 이 도검이 찜돼 있는지만 구독합니다. 다른 도검의 찜이 바뀌어도 이 버튼은 다시 그리지 않습니다.
  const pressed = useWishlistStore((state) => state.ids.includes(swordId));
  // 찜/해제 함수입니다.
  const toggle = useWishlistStore((state) => state.toggle);
  // 불러오기 전에는 서버 HTML과 같게 "꺼짐"으로 보여 줍니다.
  const on = hydrated && pressed;
  return (
    <button
      type="button"
      // 켜고 끄는 버튼의 현재 상태를 화면 낭독기에 알립니다.
      aria-pressed={on}
      onClick={() => toggle(swordId)}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 rounded-sm border border-line px-4 text-sm hover:bg-wall-raised',
        className,
      )}
    >
      {/* 켜져 있으면 하트를 채웁니다. currentColor는 글자색을 따릅니다. */}
      <Heart aria-hidden="true" className="size-4" strokeWidth={1.5} fill={on ? 'currentColor' : 'none'} />
      {t('button')}
    </button>
  );
}
