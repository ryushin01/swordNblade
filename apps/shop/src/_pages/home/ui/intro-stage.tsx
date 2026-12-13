// 'use client': 캔버스(WebGL)와 버튼 동작이 있는 클라이언트 컴포넌트입니다.
'use client';

// useEffect: 그린 뒤 실행(무대 열기), useRef: 요소·무대 객체 참조, useState: 화면 상태.
import { useEffect, useRef, useState } from 'react';
// 번역을 읽는 훅입니다.
import { useTranslations } from 'next-intl';
// 조작 버튼에 쓰는 아이콘들입니다.
import { ArrowRight, Minus, Pause, Play, Plus, RotateCcw, RotateCw } from 'lucide-react';

// 3D를 보여 줄 수 없을 때 대신 보여 주는 칼날 표식입니다.
import { BladeEmblem } from '@/shared/ui';

// 무대 객체의 타입만 가져옵니다. 실제 3D 코드는 아래에서 동적 import로 나중에 받습니다.
import type { SwordScene } from '../lib/sword-scene';

// 로고 글자를 한 글자씩 나눈 배열입니다. 글자마다 시간차를 두고 나타나게 하는 데 씁니다.
const LETTERS = 'Sword & Blade'.split('');

// 무대의 단계입니다: 불러오는 중 → 무대 열림, 또는 지원하지 않음.
type Phase = 'loading' | 'stage' | 'unsupported';

// 둥근 조작 버튼의 공통 클래스입니다(44px).
const circleButton =
  'inline-flex size-11 items-center justify-center rounded-full border border-white/70 text-white transition-colors hover:bg-white hover:text-black';

/**
 * 첫 화면 인트로입니다. 열리자마자 3D 검이 바닥의 고리 위에 떠서 천천히 돌고, 아래에 흐릿하게 맺히는 글자 로고와 [쇼핑몰 입장하기]가 있습니다.
 * 끌어서 돌리고, 왼쪽 아래 버튼으로 확대·축소·회전, 오른쪽 아래 버튼으로 자동 회전을 멈춥니다.
 * 3D 코드와 모델은 화면이 뜬 뒤에 따로 받으므로 첫 HTML·JS를 무겁게 하지 않습니다. 모델은 교체 폴더의 modelUrl이 먼저, 없으면 model/sword-model.ts의 기본 모델입니다.
 * 3D를 불러오는 중이거나 보여 줄 수 없어도 [쇼핑몰 입장하기]는 늘 쓸 수 있습니다.
 * 무대가 머리글 아래에 깔려 있는 동안 data-overlay를 달아 머리글을 투명하게 합니다(globals.css).
 */
