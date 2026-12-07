// InputHTMLAttributes: <input>이 받는 모든 속성의 타입, useId: 서버·브라우저에서 같은 고유 id를 만들어 주는 훅입니다.
import { type InputHTMLAttributes, useId } from 'react';
// 번역 문구를 읽는 훅입니다.
import { useTranslations } from 'next-intl';

// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib/utils';

// <input>의 모든 속성에 우리만의 props를 더합니다.
export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  // 칸 위에 보이는 레이블입니다. placeholder로 대신하지 않습니다(입력하면 사라지므로).
  label: string;
  // 폼 제출 때 쓰이는 이름입니다.
  name: string;
  // 칸 아래 도움말입니다.
  hint?: string;
  // 오류 문구입니다. 있으면 칸이 오류 상태가 됩니다.
  error?: string;
}

/**
 * 레이블·도움말·오류를 input과 연결한 입력 칸입니다.
 * 연결(htmlFor·aria-describedby)이 있어야 화면 낭독기가 칸에 들어갔을 때 레이블과 도움말·오류를 함께 읽습니다.
 */
// `id: idProp`은 꺼내면서 이름을 바꾸는 문법이고, `...props`는 나머지 속성을 모읍니다.
export function TextField({ id: idProp, label, name, hint, error, className, required, ...props }: TextFieldProps) {
  // 'Common' 묶음의 번역을 읽습니다.
  const t = useTranslations('Common');
  // id를 주지 않아도 레이블과 연결되도록 고유 id를 만듭니다.
  const generatedId = useId();
  // 받은 id가 있으면 그것을, 없으면 만든 id를 씁니다.
  const id = idProp ?? generatedId;
  // 도움말이 있을 때만 그 요소의 id를 정합니다.
  const hintId = hint ? `${id}-hint` : undefined;
  // 오류가 있을 때만 그 요소의 id를 정합니다.
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={cn('grid gap-1.5', className)}>
      {/* htmlFor로 input과 연결합니다. 레이블을 눌러도 칸에 초점이 갑니다. */}
      <label htmlFor={id} className="text-sm">
        {label}
        {/* 필수 칸이면 '(필수)' 글자를 붙입니다. 별표나 색만으로 알리지 않습니다. */}
        {required ? <span className="text-danger"> {t('required')}</span> : null}
      </label>
      <input
        id={id}
        name={name}
        required={required}
        // 오류가 있으면 aria-invalid="true"를 붙여 화면 낭독기에 "잘못된 입력"임을 알립니다. 없으면 속성 자체를 뺍니다(undefined).
        aria-invalid={error ? true : undefined}
        // 도움말·오류의 id를 공백으로 이어 연결합니다. filter(Boolean)은 없는 값을 걸러 내고, 둘 다 없으면 속성을 뺍니다.
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        className={cn(
          // h-11(44px)과 text-base(16px)는 터치 기준이며, 16px 미만이면 iOS가 입력 때 화면을 확대합니다.
          'h-11 rounded-sm border border-input bg-wall-raised px-3 text-base text-ink placeholder:text-ink-muted',
          // 오류 상태는 색뿐 아니라 테두리 굵기로도 드러냅니다.
          'aria-invalid:border-danger aria-invalid:border-2',
        )}
        // 나머지 속성(type·autoComplete·defaultValue 등)을 그대로 전달합니다.
        {...props}
      />
      {/* 도움말이 있으면 칸 아래에 그립니다. */}
      {hint ? (
        <p id={hintId} className="text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
      {/* 오류가 있으면 칸 아래에 그립니다. */}
      {error ? (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
