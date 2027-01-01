// 'use client': 고르는 대로 그림과 무게가 바뀌는 화면입니다.
'use client';

import { type ReactNode, useDeferredValue, useEffect, useId, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';

import { formatLength, formatWeight, type Locale } from '@snb/domain';
import { SwordRelief } from '@snb/sword-art';

import {
  allowsMark,
  canCurve,
  CHOICES,
  designArt,
  designQuery,
  DYES,
  type ForgeDesign,
  isLegendary,
  measure,
  METALS,
  NAME_MAX,
  nearestSword,
  parseDesign,
  PRESET_KEYS,
  PRESETS,
  type RangeKey,
  RANGES,
  tidy,
} from '@/entities/forge';
import { localizeForLocale, useSwords } from '@/entities/sword';
import { ShareButton } from '@/features/share-page';
import { Link } from '@/shared/i18n';
import { Button, OrnamentHeading, TextField } from '@/shared/ui';

/** 주소를 고치기 전에 기다리는 시간(ms)입니다. 막대를 끄는 동안 계속 고치면 사파리가 막습니다(30초에 100번). */
const URL_DELAY = 300;

/** 목록에서 아무거나 하나 고릅니다. */
const anyOf = <T,>(list: readonly [T, ...T[]]): T => list[Math.floor(Math.random() * list.length)] ?? list[0];

/** 범위 안에서 아무 값이나 고릅니다(눈금에 맞춤). */
function anyIn(key: RangeKey): number {
  const { min, max, step } = RANGES[key];
  return min + Math.floor(Math.random() * ((max - min) / step + 1)) * step;
}

/** 아무렇게나 벼린 설계입니다. 이름은 그대로 둡니다. */
const randomDesign = (name: string): ForgeDesign =>
  tidy({
    name,
    shape: anyOf(CHOICES.shape),
    material: anyOf(CHOICES.material),
    mark: anyOf(CHOICES.mark),
    guard: anyOf(CHOICES.guard),
    metal: anyOf(CHOICES.metal),
    wrap: anyOf(CHOICES.wrap),
    dye: anyOf(CHOICES.dye),
    pommel: anyOf(CHOICES.pommel),
    tassel: anyOf(CHOICES.tassel),
    length: anyIn('length'),
    width: anyIn('width'),
    curve: anyIn('curve'),
    thickness: anyIn('thickness'),
    grip: anyIn('grip'),
  });

/** 주소의 설계를 읽어 대장간을 엽니다. */
export function ForgeFromUrl() {
  return <ForgeView initialDesign={parseDesign(useSearchParams())} />;
}

/** 대장간 본체입니다: 왼쪽 그림과 제원, 오른쪽 부품 고르기. */
export function ForgeView({ initialDesign }: { initialDesign: ForgeDesign }) {
  const t = useTranslations('Forge');
  const locale = useLocale() as Locale;
  const [design, setDesign] = useState(initialDesign);
  // 한 번이라도 고쳤는지입니다. 그냥 들어온 사람의 주소는 건드리지 않습니다.
  const [touched, setTouched] = useState(false);
  // 조명 필터가 든 큰 그림은 막대를 끄는 동안 한 박자 늦게 그려, 막대가 손을 바로 따라오게 합니다.
  const art = designArt(useDeferredValue(design));
  const result = measure(design);

  const change = (patch: Partial<ForgeDesign>) => {
    setTouched(true);
    setDesign((current) => tidy({ ...current, ...patch }));
  };

  // 고른 설계를 주소에 남깁니다. 기록을 쌓지 않아 뒤로 가기가 부품마다 멈추지 않습니다.
  useEffect(() => {
    if (!touched) return;
    const timer = setTimeout(() => {
      window.history.replaceState(null, '', `${window.location.pathname}?${designQuery(design)}`);
    }, URL_DELAY);
    return () => clearTimeout(timer);
  }, [design, touched]);

  const name = design.name || t('unnamed');
  const length = (value: number) => formatLength(value, locale);
  const balance = t(result.balance >= 0 ? 'balanceFront' : 'balanceBack', { length: length(Math.abs(result.balance)) });

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_28rem]">
      {/* 좁은 화면에서는 그림만 위에 붙어 있어, 아래에서 고르면서 바뀌는 모습을 봅니다. */}
      {/* 움직임을 줄이면 머리글이 늘 떠 있어 그만큼 내려 붙입니다. */}
      <section aria-labelledby="forge-result" className="contents lg:sticky lg:top-20 lg:block lg:self-start">
        <div className="sticky top-0 z-10 bg-wall motion-reduce:top-16 lg:static">
          <div className="grid place-items-center bg-wall-sunk">
            <SwordRelief
              art={art}
              label={t('reliefLabel', { name, shape: t(`shape_${design.shape}`), length: length(design.length) })}
              className="aspect-square w-full max-w-[38svh] lg:max-w-[min(100%,52svh)]"
            />
          </div>
        </div>
        <div className="grid gap-4 lg:pt-4">
          <OrnamentHeading id="forge-result">{t('resultSection')}</OrnamentHeading>
          <p className="text-2xl text-carved">{name}</p>
          <dl className="grid grid-cols-3 gap-4 text-sm tabular-nums">
            <Stat label={t('total')}>{length(result.total)}</Stat>
            <Stat label={t('weight')}>{formatWeight(result.weight, locale)}</Stat>
            <Stat label={t('balance')}>{balance}</Stat>
          </dl>
          <p>
            {t(`hands_${result.hands}`)}. {t(`feel_${result.feel}`)}
          </p>
          <Nearest design={design} />
          <p className="text-sm text-ink-muted">
            {isLegendary(design.material) ? `${t('legendary')} ` : ''}
            {t('estimate')}
          </p>
          <p>
            <ShareButton title={name} text={t(`hands_${result.hands}`)} withQuery />
          </p>
          <Announcer
            text={t('status', { total: length(result.total), weight: formatWeight(result.weight, locale), balance })}
          />
        </div>
      </section>

      <div className="grid content-start gap-8">
        <section aria-labelledby="forge-presets" className="grid gap-3">
          <OrnamentHeading id="forge-presets">{t('presets')}</OrnamentHeading>
          <div className="flex flex-wrap gap-2">
            {PRESET_KEYS.map((key) => (
              <Button
                key={key}
                type="button"
                variant="outline"
                className="min-h-11 rounded-sm"
                // 지어 둔 이름은 밑그림을 바꿔도 남깁니다.
                onClick={() => change({ ...PRESETS[key], name: design.name })}
              >
                {t(`preset_${key}`)}
              </Button>
            ))}
            <Button
              type="button"
              variant="outline"
              className="min-h-11 rounded-sm"
              onClick={() => change(randomDesign(design.name))}
            >
              {t('random')}
            </Button>
          </div>
        </section>

        <section aria-labelledby="forge-blade" className="grid gap-5">
          <OrnamentHeading id="forge-blade">{t('bladeSection')}</OrnamentHeading>
          <Choice
            legend={t('shape')}
            options={CHOICES.shape}
            value={design.shape}
            onPick={(shape) => change({ shape })}
            label={(value) => t(`shape_${value}`)}
          />
          <Range name="length" design={design} onChange={change} />
          <Range name="width" design={design} onChange={change} />
          {canCurve(design.shape) ? (
            <Range name="curve" design={design} onChange={change} />
          ) : (
            <p className="text-sm text-ink-muted">{t('curveOff')}</p>
          )}
          <Range name="thickness" design={design} onChange={change} />
          <Choice
            legend={t('material')}
            options={CHOICES.material}
            value={design.material}
            onPick={(material) => change({ material })}
            label={(value) => t(`material_${value}`)}
          />
          <Choice
            legend={t('mark')}
            options={CHOICES.mark.filter((mark) => allowsMark(design.shape, mark))}
            value={design.mark}
            onPick={(mark) => change({ mark })}
            label={(value) => t(`mark_${value}`)}
          />
        </section>

        <section aria-labelledby="forge-hilt" className="grid gap-5">
          <OrnamentHeading id="forge-hilt">{t('hiltSection')}</OrnamentHeading>
          <Choice
            legend={t('guard')}
            options={CHOICES.guard}
            value={design.guard}
            onPick={(guard) => change({ guard })}
            label={(value) => t(`guard_${value}`)}
          />
          <Choice
            legend={t('metal')}
            options={CHOICES.metal}
            value={design.metal}
            onPick={(metal) => change({ metal })}
            label={(value) => t(`metal_${value}`)}
            color={(value) => METALS[value]}
          />
          <Range name="grip" design={design} onChange={change} />
          <Choice
            legend={t('wrap')}
            options={CHOICES.wrap}
            value={design.wrap}
            onPick={(wrap) => change({ wrap })}
            label={(value) => t(`wrap_${value}`)}
          />
          <Choice
            legend={t('dye')}
            options={CHOICES.dye}
            value={design.dye}
            onPick={(dye) => change({ dye })}
            label={(value) => t(`dye_${value}`)}
            color={(value) => DYES[value]}
          />
          <Choice
            legend={t('pommel')}
            options={CHOICES.pommel}
            value={design.pommel}
            onPick={(pommel) => change({ pommel })}
            label={(value) => t(`pommel_${value}`)}
          />
          <Choice
            legend={t('tassel')}
            options={CHOICES.tassel}
            value={design.tassel}
            onPick={(tassel) => change({ tassel })}
            label={(value) => (value === 'none' ? t('tassel_none') : t(`dye_${value}`))}
            color={(value) => (value === 'none' ? undefined : DYES[value])}
          />
        </section>

        <section aria-labelledby="forge-name" className="grid gap-3">
          <OrnamentHeading id="forge-name">{t('nameSection')}</OrnamentHeading>
          <TextField
            name="sword-name"
            label={t('nameLabel')}
            hint={t('nameHint', { max: NAME_MAX })}
            maxLength={NAME_MAX}
            autoComplete="off"
            value={design.name}
            onChange={(event) => change({ name: event.target.value })}
          />
        </section>
      </div>
    </div>
  );
}

