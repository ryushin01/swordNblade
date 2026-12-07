// 이 파일은 도검 한 점을 "석고 부조"(돋을새김)처럼 보이는 SVG로 그립니다. 이미지 파일은 하나도 쓰지 않습니다.
// 원리: ① 부품을 회색 농담으로 그려 "높이 지도"를 만들고(밝을수록 높음) ② SVG 필터가 그 높이에 빛을 비춰 입체로 만들고
// ③ 그 위에 같은 모양을 색으로 한 번 더 그려 곱하기(multiply)로 겹쳐 채색합니다. 그래서 모든 부품은 두 번(높이·채색) 그려집니다.
//
// ReactNode: 화면에 그릴 수 있는 모든 것의 타입, useId: 겹치지 않는 id를 만드는 훅입니다.
import { type ReactNode, useId } from 'react';

// 좌표를 계산하는 함수들입니다. 이 파일은 "어떻게 칠할지"만 맡고, "어디에 그릴지"는 geometry.ts가 맡습니다.
import {
  bladeCenterX,
  bladeLine,
  bladeOutline,
  bladePoint,
  bladeStrip,
  bladeTipStart,
  bladeWidthAt,
  branchOutlines,
  focusViewBox,
  hamonPath,
  type HiltLayout,
  hiltLayout,
  hookTipPath,
  keyBitOutline,
  type Point,
  pointsToPath,
  type ReliefFocus,
  ROTATION_DEG,
  sickleHookPath,
  sleevePoints,
  squareViewBox,
  twinBladeOutline,
} from './geometry';

// 도검 그림 설정의 타입입니다.
import type { SwordArt } from '@snb/domain';

// 한 부품을 그리는 두 가지 층입니다. height는 높이 지도(회색), pigment는 채색입니다.
type Layer = 'height' | 'pigment';

/** 높이 지도용 회색 값. 밝을수록 높게 솟아 보입니다. */
const H = {
  low: '#6a6a6a',
  base: '#9a9a9a',
  mid: '#b4b4b4',
  raised: '#cdcdcd',
  top: '#e8e8e8',
};

// 기본 강철 색과 금색입니다.
const STEEL = '#bfc5ca';
const GOLD = '#b48a3c';

/** 칼날 재질별 채색과 진하기 */
// Record<재질, [색, 진하기]>: 모든 재질에 값이 있는지 TypeScript가 확인합니다. NonNullable은 undefined를 뺀 타입입니다.
const BLADE_PIGMENT: Record<NonNullable<SwordArt['blade']['material']>, [string, number]> = {
  steel: [STEEL, 0.55],
  bronze: ['#b5884a', 0.8],
  wood: ['#8b5a2b', 0.85],
  bamboo: ['#d9c486', 0.85],
  foam: ['#3b6fb6', 0.85],
  crystal: ['#8fb8cc', 0.62],
  // 전설 금속: 바탕 빛깔. 표면 무늬는 MetalSurface가 금속마다 따로 새깁니다.
  mithril: ['#a9c5de', 0.62],
  orichalcum: ['#c46a36', 0.84],
  adamantite: ['#26323f', 0.9],
  damascus: ['#949ba2', 0.62],
  meteoric: ['#6b655d', 0.82],
  hihiirokane: ['#b5301e', 0.82],
  uru: ['#4a5570', 0.86],
};

/** 전설 금속 재질 */
type LegendaryMetal = 'mithril' | 'orichalcum' | 'adamantite' | 'damascus' | 'meteoric' | 'hihiirokane' | 'uru';
// `satisfies`로 목록의 값이 모두 LegendaryMetal인지 검사합니다(오타 방지).
const LEGENDARY_METALS: readonly string[] = [
  'mithril',
  'orichalcum',
  'adamantite',
  'damascus',
  'meteoric',
  'hihiirokane',
  'uru',
] satisfies readonly LegendaryMetal[];
// 타입 가드입니다. true면 TypeScript가 material을 LegendaryMetal로 봅니다.
const isLegendaryMetal = (material: string | undefined): material is LegendaryMetal =>
  material !== undefined && LEGENDARY_METALS.includes(material);

/**
 * 강철 칼날에 색을 따로 정했을 때의 진하기. 기본 강철(0.55)처럼 옅게 얹으면 회색 강철이 절반 넘게 비쳐
 * 검은 칼날·붉은 칼날이 옅은 회색·분홍으로 보이므로, 정한 색이 드러나게 진하게 얹습니다. 명암은 높이 층이 그대로 줍니다.
 */
const CUSTOM_STEEL_OPACITY = 0.9;

/** polyline의 points 값 */
const toPoints = (points: Point[]): string => points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

// 도검 부조 컴포넌트가 받는 속성입니다.
export interface SwordReliefProps {
  art: SwordArt;
  /** 있으면 role="img"와 함께 이름을 붙이고, 없으면 장식 이미지로 숨깁니다. */
  label?: string;
  /** fit: 꽉 차게, catalog: 모든 칼을 같은 축척으로 */
  frame?: 'fit' | 'catalog';
  /** 채색 진하기(0~1) */
  pigment?: number;
  /** 부조 깊이 배율 */
  depth?: number;
  /** 상세 갤러리 확대 보기: 전체, 손잡이, 칼끝 */
  focus?: ReliefFocus;
  className?: string;
  /**
   * 화면 전환(SSGOI hero)의 짝 표시. 목록의 그림(exit)과 상세의 그림(enter)에 같은 key를 달면
   * 화면을 옮길 때 그림이 그 자리로 날아갑니다.
   */
  transition?: { side: 'exit' | 'enter'; key: string };
}

/**
 * 도검 부조를 그리는 컴포넌트입니다. 훅은 useId뿐이고 상태가 없어 서버에서도 그대로 그려집니다.
 */
export function SwordRelief({
  art,
  label,
  frame = 'fit',
  pigment = 0.8,
  depth = 1,
  focus = 'full',
  className,
  transition,
}: SwordReliefProps) {
  // 필터·그라디언트·clipPath의 id가 다른 도검 그림과 겹치지 않게 그림마다 고유한 머리말을 붙입니다.
  const rawId = useId();
  const id = (name: string) => `snb${rawId.replace(/[^a-zA-Z0-9]/g, '')}-${name}`;
  // 손잡이 쪽 부품의 배치를 계산합니다.
  const layout = hiltLayout(art);
  // 전체 보기면 칼 전체가 들어가는 영역을, 확대 보기면 그 구도의 영역을 씁니다.
  const viewBox = focus === 'full' ? squareViewBox(art, frame) : focusViewBox(art, focus);
  // viewBox 글자("x y 너비 높이")의 세 번째 값이 한 변의 길이입니다.
  const side = Number(viewBox.split(' ')[2]);
  // viewBox가 클수록 1mm가 작게 그려지므로 흐림 반경을 맞춰 줍니다.
  const blur = (side / 260) * depth;

  return (
    <svg
      viewBox={viewBox}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      // 화면 전환의 짝 표시입니다. `[계산한 이름]: 값` 문법으로 data-hero-exit-key 또는 data-hero-enter-key 속성을 답니다.
      {...(transition ? { [`data-hero-${transition.side}-key`]: transition.key } : {})}
      // 접근성: 이름이 있으면 그림으로 읽히게 하고, 없으면 스크린 리더가 건너뛰게 숨깁니다.
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true, focusable: false })}
    >
      <defs>
        {/* 부조 필터입니다. 필터는 "그려진 그림을 받아 가공하는 공정"이고, 아래 단계가 차례로 이어집니다(result 이름으로 다음 단계에 넘김). */}
        <filter id={id('relief')} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          {/* 1) 회색의 밝기를 투명도로 바꿔 "높이 지도"를 만듭니다. */}
          <feColorMatrix in="SourceGraphic" type="luminanceToAlpha" result="height" />
          {/* 2) 살짝 흐려 모서리를 둥글립니다(깎은 돌의 부드러운 모서리). */}
          <feGaussianBlur in="height" stdDeviation={blur} result="soft" />
          {/* 3) 높이 지도에 왼쪽 위에서 빛을 비춥니다(난반사: 면의 기울기에 따른 밝기). */}
          <feDiffuseLighting
            in="soft"
            surfaceScale={11 * depth}
            diffuseConstant={1.32}
            lightingColor="#efeee9"
            result="diffuse"
          >
            <feDistantLight azimuth={225} elevation={42} />
          </feDiffuseLighting>
          {/* 4) 반짝이는 하이라이트(정반사)를 구합니다. */}
          <feSpecularLighting
            in="soft"
            surfaceScale={11 * depth}
            specularConstant={0.5}
            specularExponent={22}
            lightingColor="#ffffff"
            result="specular"
          >
            <feDistantLight azimuth={225} elevation={40} />
          </feSpecularLighting>
          {/* 5) 두 빛을 더합니다(arithmetic에서 k2·k3이 1이면 단순 덧셈). */}
          <feComposite in="specular" in2="diffuse" operator="arithmetic" k1={0} k2={1} k3={1} k4={0} result="lit" />
          {/* 6) 도검 모양 안쪽만 남깁니다. */}
          <feComposite in="lit" in2="SourceAlpha" operator="in" result="carved" />
          {/* 7) 도검 모양을 흐리고 오른쪽 아래로 밀어 그림자를 만듭니다. */}
          <feGaussianBlur in="SourceAlpha" stdDeviation={blur * 2.6} result="shadowBlur" />
          <feOffset in="shadowBlur" dx={blur * 1.6} dy={blur * 2.4} result="shadowOffset" />
          <feFlood floodColor="#4c4a43" floodOpacity={0.32} />
          <feComposite in2="shadowOffset" operator="in" result="shadow" />
          {/* 8) 그림자 위에 부조를 얹습니다. */}
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="carved" />
          </feMerge>
        </filter>
        {/* 양날 칼날의 높이: 가운데가 높고 양쪽 날이 낮습니다(가로 방향 그라디언트). */}
        <linearGradient id={id('blade-double')} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={H.low} />
          <stop offset="0.5" stopColor={H.raised} />
          <stop offset="1" stopColor={H.low} />
        </linearGradient>
        {/* 외날 칼날의 높이: 등 쪽이 높고 날 쪽으로 낮아집니다. */}
        <linearGradient id={id('blade-single')} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={H.mid} />
          <stop offset="0.32" stopColor={H.raised} />
          <stop offset="1" stopColor={H.low} />
        </linearGradient>
        {/* 손잡이 감개 무늬가 손잡이 밖으로 나가지 않게 자르는 틀입니다. */}
        <clipPath id={id('grip')}>
          <path d={gripPath(layout)} />
        </clipPath>
        {/* 칼날 표면 장식(능선·홈·하몬·새김·이음선 등)이 칼날 밖으로 나가지 않게 자릅니다. */}
        <clipPath id={id('blade')}>
          <path d={pointsToPath(bladeOutline(art))} />
        </clipPath>
      </defs>

      {/* 높이 층: 회색으로 그린 뒤 부조 필터를 통과시킵니다. */}
      <g filter={`url(#${id('relief')})`}>
        <g transform={`rotate(${ROTATION_DEG})`}>{renderParts(art, layout, 'height', id)}</g>
      </g>
      {/* 채색 층: 같은 부품을 색으로 그려 곱하기로 겹칩니다. opacity가 채색의 진하기입니다. */}
      <g style={{ mixBlendMode: 'multiply' }} opacity={pigment}>
        <g transform={`rotate(${ROTATION_DEG})`}>{renderParts(art, layout, 'pigment', id)}</g>
      </g>
    </svg>
  );
}

