'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { SWORD_CATEGORIES, type SwordCategory } from '@snb/domain';

import { toPage, toSale, toSwordKind, toSwordSort } from '@/entities/sword';
import { firstParam } from '@/shared/lib';

import { INTRO_ENTERED_COOKIE } from '../model/intro';
import { HomeBody } from './home-body';
import { IntroGate } from './intro-gate';

import type { WallView } from './sword-wall';

const readEntered = () => document.cookie.split('; ').includes(`${INTRO_ENTERED_COOKIE}=1`);

/**
 * 정적 내보내기용 첫 화면. 서버가 검색 조건·쿠키를 읽을 수 없어 브라우저에서 주소(?category=&q=…)와 입장 쿠키를 읽어 그립니다.
 * 서버가 그린 목록(initialView)은 조건이 없을 때만 맞으므로 그때만 씁니다. 조건이 있으면 Mock API 값이 올 때까지 빈 칸을 보여 줍니다.
 */
export function StaticHome({ initialView }: { initialView: WallView }) {
  const params = useSearchParams();
  const [entered] = useState(readEntered);
  const raw = (key: string) => firstParam(params.getAll(key));
  const categoryParam = raw('category');
  const category = SWORD_CATEGORIES.find((value): value is SwordCategory => value === categoryParam);
  const q = (raw('q') ?? '').trim().slice(0, 50);
  const sort = toSwordSort(raw('sort'));
  const kind = toSwordKind(raw('kind'));
  const sale = toSale(raw('sale'));
  const page = toPage(raw('page'));

  const bare = params.size === 0;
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
  return bare && !entered ? <IntroGate>{body}</IntroGate> : body;
}
