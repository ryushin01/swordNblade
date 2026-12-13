// 'use client': 브라우저 주소와 쿠키를 읽으므로 클라이언트 컴포넌트입니다.
'use client';

// 입장 여부를 처음 한 번 읽어 기억합니다.
import { useState } from 'react';
// 주소의 ?뒤 값을 읽는 훅입니다.
import { useSearchParams } from 'next/navigation';

// 분류 목록과 타입입니다.
import { SWORD_CATEGORIES, type SwordCategory } from '@snb/domain';

// 주소 값을 안전하게 읽는 함수들입니다.
import { toPage, toSale, toSwordKind, toSwordSort } from '@/entities/sword';
// 반복된 값에서 첫 값만 꺼내는 함수입니다.
import { firstParam } from '@/shared/lib';

// 입장 쿠키의 이름입니다.
import { INTRO_ENTERED_COOKIE } from '../model/intro';
// 검의 회랑과 인트로 문지기입니다.
import { HomeBody } from './home-body';
import { IntroGate } from './intro-gate';

// 타입만 가져옵니다.
import type { WallView } from './sword-wall';

// 입장 쿠키가 있는지 읽습니다. document.cookie는 '이름=값; 이름=값' 모양의 글자입니다.
const readEntered = () => document.cookie.split('; ').includes(`${INTRO_ENTERED_COOKIE}=1`);

/**
 * 정적 내보내기용 첫 화면입니다. 서버가 검색 조건·쿠키를 읽을 수 없어 브라우저에서 주소(?category=&q=…)와 입장 쿠키를 읽어 그립니다.
 * 서버가 그린 목록(initialView)은 조건이 없을 때만 맞으므로 그때만 씁니다. 조건이 있으면 Mock API 값이 올 때까지 빈 칸을 보여 줍니다.
 */
export function StaticHome({ initialView, modelUrl }: { initialView: WallView; modelUrl?: string }) {
  // 지금 주소의 검색 조건입니다.
  const params = useSearchParams();
  // 처음 그릴 때 한 번만 쿠키를 읽습니다. useState에 함수를 주면 처음에만 실행됩니다. 입장한 뒤에는 IntroGate가 화면을 바꾸므로 setter는 쓰지 않습니다.
  const [entered] = useState(readEntered);
  // 이름으로 값을 꺼냅니다(반복되면 첫 값).
  const raw = (key: string) => firstParam(params.getAll(key));
  // 서버 모드(home-page.tsx)와 같은 규칙으로 값을 검사합니다.
  const categoryParam = raw('category');
  const category = SWORD_CATEGORIES.find((value): value is SwordCategory => value === categoryParam);
  const q = (raw('q') ?? '').trim().slice(0, 50);
  const sort = toSwordSort(raw('sort'));
  const kind = toSwordKind(raw('kind'));
  const sale = toSale(raw('sale'));
  const page = toPage(raw('page'));

  // 검색 조건이 하나도 없는지입니다.
  const bare = params.size === 0;
  // 모든 조건이 기본값인지입니다. 그럴 때만 서버가 그린 목록을 씁니다.
  const isDefault = !category && !q && sort === 'recommended' && !kind && !sale && page === 1;
  const body = (
    <HomeBody
      category={category}
      q={q}
      sort={sort}
      kind={kind}
      sale={sale}
      page={page}
      initialView={isDefault ? initialView : undefined}
    />
  );
  // 조건 없이 처음 들어오면 3D 검 인트로만 보여 주고, 이번 세션에 이미 입장했거나 조건을 골라 들어오면 바로 목록부터 보입니다.
  return bare && !entered ? <IntroGate modelUrl={modelUrl}>{body}</IntroGate> : body;
}
