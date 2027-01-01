// 'use client': 브라우저 주소의 검색 조건을 읽으므로 클라이언트 컴포넌트입니다.
'use client';

// 주소의 ?뒤 값을 읽는 훅입니다.
import { useSearchParams } from 'next/navigation';

// 비교 화면 본체와 선택지 타입입니다.
import { CompareView, type SwordOption } from './compare-view';

/**
 * 정적 내보내기용입니다. 고른 도검(?a=&b=&c=)을 브라우저에서 읽습니다. 목록은 Mock API 값이 오면 채워집니다.
 * (정적 배포에는 요청을 받는 서버가 없어, 서버 컴포넌트가 searchParams를 읽을 수 없기 때문입니다.)
 */
export function CompareFromUrl({ options }: { options: SwordOption[] }) {
  // 지금 주소의 검색 조건입니다.
  const params = useSearchParams();
  // a·b·c 세 칸의 값을 읽어, 빈 값을 버리고(타입 가드), Set으로 중복을 없앱니다.
  const slugs = [
    ...new Set(['a', 'b', 'c'].map((key) => params.get(key)).filter((slug): slug is string => Boolean(slug))),
  ];
  // 서버가 준 도검이 없으므로 initialSwords는 비워 둡니다.
  return <CompareView slugs={slugs} options={options} initialSwords={[]} mine={params.get('mine')} />;
}
