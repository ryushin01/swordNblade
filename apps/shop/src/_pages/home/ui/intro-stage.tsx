'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, Minus, Pause, Play, Plus, RotateCcw, RotateCw } from 'lucide-react';

import { BladeEmblem } from '@/shared/ui';

import type { SwordScene } from '../lib/sword-scene';

/** 이 탭에서 한 번 입장했으면 다시 올 때 입구를 건너뜁니다. */
const ENTERED_KEY = 'snb-intro-entered';
const LETTERS = 'Sword & Blade'.split('');

type Phase = 'gate' | 'loading' | 'stage' | 'unsupported';

const noSubscribe = () => () => {};
function readEntered() {
  try {
    return window.sessionStorage.getItem(ENTERED_KEY) === '1';
  } catch {
    // 저장소를 쓸 수 없으면 늘 입구부터 보여 줍니다.
    return false;
  }
}

const circleButton =
  'inline-flex size-11 items-center justify-center rounded-full border border-white/70 text-white transition-colors hover:bg-white hover:text-black';

/**
 * 첫 화면 무대. 검은 입구(흐릿하게 맺히는 글자 로고와 [입장하기])를 지나면 3D 검이 바닥의 고리 위에 떠서 천천히 돕니다.
 * 끌어서 돌리고, 왼쪽 아래 버튼으로 확대·축소·회전, 오른쪽 아래 버튼으로 자동 회전을 멈춥니다.
 * 3D 코드는 [입장하기]를 누른 뒤에 받으므로 첫 화면을 무겁게 하지 않습니다. 모델은 model/sword-model.ts 한 곳에서 정합니다.
 * 무대가 머리글 아래에 깔려 있는 동안 data-overlay를 달아 머리글을 투명하게 합니다(globals.css).
 */
export function IntroStage() {
  const t = useTranslations('Intro');
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const firstControl = useRef<HTMLButtonElement>(null);
  const scene = useRef<SwordScene | null>(null);
  const [chosen, setPhase] = useState<Phase>('gate');
  // 이 탭에서 이미 입장했으면 입구를 건너뜁니다(서버 HTML은 늘 입구).
  const entered = useSyncExternalStore(noSubscribe, readEntered, () => false);
  const phase: Phase = chosen === 'gate' && entered ? 'loading' : chosen;
  const [progress, setProgress] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotating, setRotating] = useState(true);
  const [hintShown, setHintShown] = useState(true);
  const focusAfterEnter = useRef(false);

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

  // 입장하면 3D 코드와 모델을 받아 무대를 엽니다.
  useEffect(() => {
    if (phase !== 'loading') return;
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
    };
  }, [phase]);

  useEffect(() => {
    if (phase === 'stage' && focusAfterEnter.current) firstControl.current?.focus();
  }, [phase]);

  useEffect(() => () => scene.current?.dispose(), []);

  const enter = () => {
    try {
      window.sessionStorage.setItem(ENTERED_KEY, '1');
    } catch {
      // 기억하지 못해도 입장은 됩니다.
    }
    focusAfterEnter.current = true;
    setPhase('loading');
  };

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
      <h2 id="intro-title" className="sr-only">
        {t('label')}
      </h2>
      <canvas
        ref={canvas}
        role="img"
        aria-label={phase === 'stage' ? t('canvas') : undefined}
        aria-hidden={phase === 'stage' ? undefined : true}
        className={`absolute inset-0 size-full touch-pan-y transition-opacity duration-1000 ${
          phase === 'stage' ? 'cursor-grab opacity-100 active:cursor-grabbing' : 'pointer-events-none opacity-0'
        }`}
      />

      {phase === 'gate' ? (
        <div className="absolute inset-x-0 bottom-[10%] grid justify-items-center gap-10 px-4 text-center">
          <p lang="en" className="flex items-baseline gap-3">
            <span className="intro-title text-[2.5rem] leading-none font-medium tracking-[-0.01em] sm:text-[2.75rem]">
              {LETTERS.map((letter, index) => (
                <span key={index} aria-hidden="true" style={{ animationDelay: `${index * 70}ms` }}>
                  {letter === ' ' ? ' ' : letter}
                </span>
              ))}
              <span className="sr-only">Sword &amp; Blade</span>
            </span>
            <span className="text-[0.6875rem] text-[#b5b5b5]">{t('by')}</span>
          </p>
          <p className="flex items-center gap-3 text-[0.8125rem]">
            <button
              type="button"
              onClick={enter}
              className="inline-flex min-h-11 items-center underline decoration-1 underline-offset-[6px] hover:opacity-80"
            >
              {t('enter')}
            </button>
            <span aria-hidden="true" className="text-[#8a8a8a]">
              /
            </span>
            <a href="#collection" className="inline-flex min-h-11 items-center text-[#b5b5b5] hover:text-white">
              {t('skip')}
            </a>
          </p>
        </div>
      ) : null}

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

          <div className="absolute inset-x-0 bottom-0 grid gap-5 px-4 pb-6 sm:px-5">
            <p className="text-center text-[0.6875rem] text-[#b5b5b5]">{t('caption')}</p>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div role="group" aria-label={t('label')} className="flex gap-1.5">
                <button
                  ref={firstControl}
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
              <a
                href="#collection"
                className="inline-flex min-h-11 items-center gap-3 text-[0.8125rem] font-medium uppercase hover:opacity-80 sm:text-base"
              >
                {t('cta')}
                <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.4} />
              </a>
              <div className="flex justify-end">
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
              </div>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
