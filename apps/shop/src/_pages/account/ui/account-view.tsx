// 'use client': 로그인 토큰(브라우저 저장소)에 따라 달라지는 화면이라 클라이언트 컴포넌트입니다.
'use client';

// 언어와 번역을 읽는 훅입니다.
import { useLocale, useTranslations } from 'next-intl';

// 고객이 취소할 수 있는 상태인지 판정하는 함수, 금액 형식, 주문 상태 이름 등입니다.
import { canCustomerCancel, formatKRW, type Locale, type Order, orderStatusLabel } from '@snb/domain';

// 로그아웃·회원 정보·내 주문 훅과 세션 저장소입니다.
import { useLogout, useMe, useMyOrders, useSessionHydrated, useSessionStore } from '@/entities/session';
// 언어 경로를 붙여 주는 Link와 router입니다.
import { Link, useRouter } from '@/shared/i18n';
// shadcn/ui 버튼입니다.
import { Button } from '@/shared/ui';

// 이 화면에서만 쓰는 조각들입니다(프로필 사진, 주문 취소).
import { AvatarField } from './avatar-field';
import { CancelOrder } from './cancel-order';

/**
 * 내 주문 목록의 한 줄입니다. 이 파일 안에서만 씁니다.
 */
function OrderItem({ order }: { order: Order }) {
  // 'Account' 묶음의 번역과 화면 언어입니다.
  const t = useTranslations('Account');
  const locale = useLocale() as Locale;
  // 첫 상품과 나머지를 나눕니다. `[first, ...rest]`는 배열 구조 분해입니다.
  const [first, ...rest] = order.lines;
  // 상품이 여러 개면 '쌍수도 외 2건'처럼, 하나면 이름만 씁니다.
  const items = rest.length > 0 ? t('itemsCount', { name: first?.name ?? '', rest: rest.length }) : (first?.name ?? '');
  // 주문 날짜를 화면 언어에 맞는 형식으로 바꿉니다. Intl.DateTimeFormat은 브라우저에 내장된 날짜 형식 도구입니다.
  const date = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'medium' }).format(
    new Date(order.createdAt),
  );
  return (
    <li className="grid gap-1 border-b border-line py-4 last:border-b-0">
      <p className="flex flex-wrap items-baseline justify-between gap-x-4">
        {/* 주문 확인 화면으로 가는 링크입니다. min-h-6(24px)은 글 속 링크의 최소 조작 크기입니다. */}
        <Link href={`/orders/${order.id}`} className="inline-block min-h-6 underline underline-offset-4">
          {t('orderLink', { id: order.id })}
        </Link>
        {/* 주문 상태(결제 완료·배송 중 등)를 화면 언어로 보여 줍니다. */}
        <span className="text-sm small-caps">{orderStatusLabel(order.status, locale)}</span>
      </p>
      {/* 날짜·상품·합계를 한 문장으로 보여 줍니다. */}
      <p className="text-sm text-ink-muted">
        {t('orderSummary', { date, items, total: formatKRW(order.amounts.total, locale) })}
      </p>
      {/* 아직 취소할 수 있는 상태일 때만 취소 버튼을 보여 줍니다. */}
      {canCustomerCancel(order.status) ? <CancelOrder orderId={order.id} /> : null}
    </li>
  );
}

/**
 * 내 계정: 회원 정보, 로그아웃, 내 주문. 로그인하지 않았으면 로그인 링크를 보여 줍니다.
 * 상태가 여러 가지(불러오는 중 → 오류 → 로그인 필요 → 정상)라서, 위에서부터 하나씩 "이른 반환"으로 걸러 냅니다.
 */
