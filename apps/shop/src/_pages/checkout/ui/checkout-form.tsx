// 'use client': 입력값과 제출을 다루는 폼이라 클라이언트 컴포넌트입니다.
'use client';

// FormEvent: 제출 이벤트의 타입, useState: 상태.
import { type FormEvent, useState } from 'react';
// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 국가 코드·금액 형식·주문 타입입니다.
import { type CountryCode, formatKRW, type Locale, type Order } from '@snb/domain';
// 중복 제출을 막는 잠금 훅입니다(공용 패키지).
import { useSubmitLock } from '@snb/react-kit';

// 주문을 만드는 요청 훅입니다.
import { useCreateOrder } from '@/entities/order';
// 로그인한 회원 정보입니다(이름·이메일 미리 채우기).
import { useMe } from '@/entities/session';
// 실패 응답 오류 클래스입니다. 실패 이유(code)를 담고 있습니다.
import { ApiRequestError } from '@/shared/api';
// 언어 경로를 붙여 주는 Link입니다.
import { Link } from '@/shared/i18n';
// 클래스 이름을 합치는 도우미입니다.
import { cn } from '@/shared/lib';
// 버튼·오류 요약·입력 칸과, 오류 요약으로 초점을 옮기는 훅입니다.
import { Button, ErrorSummary, TextField, useErrorFocus } from '@/shared/ui';

// 주문서 값·오류 타입, 칸 순서, 검사 함수입니다.
import { type CheckoutErrors, type CheckoutValues, FIELD_ORDER, validateCheckout } from '../model/validate';

// 칸의 DOM id를 만듭니다. 오류 요약의 링크(#checkout-email)가 이 id로 갑니다.
const fieldId = (field: keyof CheckoutValues) => `checkout-${field}`;

interface CheckoutFormProps {
  // 배송 국가입니다.
  destination: CountryCode;
  // 주문할 도검과 수량입니다.
  lines: Array<{ swordId: string; quantity: number }>;
  // 소지 허가 확인이 필요한지입니다.
  needsPermit: boolean;
  // 배송 국가에 맞는 소지 허가 안내문입니다.
  permitNote: string;
  // 주문 요약에 보이는 결제 금액입니다. 서버가 다시 계산한 금액과 다르면 주문하지 않고 바뀐 금액을 알립니다.
  expectedTotal: number;
  // 도검 id → 화면 언어의 이름입니다. 재고 부족으로 주문하지 못했을 때 어느 도검인지 알리는 데 씁니다.
  swordNames: Record<string, string>;
  // 주문이 성공하면 불립니다.
  onPlaced: (order: Order) => void;
}

// 처음의 빈 주문서입니다.
const INITIAL: CheckoutValues = {
  name: '',
  email: '',
  phone: '',
  postalCode: '',
  address: '',
  paymentMethod: '',
  permitConfirmed: false,
};

/**
 * 주문서 폼입니다. 받는 분 정보·결제 수단·소지 허가 확인을 받아 주문을 만듭니다.
 * 오류는 칸 옆과 맨 위 오류 요약에 함께 보여 주고, 요약으로 초점을 옮깁니다.
 */