/**
 * 손잡이의 외곽선입니다. 가운데가 살짝 불룩한 통 모양이고, Q는 "2차 베지어 곡선" 명령입니다.
 */
function gripPath(layout: HiltLayout): string {
  const { gripStart: y0, gripEnd: y1, gripWidth: w } = layout;
  const half = w / 2;
  const mid = (y0 + y1) / 2;
  return [
    `M${-half} ${y0}`,
    `Q${-half - 3} ${mid} ${-half} ${y1}`,
    `L${half} ${y1}`,
    `Q${half + 3} ${mid} ${half} ${y0}`,
    'Z',
  ].join(' ');
}

/**
 * 도검의 모든 부품을 한 층(높이 또는 채색)으로 그립니다. 뒤에 그린 것이 위에 놓이므로 순서가 곧 겹치는 순서입니다.
 */
function renderParts(art: SwordArt, layout: HiltLayout, layer: Layer, id: (name: string) => string): ReactNode {
  const isHeight = layer === 'height';
  const material = art.blade.material ?? 'steel';
  const [pigmentColor, pigmentOpacity] = BLADE_PIGMENT[material];
  // 나무·대나무·스펀지는 능선이 없는 납작한 면으로 칠합니다.
  const flat = material === 'wood' || material === 'bamboo' || material === 'foam';
  // 높이 층이면 회색(또는 그라디언트)을, 채색 층이면 정한 색이나 재질의 색을 씁니다.
  const bladeFill = isHeight
    ? flat
      ? H.mid
      : `url(#${id(art.blade.edge === 'single' ? 'blade-single' : 'blade-double')})`
    : (art.blade.color ?? pigmentColor);
  const bladeOpacity = isHeight ? 1 : material === 'steel' && art.blade.color ? CUSTOM_STEEL_OPACITY : pigmentOpacity;

  return (
    <>
      {/* 조건부 렌더링: 설정에 그 부품이 있을 때만 그립니다. null은 "아무것도 그리지 않음"입니다. */}
      {art.blade.twin ? <TwinBlade art={art} fill={bladeFill} opacity={bladeOpacity} /> : null}
      <Blade art={art} fill={bladeFill} opacity={bladeOpacity} layer={layer} clipId={id('blade')} />
      {art.blade.keyBit ? <KeyBit art={art} fill={bladeFill} opacity={bladeOpacity} /> : null}
      {art.blade.branches ? <Branches art={art} fill={bladeFill} opacity={bladeOpacity} /> : null}
      {art.collar ? <Collar art={art} layout={layout} layer={layer} /> : null}
      <Guard art={art} layout={layout} layer={layer} />
      <Grip art={art} layout={layout} layer={layer} clipId={id('grip')} />
      <Pommel art={art} layout={layout} layer={layer} />
      {art.tassel ? <Tassel color={art.tassel} layout={layout} layer={layer} /> : null}
    </>
  );
}

/**
 * 칼날과 그 위의 장식을 그립니다.
 */
function Blade({
  art,
  fill,
  opacity,
  layer,
  clipId,
}: {
  art: SwordArt;
  fill: string;
  opacity: number;
  layer: Layer;
  clipId: string;
}) {
  const isHeight = layer === 'height';
  const { blade } = art;
  // 칼날 외곽선을 path 글자로 바꿉니다.
  const outline = pointsToPath(bladeOutline(art));

  return (
    <g>
      {/* 칼날 본체입니다. */}
      <path d={outline} fill={fill} fillOpacity={opacity} />
      {/* 칼끝이 낫·갈고리 모양이면 그 부분을 더 그립니다. */}
      {blade.tip === 'sickle' ? (
        <path d={sickleHookPath(art)} fill={isHeight ? H.mid : fill} fillOpacity={opacity} />
      ) : null}
      {blade.tip === 'hook' ? (
        <path
          d={hookTipPath(art)}
          fill="none"
          stroke={isHeight ? H.mid : STEEL}
          strokeOpacity={isHeight ? 1 : 0.7}
          strokeWidth={blade.width * 0.55}
          strokeLinecap="round"
        />
      ) : null}
      {blade.material === 'bamboo' ? <BambooSlats art={art} layer={layer} /> : null}
      {blade.teeth ? <ObsidianTeeth art={art} layer={layer} /> : null}

      {/* 여기부터는 칼날 표면의 장식입니다. clipPath로 칼날 안쪽에만 보이게 합니다. */}
      <g clipPath={`url(#${clipId})`}>
        {/* 홈(fuller): 무게를 줄이려고 판 긴 홈입니다. 높이 층에서는 낮게(어둡게) 칠합니다. */}
        {blade.fuller ? (
          <path
            d={pointsToPath(
              blade.edge === 'single'
                ? bladeStrip(art, 0.02, 0.72, 0.24, 0.16)
                : bladeStrip(art, 0.02, 0.74, 0.5, 0.26),
            )}
            fill={isHeight ? H.low : '#a3abb1'}
            fillOpacity={isHeight ? 1 : 0.7}
          />
        ) : null}

        {/* 능선(ridge): 칼날 가운데의 솟은 선입니다. 홈이 있으면 그리지 않습니다. */}
        {blade.ridge && !blade.fuller ? (
          <path
            d={pointsToPath(bladeStrip(art, 0.0, 0.985, 0.5, 0.05))}
            fill={isHeight ? H.top : '#d7dbde'}
            fillOpacity={isHeight ? 1 : 0.6}
          />
        ) : null}

        {/* 하몬: 일본도 날을 따라가는 물결 무늬입니다. */}
        {blade.hamon ? (
          <path
            d={hamonPath(art)}
            fill="none"
            stroke={isHeight ? H.base : '#8f989f'}
            strokeWidth={blade.width * 0.06}
            strokeLinecap="round"
            opacity={isHeight ? 0.9 : 0.75}
          />
        ) : null}

        {/* 재질·설정에 따른 표면 장식들입니다. 장식마다 아래에 작은 컴포넌트로 나눠 두었습니다. */}
        {blade.material === 'crystal' ? <CrystalFacets art={art} layer={layer} /> : null}
        {isLegendaryMetal(blade.material) ? <MetalSurface art={art} metal={blade.material} layer={layer} /> : null}
        {blade.segments ? <Segments art={art} layer={layer} /> : null}
        {blade.links ? <Links art={art} layer={layer} /> : null}
        {blade.holes ? <Holes art={art} layer={layer} /> : null}
        {blade.edgeBand ? <EdgeBand art={art} layer={layer} /> : null}
        {blade.notches ? <Notches art={art} layer={layer} /> : null}

        {blade.inscription === 'stars' ? <Stars art={art} layer={layer} /> : null}
        {blade.inscription === 'runes' ? <Runes art={art} layer={layer} /> : null}
        {blade.inscription === 'inlay' ? <Inlay art={art} layer={layer} /> : null}
      </g>
      {/* 총열은 칼등 밖으로 조금 나오므로 자르지 않습니다. */}
      {blade.barrel ? <Barrel art={art} layer={layer} /> : null}
      {blade.sleeve ? <Sleeve art={art} layer={layer} /> : null}
      {blade.medallion ? <Medallion art={art} layer={layer} /> : null}
    </g>
  );
}

