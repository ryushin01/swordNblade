// 'use client': Mock API에서 도검을 다시 받아 그리므로 클라이언트 컴포넌트입니다.
'use client';

// next/form: GET 폼을 제출하면 페이지를 새로 받지 않고 클라이언트 이동으로 처리해 주는 Next.js의 <form>입니다.
import Form from 'next/form';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 분류·형태 이름, 길이·무게 형식 함수와 타입들입니다.
import {
  categoryLabel,
  formatLength,
  formatWeight,
  kindLabel,
  type Locale,
  type Sword,
  SWORD_CATEGORIES,
  type SwordCategory,
} from '@snb/domain';
// 도검 부조 SVG입니다.
import { overlayFrame, SwordOverlay, SwordRelief } from '@snb/sword-art';

// 대장간에서 벼린 검의 설계를 읽고 재는 함수들입니다.
import { designArt, type ForgeDesign, measure, parseDesign } from '@/entities/forge';
// 번역 함수·판매가 컴포넌트·도검 목록 훅입니다.
import { localizeForLocale, SwordPrice, useSwords } from '@/entities/sword';
// 언어별 주소를 만드는 함수와 Link입니다.
// 지금 화면의 주소를 공유하는 버튼입니다.
import { ShareButton } from '@/features/share-page';
import { getPathname, Link } from '@/shared/i18n';
// 셀렉트 공통 클래스입니다.
import { OrnamentHeading, selectClassName } from '@/shared/ui';

// 타입만 가져옵니다.
import type { ReactNode } from 'react';

// 고르기 칸의 선택지 하나입니다(전체 도검 정보에서 필요한 것만).
export interface SwordOption {
  slug: string;
  name: string;
  category: SwordCategory;
}

// 비교 칸 세 개의 이름입니다. 주소의 ?a=&b=&c=와 같습니다.
const SLOTS = ['a', 'b', 'c'] as const;

/** 겹쳐 보기에서 칸마다 쓰는 윤곽 색입니다. 흰 바탕에서 모두 4.5:1이 넘습니다. 넷째는 벼린 검의 색입니다. */
const OUTLINE_COLORS = ['#112b46', '#a3140c', '#7a5a10', '#1f6b45'] as const;
const MINE_COLOR = OUTLINE_COLORS[3];

/** 비교 칸 하나입니다. 파는 도검이거나 대장간에서 벼린 검입니다. */
interface Column {
  key: string;
  name: string;
  art: Sword['art'];
  href: string;
  color: string;
  blade: number;
  total: number;
  weight: number;
  from: { sword: Sword } | { design: ForgeDesign };
}

interface CompareViewProps {
  // 고른 도검의 주소 이름들입니다.
  slugs: string[];
  // 서버가 미리 준 선택지입니다.
  options: SwordOption[];
  // 서버가 미리 준 "고른 도검"입니다(서버 모드에서만 채워짐).
  initialSwords: Sword[];
  // 대장간에서 넘어온 설계입니다(주소의 ?mine=). 없으면 도검끼리만 비교합니다.
  mine?: string | null;
}

/**
 * 도검 비교 화면의 본체입니다: 고르기 폼, 같은 축척의 그림, 제원 표.
 * GET 폼으로 고르므로 조건이 주소(?a=&b=&c=)에 남아 그대로 공유할 수 있습니다. 상태(useState)가 아니라 주소가 "고른 값의 원본"입니다.
 */
