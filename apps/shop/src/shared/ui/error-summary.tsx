// 'use client': 초점을 옮기려고 훅(useEffect·useState)을 쓰므로 클라이언트 파일입니다.
'use client';

// ReactNode: 화면에 그릴 수 있는 모든 것의 타입, RefObject: ref의 타입입니다.
import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';

// 요약 목록의 한 줄입니다.
export interface ErrorSummaryItem {
  // 틀린 칸의 id입니다. 링크(#id)를 누르면 그 칸으로 갑니다.
  fieldId: string;
  // 보여 줄 오류 문구입니다.
  text: string;
}

/**
 * 오류 요약으로 초점을 옮기는 훅입니다. moveFocus를 부르면 요약이 화면에 그려진 "뒤에" 초점을 옮깁니다.
 * 같은 오류가 반복돼도 다시 옮기도록 횟수(tick)로 구분합니다.
 * 왜 바로 focus()를 부르지 않나요? 제출 직후에는 요약이 아직 화면에 없어서(다음 렌더에 생김) 옮길 대상이 없습니다.
 */
export function useErrorFocus(): { ref: RefObject<HTMLDivElement | null>; moveFocus: () => void } {
  // 오류 요약 요소를 가리킬 ref입니다.
  const ref = useRef<HTMLDivElement>(null);
  // moveFocus를 부른 횟수입니다. 숫자가 바뀌면 아래 effect가 다시 실행됩니다.
  const [tick, setTick] = useState(0);
  // 화면을 그린 뒤 실행됩니다. tick이 0이면(처음 그릴 때) 아무것도 하지 않습니다.
  useEffect(() => {
    if (tick > 0) ref.current?.focus();
  }, [tick]);
  // 횟수를 1 올려 "그린 뒤에 초점을 옮겨라"고 예약합니다. 함수형 갱신(value => value + 1)은 항상 최신 값에서 계산합니다.
  return { ref, moveFocus: () => setTick((value) => value + 1) };
}

/**
 * 폼 제출 오류 상태를 한데 묶은 훅입니다. 로그인·가입·주문 조회 폼이 똑같이 쓰던 코드를 공통으로 뺐습니다.
 * - errors: 칸 이름 → 오류 문구(틀린 칸만 들어 있음)
 * - message: 오류 요약의 제목(null이면 요약을 그리지 않음)
 * - summaryRef: <ErrorSummary>에 넘길 ref
 * - show(칸별 오류, 제목): 오류를 화면에 보여 주고 요약으로 초점을 옮김
 * - clear(): 오류를 모두 지움(다시 제출할 때)
 * <Field extends string>은 제네릭입니다. 폼마다 칸 이름('email' | 'password' 등)을 알려 주면 오타를 타입 검사가 잡아 줍니다.
 */
export function useFormErrors<Field extends string>() {
  // 칸별 오류 문구입니다. Partial<Record<…>>라 오류가 없는 칸은 아예 없습니다.
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  // 오류 요약의 제목입니다.
  const [message, setMessage] = useState<string | null>(null);
  // 요약 요소의 ref와, 그린 뒤 그리로 초점을 옮기는 함수입니다.
  const { ref: summaryRef, moveFocus } = useErrorFocus();
  // 오류를 보여 줍니다. state 두 개를 연달아 바꿔도 React가 한 번의 렌더로 묶어 처리합니다(자동 배치).
  const show = (nextErrors: Partial<Record<Field, string>>, nextMessage: string) => {
    setErrors(nextErrors);
    setMessage(nextMessage);
    moveFocus();
  };
  // 오류를 지웁니다.
  const clear = () => {
    setErrors({});
    setMessage(null);
  };
  return { errors, message, summaryRef, show, clear };
}

/**
 * 제출 오류를 한곳에 모아 보여 주는 요약입니다(KWCAG: 오류를 글자로 알리고 고칠 곳으로 안내).
 * role="alert"라 나타나는 순간 화면 낭독기가 읽고, 초점도 이리로 옮겨 키보드 사용자가 바로 틀린 칸으로 갈 수 있습니다.
 */
export function ErrorSummary({
  id,
  summaryRef,
  message,
  items,
  children,
}: {
  // 제목 요소의 id입니다. aria-labelledby로 요약의 이름이 됩니다.
  id: string;
  // useErrorFocus가 준 ref입니다.
  summaryRef: RefObject<HTMLDivElement | null>;
  // 요약 제목(무엇이 잘못됐는지)입니다.
  message: string;
  // 틀린 칸 목록입니다. 비어 있으면 제목만 보여 줍니다.
  items: ErrorSummaryItem[];
  // 칸으로 가는 링크 말고, 고칠 곳으로 가는 링크(예: 장바구니)를 넣는 자리입니다.
  children?: ReactNode;
}) {
  return (
    <div
      // ref를 일반 prop처럼 붙입니다(React 19).
      ref={summaryRef}
      // tabIndex={-1}: Tab 순서에는 넣지 않지만 코드로 초점을 줄 수 있게 합니다.
      tabIndex={-1}
      // role="alert": 나타나면 화면 낭독기가 하던 말을 멈추고 바로 읽습니다.
      role="alert"
      aria-labelledby={id}
      className="rounded-sm border-2 border-danger bg-wall-raised p-4 text-danger"
    >
      <h2 id={id} className="text-base">
        {message}
      </h2>
      {/* 틀린 칸이 있을 때만 목록을 그립니다. `조건 ? A : null`은 React에서 "조건부로 그리기"의 기본 모양입니다. */}
      {items.length > 0 ? (
        <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm">
          {items.map((item) => (
            // key: 목록 항목을 구분하는 고유값입니다. React가 어떤 항목이 바뀌었는지 알아냅니다.
            <li key={item.fieldId}>
              {/* 같은 화면 안의 칸으로 가는 링크입니다. min-h-6(24px)은 조작 크기 기준입니다. */}
              <a href={`#${item.fieldId}`} className="inline-block min-h-6 py-0.5 underline underline-offset-4">
                {item.text}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {/* 추가 안내(링크 등)가 있으면 아래에 붙입니다. */}
      {children ? <p className="mt-2 text-sm">{children}</p> : null}
    </div>
  );
}
