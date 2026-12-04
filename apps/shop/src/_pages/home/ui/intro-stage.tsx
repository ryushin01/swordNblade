'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, Minus, Pause, Play, Plus, RotateCcw, RotateCw } from 'lucide-react';

import { BladeEmblem } from '@/shared/ui';

import type { SwordScene } from '../lib/sword-scene';

const LETTERS = 'Sword & Blade'.split('');

type Phase = 'loading' | 'stage' | 'unsupported';

const circleButton =
  'inline-flex size-11 items-center justify-center rounded-full border border-white/70 text-white transition-colors hover:bg-white hover:text-black';

/**
 * 첫 화면 인트로. 열리자마자 3D 검이 바닥의 고리 위에 떠서 천천히 돌고, 아래에 흐릿하게 맺히는 글자 로고와 [쇼핑몰 입장하기]가 있습니다.
 * 끌어서 돌리고, 왼쪽 아래 버튼으로 확대·축소·회전, 오른쪽 아래 버튼으로 자동 회전을 멈춥니다.
 * 3D 코드와 모델은 화면이 뜬 뒤에 따로 받으므로 첫 HTML·JS를 무겁게 하지 않습니다. 모델은 model/sword-model.ts 한 곳에서 정합니다.
 * 3D를 불러오는 중이거나 보여 줄 수 없어도 [쇼핑몰 입장하기]는 늘 쓸 수 있습니다.
 * 무대가 머리글 아래에 깔려 있는 동안 data-overlay를 달아 머리글을 투명하게 합니다(globals.css).
 */
