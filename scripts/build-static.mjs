#!/usr/bin/env node
/*
 * pnpm build:static: Cloudflare Pages에 올릴 정적 파일을 dist/ 아래에 만듭니다(Next.js 정적 내보내기, STATIC_EXPORT=1).
 *
 *   dist/shop   쇼핑몰 + /admin(어드민) + Storybook — Pages 프로젝트 swordnblade-ryushin01 (https://swordnblade-ryushin01.pages.dev)
 *   dist/admin  어드민만(/admin, 단독 주소) — Pages 프로젝트 swordnblade-admin-ryushin01
 *
 * 쇼핑몰과 어드민이 같은 출처(origin)를 써야 Mock 데이터와 MSW를 함께 쓰므로, 쇼핑몰 프로젝트가 어드민 파일도 /admin 아래에 함께 올립니다.
 * 정적 호스팅에는 Next 서버가 없어 미들웨어(proxy.ts)·headers·redirects·rewrites 대신 _headers·_redirects를 만듭니다.
 * 한국어(/)는 next-intl 미들웨어 대신, 빌드가 만든 /ko 파일을 루트로 옮겨 정적으로 내보냅니다.
 * 올리는 방법은 docs/ci-deploy.md('Cloudflare Pages 배포')를 보세요.
 */
// spawnSync: 다른 명령(pnpm, git)을 실행하고 끝날 때까지 기다리는 Node 함수입니다.
import { spawnSync } from 'node:child_process';
// 파일을 복사·이동·읽기·쓰기 하는 Node 함수들입니다. 이름 끝의 Sync는 "끝날 때까지 기다린다"는 뜻입니다.
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
// 경로 조각을 운영체제에 맞게 이어 붙입니다.
import { join } from 'node:path';

// 이 파일(scripts/)의 한 단계 위가 저장소 루트입니다. import.meta.url은 지금 파일의 주소입니다.
const root = new URL('..', import.meta.url).pathname;
// 결과물을 모을 폴더입니다.
const dist = join(root, 'dist');

// 지금 커밋의 SHA입니다. 배포본의 /version.txt에 들어가, 어느 커밋이 배포됐는지 확인하는 데 씁니다.
const sha = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim();
// 빌드에 넘길 환경 변수입니다. STATIC_EXPORT=1이 두 앱의 next.config.ts를 정적 내보내기 모드로 바꿉니다.
const env = {
  ...process.env,
  STATIC_EXPORT: '1',
  GIT_COMMIT_SHA: process.env.GIT_COMMIT_SHA ?? (sha || 'local'),
  NEXT_TELEMETRY_DISABLED: '1',
};

