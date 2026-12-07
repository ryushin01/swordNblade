// 다른 프로그램(여기서는 node 스크립트)을 실행하는 Node.js 기능입니다.
import { execFileSync } from 'node:child_process';
// Vitest 함수를 직접 가져옵니다.
import { describe, expect, it } from 'vitest';

describe('한글 웹 폰트', () => {
  it('화면 글자 파일에 소스의 한글·기호가 모두 들어 있다 (빠졌으면 pnpm --filter @snb/shop fonts)', () => {
    // 글꼴 검사 스크립트를 --check로 실행하고 출력 글자를 받습니다.
    const output = execFileSync('node', ['scripts/build-fonts.mjs', '--check'], { encoding: 'utf8' });
    // 'OK'가 찍혀야 통과입니다.
    expect(output).toContain('OK');
    // 소스 전체를 읽고 글꼴 파일을 여는 별도 Node 실행이라, 커버리지 계측이나 부하가 겹치면 기본 기한(5초)을 넘깁니다. 그래서 30초로 늘립니다.
  }, 30_000);
});
