// 'use client': 보는 그림을 바꾸는 동작이 있어 클라이언트 컴포넌트입니다.
'use client';

// useState: 지금 보는 그림의 순번을 기억합니다. ViewTransition: 카드의 부조와 이 화면의 부조를 이어 움직입니다.
import { useState, ViewTransition } from 'react';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';
// 이전·다음 화살표 아이콘입니다.
import { ChevronLeft, ChevronRight } from 'lucide-react';

// 부조 SVG와, 확대해서 볼 부분(시점)의 타입입니다.
import { type ReliefFocus, SwordRelief } from '@snb/sword-art';

// 부조 대신 보여 줄 사진 목록과, 카드와 상세의 그림을 잇는 화면 전환 이름입니다.
import { swordPhotos, swordTransitionName } from '@/entities/sword';
// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';

// 타입만 가져옵니다.
import type { Locale, Sword } from '@snb/domain';

// 갤러리의 한 장입니다. 부조(코드로 그린 그림)이거나 사진입니다. kind로 둘을 구분합니다.
// 사진의 thumb은 저장소에 넣어 둔 상품 사진에만 있는 작은 판입니다(어드민에서 올린 사진에는 없음).
type GalleryItem =
  | { kind: 'relief'; focus: ReliefFocus; label: string }
  | { kind: 'photo'; url: string; thumb?: string; alt: string; label: string };

/**
 * 상품 이미지 갤러리입니다: 부조 그림 다섯 시점(상품 사진이 있는 도검은 그 사진들) 뒤에 어드민에서 올린 사진을 이어 붙입니다.
 * 이전·다음 버튼과 썸네일 버튼으로 넘기고, 위치를 화면 낭독기에 알립니다. 자동으로 넘기지 않습니다(움직임을 멈출 수 없으면 접근성 문제).
 */