export function CompareView({ slugs, options, initialSwords, mine }: CompareViewProps) {
  // 'Compare' 묶음의 번역과 화면 언어입니다.
  const t = useTranslations('Compare');
  const forge = useTranslations('Forge');
  const locale = useLocale() as Locale;
  // Mock API의 도검 목록입니다(어드민에서 바꾼 가격·재고가 반영됨).
  const { data } = useSwords();
  // 받았으면 화면 언어로 바꿉니다. 아직이면 undefined입니다.
  const list = data?.map((sword) => localizeForLocale(sword, locale));
  // 선택지: Mock API 값이 있으면 그것을, 없으면 서버가 준 것을 씁니다.
  const available: SwordOption[] = list ?? options;
  // 도검 정보: 같은 방식으로 고릅니다.
  const pool = list ?? initialSwords;
  // 고른 순서대로 도검을 찾습니다. 목록에 없는 이름은 빠집니다.
  const swords = slugs.flatMap((slug) => pool.filter((sword) => sword.slug === slug));

  const columns: Column[] = swords.map((sword, index) => ({
    key: sword.slug,
    name: sword.name,
    art: sword.art,
    href: `/swords/${sword.slug}`,
    color: OUTLINE_COLORS[index] ?? OUTLINE_COLORS[0],
    blade: sword.specs.bladeLength,
    total: sword.specs.totalLength,
    weight: sword.specs.weight,
    from: { sword },
  }));
  if (mine) {
    // 주소는 누구나 고칠 수 있어, 대장간과 같은 규칙으로 읽어 범위 밖 값을 바로잡습니다.
    const design = parseDesign(new URLSearchParams(mine));
    const { total, weight } = measure(design);
    columns.push({
      key: 'mine',
      name: design.name || forge('unnamed'),
      art: designArt(design),
      href: `/forge?${mine}`,
      color: MINE_COLOR,
      blade: design.length,
      total,
      weight,
      from: { design },
    });
  }

  return (
    <>
      <Form
        // 고른 값이 바뀌면 key가 바뀌어 폼을 새로 만듭니다. 그래야 defaultValue가 새 값으로 다시 적용됩니다.
        key={slugs.join()}
        // 폼을 제출하면 이 주소로 ?a=…&b=…&c=…가 붙어 이동합니다.
        action={getPathname({ href: '/compare', locale })}
        // 폼의 이름입니다.
        aria-label={t('formLabel')}
        className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
      >
        {/* 벼린 검은 고르는 칸이 없으므로, 도검을 바꿔도 남도록 숨은 값으로 함께 보냅니다. */}
        {mine ? <input type="hidden" name="mine" value={mine} /> : null}
        {/* 칸 세 개를 그립니다. */}
        {SLOTS.map((slot, index) => (
          <div key={slot} className="grid min-w-0 gap-1.5">
            {/* 칸마다 레이블을 연결합니다. */}
            <label htmlFor={`compare-${slot}`} className="text-sm">
              {t('slot', { n: index + 1 })}
            </label>
            <select
              id={`compare-${slot}`}
              // name이 주소의 키가 됩니다.
              name={slot}
              // defaultValue: 처음 값만 정하고 이후는 브라우저가 관리하는 "비제어" 입력입니다. 제출할 때만 값이 필요하므로 state가 필요 없습니다.
              defaultValue={slugs[index] ?? ''}
              className={`${selectClassName} w-full min-w-0`}
            >
              {/* 고르지 않음 선택지입니다. */}
              <option value="">{t('none')}</option>
              {/* <optgroup>으로 분류별로 묶어 긴 목록에서 찾기 쉽게 합니다. */}
              {SWORD_CATEGORIES.map((category) => (
                <optgroup key={category} label={categoryLabel(category, locale)}>
                  {available
                    .filter((option) => option.category === category)
                    .map((option) => (
                      <option key={option.slug} value={option.slug}>
                        {option.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>
        ))}
        <button
          type="submit"
          className="h-11 rounded-sm bg-ink px-6 text-primary-foreground small-caps hover:bg-ink/90"
        >
          {t('submit')}
        </button>
      </Form>

      {/* 고른 도검이 없으면 안내를, 있으면 그림과 표를 보여 줍니다. */}
      {columns.length === 0 ? (
        <p className="py-12 text-center text-ink-muted">{t('needPick')}</p>
      ) : (
        <>
          {/* 고른 도검이 주소 뒤 값(?a=…&b=…)에 들어 있으므로, 그 값까지 담아 공유합니다. 받은 사람이 같은 비교를 바로 봅니다. */}
          <p className="flex flex-wrap items-center justify-end gap-x-4 pb-2">
            {mine ? (
              <Link
                href={{
                  pathname: '/compare',
                  query: Object.fromEntries(slugs.map((slug, i) => [SLOTS[i] ?? 'a', slug])),
                }}
                className="inline-flex min-h-11 items-center underline underline-offset-4"
              >
                {t('mineRemove')}
              </Link>
            ) : null}
            <ShareButton title={t('title')} text={columns.map(({ name }) => name).join(' · ')} withQuery />
          </p>
          {/* 칸 너비를 언제나 3등분으로 고정해, 고른 수와 상관없이 그림의 축척이 같습니다. */}
          <ul className={`grid gap-2 ${mine ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
            {columns.map((column) => (
              <li key={column.key} className="grid justify-items-center gap-1 text-center">
                {/* 같은 틀(frame)로 그려 실제 길이 비례가 보이게 합니다. */}
                <SwordRelief art={column.art} frame="catalog" pigment={0.72} className="aspect-square w-full" />
                <Link href={column.href} className="inline-flex min-h-11 items-center underline underline-offset-4">
                  {column.name}
                </Link>
              </li>
            ))}
          </ul>
          {/* 그림이 같은 축척이라는 안내입니다. */}
          <p className="text-center text-sm text-ink-muted">{t('scaleNote')}</p>
          {/* 겹쳐 보기는 견줄 상대가 있어야 뜻이 있습니다. */}
          {columns.length > 1 ? <Overlay columns={columns} locale={locale} /> : null}
          <SpecTable columns={columns} locale={locale} />
        </>
      )}
    </>
  );
}

/** 눈금자에 숫자를 적는 간격(mm)입니다. 좁은 화면에서도 글자가 겹치지 않습니다. */
const RULER_STEP = 500;

/**
 * 겹쳐 보기입니다. 코등이를 한 점에 맞춘 윤곽 그림, 눈금자, 도검마다의 길이 막대가 같은 가로 축을 씁니다.
 * 색만으로 가르지 않도록 막대마다 이름과 길이를 적습니다.
 */
function Overlay({ columns, locale }: { columns: Column[]; locale: Locale }) {
  const t = useTranslations('Compare');
  const { start, end } = overlayFrame(columns.map(({ art }) => art));
  // 코등이에서 잰 거리(mm)를 가로 위치(%)로 바꿉니다.
  const at = (mm: number) => `${(((mm - start) / (end - start)) * 100).toFixed(2)}%`;
  const ticks = Array.from({ length: Math.floor(end / RULER_STEP) + 1 }, (_, index) => index * RULER_STEP);
  return (
    <section aria-labelledby="compare-overlay" className="grid gap-3">
      <OrnamentHeading id="compare-overlay">{t('overlay')}</OrnamentHeading>
      <div className="relative">
        {/* 눈금선입니다. 그림 뒤에서 아래 막대까지 이어집니다. */}
        {ticks.map((tick) => (
          <span
            key={tick}
            aria-hidden="true"
            className={`absolute inset-y-0 border-l ${tick === 0 ? 'border-ink-muted' : 'border-line'}`}
            style={{ left: at(tick) }}
          />
        ))}
        <SwordOverlay
          items={columns}
          label={t('overlayLabel', { names: columns.map(({ name }) => name).join(', ') })}
          className="relative h-auto w-full"
        />
        <p aria-hidden="true" className="relative h-6 text-xs text-ink-muted tabular-nums">
          {ticks.map((tick) => (
            <span key={tick} className="absolute bg-wall px-1" style={{ left: at(tick), translate: '-50% 0' }}>
              {tick === 0 ? '0' : formatLength(tick, locale)}
            </span>
          ))}
        </p>
        <ul className="relative grid gap-3 pt-2 text-sm">
          {columns.map(({ key, name, color, blade, total }) => (
            <li key={key} className="grid gap-1">
              <span>
                <span className="bg-wall pr-1">
                  {name} · {t('bladeTotal', { blade: formatLength(blade, locale), total: formatLength(total, locale) })}
                </span>
              </span>
              {/* 진한 쪽이 칼날, 연한 쪽이 손잡이입니다. */}
              <span aria-hidden="true" className="relative block h-2">
                <span
                  className="absolute inset-y-0 opacity-40"
                  style={{ left: at(blade - total), right: `calc(100% - ${at(0)})`, backgroundColor: color }}
                />
                <span
                  className="absolute inset-y-0"
                  style={{ left: at(0), right: `calc(100% - ${at(blade)})`, backgroundColor: color }}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-sm text-ink-muted">{t('overlayNote')}</p>
    </section>
  );
}

/** 표의 숫자 칸입니다. 값 아래에 가장 큰 값에 견준 막대를 그어 차이를 눈으로 봅니다. */
function Amount({ text, value, max }: { text: string; value: number; max: number }) {
  return (
    <>
      {text}
      <span aria-hidden="true" className="mt-1.5 block h-1 bg-line">
        <span className="block h-full bg-ink" style={{ width: `${Math.round((value / max) * 100)}%` }} />
      </span>
    </>
  );
}

/**
 * 제원 비교표입니다. 줄마다 항목 이름, 칸마다 도검별 값을 보여 줍니다.
 */
function SpecTable({ columns, locale }: { columns: Column[]; locale: Locale }) {
  const t = useTranslations('Compare');
  const forge = useTranslations('Forge');
  // 파는 도검과 벼린 검은 아는 것이 달라, 칸마다 맞는 쪽의 값을 꺼냅니다.
  const either = (sword: (sword: Sword) => ReactNode, mine: (design: ForgeDesign) => ReactNode) => (column: Column) =>
    'sword' in column.from ? sword(column.from.sword) : mine(column.from.design);
  const none = () => '–';
  const amount = (pick: (column: Column) => number, format: (value: number, locale: Locale) => string) => {
    const max = Math.max(...columns.map(pick));
    const cell = (column: Column) => <Amount text={format(pick(column), locale)} value={pick(column)} max={max} />;
    return cell;
  };
  // 표의 줄 정의입니다. [항목 이름, 도검에서 값을 꺼내는 함수]의 배열로 두면 줄을 더하거나 순서를 바꾸기 쉽습니다.
  const rows: Array<[label: string, value: (column: Column) => ReactNode]> = [
    [
      t('region'),
      either(
        (sword) => categoryLabel(sword.category, locale),
        () => t('fromForge'),
      ),
    ],
    [
      t('type'),
      either(
        (sword) => kindLabel(sword.kind, locale),
        (design) => forge(`shape_${design.shape}`),
      ),
    ],
    [t('era'), either((sword) => sword.era, none)],
    [t('blade'), amount(({ blade }) => blade, formatLength)],
    [t('total'), amount(({ total }) => total, formatLength)],
    [t('weight'), amount(({ weight }) => weight, formatWeight)],
    [
      t('material'),
      either(
        (sword) => sword.specs.material,
        (design) => forge(`material_${design.material}`),
      ),
    ],
    // 날 형태(양날·외날)는 번역 키와 같은 값이라 그대로 번역합니다.
    [t('edge'), either((sword) => t(sword.specs.edge), none)],
    // 가격은 지금 시각의 판매가 컴포넌트로 그립니다.
    [
      t('price'),
      either(
        (sword) => <SwordPrice sword={sword} />,
        () => t('notForSale'),
      ),
    ],
  ];
  return (
    // 좁은 화면에서 가로로 스크롤하므로 키보드로도 움직일 수 있게 초점을 받습니다(tabIndex={0}). role="region"과 이름으로 무엇인지 알립니다.
    <div role="region" aria-label={t('scrollLabel')} tabIndex={0} className="overflow-x-auto">
      {/* 열 너비를 같게 고정해 칸마다의 막대 길이를 서로 견줄 수 있게 합니다. */}
      <table className="w-full min-w-[32rem] table-fixed border-collapse text-left text-sm">
        {/* 표의 이름입니다(화면 낭독기용). */}
        <caption className="sr-only">{t('tableCaption')}</caption>
        <thead>
          <tr className="border-b border-line">
            {/* 왼쪽 위 칸은 '항목' 머리글입니다. */}
            <th scope="col" className="w-28 p-3 font-normal text-ink-muted">
              {t('specHeader')}
            </th>
            {/* 도검 이름이 열의 머리글입니다. */}
            {columns.map((column) => (
              <th key={column.key} scope="col" className="p-3 font-normal">
                {column.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* 줄 정의를 돌며 한 줄씩 그립니다. */}
          {rows.map(([label, value]) => (
            <tr key={label} className="border-b border-line">
              {/* 항목 이름이 행의 머리글입니다. */}
              <th scope="row" className="p-3 font-normal text-ink-muted">
                {label}
              </th>
              {columns.map((column) => (
                <td key={column.key} className="p-3 align-top tabular-nums">
                  {value(column)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