/**
 * 합체 대검: 길이 방향으로 맞물린 칼날 판 사이의 이음선과 판마다 볼트 두 개.
 * 가운데 판이 칼끝까지 가고, 바깥 판은 그 앞에서 비스듬히 끝나 저마다 칼끝을 이룹니다(날 쪽 판이 조금 더 깁니다).
 */
function Segments({ art, layer }: { art: SwordArt; layer: Layer }) {
  const isHeight = layer === 'height';
  const plates = Math.min(4, Math.max(2, Math.round(art.blade.segments ?? 2)));
  const end = bladeTipStart(art);
  const w = art.blade.width;
  const seams = Array.from({ length: plates - 1 }, (_, index) => {
    const ratio = (index + 1) / plates;
    const towardSpine = ratio <= 0.5;
    const stop = end * (towardSpine ? 0.7 + 0.2 * ratio : 0.78 + 0.2 * (1 - ratio));
    const corner = bladePoint(art, Math.min(end, stop + end * 0.1), towardSpine ? 0 : 1);
    return [...bladeLine(art, 0.012, stop, ratio), corner];
  });
  const bolts = Array.from({ length: plates }, (_, index) => (index + 0.5) / plates).flatMap((ratio) =>
    [0.04, 0.1].map((t) => bladePoint(art, t, ratio)),
  );
  return (
    <g>
      {seams.map((points, index) => (
        <polyline
          key={index}
          points={toPoints(points)}
          fill="none"
          stroke={isHeight ? H.low : '#00000040'}
          strokeWidth={w * (isHeight ? 0.035 : 0.02)}
          strokeLinejoin="round"
        />
      ))}
      {bolts.map((p, index) => (
        <g key={index}>
          <circle cx={p.x} cy={p.y} r={w * 0.055} fill={isHeight ? H.low : '#00000055'} />
          <circle cx={p.x} cy={p.y} r={w * 0.035} fill={isHeight ? H.top : '#8a9096'} />
        </g>
      ))}
    </g>
  );
}

/** 사복검: 칼날 마디를 잇는 이음매마다 칼끝 쪽으로 솟은 V자 이음선과 가운데 핀 */
function Links({ art, layer }: { art: SwordArt; layer: Layer }) {
  const isHeight = layer === 'height';
  const count = Math.min(16, Math.max(2, Math.round(art.blade.links ?? 2)));
  const end = bladeTipStart(art) * 0.97;
  const { length, width } = art.blade;
  const joints = Array.from({ length: count }, (_, index) => {
    const t = (end * (index + 1)) / (count + 1);
    const rise = (bladeWidthAt(art, t) * 0.35) / length;
    return {
      line: [bladePoint(art, t, 0), bladePoint(art, t + rise, 0.5), bladePoint(art, t, 1)],
      pin: bladePoint(art, t + rise * 0.35, 0.5),
    };
  });
  return (
    <g>
      {joints.map(({ line, pin }, index) => (
        <g key={index}>
          <polyline
            points={toPoints(line)}
            fill="none"
            stroke={isHeight ? H.low : '#00000059'}
            strokeWidth={width * (isHeight ? 0.06 : 0.035)}
            strokeLinejoin="round"
          />
          <circle cx={pin.x} cy={pin.y} r={width * 0.06} fill={isHeight ? H.top : '#7d838a'} />
        </g>
      ))}
    </g>
  );
}

/** 권총 검: 칼등을 따라 붙인 둥근 총열과 그 끝의 총구(칼날의 6할까지) */
function Barrel({ art, layer }: { art: SwordArt; layer: Layer }) {
  const barrel = art.blade.barrel;
  if (!barrel) return null;
  const isHeight = layer === 'height';
  const to = Math.min(0.6, barrel.length / art.blade.length);
  // 칼등에서 조금 밖으로 나와 칼날 너비의 4할쯤을 덮습니다.
  const tube = [...bladeLine(art, 0, to, -0.04, 16), ...bladeLine(art, 0, to, 0.38, 16).reverse()];
  const muzzle = bladePoint(art, to, 0.17);
  const width = art.blade.width;
  return (
    <g>
      <path d={pointsToPath(tube)} fill={isHeight ? H.raised : barrel.color} />
      <polyline
        points={toPoints(bladeLine(art, 0.01, to - 0.01, 0.17, 16))}
        fill="none"
        stroke={isHeight ? H.top : '#00000033'}
        strokeWidth={width * 0.06}
        strokeLinecap="round"
      />
      <circle cx={muzzle.x} cy={muzzle.y} r={width * 0.13} fill={isHeight ? H.low : '#000000aa'} />
    </g>
  );
}

/** 칼날 밑동 가운데에 길이 방향으로 뚫은 둥근 구멍(버스터 소드). 깃(collar)이 있으면 그 바로 위부터 */
function Holes({ art, layer }: { art: SwordArt; layer: Layer }) {
  const isHeight = layer === 'height';
  const count = Math.min(4, Math.max(1, Math.round(art.blade.holes ?? 1)));
  const { length, width } = art.blade;
  const r = width * 0.075;
  const start = (hiltLayout(art).collarHeight + r * 1.8) / length;
  const step = (r * 2.8) / length;
  return (
    <g>
      {Array.from({ length: count }, (_, index) => {
        const p = bladePoint(art, start + index * step, 0.5);
        return (
          <g key={index}>
            <circle cx={p.x} cy={p.y} r={r} fill={isHeight ? H.low : '#00000055'} />
            <circle cx={p.x} cy={p.y} r={r * 0.72} fill={isHeight ? '#4a4a4a' : '#00000044'} />
          </g>
        );
      })}
    </g>
  );
}

/** 칼날에 박은 둥근 메달리온: 테두리, 면, 안쪽 고리, 가운데 돋을새김. 칼날 외곽선으로 자르지 않습니다. */
function Medallion({ art, layer }: { art: SwordArt; layer: Layer }) {
  const medallion = art.blade.medallion;
  if (!medallion) return null;
  const isHeight = layer === 'height';
  const t = Math.min(0.95, Math.max(0.02, medallion.at));
  const center = bladePoint(art, t, Math.min(1, Math.max(0, medallion.across ?? 0.5)));
  const r = (bladeWidthAt(art, t) * Math.min(2, Math.max(0.15, medallion.size))) / 2;
  return (
    <g>
      <circle cx={center.x} cy={center.y} r={r} fill={isHeight ? H.base : '#00000055'} />
      <circle cx={center.x} cy={center.y} r={r * 0.9} fill={isHeight ? H.top : medallion.color} />
      <circle
        cx={center.x}
        cy={center.y}
        r={r * 0.68}
        fill="none"
        stroke={isHeight ? H.mid : '#00000033'}
        strokeWidth={r * 0.07}
      />
      {medallion.emblem ? (
        <path
          d={EMBLEMS[medallion.emblem]}
          transform={`translate(${center.x} ${center.y}) scale(${r * 0.55})`}
          fill={isHeight ? H.mid : '#00000055'}
        />
      ) : (
        <circle cx={center.x} cy={center.y} r={r * 0.34} fill={isHeight ? H.raised : '#ffffff33'} />
      )}
    </g>
  );
}

/** 메달리온 문양(가로세로 -1~1). 손바닥은 네 손가락·엄지·손바닥, 십자, 다섯 갈래 별 */
const EMBLEMS: Record<NonNullable<NonNullable<SwordArt['blade']['medallion']>['emblem']>, string> = {
  hand: [
    'M-0.5 -0.05 H0.5 V0.55 Q0.5 0.9 0 0.9 Q-0.5 0.9 -0.5 0.55 Z',
    'M-0.5 -0.1 V-0.62 Q-0.5 -0.72 -0.4 -0.72 Q-0.3 -0.72 -0.3 -0.62 V-0.1 Z',
    'M-0.24 -0.1 V-0.84 Q-0.24 -0.94 -0.14 -0.94 Q-0.04 -0.94 -0.04 -0.84 V-0.1 Z',
    'M0.02 -0.1 V-0.84 Q0.02 -0.94 0.12 -0.94 Q0.22 -0.94 0.22 -0.84 V-0.1 Z',
    'M0.28 -0.1 V-0.66 Q0.28 -0.76 0.38 -0.76 Q0.48 -0.76 0.48 -0.66 V-0.1 Z',
    'M-0.5 0.3 L-0.86 -0.02 Q-0.93 -0.1 -0.85 -0.17 Q-0.78 -0.22 -0.7 -0.15 L-0.42 0.08 Z',
  ].join(' '),
  cross: 'M-0.18 -0.85 H0.18 V-0.18 H0.85 V0.18 H0.18 V0.85 H-0.18 V0.18 H-0.85 V-0.18 H-0.18 Z',
  star: 'M0 -0.9 L0.21 -0.29 L0.86 -0.28 L0.34 0.11 L0.53 0.73 L0 0.36 L-0.53 0.73 L-0.34 0.11 L-0.86 -0.28 L-0.21 -0.29 Z',
};