export function SwordGallery({ sword, reliefLabel }: { sword: Sword; reliefLabel: string }) {
  // 번역과 화면 언어입니다.
  const t = useTranslations('Gallery');
  const locale = useLocale() as Locale;
  // 지금 보는 그림의 순번입니다(0부터).
  const [index, setIndex] = useState(0);

  // 저장소에 넣어 둔 상품 사진입니다. 있으면 부조 대신 이 사진들을 보여 줍니다.
  const photos = swordPhotos(sword.slug);
  // 부조 다섯 시점입니다. 사진이 있는 도검에서는 쓰지 않습니다.
  const reliefs: GalleryItem[] = [
    // 전체, 손잡이, 칼끝입니다.
    { kind: 'relief', focus: 'full', label: t('full') },
    { kind: 'relief', focus: 'hilt', label: t('hilt') },
    { kind: 'relief', focus: 'tip', label: t('tip') },
    {
      kind: 'relief',
      focus: 'guard',
      // 코등이(손 보호대)가 없는 도검은 그 자리를 '날 밑동'이라고 부릅니다.
      label: sword.art.guard.type === 'none' ? t('bladeBase') : t('guard'),
    },
    // 덧쇠가 있는 도검은 그 자리를 덧쇠 확대로 바꿔, 모든 도검을 다섯 시점으로 맞춥니다.
    sword.art.blade.sleeve
      ? { kind: 'relief', focus: 'sleeve', label: t('sleeve') }
      : { kind: 'relief', focus: 'mid', label: t('mid') },
  ];
  // 보여 줄 그림 목록입니다. state가 아니라 렌더할 때마다 도검 정보에서 계산합니다.
  const items: GalleryItem[] = [
    ...(photos
      ? photos.map((photo) => ({
          kind: 'photo' as const,
          url: photo.src,
          thumb: photo.thumb,
          // '쌍수도 상품 사진 (손잡이 확대)'처럼 무엇의 어느 장면인지 적습니다.
          alt: t('photoAlt', { name: sword.name, label: t(photo.view) }),
          label: t(photo.view),
        }))
      : reliefs),
    // 어드민에서 올린 사진을 뒤에 잇습니다. 사진이 없으면(undefined) 빈 배열로 봅니다.
    ...(sword.images ?? []).map((image, n) => ({
      kind: 'photo' as const,
      url: image.url,
      // 영어 화면이고 영어 대체 텍스트가 있으면 그것을, 아니면 한국어 것을 씁니다.
      alt: (locale === 'en' && image.altEn) || image.alt,
      label: t('photo', { n: n + 1 }),
    })),
  ];
  // 사진이 줄어도(어드민에서 지운 뒤 다시 불러올 때) 위치가 범위를 넘지 않게 맞춥니다.
  const active = Math.min(index, items.length - 1);
  // 지금 보여 줄 그림입니다.
  const current = items[active]!;
  // 이전·다음으로 넘깁니다. 나머지 연산(%)으로 끝에서 처음으로, 처음에서 끝으로 돌아갑니다.
  const go = (next: number) => setIndex((next + items.length) % items.length);

  return (
    <section
      aria-labelledby="gallery-title"
      className="relative grid gap-3 lg:h-full lg:grid-rows-[minmax(0,1fr)_auto]"
    >
      {/* 구역 제목은 화면 낭독기용으로만 둡니다. */}
      <h2 id="gallery-title" className="sr-only">
        {t('title')}
      </h2>
      {/* 큰 그림이 놓이는 무대입니다. */}
      <div className="relief-stage relative min-h-0">
        {/* 그림 뒤의 은은한 빛(장식)입니다. pointer-events-none으로 마우스를 가로막지 않게 합니다. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(closest-side,var(--glow)_0%,transparent_75%)]"
        />
        {/* 스크롤하면 해가 지나가듯 비스듬한 빛이 부조를 훑습니다(globals.css의 .relief-light). 사진에는 얹지 않습니다. */}
        {current.kind === 'relief' ? (
          <div aria-hidden="true" className="relief-light pointer-events-none absolute inset-0 z-10" />
        ) : null}
        {/* 부조면 SVG로, 사진이면 <img>로 그립니다. */}
        {current.kind === 'relief' ? (
          // 목록 카드의 부조에서 날아오는 화면 전환의 도착점입니다. 카드와 같은 이름이면 브라우저가 둘을 이어 움직입니다.
          // 전체 보기일 때만 짝이 맞으므로, 확대 시점에서는 이름을 주지 않습니다(React가 겹치지 않는 이름을 붙임).
          <ViewTransition
            name={current.focus === 'full' ? swordTransitionName(sword.slug) : undefined}
            share="sword-morph"
            default="none"
          >
            <SwordRelief
              art={sword.art}
              // 어느 부분을 확대할지입니다.
              focus={current.focus}
              // 색의 진하기와 입체감의 깊이입니다.
              pigment={0.86}
              depth={1.1}
              // 그림의 대체 텍스트입니다. 어느 시점인지도 덧붙입니다.
              label={`${reliefLabel} (${current.label})`}
              className="relief-turn relative mx-auto aspect-square h-full max-h-[calc(100dvh-12rem)] w-full max-w-full object-contain"
            />
          </ViewTransition>
        ) : (
          // 상품 사진의 첫 장은 목록 카드의 사진과 같은 이름을 붙여, 부조처럼 카드에서 이어져 들어오게 합니다.
          <ViewTransition
            name={photos && active === 0 ? swordTransitionName(sword.slug) : undefined}
            share="sword-morph"
            default="none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- Mock API가 브라우저에서 돌려주는 사진이라 next/image 최적화를 쓸 수 없습니다. */}
            <img
              // 사진에는 대체 텍스트를 붙입니다(상품 사진은 장면 이름, 어드민이 올린 사진은 어드민이 적은 글).
              src={current.url}
              alt={current.alt}
              className="relative mx-auto aspect-square h-full max-h-[calc(100dvh-12rem)] w-full max-w-full object-contain"
            />
          </ViewTransition>
        )}
      </div>

      {/* 넘기기 조작부: 이전 버튼, 썸네일들, 다음 버튼입니다. */}
      <div className="flex items-center justify-center gap-3 px-4">
        <button
          type="button"
          onClick={() => go(active - 1)}
          // 아이콘만 있는 버튼이라 aria-label로 이름을 붙입니다.
          aria-label={t('prev')}
          className="inline-flex size-11 items-center justify-center rounded-full border border-line text-ink hover:bg-wall-raised"
        >
          <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>
        <ul className="flex flex-wrap justify-center gap-2">
          {/* 그림마다 작은 썸네일 버튼을 그립니다. */}
          {items.map((item, n) => (
            // 사진은 주소가, 부조는 시점 이름이 고유하므로 key로 씁니다.
            <li key={item.kind === 'photo' ? item.url : item.focus}>
              <button
                type="button"
                onClick={() => setIndex(n)}
                // '1번째 그림: 전체'처럼 순번과 이름을 읽어 줍니다.
                aria-label={t('thumb', { n: n + 1, label: item.label })}
                // 지금 보고 있는 그림에 "현재" 표시를 합니다. 테두리 굵기로도 구분합니다.
                aria-current={n === active ? 'true' : undefined}
                className={cn(
                  'block size-14 overflow-hidden rounded-sm border bg-wall-raised/60',
                  n === active ? 'border-2 border-ink' : 'border-line hover:border-ink-muted',
                )}
              >
                {item.kind === 'relief' ? (
                  // 썸네일은 옆의 버튼 이름으로 충분하므로 그림 자체는 장식(대체 텍스트 없음)입니다.
                  <SwordRelief art={sword.art} focus={item.focus} pigment={0.8} className="size-full" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- 위와 같은 이유
                  <img
                    // 작은 판이 있으면 그것을 씁니다. 바탕이 투명한 상품 사진은 잘리지 않게 칸 안에 맞춥니다.
                    src={item.thumb ?? item.url}
                    alt=""
                    className={cn('size-full', item.thumb ? 'object-contain' : 'object-cover')}
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => go(active + 1)}
          aria-label={t('next')}
          className="inline-flex size-11 items-center justify-center rounded-full border border-line text-ink hover:bg-wall-raised"
        >
          <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>
      </div>
      {/* 넘길 때마다 위치를 알립니다. role="status"가 polite·atomic을 함께 뜻해 aria-live를 따로 쓰지 않습니다. */}
      <p role="status" className="text-center text-sm text-ink-muted tabular-nums">
        {t('position', { current: active + 1, total: items.length, label: current.label })}
      </p>
    </section>
  );
}