export function IntroStage({ onEnter, modelUrl }: { onEnter: () => void; modelUrl?: string }) {
  // 'Intro' 묶음의 번역입니다.
  const t = useTranslations('Intro');
  // 무대 전체(<section>)와 캔버스 요소를 가리킵니다.
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // 3D 무대 객체입니다. 화면에 보이는 값이 아니라서 state가 아닌 ref에 둡니다.
  const scene = useRef<SwordScene | null>(null);
  // 지금 단계입니다.
  const [phase, setPhase] = useState<Phase>('loading');
  // 모델을 받은 비율(%)입니다.
  const [progress, setProgress] = useState(0);
  // 확대 배율입니다(0.7~1.6).
  const [zoom, setZoom] = useState(1);
  // 자동 회전 중인지입니다.
  const [rotating, setRotating] = useState(true);
  // '끌어서 돌리기' 안내를 보여 줄지입니다.
  const [hintShown, setHintShown] = useState(true);

  // 무대 아래 끝이 머리글 아래로 지나가면 머리글을 원래(흰 바탕)대로 돌립니다.
  useEffect(() => {
    // effect 안에서 ref의 현재 요소를 변수에 담아 둡니다.
    const element = section.current;
    const header = document.getElementById('site-header');
    // 요소가 없으면 아무것도 하지 않습니다.
    if (!element) return;
    // 무대가 아직 머리글 뒤에 깔려 있는지 계산해 data-overlay 속성을 붙이거나 뗍니다. state를 쓰지 않아 스크롤마다 다시 그리지 않습니다.
    const update = () => {
      const covered = element.getBoundingClientRect().bottom > (header?.offsetHeight ?? 0);
      element.toggleAttribute('data-overlay', covered);
    };
    // 처음 한 번 맞추고, 스크롤·창 크기 변경 때마다 다시 맞춥니다.
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    // 정리 함수: 무대가 사라지면 듣기를 풉니다.
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
    // 빈 배열: 마운트할 때 한 번만 연결합니다.
  }, []);

  // 화면이 뜨면 3D 코드와 모델을 받아 무대를 엽니다.
  useEffect(() => {
    // 받는 도중에 컴포넌트가 사라졌는지 표시하는 깃발입니다(사라진 뒤에 state를 바꾸지 않으려고).
    let cancelled = false;
    // 동작 줄이기가 켜져 있는지 읽습니다.
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // effect 함수는 async일 수 없어서, 안에서 async 함수를 만들어 바로 부릅니다.
    void (async () => {
      try {
        // 무대 코드와 모델 코드를 동시에 받습니다(동적 import + Promise.all). 이 두 묶음은 첫 화면 번들에 들어가지 않습니다.
        const [{ createSwordScene }, { loadSwordModel }] = await Promise.all([
          import('../lib/sword-scene'),
          import('../model/sword-model'),
        ]);
        // 모델을 받으며 진행률을 화면에 반영합니다.
        // 교체 모델(modelUrl)이 있으면 그것부터 받습니다.
        const mesh = await loadSwordModel((ratio) => {
          if (!cancelled) setProgress(Math.round(ratio * 100));
        }, modelUrl);
        // 그 사이 사라졌거나 캔버스가 없으면 그만둡니다.
        if (cancelled || !canvas.current) return;
        // 캔버스에 무대를 엽니다. WebGL을 쓸 수 없으면 여기서 오류가 납니다.
        scene.current = createSwordScene(canvas.current, mesh, {
          reducedMotion,
          autoRotate: true,
          // 사용자가 처음 끌면 안내를 숨깁니다.
          onFirstDrag: () => setHintShown(false),
        });
        // 동작 줄이기가 켜져 있으면 자동 회전을 끈 상태로 시작합니다.
        setRotating(!reducedMotion);
        setPhase('stage');
      } catch (error) {
        // 무대를 열지 못하면(WebGL 없음 등) 경고만 남기고 대체 화면을 보여 줍니다.
        console.warn('3D 무대를 열지 못했습니다.', error);
        if (!cancelled) setPhase('unsupported');
      }
    })();
    // 정리 함수: 무대가 쓰던 GPU 자원을 돌려주고 참조를 비웁니다.
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [modelUrl]);

  // 확대 배율을 바꿉니다. 범위(0.7~1.6)를 벗어나지 않게 맞춘 뒤 화면 상태와 무대에 함께 반영합니다.
  const changeZoom = (next: number) => {
    const value = Math.max(0.7, Math.min(1.6, next));
    setZoom(value);
    scene.current?.setZoom(value);
  };

  // 자동 회전을 켜고 끕니다.
  const toggleRotation = () => {
    scene.current?.setAutoRotate(!rotating);
    setRotating(!rotating);
  };

  return (
    <section
      id="intro"
      ref={section}
      // 처음부터 data-overlay를 달아 서버 HTML에서도 머리글이 투명하게 보이게 합니다.
      data-overlay=""
      aria-labelledby="intro-title"
      // -mt-16: 머리글 높이만큼 위로 당겨 머리글 뒤에 깔리게 합니다. h-svh는 주소창을 뺀 화면 높이입니다.
      className="relative -mt-16 h-svh min-h-[34rem] overflow-hidden bg-[#050505] text-[#f0f0f0] sm:-mt-[5.375rem]"
    >
      {/* 3D가 그려지는 캔버스입니다. */}
      <canvas
        ref={canvas}
        // 무대가 열리면 그림(role="img")으로 알리고 이름을 붙입니다. 열리기 전에는 화면 낭독기에서 숨깁니다.
        role="img"
        aria-label={phase === 'stage' ? t('canvas') : undefined}
        aria-hidden={phase === 'stage' ? undefined : true}
        // touch-pan-y: 터치로 위아래 스크롤은 되고 좌우 끌기만 무대가 받습니다. 열리면 서서히 나타납니다.
        className={`absolute inset-0 size-full touch-pan-y transition-opacity duration-1000 ${
          phase === 'stage' ? 'cursor-grab opacity-100 active:cursor-grabbing' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* 불러오는 중: 글자와 진행률(%)을 보여 줍니다. */}
      {phase === 'loading' ? (
        <p
          role="status"
          className="absolute top-1/2 left-1/2 flex w-44 -translate-x-1/2 -translate-y-1/2 justify-between text-[0.6875rem]"
        >
          <span>{t('loading')}</span>
          <span className="tabular-nums">{progress}%</span>
        </p>
      ) : null}

      {/* 3D를 보여 줄 수 없을 때: 칼날 표식과 안내를 보여 줍니다. */}
      {phase === 'unsupported' ? (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-6 px-4 text-center">
          <BladeEmblem className="size-40 text-white/80 [--mark-groove:#050505]" />
          <p role="status" className="text-[0.8125rem] text-[#b5b5b5]">
            {t('unsupported')}
          </p>
        </div>
      ) : null}

      {/* 무대가 열렸을 때만 보이는 안내입니다. */}
      {phase === 'stage' ? (
        <>
          {/* 끌어서 돌리기 안내: 검 오른쪽 위로 가는 꺾인 선과 글자. 처음 끌면 사라집니다. 장식이라 화면 낭독기에는 숨깁니다(같은 일은 버튼으로 할 수 있음). */}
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

      {/* 아래쪽: 글자 로고와 조작 버튼들입니다. */}
      <div className="absolute inset-x-0 bottom-0 grid gap-5 px-4 pb-6 sm:px-5">
        <div className="grid justify-items-center gap-3 text-center">
          {/* 화면의 제목(h1)입니다. */}
          <h1 id="intro-title" lang="en" className="flex items-baseline gap-3">
            <span className="intro-title text-[2.5rem] leading-none font-medium tracking-[-0.01em] sm:text-[2.75rem]">
              {/* 글자마다 70ms씩 늦게 나타나게 합니다(globals.css의 .intro-title). 흩어진 글자는 화면 낭독기에서 숨기고, */}
              {LETTERS.map((letter, index) => (
                <span key={index} aria-hidden="true" style={{ animationDelay: `${index * 70}ms` }}>
                  {/* 공백은 줄바꿈되지 않는 공백( )으로 바꿔 폭이 사라지지 않게 합니다. */}
                  {letter === ' ' ? '\u00a0' : letter}
                </span>
              ))}
              {/* 대신 온전한 이름을 숨긴 글자로 한 번 읽어 줍니다. */}
              <span className="sr-only">Sword &amp; Blade</span>
            </span>
            <span className="text-[0.6875rem] text-[#b5b5b5]">{t('by')}</span>
          </h1>
          <p className="text-[0.6875rem] text-[#b5b5b5]">{t('caption')}</p>
        </div>
        {/* 세 칸: 왼쪽 확대·회전 버튼, 가운데 입장 버튼, 오른쪽 자동 회전 버튼. */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div>
            {phase === 'stage' ? (
              // 버튼 묶음에 이름을 붙입니다(role="group").
              <div role="group" aria-label={t('label')} className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => changeZoom(zoom - 0.15)}
                  // 더 줄일 수 없으면 비활성화합니다.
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
                  // 왼쪽·오른쪽으로 조금씩 돌립니다. 끌기를 못 하는 키보드 사용자도 돌려 볼 수 있습니다. 좁은 화면에서는 숨깁니다.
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
          {/* 입장 버튼입니다. 무대 상태와 상관없이 늘 누를 수 있습니다. */}
          <button
            type="button"
            onClick={onEnter}
            className="inline-flex min-h-11 items-center gap-3 rounded-full border border-white/70 px-6 text-[0.8125rem] font-medium uppercase transition-colors hover:bg-white hover:text-black sm:px-8 sm:text-base"
          >
            {t('enter')}
            <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.4} />
          </button>
          <div className="flex justify-end">
            {/* 자동 회전 멈춤/재생 버튼입니다. 움직이는 것은 사용자가 멈출 수 있어야 합니다(KWCAG). */}
            {phase === 'stage' ? (
              <button
                type="button"
                onClick={toggleRotation}
                className="inline-flex min-h-11 items-center gap-2 text-[0.6875rem] uppercase hover:opacity-80"
              >
                {/* 지금 상태에 맞는 아이콘과 글자를 보여 줍니다. 좁은 화면에서는 글자를 숨기되 화면 낭독기는 읽습니다. */}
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