export function IntroStage({ onEnter }: { onEnter: () => void }) {
  const t = useTranslations('Intro');
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SwordScene | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [progress, setProgress] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotating, setRotating] = useState(true);
  const [hintShown, setHintShown] = useState(true);

  // 무대 아래 끝이 머리글 아래로 지나가면 머리글을 원래(흰 바탕)대로 돌립니다.
  useEffect(() => {
    const element = section.current;
    const header = document.getElementById('site-header');
    if (!element) return;
    const update = () => {
      const covered = element.getBoundingClientRect().bottom > (header?.offsetHeight ?? 0);
      element.toggleAttribute('data-overlay', covered);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  // 화면이 뜨면 3D 코드와 모델을 받아 무대를 엽니다.
  useEffect(() => {
    let cancelled = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    void (async () => {
      try {
        const [{ createSwordScene }, { loadSwordModel }] = await Promise.all([
          import('../lib/sword-scene'),
          import('../model/sword-model'),
        ]);
        const mesh = await loadSwordModel((ratio) => {
          if (!cancelled) setProgress(Math.round(ratio * 100));
        });
        if (cancelled || !canvas.current) return;
        scene.current = createSwordScene(canvas.current, mesh, {
          reducedMotion,
          autoRotate: true,
          onFirstDrag: () => setHintShown(false),
        });
        setRotating(!reducedMotion);
        setPhase('stage');
      } catch (error) {
        console.warn('3D 무대를 열지 못했습니다.', error);
        if (!cancelled) setPhase('unsupported');
      }
    })();
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  const changeZoom = (next: number) => {
    const value = Math.max(0.7, Math.min(1.6, next));
    setZoom(value);
    scene.current?.setZoom(value);
  };

  const toggleRotation = () => {
    scene.current?.setAutoRotate(!rotating);
    setRotating(!rotating);
  };

  return (
    <section
      id="intro"
      ref={section}
      data-overlay=""
      aria-labelledby="intro-title"
      className="relative -mt-16 h-svh min-h-[34rem] overflow-hidden bg-[#050505] text-[#f0f0f0] sm:-mt-[5.375rem]"
    >
      <canvas
        ref={canvas}
        role="img"
        aria-label={phase === 'stage' ? t('canvas') : undefined}
        aria-hidden={phase === 'stage' ? undefined : true}
        className={`absolute inset-0 size-full touch-pan-y transition-opacity duration-1000 ${
          phase === 'stage' ? 'cursor-grab opacity-100 active:cursor-grabbing' : 'pointer-events-none opacity-0'
        }`}
      />

      {phase === 'loading' ? (
        <p
          role="status"
          className="absolute top-1/2 left-1/2 flex w-44 -translate-x-1/2 -translate-y-1/2 justify-between text-[0.6875rem]"
        >
          <span>{t('loading')}</span>
          <span className="tabular-nums">{progress}%</span>
        </p>
      ) : null}

      {phase === 'unsupported' ? (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-6 px-4 text-center">
          <BladeEmblem className="size-40 text-white/80 [--mark-groove:#050505]" />
          <p role="status" className="text-[0.8125rem] text-[#b5b5b5]">
            {t('unsupported')}
          </p>
        </div>
      ) : null}

      {phase === 'stage' ? (
        <>
          {/* 끌어서 돌리기 안내: 검 오른쪽 위로 가는 꺾인 선과 글자. 처음 끌면 사라집니다. */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-[30%] left-1/2 flex items-start transition-opacity duration-700 max-sm:hidden ${
              hintShown ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <svg width="120" height="64" viewBox="0 0 120 64" className="mt-1.5 -ml-4 overflow-visible">
              <path d="M0 64 L48 1 L116 1" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
            <span className="ml-2 text-xs">{t('drag')}</span>
          </div>
        </>
      ) : null}

      <div className="absolute inset-x-0 bottom-0 grid gap-5 px-4 pb-6 sm:px-5">
        <div className="grid justify-items-center gap-3 text-center">
          <h1 id="intro-title" lang="en" className="flex items-baseline gap-3">
            <span className="intro-title text-[2.5rem] leading-none font-medium tracking-[-0.01em] sm:text-[2.75rem]">
              {LETTERS.map((letter, index) => (
                <span key={index} aria-hidden="true" style={{ animationDelay: `${index * 70}ms` }}>
                  {letter === ' ' ? '\u00a0' : letter}
                </span>
              ))}
              <span className="sr-only">Sword &amp; Blade</span>
            </span>
            <span className="text-[0.6875rem] text-[#b5b5b5]">{t('by')}</span>
          </h1>
          <p className="text-[0.6875rem] text-[#b5b5b5]">{t('caption')}</p>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div>
            {phase === 'stage' ? (
              <div role="group" aria-label={t('label')} className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => changeZoom(zoom - 0.15)}
                  disabled={zoom <= 0.7}
                  aria-label={t('zoomOut')}
                  className={`${circleButton} disabled:opacity-40`}
                >
                  <Minus aria-hidden="true" className="size-3.5" strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={() => changeZoom(zoom + 0.15)}
                  disabled={zoom >= 1.6}
                  aria-label={t('zoomIn')}
                  className={`${circleButton} disabled:opacity-40`}
                >
                  <Plus aria-hidden="true" className="size-3.5" strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={() => scene.current?.rotateBy(-0.6)}
                  aria-label={t('rotateLeft')}
                  className={`${circleButton} max-sm:hidden`}
                >
                  <RotateCcw aria-hidden="true" className="size-3.5" strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={() => scene.current?.rotateBy(0.6)}
                  aria-label={t('rotateRight')}
                  className={`${circleButton} max-sm:hidden`}
                >
                  <RotateCw aria-hidden="true" className="size-3.5" strokeWidth={1.6} />
                </button>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onEnter}
            className="inline-flex min-h-11 items-center gap-3 rounded-full border border-white/70 px-6 text-[0.8125rem] font-medium uppercase transition-colors hover:bg-white hover:text-black sm:px-8 sm:text-base"
          >
            {t('enter')}
            <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.4} />
          </button>
          <div className="flex justify-end">
            {phase === 'stage' ? (
              <button
                type="button"
                onClick={toggleRotation}
                className="inline-flex min-h-11 items-center gap-2 text-[0.6875rem] uppercase hover:opacity-80"
              >
                {rotating ? (
                  <Pause aria-hidden="true" className="size-3" strokeWidth={1.6} />
                ) : (
                  <Play aria-hidden="true" className="size-3" strokeWidth={1.6} />
                )}
                <span className="max-sm:sr-only">{rotating ? t('pause') : t('play')}</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
