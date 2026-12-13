// 임시 폴더에 모델 파일을 만들어 보며 확인합니다.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// 테스트 대상입니다.
import { findCustomSwordModel } from './custom-model';

// 테스트마다 새 public 폴더를 만들고 끝나면 지웁니다.
let publicDir = '';
beforeEach(() => {
  publicDir = mkdtempSync(join(tmpdir(), 'snb-public-'));
});
afterEach(() => rmSync(publicDir, { recursive: true, force: true }));

// public/models/custom 아래에 빈 파일을 만듭니다.
const put = (path: string) => {
  const file = join(publicDir, 'models/custom', path);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, '');
};

describe('findCustomSwordModel', () => {
  it('교체 폴더가 없거나 모델 파일이 없으면 undefined를 돌려준다', () => {
    expect(findCustomSwordModel(publicDir)).toBeUndefined();
    put('license.txt');
    put('textures/baseColor.png');
    expect(findCustomSwordModel(publicDir)).toBeUndefined();
  });

  it('폴더에 넣은 .glb를 목록 등록 없이 찾아 사이트 주소로 돌려준다', () => {
    put('My Sword.GLB');
    expect(findCustomSwordModel(publicDir)).toBe('/models/custom/My%20Sword.GLB');
  });

  it('압축을 푼 폴더째 넣은 .gltf(한 단계 아래)도 찾는다', () => {
    put('katana/scene.gltf');
    put('katana/scene.bin');
    put('katana/textures/a.png');
    expect(findCustomSwordModel(publicDir)).toBe('/models/custom/katana/scene.gltf');
  });

  it('여러 개면 경로 이름순으로 첫 파일을 쓰고, 숨김·_로 시작하는 항목은 건너뛴다', () => {
    put('b.glb');
    put('a/scene.gltf');
    put('.hidden.glb');
    put('__MACOSX/._a.glb');
    expect(findCustomSwordModel(publicDir)).toBe('/models/custom/a/scene.gltf');
  });
});
