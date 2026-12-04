'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

import { rememberIntroEntered } from '../model/intro';
import { IntroStage } from './intro-stage';

/**
 * 첫 화면을 인트로(3D 검)와 검의 회랑으로 나눕니다. 인트로가 떠 있는 동안 목록은 그리지 않아 아래로 내려갈 수 없고,
 * [쇼핑몰 입장하기]를 누르면 목록(children)으로 바뀌며 초점이 목록 제목(#wall-title)으로 갑니다.
 */
export function IntroGate({ children }: { children: ReactNode }) {
  const [entered, setEntered] = useState(false);
  const justEntered = useRef(false);

  useEffect(() => {
    if (!entered || !justEntered.current) return;
    window.scrollTo(0, 0);
    document.getElementById('wall-title')?.focus();
  }, [entered]);

  if (entered) return children;
  return (
    <IntroStage
      onEnter={() => {
        rememberIntroEntered();
        justEntered.current = true;
        setEntered(true);
      }}
    />
  );
}