/** 날 띠: 날 쪽 가장자리를 따라 밝은 띠를 덧댑니다. 칼날 외곽선으로 잘리므로 칼끝 모양을 그대로 따릅니다. */
function EdgeBand({ art, layer }: { art: SwordArt; layer: Layer }) {
  const band = art.blade.edgeBand;
  if (!band) return null;
  const width = Math.min(0.5, Math.max(0.05, band.width));
  return (
    <path
      d={pointsToPath(bladeStrip(art, 0, 1, 1 - width / 2, width))}
      fill={layer === 'height' ? H.top : band.color}
      fillOpacity={layer === 'height' ? 1 : 0.9}
    />
  );
}

/** 이음매 홈: 칼날 판 이음매를 따라 밑동 3할부터 8할 앞까지 네모 홈을 고르게 팝니다. */
function Notches({ art, layer }: { art: SwordArt; layer: Layer }) {
  const notches = art.blade.notches;
  if (!notches) return null;
  const count = Math.min(12, Math.max(1, Math.round(notches.count)));
  const at = Math.min(1, Math.max(0, notches.at ?? 0.72));
  const end = Math.min(0.78, bladeTipStart(art) - 0.04);
  return (
    <g fill={layer === 'height' ? H.low : '#00000070'}>
      {Array.from({ length: count }, (_, index) => {
        const t = 0.3 + ((end - 0.3) * (index + 0.5)) / count;
        const p = bladePoint(art, t, at);
        const size = bladeWidthAt(art, t) * 0.085;
        return <rect key={index} x={p.x - size / 2} y={p.y - size / 2} width={size} height={size} />;
      })}
    </g>
  );
}

/** 열쇠 이빨: 큰 칼날과 같은 칠로, 칼끝 날 쪽에 붙입니다. */
function KeyBit({ art, fill, opacity }: { art: SwordArt; fill: string; opacity: number }) {
  const outline = keyBitOutline(art);
  if (!outline) return null;
  return <path d={pointsToPath(outline)} fill={fill} fillOpacity={opacity} />;
}

/** 칠지도의 가지: 큰 칼날과 같은 칠로, 칼날 외곽선 밖에 가지마다 따로 그립니다. */
function Branches({ art, fill, opacity }: { art: SwordArt; fill: string; opacity: number }) {
  return (
    <g>
      {branchOutlines(art).map((outline, index) => (
        <path key={index} d={pointsToPath(outline)} fill={fill} fillOpacity={opacity} />
      ))}
    </g>
  );
}

/** 나란한 두 번째 칼날: 큰 칼날과 같은 칠로, 칼날 외곽선 밖에 따로 그립니다. */
function TwinBlade({ art, fill, opacity }: { art: SwordArt; fill: string; opacity: number }) {
  const outline = twinBladeOutline(art);
  if (!outline) return null;
  return <path d={pointsToPath(outline)} fill={fill} fillOpacity={opacity} />;
}

/** 수정 칼날: 가운데 능선과, 등에서 능선을 거쳐 날로 비스듬히 오르는 면 경계 */
function CrystalFacets({ art, layer }: { art: SwordArt; layer: Layer }) {
  const isHeight = layer === 'height';
  const end = bladeTipStart(art);
  const { length, width } = art.blade;
  const facets: Point[][] = [bladeLine(art, 0.01, 0.995, 0.5)];
  for (let t = 0.1; t < end - 0.04; t += 0.16) {
    const rise = (bladeWidthAt(art, t) * 0.8) / length;
    facets.push([bladePoint(art, t, 0.03), bladePoint(art, t + rise, 0.5), bladePoint(art, t, 0.97)]);
  }
  return (
    <g
      fill="none"
      stroke={isHeight ? H.top : '#5f8fa8'}
      strokeOpacity={isHeight ? 1 : 0.55}
      strokeWidth={width * 0.025}
      strokeLinejoin="round"
    >
      {facets.map((points, index) => (
        <polyline key={index} points={toPoints(points)} />
      ))}
    </g>
  );
}

/** 칼날 밑동을 감싼 덧쇠와 리벳 네 개(쌍수도) */
function Sleeve({ art, layer }: { art: SwordArt; layer: Layer }) {
  const sleeve = art.blade.sleeve;
  if (!sleeve) return null;
  const isHeight = layer === 'height';
  const end = -Math.min(art.blade.length * 0.6, sleeve.length);
  const w = art.blade.width;
  // 코등이 쪽 두 개와 칼날 쪽 두 개. 양쪽 모두 칼날 너비 방향으로 짝지어 살짝 엇갈립니다.
  const rivets: Array<[number, number]> = [
    [-w * 0.27, -w * 0.95],
    [w * 0.27, -w * 0.75],
    [-w * 0.27, end + w * 0.6],
    [w * 0.27, end + w * 0.8],
  ];
  // 접어 감싼 덧쇠의 이음선. 날 쪽 가장자리를 따라갑니다.
  const seam = Array.from({ length: 9 }, (_, index) => {
    const y = (end * index) / 8;
    return `${bladeCenterX(art, -y / art.blade.length) + w * 0.4},${y}`;
  }).join(' ');
  return (
    <g>
      <path d={pointsToPath(sleevePoints(art, sleeve.length))} fill={isHeight ? H.raised : sleeve.color} />
      {/* 높이 층에 그리면 조명 때문에 검은 홈처럼 보이므로 채색 층에만 옅게 그립니다. */}
      {isHeight ? null : <polyline points={seam} fill="none" stroke="#00000022" strokeWidth={1.5} />}
      {rivets.map(([x, y]) => {
        const cx = x + bladeCenterX(art, -y / art.blade.length);
        return (
          <g key={`${x}${y}`}>
            <circle cx={cx} cy={y} r={w * 0.12} fill={isHeight ? H.low : '#00000055'} />
            <circle cx={cx} cy={y} r={w * 0.075} fill={isHeight ? H.top : sleeve.color} />
          </g>
        );
      })}
    </g>
  );
}

/** 죽도: 대나무 쪽 네 가닥과 묶는 가죽 띠 */
function BambooSlats({ art, layer }: { art: SwordArt; layer: Layer }) {
  const isHeight = layer === 'height';
  const stroke = isHeight ? H.low : '#8a7240';
  return (
    <g>
      {[0.3, 0.5, 0.7].map((offset) => (
        <path key={offset} d={pointsToPath(bladeStrip(art, 0.0, 0.97, offset, 0.03))} fill={stroke} fillOpacity={0.8} />
      ))}
      <path d={pointsToPath(bladeStrip(art, 0.72, 0.75, 0.5, 1.05))} fill={isHeight ? H.raised : '#e9e1cc'} />
      <path d={pointsToPath(bladeStrip(art, 0.93, 1, 0.5, 1.05))} fill={isHeight ? H.raised : '#e9e1cc'} />
    </g>
  );
}

/** 마쿠아후이틀: 나무 몸체 양쪽 날에 박은 흑요석 조각 */
function ObsidianTeeth({ art, layer }: { art: SwordArt; layer: Layer }) {
  const isHeight = layer === 'height';
  const fill = isHeight ? H.top : '#1f1d24';
  const teeth: ReactNode[] = [];
  for (let t = 0.08; t < 0.93; t += 0.065) {
    const y = -t * art.blade.length;
    const w = bladeWidthAt(art, t);
    const cx = bladeCenterX(art, t);
    const s = art.blade.width * 0.22;
    teeth.push(
      <path
        key={`l${t}`}
        d={`M${cx - w / 2} ${y - s} L${cx - w / 2 - s * 1.6} ${y} L${cx - w / 2} ${y + s} Z`}
        fill={fill}
      />,
      <path
        key={`r${t}`}
        d={`M${cx + w / 2} ${y - s} L${cx + w / 2 + s * 1.6} ${y} L${cx + w / 2} ${y + s} Z`}
        fill={fill}
      />,
    );
  }
  return <g>{teeth}</g>;
}