export function AccountView() {
  // 번역 묶음과 화면 언어입니다.
  const t = useTranslations('Account');
  const auth = useTranslations('Auth');
  const locale = useLocale() as Locale;
  // 로그아웃한 뒤 첫 화면으로 보내는 데 씁니다.
  const router = useRouter();
  // 저장된 토큰을 불러왔는지입니다.
  const hydrated = useSessionHydrated();
  // 로그인 토큰입니다.
  const token = useSessionStore((state) => state.token);
  // 회원 정보·내 주문·로그아웃 요청입니다.
  const me = useMe();
  const orders = useMyOrders();
  const logout = useLogout();

  // 토큰을 아직 못 읽었거나, 토큰은 있는데 회원 정보를 받는 중이면 "불러오는 중"입니다.
  if (!hydrated || (token && me.isPending)) {
    return (
      // role="status": 화면 낭독기에 상태를 조용히 알립니다.
      <p role="status" className="text-center text-ink-muted">
        {t('loading')}
      </p>
    );
  }

  // 토큰은 있는데 네트워크·서버 오류로 못 불러온 경우입니다. 로그아웃 상태로 안내하지 않습니다.
  if (token && me.isError) {
    return (
      // role="alert": 오류는 바로 읽어 줍니다.
      <div role="alert" className="grid justify-items-center gap-4 text-center">
        <p>{t('loadError')}</p>
        {/* 다시 시도 버튼입니다. refetch는 같은 요청을 다시 보냅니다. */}
        <Button type="button" variant="outline" className="min-h-11 rounded-sm" onClick={() => void me.refetch()}>
          {t('retry')}
        </Button>
      </div>
    );
  }

  // 로그인하지 않은 경우입니다.
  if (!token || !me.data) {
    return (
      <div className="grid justify-items-center gap-4 text-center">
        <p>{t('needLogin')}</p>
        <p className="flex flex-wrap justify-center gap-4">
          {/* 로그인 뒤 이 화면으로 돌아오도록 next=/account를 붙입니다. */}
          <Link
            href={{ pathname: '/login', query: { next: '/account' } }}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {auth('submitLogin')}
          </Link>
          <Link href="/signup" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {auth('submitSignup')}
          </Link>
        </p>
      </div>
    );
  }

  // 여기부터는 로그인한 회원의 화면입니다.
  const user = me.data;
  // 가입일을 화면 언어에 맞는 긴 형식으로 바꿉니다.
  const joined = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'long' }).format(
    new Date(user.createdAt),
  );

  return (
    <div className="grid gap-10">
      {/* 회원 정보 구역입니다. aria-labelledby로 구역의 이름을 제목과 연결합니다. */}
      <section aria-labelledby="account-profile" className="grid gap-4">
        <h2 id="account-profile" className="text-carved text-xl">
          {t('profile')}
        </h2>
        {/* 프로필 사진 고르기·지우기입니다. */}
        <AvatarField user={user} />
        {/* 이름·이메일·가입일을 설명 목록(dl)으로 보여 줍니다. dt가 항목 이름, dd가 값입니다. */}
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="text-ink-muted">{auth('name')}</dt>
          <dd>{user.name}</dd>
          <dt className="text-ink-muted">{auth('email')}</dt>
          {/* 긴 이메일이 좁은 화면에서 넘치지 않게 줄바꿈을 허용합니다. */}
          <dd className="break-all">{user.email}</dd>
          <dt className="text-ink-muted">{t('joined')}</dt>
          <dd>{joined}</dd>
        </dl>
        <div>
          <Button
            type="button"
            variant="outline"
            // 요청 중에는 버튼을 눌러도 다시 보내지 않게 막습니다.
            disabled={logout.isPending}
            // 로그아웃 요청이 끝나면(성공·실패 모두) 첫 화면으로 보냅니다. replace는 뒤로 가기로 이 화면에 돌아오지 않게 합니다.
            onClick={() => logout.mutate(undefined, { onSettled: () => router.replace('/') })}
            className="min-h-11 rounded-sm small-caps"
          >
            {t('logout')}
          </Button>
        </div>
      </section>
      {/* 내 주문 구역입니다. */}
      <section aria-labelledby="account-orders" className="grid gap-2">
        {/* tabIndex={-1}: 주문을 취소하면 취소 영역이 사라지므로, 초점을 이 제목으로 옮길 수 있게 합니다(cancel-order.tsx). */}
        <h2 id="account-orders" tabIndex={-1} className="text-carved text-xl outline-none">
          {t('ordersTitle')}
        </h2>
        {/* 주문을 받는 중 → 주문이 있음 → 주문이 없음의 세 경우입니다. */}
        {orders.isPending ? (
          <p role="status" className="text-ink-muted">
            {t('loading')}
          </p>
        ) : orders.data && orders.data.length > 0 ? (
          <ul>
            {orders.data.map((order) => (
              <OrderItem key={order.id} order={order} />
            ))}
          </ul>
        ) : (
          <p className="text-ink-muted">{t('noOrders')}</p>
        )}
      </section>
    </div>
  );
}