/** 제원 한 칸(이름과 값)입니다. */
function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1 border-t border-line pt-2">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-base">{children}</dd>
    </div>
  );
}

/** 바뀐 제원을 화면 낭독기에 알립니다. 막대를 끄는 동안 쏟아지지 않게 잠깐 멈춘 뒤 읽습니다. */
function Announcer({ text }: { text: string }) {
  const [settled, setSettled] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), 800);
    return () => clearTimeout(timer);
  }, [text]);
  return (
    <p role="status" className="sr-only">
      {settled}
    </p>
  );
}

/** 생김새가 가장 가까운 역사 도검으로 잇습니다. 목록을 받기 전이나 못 받았으면 아무것도 그리지 않습니다. */
function Nearest({ design }: { design: ForgeDesign }) {
  const t = useTranslations('Forge');
  const locale = useLocale() as Locale;
  const { data } = useSwords();
  const sword = data ? nearestSword(design, data) : undefined;
  return (
    // 목록이 늦게 와도 아래 글이 밀리지 않게 자리를 비워 둡니다.
    <p className="flex min-h-11 flex-wrap items-center gap-x-2">
      {sword ? (
        <>
          <span className="text-ink-muted">{t('nearest')}</span>
          <Link
            href={`/swords/${sword.slug}`}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {localizeForLocale(sword, locale).name}
          </Link>
          {/* 벼린 설계를 통째로 넘겨, 비교 화면이 닮은 도검과 겹쳐 그립니다. */}
          <Link
            href={{ pathname: '/compare', query: { mine: designQuery(design), a: sword.slug } }}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {t('compare')}
          </Link>
        </>
      ) : null}
    </p>
  );
}