/** 사인검의 별자리 상감 */
function Stars({ art, layer }: { art: SwordArt; layer: Layer }) {
  const fill = layer === 'height' ? H.top : GOLD;
  const { length } = art.blade;
  // 북두칠성 + 주변 별을 칼날 축을 따라 배치(t, 가로 오프셋 비율)
  const stars: Array<[number, number, number]> = [
    [0.12, 0.0, 1],
    [0.17, 0.12, 0.8],
    [0.22, 0.05, 0.9],
    [0.27, -0.1, 0.8],
    [0.31, 0.02, 1],
    [0.36, 0.14, 0.8],
    [0.42, 0.06, 1],
    [0.5, -0.12, 0.7],
    [0.55, 0.1, 0.8],
    [0.6, -0.04, 0.9],
    [0.66, 0.08, 0.7],
  ];
  return (
    <g>
      {stars.map(([t, dx, r], index) => {
        const w = bladeWidthAt(art, t);
        return <circle key={index} cx={dx * w} cy={-t * length} r={w * 0.07 * r} fill={fill} />;
      })}
      <path
        d={stars
          .slice(0, 7)
          .map(([t, dx], index) => `${index === 0 ? 'M' : 'L'}${dx * bladeWidthAt(art, t)} ${-t * length}`)
          .join(' ')}
        fill="none"
        stroke={fill}
        strokeWidth={art.blade.width * 0.02}
        opacity={0.8}
      />
    </g>
  );
}

/**
 * 룬 새김: 칼날 가운데 줄을 따라 작은 룬 글자를 새깁니다. 높이 층에서는 얕게 파인 선으로 그려 돋을새김 덩어리처럼
 * 번지지 않게 하고, 글자는 칼날 너비의 45% 높이로 작게, 칼날 밑동부터 6할 남짓까지 고르게 늘어놓습니다.
 */
function Runes({ art, layer }: { art: SwordArt; layer: Layer }) {
  const stroke = layer === 'height' ? H.base : GOLD;
  const { length } = art.blade;
  const glyphs = [
    'M0 -6 L0 6 M0 -6 L4 -2 M0 -1 L4 3',
    'M-3 -6 L0 6 L3 -6',
    'M0 -6 L0 6 M-3 -2 L3 2',
    'M0 -6 L0 6 M0 0 L4 -4 M0 0 L4 4',
    'M-3 6 L0 -6 L3 6 M-2 1 L2 1',
  ];
  const end = Math.min(0.62, bladeTipStart(art) - 0.04);
  const step = Math.max(0.03, (art.blade.width * 0.9) / length);
  const count = Math.max(3, Math.floor((end - 0.08) / step));
  return (
    <g stroke={stroke} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={layer === 'height' ? 1 : 0.85}>
      {Array.from({ length: count }, (_, index) => {
        const t = 0.08 + index * step;
        const center = bladePoint(art, t, 0.5);
        const scale = (bladeWidthAt(art, t) * 0.45) / 12;
        return (
          <path
            key={index}
            d={glyphs[index % glyphs.length]}
            strokeWidth={1.7}
            transform={`translate(${center.x} ${center.y}) scale(${scale})`}
          />
        );
      })}
    </g>
  );
}

/**
 * 금상감 명문(칠지도·울프베르트): 칼날 가운데 줄을 따라 작은 글자 획을 금으로 박습니다. 특정 글자를 옮기지 않은 장식 획이며,
 * 높이 층에서는 살짝 솟은 선으로 그립니다.
 */
function Inlay({ art, layer }: { art: SwordArt; layer: Layer }) {
  const isHeight = layer === 'height';
  const { length } = art.blade;
  const glyphs = [
    'M-3 -4 L3 -4 M0 -4 L0 4 M-3 4 L3 4',
    'M-3 -4 L3 -4 L3 4 M-3 0 L3 0',
    'M0 -5 L0 5 M-3 -1 L3 -1',
    'M-3 -4 L-3 4 L3 4 M-3 -1 L2 -1',
    'M-3 -3 L3 -3 M-2 1 L2 1 M0 -3 L0 5',
    'M-3 -4 L3 4 M3 -4 L-3 4',
  ];
  const end = Math.min(0.7, bladeTipStart(art) - 0.05);
  const step = Math.max(0.025, (art.blade.width * 0.62) / length);
  const count = Math.max(4, Math.floor((end - 0.06) / step));
  return (
    <g
      stroke={isHeight ? H.top : GOLD}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={isHeight ? 1 : 0.9}
    >
      {Array.from({ length: count }, (_, index) => {
        const t = 0.06 + index * step;
        const center = bladePoint(art, t, 0.5);
        const scale = (bladeWidthAt(art, t) * 0.32) / 10;
        return (
          <path
            key={index}
            d={glyphs[(index * 5) % glyphs.length]}
            strokeWidth={1.6}
            transform={`translate(${center.x} ${center.y}) scale(${scale})`}
          />
        );
      })}
    </g>
  );
}

/**
 * 전설 금속의 표면 무늬. 칼날 외곽선 안에서 금속마다 다른 빛깔·결을 얹습니다(높이 층은 얕은 결, 채색 층은 빛).
 * - mithril: 칼날을 따라 흐르는 은청색 광택 띠 두 줄
 * - orichalcum: 날 쪽의 금빛 띠와 비스듬한 붉은 금빛 결
 * - adamantite: 가운데를 지그재그로 오가는 각진 면 경계와 그 위의 차가운 빛
 * - damascus: 칼날 전체에 겹겹이 흐르는 물결 단조 무늬
 * - meteoric: 운철을 산에 담갔을 때 드러나는 비드만슈테텐 격자(세 방향의 짧은 결)와 반짝이는 점
 * - hihiirokane: 날을 따라 칼끝 쪽으로 일렁이는 불꽃빛
 * - uru: 칼날을 따라 갈라지는 푸른 번개 결
 */
