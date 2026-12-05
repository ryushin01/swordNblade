'use client';

import { useSearchParams } from 'next/navigation';

import { CompareView, type SwordOption } from './compare-view';

/** 정적 내보내기용. 고른 도검(?a=&b=&c=)을 브라우저에서 읽습니다. 목록은 Mock API 값이 오면 채워집니다. */
export function CompareFromUrl({ options }: { options: SwordOption[] }) {
  const params = useSearchParams();
  const slugs = [
    ...new Set(['a', 'b', 'c'].map((key) => params.get(key)).filter((slug): slug is string => Boolean(slug))),
  ];
  return <CompareView slugs={slugs} options={options} initialSwords={[]} />;
}
