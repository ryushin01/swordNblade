// 'use client': 입장 여부를 state로 들고 있는 클라이언트 컴포넌트입니다.
'use client';

// ReactNode: 그릴 수 있는 모든 것의 타입, useEffect: 그린 뒤 실행, useState: 상태.
import { type ReactNode, useEffect, useState } from 'react';

// 입장 쿠키를 남기는 함수입니다.
import { rememberIntroEntered } from '../model/intro';
// 3D 검 인트로 무대입니다.
import { IntroStage } from './intro-stage';

/**
 * 첫 화면을 인트로(3D 검)와 검의 회랑으로 나눕니다. 인트로가 떠 있는 동안 목록은 그리지 않아 아래로 내려갈 수 없고,
 * [쇼핑몰 입장하기]를 누르면 목록(children)으로 바뀌며 초점이 목록 제목(#wall-title)으로 갑니다.
 * modelUrl은 서버가 교체 폴더에서 찾은 3D 모델 주소입니다(없으면 기본 모델).
 * children은 서버가 미리 그려 넘긴 목록입니다. 클라이언트 컴포넌트가 서버 컴포넌트를 children으로 받아 "보여 줄지"만 정하는 패턴입니다.
 */
export function IntroGate({ children, modelUrl }: { children: ReactNode; modelUrl?: string }) {
  // 입장했는지입니다. 처음에는 false라 인트로를 보여 줍니다.
  const [entered, setEntered] = useState(false);

  // 입장한 뒤(목록이 화면에 그려진 뒤) 맨 위로 올리고 초점을 목록 제목으로 옮깁니다.
  useEffect(() => {
    // 아직 입장 전이면 아무것도 하지 않습니다. entered는 버튼을 눌러야만 true가 되므로, 이 아래는 "방금 입장했을 때" 한 번만 실행됩니다.
    if (!entered) return;
    window.scrollTo(0, 0);
    document.getElementById('wall-title')?.focus();
  }, [entered]);

  // 입장했으면 목록을 그립니다.
  if (entered) return children;
  return (
    <IntroStage
      modelUrl={modelUrl}
      // 입장 버튼을 누르면: 쿠키를 남기고(다음에는 서버가 인트로를 건너뜀) 목록으로 바꿉니다.
      onEnter={() => {
        rememberIntroEntered();
        setEntered(true);
      }}
    />
  );
}