// 명령을 실행하고, 실패하면 같은 종료 코드로 스크립트를 끝냅니다. stdio: 'inherit'은 그 명령의 출력을 그대로 화면에 보여 줍니다.
function run(command, args, cwd) {
  console.log(`\n$ ${[command, ...args].join(' ')}  (${cwd.replace(root, '') || '.'})`);
  const result = spawnSync(command, args, { stdio: 'inherit', env, cwd });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

/** 두 앱이 next.config.ts에서 같은 값을 씁니다(보안 헤더·CSP는 운영과 같게 유지). */
const SECURITY_HEADERS = [
  'X-Content-Type-Options: nosniff',
  'Referrer-Policy: strict-origin-when-cross-origin',
  'X-Frame-Options: SAMEORIGIN',
  "Content-Security-Policy: frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
  'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()',
];

// Cloudflare Pages의 _headers 파일 내용입니다. "주소 패턴" 아래에 들여 쓴 줄이 그 주소의 응답 헤더입니다.
const HEADERS = `/*
${SECURITY_HEADERS.map((line) => `  ${line}`).join('\n')}

/_next/static/*
  Cache-Control: public, max-age=31536000, immutable

/admin/_next/static/*
  Cache-Control: public, max-age=31536000, immutable

/feed.xml
  Content-Type: application/rss+xml; charset=utf-8

/en/feed.xml
  Content-Type: application/rss+xml; charset=utf-8

/version.txt
  Cache-Control: no-store

/admin/version.txt
  Cache-Control: no-store

/admin/mockServiceWorker.js
  Service-Worker-Allowed: /admin
`;

// 주문번호·상품 번호처럼 미리 알 수 없는 번호는 자리표시 화면(…/_) 하나로 보냅니다(200은 주소를 바꾸지 않는 재작성).
// 실제로 있는 주소(/orders/lookup, /admin/products/new)는 먼저 적어 그대로 둡니다.
const KEEP = ['/orders/lookup', '/en/orders/lookup', '/admin/products/new'];
const PLACEHOLDERS = [
  '/orders/* /orders/_ 200',
  '/en/orders/* /en/orders/_ 200',
  '/admin/products/* /admin/products/_ 200',
];
// _redirects 파일 내용을 만듭니다. 위에서부터 먼저 맞는 규칙이 쓰이므로 순서가 중요합니다(먼저 올 규칙 → 그대로 둘 주소 → 자리표시 화면).
const rules = (keep, placeholders, ...first) =>
  `${[...first, ...keep.map((path) => `${path} ${path} 200`), ...placeholders].join('\n')}\n`;

/** 빌드한 /ko 폴더(한국어)를 루트로 옮겨 /, /swords/…가 한국어 화면이 되게 합니다. 영어는 /en 그대로입니다. */
function hoistKorean(out) {
  const ko = join(out, 'ko');
  // Next가 루트 화면을 ko.html로 만들었으므로 index.html로 이름을 바꿉니다(.txt는 화면 이동 때 받는 RSC 데이터).
  renameSync(join(out, 'ko.html'), join(out, 'index.html'));
  renameSync(join(out, 'ko.txt'), join(out, 'index.txt'));
  // ko 폴더 안의 모든 것을 한 단계 위로 옮깁니다. 같은 이름이 이미 있으면 덮어쓰지 않고 멈춥니다.
  for (const name of readdirSync(ko)) {
    const target = join(out, name);
    if (existsSync(target)) throw new Error(`루트에 이미 ${name}이(가) 있어 한국어 파일을 옮길 수 없습니다.`);
    renameSync(join(ko, name), target);
  }
  rmSync(ko, { recursive: true });
}

/**
 * 없는 주소는 호스팅이 가장 가까운 404.html로 답합니다. Next가 만든 영문 기본 404 대신, 언어별 레이아웃 안의 404 화면
 * (없는 주소를 받는 catch-all 페이지 [...rest]의 자리표시 화면 _.html)을 404.html로 씁니다(/en 아래는 en/404.html).
 */
function localize404(out) {
  // 한국어(루트)와 영어(en 폴더)를 차례로 처리합니다.
  for (const [dir, locale] of [
    ['', 'ko'],
    ['en', 'en'],
  ]) {
    // 번역 파일에서 404 제목과 사이트 이름을 읽습니다.
    const { NotFound, Meta } = JSON.parse(
      readFileSync(join(root, `apps/shop/src/shared/i18n/messages/${locale}.json`), 'utf8'),
    );
    // 404 화면 제목이 첫 화면 제목과 같으면 어느 화면인지 구분되지 않습니다(KWCAG 6.4.2). catch-all 페이지의 generateMetadata가 내던 제목을 씁니다.
    const html = readFileSync(join(out, dir, '_.html'), 'utf8').replace(
      /<title>[^<]*<\/title>/,
      `<title>${`${NotFound.title} · ${Meta.siteName}`.replaceAll('&', '&amp;')}</title>`,
    );
    writeFileSync(join(out, dir, '404.html'), html);
    // 미리 만들지 않은 도검 주소(어드민에서 만든 도검)는 swords/ 아래에서 가장 가까운 404.html인 자리표시 도검 화면이 열려 주소에서 slug를 읽습니다.
    copyFileSync(join(out, dir, 'swords', '_.html'), join(out, dir, 'swords', '404.html'));
  }
}

/** 어드민(basePath /admin) 결과를 target/admin 아래에 둡니다. 루트 화면은 admin/index.html이 아니라 admin.html로 둬 /admin이 바로 열리게 합니다. */
function placeAdmin(adminOut, target) {
  const dir = join(target, 'admin');
  // 폴더째 복사합니다(recursive).
  cpSync(adminOut, dir, { recursive: true });
  renameSync(join(dir, 'index.html'), join(target, 'admin.html'));
  renameSync(join(dir, 'index.txt'), join(target, 'admin.txt'));
}

// 앞서 만든 결과물을 지우고 시작합니다. force는 폴더가 없어도 오류를 내지 않습니다.
rmSync(dist, { recursive: true, force: true });
// --assemble: 앱 빌드는 건너뛰고 앞서 만든 apps/*/out으로 dist만 다시 조립합니다(조립 규칙을 고칠 때).
if (!process.argv.includes('--assemble')) {
  // 두 앱을 차례로 빌드합니다. Storybook을 먼저 만들어야 앱의 public 폴더에 들어가 함께 내보내집니다.
  for (const app of ['shop', 'admin']) {
    const cwd = join(root, 'apps', app);
    run('pnpm', ['build-storybook'], cwd);
    run('pnpm', ['exec', 'next', 'build'], cwd);
  }
}

// Next 정적 내보내기의 결과 폴더입니다.
const shopOut = join(root, 'apps/shop/out');
const adminOut = join(root, 'apps/admin/out');

// 쇼핑몰 프로젝트: 쇼핑몰(루트) + 어드민(/admin)
const shopDist = join(dist, 'shop');
// 폴더를 만들고(이미 있어도 됨) 쇼핑몰 결과를 복사한 뒤, 한국어 옮기기 → 404 → 어드민 → 헤더·재작성 규칙 순서로 조립합니다.
mkdirSync(shopDist, { recursive: true });
cpSync(shopOut, shopDist, { recursive: true });
hoistKorean(shopDist);
localize404(shopDist);
placeAdmin(adminOut, shopDist);
writeFileSync(join(shopDist, '_headers'), HEADERS);
// /ko로 들어온 옛 주소는 접두어 없는 주소로 영구 이동(301)시킵니다. :splat은 * 자리에 온 글자입니다.
writeFileSync(join(shopDist, '_redirects'), rules(KEEP, PLACEHOLDERS, '/ko / 301', '/ko/* /:splat 301'));

// 어드민 프로젝트: 어드민만(/admin)
const adminDist = join(dist, 'admin');
mkdirSync(adminDist, { recursive: true });
placeAdmin(adminOut, adminDist);
writeFileSync(join(adminDist, '_headers'), HEADERS);
writeFileSync(
  join(adminDist, '_redirects'),
  // 어드민 단독 주소의 루트(/)는 /admin으로 보냅니다(302).
  rules(['/admin/products/new'], ['/admin/products/* /admin/products/_ 200'], '/ /admin 302'),
);

console.log(`\n정적 파일을 만들었습니다: ${shopDist}, ${adminDist} (커밋 ${env.GIT_COMMIT_SHA.slice(0, 7)})`);