function MetalSurface({ art, metal, layer }: { art: SwordArt; metal: LegendaryMetal; layer: Layer }) {
  const isHeight = layer === 'height';
  const end = bladeTipStart(art);
  const { length, width } = art.blade;
  const line = (points: Point[], stroke: string, strokeWidth: number, opacity: number, key?: number) => (
    <polyline
      key={key}
      points={toPoints(points)}
      fill="none"
      stroke={stroke}
      strokeOpacity={opacity}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
  switch (metal) {
    case 'mithril':
      return (
        <g>
          <path
            d={pointsToPath(bladeStrip(art, 0.02, 0.97, 0.34, 0.14))}
            fill={isHeight ? H.top : '#f2f8ff'}
            fillOpacity={isHeight ? 0.9 : 0.75}
          />
          <path
            d={pointsToPath(bladeStrip(art, 0.08, 0.9, 0.7, 0.05))}
            fill={isHeight ? H.raised : '#dcecfb'}
            fillOpacity={isHeight ? 0.8 : 0.65}
          />
        </g>
      );
    case 'orichalcum': {
      const streaks: Point[][] = [];
      for (let t = 0.05; t + (bladeWidthAt(art, t) * 0.5) / length < end; t += 0.07) {
        streaks.push([bladePoint(art, t, 0.12), bladePoint(art, t + (bladeWidthAt(art, t) * 0.5) / length, 0.6)]);
      }
      return (
        <g>
          <path
            d={pointsToPath(bladeStrip(art, 0.02, 0.97, 0.86, 0.2))}
            fill={isHeight ? H.raised : '#eab04e'}
            fillOpacity={isHeight ? 0.8 : 0.7}
          />
          {streaks.map((points, index) =>
            line(points, isHeight ? H.top : '#f3c76a', width * (isHeight ? 0.03 : 0.04), isHeight ? 0.8 : 0.6, index),
          )}
        </g>
      );
    }
    case 'adamantite': {
      const zigzag: Point[] = [];
      for (let t = 0.02, index = 0; t < end; t += 0.06, index += 1)
        zigzag.push(bladePoint(art, t, index % 2 ? 0.78 : 0.22));
      return (
        <g>
          {line(bladeLine(art, 0.01, 0.995, 0.5), isHeight ? H.top : '#a9bccf', width * 0.035, isHeight ? 1 : 0.75)}
          {line(zigzag, isHeight ? H.top : '#8fa6be', width * 0.035, isHeight ? 0.9 : 0.8)}
        </g>
      );
    }
    case 'damascus': {
      const lines = Array.from({ length: 9 }, (_, index) => {
        const base = 0.06 + index * 0.11;
        return Array.from({ length: 73 }, (_, step) => {
          const t = 0.02 + ((end - 0.03) * step) / 72;
          const ratio = base + 0.08 * Math.sin(t * 46 + index * 1.7) + 0.035 * Math.sin(t * 113 + index);
          return bladePoint(art, t, Math.min(0.97, Math.max(0.03, ratio)));
        });
      });
      return (
        <g>
          {lines.map((points, index) =>
            line(
              points,
              isHeight ? H.low : '#3c434a',
              width * (isHeight ? 0.022 : 0.03),
              isHeight ? 0.85 : 0.75,
              index,
            ),
          )}
        </g>
      );
    }
    case 'meteoric': {
      const angles = [0, Math.PI / 3, (Math.PI * 2) / 3];
      const marks: Point[][] = [];
      const sparks: Point[] = [];
      let index = 0;
      for (let t = 0.04; t < end - 0.02; t += 0.045) {
        for (const ratio of [0.25, 0.5, 0.75]) {
          const center = bladePoint(art, t + (ratio === 0.5 ? 0.02 : 0), ratio);
          const angle = angles[index % 3] ?? 0;
          const half = bladeWidthAt(art, t) * 0.16;
          marks.push([
            { x: center.x - Math.cos(angle) * half, y: center.y - Math.sin(angle) * half },
            { x: center.x + Math.cos(angle) * half, y: center.y + Math.sin(angle) * half },
          ]);
          if (index % 4 === 1) sparks.push(bladePoint(art, t + 0.012, ratio + 0.1));
          index += 1;
        }
      }
      return (
        <g>
          {marks.map((points, key) =>
            line(points, isHeight ? H.top : '#d9dce2', width * 0.04, isHeight ? 0.85 : 0.75, key),
          )}
          {sparks.map((p, key) => (
            <circle key={key} cx={p.x} cy={p.y} r={width * 0.03} fill={isHeight ? H.top : '#eef2ff'} />
          ))}
        </g>
      );
    }
    case 'hihiirokane': {
      // 날 쪽(비율 1)에서 안쪽으로 불꽃 혀가 칼끝 쪽으로 솟는 띠
      const steps = 40;
      const inner = Array.from({ length: steps + 1 }, (_, step) => {
        const t = 0.02 + ((end - 0.03) * step) / steps;
        const flame = 0.5 + 0.5 * Math.sin(step * 1.9);
        return bladePoint(art, t, 0.58 - 0.16 * flame);
      });
      const outer = bladeLine(art, 0.02, end - 0.01, 1, steps).reverse();
      return (
        <g>
          <path
            d={pointsToPath([...inner, ...outer])}
            fill={isHeight ? H.raised : '#f07a2c'}
            fillOpacity={isHeight ? 0.7 : 0.6}
          />
          {line(
            bladeLine(art, 0.03, end - 0.02, 0.86),
            isHeight ? H.top : '#ffc36b',
            width * 0.035,
            isHeight ? 0.8 : 0.7,
          )}
        </g>
      );
    }
    case 'uru': {
      // 갈라지는 번개 결 세 줄. 칼날 가운데를 따라 지그재그로 나아가고 군데군데 짧은 가지를 냅니다.
      const bolts = [0.3, 0.55, 0.78].map((base, index) =>
        Array.from({ length: 15 }, (_, step) => {
          const t = 0.04 + ((end - 0.06) * step) / 14;
          return bladePoint(art, t, base + (step % 2 ? 0.09 : -0.07) * (index % 2 ? -1 : 1));
        }),
      );
      const forks = bolts.flatMap((points) =>
        points.filter((_, step) => step % 4 === 2).map((p) => [p, { x: p.x + width * 0.18, y: p.y - width * 0.32 }]),
      );
      return (
        <g>
          {[...bolts, ...forks].map((points, index) =>
            line(
              points,
              isHeight ? H.top : '#8cc6ff',
              width * (index < bolts.length ? 0.04 : 0.028),
              isHeight ? 0.9 : 0.85,
              index,
            ),
          )}
        </g>
      );
    }
  }
}

// 깃(collar): 칼날 밑동과 코등이 사이를 잇는 짧은 쇠 띠입니다.
function Collar({ art, layout, layer }: { art: SwordArt; layout: HiltLayout; layer: Layer }) {
  const w = art.blade.width + 10;
  const h = layout.collarHeight;
  const fill = layer === 'height' ? H.raised : (art.collar?.color ?? GOLD);
  return (
    <g>
      <rect x={-w / 2 - art.blade.width * 0.04} y={-h} width={w} height={h} rx={3} fill={fill} />
      <path
        d={`M${-w / 2 + 3} ${-h * 0.55} L${w / 2 - 3} ${-h * 0.62}`}
        stroke={layer === 'height' ? H.top : '#00000033'}
        strokeWidth={2}
      />
    </g>
  );
}

// 코등이(guard): 손을 지키는 부품입니다. 종류(type)마다 모양이 달라 switch로 갈라 그립니다.
// 모든 종류가 같은 규칙을 따릅니다: 높이 층이면 회색(H.*)으로, 채색 층이면 정한 색(color·accent)으로 칠합니다.
function Guard({ art, layout, layer }: { art: SwordArt; layout: HiltLayout; layer: Layer }) {
  const isHeight = layer === 'height';
  const { guard } = art;
  const fill = isHeight ? H.raised : guard.color;
  const accent = isHeight ? H.top : (guard.accent ?? guard.color);
  const t = layout.guardThickness;
  const half = guard.width / 2;
  const cy = t / 2;

  switch (guard.type) {
    // 코등이 없음
    case 'none':
      return null;
    // 원판 코등이(일본도의 쓰바처럼 둥근 판)
    case 'disc':
      return (
        <g>
          {/* 칼날 쪽 받침(세파) */}
          <rect x={-art.blade.width / 2 - 6} y={-3} width={art.blade.width + 12} height={4} rx={1} fill={accent} />
          <ellipse cx={0} cy={cy} rx={half} ry={t / 2} fill={fill} />
          <ellipse cx={0} cy={cy} rx={half - 5} ry={t / 2 - 3} fill="none" stroke={accent} strokeWidth={3} />
          <ellipse cx={0} cy={cy} rx={half * 0.45} ry={t * 0.22} fill={isHeight ? H.mid : '#00000022'} />
          <rect x={-layout.gripWidth / 2 - 2} y={t - 1} width={layout.gripWidth + 4} height={4} rx={1} fill={accent} />
        </g>
      );
    // 판 코등이(두툼한 원판과 깃)
    case 'plate': {
      // 손잡이 쪽 면이 보이도록 비스듬히 그려, 칼날 쪽으로 두툼한 테두리가 드러납니다.
      // 사진처럼 판의 면이 넓게 보이도록 덜 눕혀 그립니다.
      const ry = half * 0.6;
      const rimY = t * 0.2;
      const bevelY = rimY + (t - rimY) * 0.45;
      const rim = isHeight ? H.mid : accent;
      return (
        <g>
          <ellipse cx={0} cy={rimY} rx={half} ry={ry} fill={rim} />
          <rect x={-half} y={rimY} width={guard.width} height={t - rimY} fill={rim} />
          <ellipse
            cx={0}
            cy={bevelY}
            rx={half}
            ry={ry}
            fill="none"
            stroke={isHeight ? H.top : '#ffffff55'}
            strokeWidth={1.5}
          />
          <ellipse cx={0} cy={t} rx={half} ry={ry} fill={fill} />
          <ellipse
            cx={0}
            cy={t}
            rx={half - 3}
            ry={ry - 2}
            fill="none"
            stroke={isHeight ? H.top : '#ffffff66'}
            strokeWidth={1.5}
          />
        </g>
      );
    }
    // 십자 가로대(서양 장검)
    case 'cross':
      return (
        <g>
          <rect x={-half + 8} y={cy - 6} width={guard.width - 16} height={12} rx={5} fill={fill} />
          <circle cx={-half + 8} cy={cy} r={10} fill={fill} />
          <circle cx={half - 8} cy={cy} r={10} fill={fill} />
          <path d={`M0 ${cy - 14} L14 ${cy} L0 ${cy + 14} L-14 ${cy} Z`} fill={accent} />
        </g>
      );
    // 끝이 휜 가로대
    case 'quillon': {
      const arm = (dir: 1 | -1) =>
        `M0 ${cy} C${dir * half * 0.35} ${cy + 8} ${dir * half * 0.8} ${cy + 6} ${dir * half * 0.95} ${cy - 22} S${dir * half * 0.72} ${cy - 40} ${dir * half * 0.66} ${cy - 30}`;
      return (
        <g>
          <path d={arm(-1)} fill="none" stroke={fill} strokeWidth={12} strokeLinecap="round" />
          <path d={arm(1)} fill="none" stroke={fill} strokeWidth={12} strokeLinecap="round" />
          <circle cx={-half * 0.66} cy={cy - 30} r={8} fill={accent} />
          <circle cx={half * 0.66} cy={cy - 30} r={8} fill={accent} />
          <path d={`M0 ${cy - 18} L12 ${cy} L0 ${cy + 16} L-12 ${cy} Z`} fill={accent} />
        </g>
      );
    }
    // 중국 검의 날개 모양 코등이
    case 'jian':
      return (
        <g>
          <path
            d={`M${-half} ${cy + 2} Q${-half * 0.5} ${cy - 10} 0 ${cy - t * 0.62} Q${half * 0.5} ${cy - 10} ${half} ${cy + 2} Q${half * 0.35} ${cy + t * 0.5} 0 ${cy + t * 0.55} Q${-half * 0.35} ${cy + t * 0.5} ${-half} ${cy + 2} Z`}
            fill={fill}
          />
          <path
            d={`M${-half * 0.55} ${cy} Q0 ${cy - 12} ${half * 0.55} ${cy}`}
            fill="none"
            stroke={accent}
            strokeWidth={3}
          />
        </g>
      );
    // 네모난 덩어리 코등이
    case 'block':
      return (
        <g>
          <rect x={-half} y={0} width={guard.width} height={t} rx={t / 2.2} fill={fill} />
          <rect x={-half + 6} y={t * 0.4} width={guard.width - 12} height={3} rx={1.5} fill={accent} />
        </g>
      );
    // 손등을 감싸는 D자 보호대(아래 swept·cup과 같은 틀을 씁니다)
    case 'dguard':
    case 'swept':
    case 'cup': {
      // 손등 보호대: 코등이 날 쪽 끝에서 손잡이를 감싸며 끝장식까지 이어지는 고리
      const bow = `M${half - 4} ${cy} C${half + 22} ${cy + 30} ${layout.gripWidth / 2 + 30} ${layout.gripEnd - 30} ${layout.gripWidth / 2 + 2} ${layout.gripEnd + 4}`;
      return (
        <g>
          <rect x={-half} y={cy - 5} width={guard.width} height={10} rx={5} fill={fill} />
          <circle cx={-half + 2} cy={cy} r={7} fill={fill} />
          <path d={bow} fill="none" stroke={fill} strokeWidth={7} strokeLinecap="round" />
          {guard.type === 'swept' ? (
            <>
              {/* 칼날 밑동을 감싸는 고리와 손잡이 반대쪽으로 휘는 가지 */}
              <ellipse cx={0} cy={-18} rx={half * 0.55} ry={13} fill="none" stroke={fill} strokeWidth={5} />
              <path
                d={`M${-half + 6} ${cy} C${-half - 10} ${cy + 26} ${-layout.gripWidth / 2 - 18} ${cy + 46} ${-layout.gripWidth / 2 - 2} ${cy + 70}`}
                fill="none"
                stroke={fill}
                strokeWidth={5}
                strokeLinecap="round"
              />
            </>
          ) : null}
          {guard.type === 'cup' ? <ellipse cx={0} cy={cy - 6} rx={half * 0.62} ry={14} fill={accent} /> : null}
        </g>
      );
    }
    // 바구니 모양 보호대
    case 'basket': {
      // 바구니 힐트: 손을 감싸는 쇠창살
      const gw = layout.gripWidth / 2 + 22;
      const y1 = layout.gripEnd - 6;
      const bars = [0.25, 0.5, 0.75];
      return (
        <g fill="none" stroke={fill} strokeWidth={6} strokeLinecap="round">
          <path d={`M${-half} ${cy} Q${-gw - 8} ${(cy + y1) / 2} ${-layout.gripWidth / 2} ${y1}`} />
          <path d={`M${half} ${cy} Q${gw + 8} ${(cy + y1) / 2} ${layout.gripWidth / 2} ${y1}`} />
          <path d={`M${-half} ${cy} L${half} ${cy}`} strokeWidth={10} />
          {bars.map((r) => (
            <path
              key={r}
              d={`M${-gw + 2} ${cy + (y1 - cy) * r} Q0 ${cy + (y1 - cy) * r + 10} ${gw - 2} ${cy + (y1 - cy) * r}`}
              strokeWidth={4}
            />
          ))}
          <circle cx={gw - 6} cy={cy + (y1 - cy) * 0.5} r={6} fill={accent} stroke="none" />
        </g>
      );
    }
    // 카타르의 두 옆 막대와 가로 손잡이
    case 'katar': {
      // 카타르: 손잡이 양옆의 긴 막대와 칼날 쪽 넓은 받침
      const sx = layout.gripWidth / 2;
      const y1 = layout.gripEnd + 8;
      return (
        <g>
          <path d={`M${-sx - 10} ${-2} L${sx + 10} ${-2} L${sx + 4} ${t} L${-sx - 4} ${t} Z`} fill={fill} />
          <rect x={-sx - 6} y={0} width={10} height={y1} rx={4} fill={fill} />
          <rect x={sx - 4} y={0} width={10} height={y1} rx={4} fill={fill} />
          <circle cx={-sx - 1} cy={y1} r={7} fill={accent} />
          <circle cx={sx + 1} cy={y1} r={7} fill={accent} />
        </g>
      );
    }
    // 초승달 모양 코등이
    case 'crescent':
      // 구(호두구)의 초승달 코등이: 양 끝이 칼날 쪽을 향합니다.
      return (
        <path
          d={`M${-half} ${cy - 26} Q0 ${cy + 40} ${half} ${cy - 26} Q0 ${cy + 16} ${-half} ${cy - 26} Z`}
          fill={fill}
        />
      );
    // 고리 코등이
    case 'ring':
      // 총검식: 짧은 십자와 등 쪽 총구 고리
      return (
        <g>
          <rect x={-half} y={cy - 5} width={guard.width} height={10} rx={4} fill={fill} />
          <circle cx={-half - 12} cy={cy} r={13} fill="none" stroke={fill} strokeWidth={5} />
        </g>
      );
    // 크리스의 비대칭 받침(간자)
    case 'ganja':
      // 크리스의 간자: 날 쪽으로 길게 뻗은 비대칭 받침
      return (
        <path
          d={`M${-half * 0.55} ${t} L${-half * 0.6} ${2} Q${half * 0.3} ${-6} ${half * 1.05} ${-10} Q${half * 0.95} ${t * 0.6} ${half * 0.5} ${t} Z`}
          fill={fill}
        />
      );
  }
}

/** 코등이 판에서 솟은 원통형 쇠 깃. 양 끝을 타원으로 그려 원통처럼 보이게 합니다. */
function Ferrule({
  ferrule,
  y0,
  width,
  isHeight,
}: {
  ferrule: NonNullable<SwordArt['grip']['ferrule']>;
  y0: number;
  width: number;
  isHeight: boolean;
}) {
  const rx = width / 2 + 3;
  // 코등이 판과 같은 각도로 눕혀 그립니다.
  const ry = rx * 0.6;
  const end = y0 + ferrule.length;
  const fill = isHeight ? H.top : ferrule.color;
  return (
    <g>
      <path d={`M${-rx} ${y0} L${-rx} ${end} A${rx} ${ry} 0 0 0 ${rx} ${end} L${rx} ${y0} Z`} fill={fill} />
      <ellipse cx={0} cy={y0} rx={rx} ry={ry} fill={fill} />
      <path
        d={`M${-rx} ${end} A${rx} ${ry} 0 0 0 ${rx} ${end}`}
        fill="none"
        stroke={isHeight ? H.low : '#00000040'}
        strokeWidth={1.5}
      />
      <rect
        x={-rx * 0.45}
        y={y0 - ry * 0.3}
        width={rx * 0.3}
        height={ferrule.length + ry * 0.9}
        fill={isHeight ? H.top : '#ffffff40'}
      />
    </g>
  );
}

// 손잡이(grip): 바탕 통을 그리고, 감개 종류(wrap)에 따라 무늬를 얹습니다. 무늬는 clipPath로 손잡이 안쪽에만 보입니다.
function Grip({ art, layout, layer, clipId }: { art: SwordArt; layout: HiltLayout; layer: Layer; clipId: string }) {
  const isHeight = layer === 'height';
  const { grip } = art;
  const base = isHeight ? H.base : grip.color;
  const wrapFill = isHeight ? H.raised : (grip.wrapColor ?? grip.color);
  const { gripStart: y0, gripEnd: y1, gripWidth: w } = layout;
  const half = w / 2 + 4;
  const length = y1 - y0;

  let wrap: ReactNode = null;
  switch (grip.wrap) {
    // 마름모 감개(일본도의 끈 감기)
    case 'diamond': {
      // 손잡이 끈(이토)이 엇갈려 감기며 마름모 창을 만듭니다.
      const step = w * 0.95;
      const count = Math.ceil(length / step);
      wrap = Array.from({ length: count }, (_, index) => {
        const y = y0 + index * step;
        return (
          <g key={index}>
            <path
              d={`M${-half} ${y} L${half} ${y + step * 0.5} L${half} ${y + step * 0.5 + w * 0.34} L${-half} ${y + w * 0.34} Z`}
              fill={wrapFill}
            />
            <path
              d={`M${half} ${y} L${-half} ${y + step * 0.5} L${-half} ${y + step * 0.5 + w * 0.34} L${half} ${y + w * 0.34} Z`}
              fill={wrapFill}
            />
            <path
              d={`M0 ${y + step * 0.25 + w * 0.17 - 3} L0 ${y + step * 0.25 + w * 0.17 + 3}`}
              stroke={isHeight ? H.low : '#00000040'}
              strokeWidth={2}
            />
          </g>
        );
      });
      break;
    }
    // 끈 감개
    case 'cord': {
      const step = 11;
      const count = Math.ceil(length / step) + 2;
      wrap = Array.from({ length: count }, (_, index) => {
        const y = y0 - step + index * step;
        return (
          <path
            key={index}
            d={`M${-half} ${y} L${half} ${y + 7} L${half} ${y + 15} L${-half} ${y + 8} Z`}
            fill={wrapFill}
          />
        );
      });
      break;
    }
    // 철사 감개
    case 'wire': {
      const step = 4.2;
      const count = Math.ceil(length / step) + 2;
      wrap = (
        <>
          {Array.from({ length: count }, (_, index) => {
            const y = y0 - step + index * step;
            return (
              <path
                key={index}
                d={`M${-half} ${y} L${half} ${y + 3}`}
                stroke={wrapFill}
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            );
          })}
          <rect x={-half} y={y0} width={half * 2} height={7} fill={isHeight ? H.top : wrapFill} />
          <rect x={-half} y={y1 - 7} width={half * 2} height={7} fill={isHeight ? H.top : wrapFill} />
        </>
      );
      break;
    }
    // 가죽 감개
    case 'leather': {
      const risers = [0.28, 0.52, 0.76];
      wrap = risers.map((r) => (
        <rect key={r} x={-half} y={y0 + length * r - 3} width={half * 2} height={6} rx={3} fill={wrapFill} />
      ));
      break;
    }
    // 마디가 있는 손잡이
    case 'ribbed': {
      const ribs = 4;
      wrap = Array.from({ length: ribs }, (_, index) => {
        const y = y0 + (length / ribs) * (index + 0.5);
        return <ellipse key={index} cx={0} cy={y} rx={half} ry={length / ribs / 2.6} fill={wrapFill} />;
      });
      break;
    }
    // 나선으로 감은 끈
    case 'helix': {
      // 촘촘한 나선 끈(쌍수도): 가는 끈이 빈틈없이 비스듬히 감깁니다.
      const step = 4.6;
      const count = Math.ceil(length / step) + 2;
      wrap = Array.from({ length: count }, (_, index) => {
        const y = y0 - step + index * step;
        return (
          <path
            key={index}
            d={`M${-half} ${y} L${half} ${y + 2.4}`}
            stroke={wrapFill}
            strokeWidth={3.4}
            strokeLinecap="round"
          />
        );
      });
      break;
    }
    // 둘로 갈라 댄 손잡이
    case 'split':
      // 발리송: 둘로 나뉜 손잡이 사이의 틈과 고정 핀
      wrap = (
        <>
          <rect x={-1.5} y={y0} width={3} height={length} fill={isHeight ? H.low : '#00000055'} />
          <circle cx={-w * 0.25} cy={y0 + 10} r={3} fill={isHeight ? H.top : '#00000040'} />
          <circle cx={w * 0.25} cy={y0 + 10} r={3} fill={isHeight ? H.top : '#00000040'} />
        </>
      );
      break;
    // 민무늬 손잡이(카타르 포함)
    case 'plain':
    case 'katar':
      break;
  }

  if (grip.wrap === 'katar') {
    // 카타르는 칼날과 직각인 가로 손잡이 두 개를 쥡니다.
    const sx = w / 2;
    return (
      <g>
        {[0.35, 0.62].map((r) => (
          <rect key={r} x={-sx} y={y0 + length * r - 6} width={sx * 2} height={12} rx={6} fill={wrapFill} />
        ))}
      </g>
    );
  }

  return (
    <g>
      <path d={gripPath(layout)} fill={base} />
      <g clipPath={`url(#${clipId})`}>{wrap}</g>
      {/* 손잡이 양 끝 쇠테(후치) */}
      <rect x={-w / 2 - 2} y={y0} width={w + 4} height={7} rx={2} fill={isHeight ? H.raised : art.pommel.color} />
      {grip.ferrule ? <Ferrule ferrule={grip.ferrule} y0={y0} width={w} isHeight={isHeight} /> : null}
    </g>
  );
}

// 끝장식(pommel): 손잡이 끝의 추입니다. 종류마다 모양이 달라 switch로 갈라 그립니다.
function Pommel({ art, layout, layer }: { art: SwordArt; layout: HiltLayout; layer: Layer }) {
  const isHeight = layer === 'height';
  const { pommel } = art;
  const fill = isHeight ? H.raised : pommel.color;
  const hi = isHeight ? H.top : pommel.color;
  const y = layout.gripEnd;
  const w = layout.gripWidth;

  switch (pommel.type) {
    // 납작한 끝마개
    case 'cap':
      return (
        <g>
          <path
            d={`M${-w / 2 - 3} ${y - 4} L${w / 2 + 3} ${y - 4} L${w / 2 + 1} ${y + 14} Q0 ${y + 22} ${-w / 2 - 1} ${y + 14} Z`}
            fill={fill}
          />
          <path
            d={`M${-w / 2 + 2} ${y + 4} L${w / 2 - 2} ${y + 4}`}
            stroke={isHeight ? H.top : '#00000030'}
            strokeWidth={2}
          />
        </g>
      );
    // 바퀴 모양 끝장식(gem은 가운데에 보석)
    case 'wheel':
    case 'gem':
      return (
        <g>
          <rect x={-w / 2 + 2} y={y - 2} width={w - 4} height={10} rx={3} fill={fill} />
          <circle cx={0} cy={y + 30} r={26} fill={fill} />
          <circle
            cx={0}
            cy={y + 30}
            r={16}
            fill={isHeight ? H.top : '#ffffff00'}
            stroke={isHeight ? H.mid : '#00000026'}
            strokeWidth={3}
          />
          {pommel.type === 'gem' ? (
            <circle cx={0} cy={y + 30} r={10} fill={isHeight ? '#f5f5f5' : (pommel.gem ?? '#3b5f8f')} />
          ) : null}
        </g>
      );
    // 여러 갈래로 나뉜 끝장식(바이킹 검)
    case 'lobed':
      return (
        <g>
          <rect x={-36} y={y - 2} width={72} height={14} rx={5} fill={fill} />
          {[-22, 0, 22].map((x) => (
            <circle key={x} cx={x} cy={y + 18} r={x === 0 ? 15 : 12} fill={x === 0 ? hi : fill} />
          ))}
        </g>
      );
    // 공 모양 끝장식
    case 'ball':
      return (
        <g>
          <rect x={-w / 2} y={y - 2} width={w} height={8} rx={3} fill={fill} />
          <ellipse cx={0} cy={y + 22} rx={24} ry={20} fill={fill} />
          <circle cx={0} cy={y + 36} r={5} fill={hi} />
        </g>
      );
    // 고리 끝장식(환두)
    case 'ring':
      return (
        <g>
          <rect x={-w / 2} y={y - 2} width={w} height={10} rx={3} fill={fill} />
          <ellipse cx={0} cy={y + 34} rx={30} ry={24} fill="none" stroke={fill} strokeWidth={9} />
          <circle cx={0} cy={y + 34} r={8} fill={hi} />
        </g>
      );
    // 끝장식 없음
    case 'none':
      return null;
    // 갈고리처럼 휜 끝
    case 'crook':
      // 지팡이칼의 굽은 손잡이 머리(등 쪽으로 휨)
      return (
        <path
          d={`M0 ${y - 4} C0 ${y + 46} ${-62} ${y + 52} ${-64} ${y + 14}`}
          fill="none"
          stroke={fill}
          strokeWidth={w * 0.85}
          strokeLinecap="round"
        />
      );
    // 새 부리 모양 끝
    case 'beak':
      // 세이버의 새부리 끝장식(날 쪽으로 휨)
      return (
        <path
          d={`M${-w / 2 - 1} ${y - 4} L${w / 2 + 1} ${y - 4} Q${w / 2 + 18} ${y + 8} ${w / 2 + 10} ${y + 26} Q${-w / 2 + 2} ${y + 26} ${-w / 2 - 3} ${y + 8} Z`}
          fill={fill}
        />
      );
    // 뾰족한 끝
    case 'spike':
      return (
        <g>
          <rect x={-w / 2 - 1} y={y - 2} width={w + 2} height={8} rx={3} fill={fill} />
          <path d={`M${-w / 2 + 2} ${y + 6} L${w / 2 - 2} ${y + 6} L0 ${y + 44} Z`} fill={hi} />
        </g>
      );
    // 중국 검의 끝장식
    case 'jian':
      return (
        <g>
          <path
            d={`M${-w / 2 - 2} ${y - 2} L${w / 2 + 2} ${y - 2} L${w / 2 + 12} ${y + 26} Q0 ${y + 36} ${-w / 2 - 12} ${y + 26} Z`}
            fill={fill}
          />
          <path
            d={`M${-w / 2 + 2} ${y + 12} Q0 ${y + 4} ${w / 2 - 2} ${y + 12}`}
            fill="none"
            stroke={hi}
            strokeWidth={3}
          />
        </g>
      );
  }
}

/** 손잡이 끝에 매단 술(장식 매듭). 회전 후 아래로 늘어지도록 (+x,+y) 방향으로 그립니다. */
function Tassel({ color, layout, layer }: { color: string; layout: HiltLayout; layer: Layer }) {
  const isHeight = layer === 'height';
  const fill = isHeight ? H.mid : color;
  const y = layout.pommelEnd - 4;
  const knotX = 42;
  const knotY = y + 30;
  const strands = Array.from({ length: 9 }, (_, index) => index - 4);
  return (
    <g>
      <path
        d={`M0 ${y - 6} Q8 ${y + 26} ${knotX} ${knotY}`}
        fill="none"
        stroke={fill}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={knotX} cy={knotY} r={8} fill={isHeight ? H.raised : color} />
      {strands.map((s) => (
        <path
          key={s}
          d={`M${knotX} ${knotY + 4} Q${knotX + 30 + s * 2} ${knotY + 34 - s * 2} ${knotX + 56 + s * 5} ${knotY + 60 - s * 5}`}
          fill="none"
          stroke={fill}
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}
