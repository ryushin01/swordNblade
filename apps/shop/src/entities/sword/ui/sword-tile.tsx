// ViewTransition: 두 화면의 같은 이름 요소를 이어 움직여 주는 React 컴포넌트입니다.
import { ViewTransition } from 'react';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 대표 사진을 찾는 함수와, 도검 부조를 SVG로 그리는 컴포넌트입니다(사진이 없는 도검은 코드로 그린 부조를 씀).
import { swordCoverPhoto, SwordRelief } from '@snb/sword-art';

// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';

// 카드와 상세의 부조를 잇는 화면 전환 이름입니다.
import { swordTransitionName } from '../lib/transition-name';
// 지금 시각의 판매가입니다.
import { SwordPrice } from './sword-price';

// 타입만 가져옵니다.
import type { Locale, Sword } from '@snb/domain';

/**
 * 칸을 그리는 데 필요한 값만 고른 타입입니다. 서버가 첫 화면에 이 값만 실어 보내 HTML을 가볍게 합니다.
 * (도검 한 점에는 설명·역사 같은 긴 글이 있는데, 목록에는 필요 없습니다.)
 */
export type SwordTileData = Pick<
  Sword,
  // images는 어드민에서 올린 사진입니다(없을 수 있음). 폴더 사진이 없을 때 첫 장을 대표 사진으로 씁니다.
  'id' | 'slug' | 'name' | 'nameEn' | 'nameOriginal' | 'price' | 'discount' | 'stock' | 'art' | 'images'
>;

/**
 * 진열대의 한 칸입니다: 베이지 바탕 위 부조(장식), 아래 줄에 대문자 이름과 오른쪽 가격, 마우스를 올리면 보이는 부제.
 * 이름·부제·가격 글자가 링크 이름이 됩니다. sword는 화면 언어로 바꾼 값을 받습니다.
 */
export function SwordTile({
  sword,
  className,
  heroSource = true,
}: {
  sword: SwordTileData;
  className?: string;
  // 상세 화면의 큰 부조로 "날아가는" 화면 전환의 출발점으로 쓸지입니다. 한 화면에 같은 전환 이름이 둘이면 브라우저가
  // 전환을 통째로 건너뛰므로, 같은 도검이 두 번 나올 수 있는 목록(최근 본 도검)은 끕니다.
  heroSource?: boolean;
}) {
  // 'Tile' 묶음의 번역을 읽습니다.
  const t = useTranslations('Tile');
  // 지금 화면의 언어입니다.
  const locale = useLocale() as Locale;
  // 재고가 0 이하면 품절입니다.
  const soldOut = sword.stock <= 0;
  // 사진이 있는 도검이면 대표 사진을, 없으면 부조를 그립니다.
  const cover = swordCoverPhoto(sword);
  // 칸의 그림입니다. 아래에서 화면 전환 이름을 붙이거나 그대로 씁니다.
  const relief = cover ? (
    // 사진 파일을 그대로 씁니다. next/image는 번들을 약 37 kB 키워 쓰지 않고, 좁은 화면에는 작은 판을 고릅니다.
    <picture className="block size-full">
      <source media="(max-width: 40rem)" srcSet={cover.thumb} />
      <img
        src={cover.src}
        // 이름·가격 글자가 링크 이름이 되므로 그림은 장식입니다(부조도 같음).
        alt=""
        // 원본 크기를 적어 두면 사진이 뜨기 전에도 비율을 알 수 있습니다.
        width={cover.width}
        height={cover.height}
        // 사진 비율을 지킨 채 칸 안에 맞추고, 부조와 같이 마우스·초점에서 살짝 커집니다.
        className="size-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04] group-focus-visible:scale-[1.04]"
      />
    </picture>
  ) : (
    <SwordRelief
      // 도검의 생김새 값입니다(칼날 길이·휨·손잡이 등).
      art={sword.art}
      // 목록용 틀(여백·배치)입니다.
      frame="catalog"
      // 색의 진하기(0~1)입니다.
      pigment={0.72}
      // 마우스를 올리거나 키보드 초점이 오면 살짝 커집니다.
      className="size-full transition-transform duration-700 ease-out group-hover:scale-[1.04] group-focus-visible:scale-[1.04]"
    />
  );
  return (
    // 칸 전체가 상세 화면으로 가는 링크입니다. `group` 클래스는 "부모에 마우스를 올렸을 때 자식 모양 바꾸기"에 씁니다.
    <Link href={`/swords/${sword.slug}`} className={cn('group grid content-start gap-3', className)}>
      {/* 부조가 놓이는 바탕입니다. aspect-[4/5]로 가로:세로 비율을 고정해, 그림이 뜨기 전에도 자리가 잡혀 화면이 밀리지 않습니다. */}
      <span className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-wall-sunk px-[8%] py-[10%]">
        {heroSource ? (
          // 상세 화면의 큰 부조와 같은 이름을 붙입니다. share는 이어 움직일 때의 모양 이름(globals.css의 .sword-morph)이고,
          // default="none"은 이 카드와 상관없는 전환에서는 움직이지 않게 합니다.
          <ViewTransition name={swordTransitionName(sword.slug)} share="sword-morph" default="none">
            {relief}
          </ViewTransition>
        ) : (
          relief
        )}
      </span>
      {/* 이름·부제·가격 줄입니다. 좁은 화면에서는 위아래로, 넓은 화면(sm 이상)에서는 이름 왼쪽·가격 오른쪽으로 둡니다. */}
      <span className="grid gap-x-3 gap-y-1 text-[0.8125rem] leading-snug sm:grid-cols-[minmax(0,1fr)_auto]">
        {/* truncate: 이름이 길면 한 줄에서 …로 줄입니다. */}
        <span className="truncate font-medium uppercase sm:col-start-1 sm:row-start-1">{sword.name}</span>
        {/* 부제: 한국어 화면에서는 영문 이름을, 영어 화면에서는 원어 이름을 보여 줍니다. */}
        <span
          // 한국어 화면의 영문 부제는 영어 발음으로 읽히게 lang을 붙입니다.
          lang={locale === 'ko' ? 'en' : undefined}
          // 넓은 화면에서는 평소에 숨겼다가(opacity-0) 마우스·초점이 오면 보입니다. 화면 낭독기는 숨겨져 있어도 읽습니다.
          className="truncate text-[0.6875rem] text-ink-muted uppercase transition-opacity sm:col-span-2 sm:row-start-2 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100"
        >
          {locale === 'ko' ? sword.nameEn : sword.nameOriginal}
        </span>
        {/* 품절이면 '품절' 글자를, 아니면 가격을 보여 줍니다. */}
        {soldOut ? (
          <span className="sm:col-start-2 sm:row-start-1 sm:text-right">{t('soldOut')}</span>
        ) : (
          <SwordPrice sword={sword} className="sm:col-start-2 sm:row-start-1 sm:justify-end" />
        )}
      </span>
    </Link>
  );
}