export function CheckoutForm({
  destination,
  lines,
  needsPermit,
  permitNote,
  expectedTotal,
  swordNames,
  onPlaced,
}: CheckoutFormProps) {
  // 번역 묶음과 화면 언어입니다.
  const t = useTranslations('Checkout');
  const common = useTranslations('Common');
  const locale = useLocale() as Locale;
  // 칸에 오류가 있으면 그 칸의 오류 문구를, 없으면 undefined를 돌려줍니다.
  const errorText = (field: keyof CheckoutValues) => (errors[field] ? t(`errors.${field}`) : undefined);
  // 입력값 전체를 한 객체로 관리합니다.
  const [values, setValues] = useState<CheckoutValues>(INITIAL);
  // 틀린 칸의 표시입니다.
  const [errors, setErrors] = useState<CheckoutErrors>({});
  // 오류 요약의 제목 문구입니다. null이면 요약을 그리지 않습니다.
  const [message, setMessage] = useState<string | null>(null);
  // 재고 부족처럼 장바구니에서 고쳐야 하는 오류면 오류 요약에 장바구니 링크를 붙입니다.
  const [fixInCart, setFixInCart] = useState(false);
  // 오류 요약을 가리키는 ref와, 그리로 초점을 옮기는 함수입니다.
  const { ref: summaryRef, moveFocus } = useErrorFocus();
  // 제출 중인지 표시하는 잠금입니다(빠른 연속 클릭 방지).
  const lock = useSubmitLock();
  // 주문 요청입니다.
  const createOrder = useCreateOrder();
  // 로그인한 회원 정보입니다.
  const me = useMe();
  // 어느 회원의 정보로 미리 채웠는지 기억합니다.
  const [prefilledFor, setPrefilledFor] = useState<string | null>(null);

  // 로그인한 회원이면 비어 있는 이름·이메일을 회원 정보로 한 번 채웁니다.
  // useEffect 대신 "렌더 중에 state를 맞추는" React 공식 패턴입니다. effect로 하면 빈 화면을 한 번 그린 뒤 다시 그리지만,
  // 이 방식은 React가 화면에 내보내기 전에 바로 다시 렌더합니다. 조건(prefilledFor)이 있어 한 번만 실행됩니다.
  if (me.data && prefilledFor !== me.data.id) {
    const user = me.data;
    // 같은 회원으로 다시 채우지 않도록 기억합니다.
    setPrefilledFor(user.id);
    setValues((current) => ({
      ...current,
      // 이미 적은 값이 있으면 그대로 두고(||의 왼쪽), 비어 있을 때만 회원 정보를 넣습니다.
      name: current.name || user.name,
      email: current.email || user.email,
    }));
  }

  // 칸 하나의 값을 바꿉니다. <K extends keyof …>로 "키와 그 키의 값 타입"을 짝지어, 잘못된 타입의 값을 넣지 못하게 합니다.
  const update = <K extends keyof CheckoutValues>(key: K, value: CheckoutValues[K]) =>
    // 나머지 값은 그대로 두고 해당 칸만 바꾼 새 객체를 만듭니다. [key]는 변수에 담긴 이름을 키로 쓰는 문법입니다.
    setValues((current) => ({ ...current, [key]: value }));

  // 오류를 화면에 보여 주고 오류 요약으로 초점을 옮깁니다.
  const showErrors = (next: CheckoutErrors, nextMessage: string, cartLink = false) => {
    setErrors(next);
    setMessage(nextMessage);
    setFixInCart(cartLink);
    moveFocus();
  };

  // 폼을 제출하면 불립니다.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // 브라우저의 기본 동작(페이지 새로 고침)을 막습니다.
    event.preventDefault();
    // 결제 요청 중에는 다시 보내지 않습니다. isPending은 다음 렌더에야 바뀌므로 빠른 연속 클릭은 ref로 막습니다.
    if (lock.isLocked() || createOrder.isPending) return;

    // 먼저 브라우저에서 검사합니다.
    const nextErrors = validateCheckout(values, needsPermit);
    // 틀린 칸이 있으면 보여 주고 끝냅니다.
    if (Object.keys(nextErrors).length > 0) {
      showErrors(nextErrors, t('checkError'));
      return;
    }

    // 잠그고, 이전 오류를 지운 뒤 주문을 보냅니다.
    lock.acquire();
    setErrors({});
    setMessage(null);
    createOrder.mutate(
      {
        destination,
        lines,
        // 검사를 통과했으므로 ''가 아닙니다. 타입을 주문의 결제 수단으로 좁힙니다.
        paymentMethod: values.paymentMethod as Order['paymentMethod'],
        permitConfirmed: values.permitConfirmed,
        // 화면에 보인 금액을 함께 보내, 서버가 계산한 금액과 다르면 거절하게 합니다.
        expectedTotal,
        customer: {
          // 앞뒤 공백을 지워 보냅니다.
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          postalCode: values.postalCode.trim(),
          address: values.address.trim(),
        },
      },
      {
        // 성공하면 화면을 떠나므로 잠금을 풀지 않습니다. 실패했을 때만 다시 보낼 수 있습니다.
        onSuccess: onPlaced,
        onError: (error) => {
          // 실패했으니 다시 제출할 수 있게 잠금을 풉니다.
          lock.release();
          // 실패 이유에 따라 안내를 달리합니다.
          if (error instanceof ApiRequestError && error.code === 'price-changed' && error.total !== undefined) {
            // 금액이 바뀜: 주문하지 않았습니다. 주문 요약이 새 금액으로 바뀌고, 고객이 확인한 뒤 다시 결제하면 주문합니다.
            showErrors({}, t('priceChanged', { total: formatKRW(error.total, locale) }));
          } else if (error instanceof ApiRequestError && error.code === 'out-of-stock') {
            // 재고 부족: 주문하는 사이 품절되거나 재고가 줄었습니다. 다시 결제해도 되지 않으므로 장바구니에서 고치게 안내합니다.
            // 어느 도검인지 이름을 찾습니다.
            const name = error.swordId ? swordNames[error.swordId] : undefined;
            const stock = error.stock ?? 0;
            // 이름을 모르면 일반 안내를, 알면 '남은 n점' 또는 '품절'로 알립니다.
            let text = t('blocked');
            if (name) text = stock > 0 ? t('outOfStock', { name, stock }) : t('soldOut', { name });
            showErrors({}, text, true);
          } else if (error instanceof ApiRequestError && Object.keys(error.fields).length > 0) {
            // 입력값 오류: 서버가 알려 준 칸만 표시하고, 안내 문구는 화면 언어로 씁니다.
            const fields = FIELD_ORDER.filter((field) => field in error.fields);
            showErrors(Object.fromEntries(fields.map((field) => [field, true])), t('checkError'));
          } else {
            // 그 밖의 오류(네트워크 등)는 일반 안내를 보여 줍니다.
            showErrors({}, t('genericError'));
          }
        },
      },
    );
  };

  // 틀린 칸을 화면 순서대로 정리합니다.
  const errorList = FIELD_ORDER.filter((field) => errors[field]);
  // 결제 수단·확인란 오류 문구의 id입니다. aria-describedby로 연결하는 데 씁니다.
  const paymentErrorId = errors.paymentMethod ? `${fieldId('paymentMethod')}-error` : undefined;
  const permitErrorId = errors.permitConfirmed ? `${fieldId('permitConfirmed')}-error` : undefined;

  return (
    // noValidate: 브라우저 기본 말풍선 검사를 끄고 우리 오류 안내를 씁니다. aria-busy: 요청 중임을 알립니다.
    <form noValidate onSubmit={handleSubmit} className="grid gap-8" aria-busy={createOrder.isPending}>
      {/* 오류가 있으면 맨 위에 오류 요약을 그립니다. */}
      {message ? (
        <ErrorSummary
          id="checkout-error-title"
          summaryRef={summaryRef}
          message={message}
          // 틀린 칸마다 '이름: 오류 문구'와 그 칸으로 가는 링크를 만듭니다.
          items={errorList.map((field) => ({
            fieldId: fieldId(field),
            text: `${t(`fields.${field}`)}: ${errorText(field)}`,
          }))}
        >
          {/* 장바구니에서 고쳐야 하는 오류면 장바구니 링크를 덧붙입니다. */}
          {fixInCart ? (
            <Link href="/cart" className="inline-block min-h-6 py-0.5 underline underline-offset-4">
              {t('toCart')}
            </Link>
          ) : null}
        </ErrorSummary>
      ) : null}

      {/* <fieldset>과 <legend>로 관련 칸을 묶고 묶음의 이름을 붙입니다. 화면 낭독기가 '받는 분, 이름'처럼 읽습니다. */}
      <fieldset className="grid gap-4">
        <legend className="mb-2 text-lg text-carved">{t('recipient')}</legend>
        <TextField
          id={fieldId('name')}
          label={t('fields.name')}
          name="name"
          // autoComplete: 브라우저가 저장된 이름·이메일·주소를 자동으로 채울 수 있게 합니다(KWCAG 입력 도움).
          autoComplete="name"
          required
          // value와 onChange를 함께 주는 제어 입력입니다.
          value={values.name}
          error={errorText('name')}
          onChange={(event) => update('name', event.target.value)}
        />
        {/* 넓은 화면에서는 이메일과 전화번호를 두 칸으로 나란히 둡니다. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id={fieldId('email')}
            label={t('fields.email')}
            name="email"
            // type="email": 모바일에서 @가 있는 자판이 뜹니다.
            type="email"
            autoComplete="email"
            required
            hint={t('emailHint')}
            value={values.email}
            error={errorText('email')}
            onChange={(event) => update('email', event.target.value)}
          />
          <TextField
            id={fieldId('phone')}
            label={t('fields.phone')}
            name="phone"
            type="tel"
            autoComplete="tel"
            // inputMode="tel": 모바일에서 숫자 자판이 뜹니다.
            inputMode="tel"
            required
            hint={t('phoneHint')}
            value={values.phone}
            error={errorText('phone')}
            onChange={(event) => update('phone', event.target.value)}
          />
        </div>
        {/* 우편번호(좁게)와 주소(넓게)를 나란히 둡니다. */}
        <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
          <TextField
            id={fieldId('postalCode')}
            label={t('fields.postalCode')}
            name="postalCode"
            autoComplete="postal-code"
            required
            value={values.postalCode}
            error={errorText('postalCode')}
            onChange={(event) => update('postalCode', event.target.value)}
          />
          <TextField
            id={fieldId('address')}
            label={t('fields.address')}
            name="address"
            autoComplete="street-address"
            required
            value={values.address}
            error={errorText('address')}
            onChange={(event) => update('address', event.target.value)}
          />
        </div>
      </fieldset>

      {/* 결제 수단 묶음입니다. 오류 문구를 묶음 전체와 연결합니다. */}
      <fieldset className="grid gap-2" aria-describedby={paymentErrorId}>
        <legend className="mb-2 text-lg text-carved">
          {t('payment')} <span className="text-base text-danger">{common('required')}</span>
        </legend>
        {/* 두 선택지를 배열로 두고 돌며 라디오 버튼을 그립니다. `as const`로 값이 'card' | 'transfer'로 좁혀집니다. */}
        {(
          [
            ['card', t('card')],
            ['transfer', t('transfer')],
          ] as const
        ).map(([value, label], index) => (
          // <label>로 감싸면 글자를 눌러도 선택됩니다. min-h-11로 누르기 좋은 높이를 줍니다.
          <label key={value} className="flex min-h-11 items-center gap-3">
            <input
              type="radio"
              // 같은 name의 라디오끼리 한 묶음이 되어 하나만 고를 수 있습니다.
              name="paymentMethod"
              value={value}
              // 오류 요약의 링크가 첫 번째 라디오로 가도록 첫 번째에만 id를 붙입니다.
              id={index === 0 ? fieldId('paymentMethod') : undefined}
              checked={values.paymentMethod === value}
              onChange={() => update('paymentMethod', value)}
              // accent-…: 체크 표시 색을 사이트의 잉크 색으로 맞춥니다.
              className="size-5 accent-[var(--ink)]"
            />
            {label}
          </label>
        ))}
        {/* 결제 수단을 고르지 않았을 때의 오류 문구입니다. */}
        {errors.paymentMethod ? (
          <p id={paymentErrorId} className="text-sm text-danger">
            {errorText('paymentMethod')}
          </p>
        ) : null}
        {/* 실제 결제가 아니라는 안내입니다. */}
        <p className="text-sm text-ink-muted">{t('mockNote')}</p>
      </fieldset>

      {/* 소지 허가가 필요한 주문에만 확인란을 보여 줍니다. */}
      {needsPermit ? (
        <fieldset className="grid gap-3 rounded-sm border border-line bg-wall-raised/60 p-4">
          <legend className="px-1 text-lg text-carved">{t('permitLegend')}</legend>
          {/* 배송 국가에 맞는 안내문입니다. 아래 확인란이 이 글을 설명으로 읽습니다. */}
          <p id="permit-note" className="text-sm leading-relaxed">
            {permitNote}
          </p>
          <label className="flex min-h-11 items-start gap-3">
            <input
              type="checkbox"
              id={fieldId('permitConfirmed')}
              checked={values.permitConfirmed}
              onChange={(event) => update('permitConfirmed', event.target.checked)}
              // 체크하지 않고 제출했으면 "잘못된 입력"임을 알립니다.
              aria-invalid={errors.permitConfirmed ? true : undefined}
              // 안내문과 오류 문구를 확인란과 연결합니다.
              aria-describedby={['permit-note', permitErrorId].filter(Boolean).join(' ')}
              className="mt-1 size-5 shrink-0 accent-[var(--ink)]"
            />
            <span>
              {t('permitConfirm')} <span className="text-danger">{common('required')}</span>
            </span>
          </label>
          {/* 확인란 오류 문구입니다. */}
          {errors.permitConfirmed ? (
            <p id={permitErrorId} className="text-sm text-danger">
              {errorText('permitConfirmed')}
            </p>
          ) : null}
        </fieldset>
      ) : null}

      <Button
        // type="submit": 누르면 폼의 onSubmit이 실행됩니다. Enter 키로도 제출됩니다.
        type="submit"
        size="lg"
        // 요청 중에는 비활성화하고 글자도 '주문하는 중'으로 바꿉니다.
        disabled={createOrder.isPending}
        className={cn('h-12 rounded-sm text-base small-caps', createOrder.isPending && 'cursor-progress')}
      >
        {createOrder.isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
