// createNavigation: next-intl이 주는 공장 함수로, 우리 주소 규칙(routing)을 아는 Link·router를 만들어 줍니다.
import { createNavigation } from 'next-intl/navigation';

// 지원 언어와 주소 규칙입니다.
import { routing } from './routing';

/**
 * 언어 경로(/en)를 알아서 붙이는 Link·router입니다. 앱 안 이동에는 next/link 대신 이것을 씁니다.
 * 예: 영어 화면에서 `<Link href="/cart">`를 쓰면 실제 주소는 `/en/cart`가 됩니다.
 */
// 객체에서 필요한 것만 꺼내는 구조 분해 문법입니다.
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
