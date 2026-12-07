// 'use client': 이미지 로딩 실패를 state로 기억하므로 클라이언트 컴포넌트입니다.
'use client';

// useState: 값이 바뀌면 화면을 다시 그리는 상태를 만듭니다.
import { useState } from 'react';

// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib/utils';

/**
 * 원형 프로필 사진입니다. 사진이 없거나 못 불러오면 이름 첫 글자를 보여 줍니다.
 * 옆에 이름이 함께 나오므로 화면 낭독기에는 장식으로 숨깁니다(같은 이름을 두 번 읽지 않게).
 */
export function Avatar({ src, name, className }: { src?: string; name: string; className?: string }) {
  // 불러오기에 실패한 사진 주소를 기억합니다. true/false가 아니라 "주소"를 기억하는 이유:
  // 사진을 새로 올려 src가 바뀌면 자동으로 다시 시도하게 되고, state를 되돌리는 useEffect가 필요 없습니다.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  // 사진이 있고, 그 사진이 실패한 적이 없을 때만 사진을 보여 줍니다.
  const showPhoto = src && failedSrc !== src;
  // 사진과 첫 글자가 함께 쓰는 모양(원형·크기)입니다. size-12는 48px입니다.
  const base = cn('inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full', className);
  if (showPhoto) {
    return (
      // alt=""는 "장식 이미지"라는 뜻입니다. onError는 사진을 못 불러왔을 때 불립니다.
      // eslint-disable-next-line @next/next/no-img-element -- Mock API가 브라우저에서 돌려주는 사진이라 next/image 최적화를 쓸 수 없습니다.
      <img src={src} alt="" onError={() => setFailedSrc(src)} className={cn(base, 'object-cover')} />
    );
  }
  // 사진 대신 보여 줄 첫 글자입니다.
  return (
    // aria-hidden="true": 화면 낭독기가 이 글자를 읽지 않게 합니다.
    <span aria-hidden="true" className={cn(base, 'border border-line bg-wall-raised text-lg text-ink')}>
      {/* [...문자열]은 글자 단위로 나눕니다. name[0]과 달리 이모지처럼 두 칸짜리 글자도 깨지지 않습니다. */}
      {[...name.trim()][0] ?? ''}
    </span>
  );
}