/** 하나만 고르는 선택지 묶음입니다. 네이티브 라디오라 화살표 키로도 고릅니다. */
function Choice<T extends string>({
  legend,
  options,
  value,
  onPick,
  label,
  color,
}: {
  legend: string;
  options: readonly T[];
  value: T;
  onPick: (value: T) => void;
  label: (value: T) => string;
  /** 색 견본을 함께 보여 줄 때 그 색입니다. */
  color?: (value: T) => string | undefined;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="pb-2 text-sm">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const swatch = color?.(option);
          return (
            <label
              key={option}
              className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 border border-line px-3 text-sm hover:bg-wall-raised has-checked:border-ink has-checked:bg-ink has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink"
            >
              <input
                type="radio"
                name={name}
                checked={option === value}
                onChange={() => onPick(option)}
                // 눈에는 칸 전체가 버튼처럼 보이고, 실제 라디오는 칸을 덮은 채 비칩니다.
                className="absolute inset-0 cursor-pointer appearance-none focus-visible:outline-none"
              />
              {swatch ? (
                <span
                  aria-hidden="true"
                  className="size-4 rounded-full border border-wall outline outline-input"
                  style={{ backgroundColor: swatch }}
                />
              ) : null}
              {label(option)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** 길이를 고르는 막대입니다. 지금 값을 오른쪽에 적고, 화면 낭독기에도 단위까지 읽어 줍니다. */
function Range({
  name,
  design,
  onChange,
}: {
  name: RangeKey;
  design: ForgeDesign;
  onChange: (patch: Partial<ForgeDesign>) => void;
}) {
  const t = useTranslations('Forge');
  const locale = useLocale() as Locale;
  const id = useId();
  // 두께는 몇 밀리미터 차이라 cm로 적으면 반올림돼 바뀐 것이 보이지 않습니다.
  const text = name === 'thickness' ? `${design[name]} mm` : formatLength(design[name], locale);
  return (
    <div className="grid grid-cols-[1fr_auto] gap-x-4 text-sm">
      <label htmlFor={id}>{t(name)}</label>
      <span aria-hidden="true" className="tabular-nums">
        {text}
      </span>
      <input
        id={id}
        type="range"
        {...RANGES[name]}
        value={design[name]}
        aria-valuetext={text}
        onChange={(event) => onChange({ [name]: event.target.valueAsNumber })}
        className="col-span-2 h-11 w-full cursor-pointer accent-ink"
      />
    </div>
  );
}
