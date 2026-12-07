// 'use client': 보기 버튼의 켜짐 상태(state)가 있어 클라이언트 컴포넌트입니다.
'use client';

// useId: 고유 id 만들기, useState: 상태 만들기.
import { type InputHTMLAttributes, useId, useState } from 'react';
// 번역 문구를 읽는 훅입니다.
import { useTranslations } from 'next-intl';
// 눈 모양 아이콘입니다. 필요한 아이콘만 이름으로 가져와야 번들에 그 아이콘만 들어갑니다.
import { Eye, EyeOff } from 'lucide-react';

// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib/utils';

// <input> 속성에서 type만 빼고(Omit) 받습니다. type은 이 컴포넌트가 정하기 때문입니다.
export interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  // 오류 요약의 링크(#id)가 이 칸을 가리키므로 id는 꼭 받습니다.
  id: string;
  label: string;
  name: string;
  hint?: string;
  error?: string;
}

/**
 * 비밀번호 칸입니다. 붙여넣기와 자동 완성을 막지 않고(KWCAG 7.3.3), 보기 버튼으로 글자를 확인할 수 있습니다.
 * 버튼은 aria-pressed로 켜짐 상태를 알립니다.
 */
export function PasswordField({ id, label, name, hint, error, className, required, ...props }: PasswordFieldProps) {
  // 'Common' 묶음의 번역을 읽습니다.
  const t = useTranslations('Common');
  // 비밀번호를 글자로 보여 주는 중인지입니다.
  const [visible, setVisible] = useState(false);
  // 보기 버튼의 고유 id입니다.
  const toggleId = useId();
  // 도움말·오류 요소의 id입니다(있을 때만).
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={cn('grid gap-1.5', className)}>
      {/* 레이블을 input과 연결합니다. */}
      <label htmlFor={id} className="text-sm">
        {label}
        {required ? <span className="text-danger"> {t('required')}</span> : null}
      </label>
      {/* 칸과 보기 버튼을 옆으로 나란히 붙입니다. */}
      <div className="flex">
        <input
          id={id}
          name={name}
          // 보기를 켜면 text, 끄면 password로 바꿉니다.
          type={visible ? 'text' : 'password'}
          required={required}
          // 오류가 있으면 "잘못된 입력"임을 알립니다.
          aria-invalid={error ? true : undefined}
          // 도움말·오류를 칸과 연결합니다.
          aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
          className={cn(
            'h-11 min-w-0 flex-1 rounded-l-sm border border-input bg-wall-raised px-3 text-base text-ink',
            'aria-invalid:border-danger aria-invalid:border-2',
          )}
          // 나머지 속성(autoComplete 등)을 그대로 전달합니다.
          {...props}
        />
        <button
          id={toggleId}
          // type="button"을 꼭 적습니다. 폼 안의 버튼은 기본이 submit이라, 빼면 누를 때 폼이 제출됩니다.
          type="button"
          // aria-pressed: 켜고 끄는 버튼의 현재 상태를 화면 낭독기에 알립니다.
          aria-pressed={visible}
          // aria-controls: 이 버튼이 어느 칸을 바꾸는지 알립니다.
          aria-controls={id}
          // 이전 값을 받아 뒤집는 함수형 갱신입니다.
          onClick={() => setVisible((value) => !value)}
          // min-w-11·h-11(44px)로 손가락으로 누르기 좋게 합니다.
          className="inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-r-sm border border-l-0 border-input bg-wall-raised px-3 text-sm text-ink hover:bg-wall"
        >
          {/* 아이콘은 장식이라 숨기고(aria-hidden), 옆의 글자가 버튼 이름이 됩니다. */}
          {visible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
          {t('showPassword')}
        </button>
      </div>
      {/* 도움말이 있으면 그립니다. */}
      {hint ? (
        <p id={hintId} className="text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
      {/* 오류가 있으면 그립니다. */}
      {error ? (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
