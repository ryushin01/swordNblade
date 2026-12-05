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
import { spawnSync } from 'node:child_process';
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
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const dist = join(root, 'dist');

const sha = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim();
const env = {
  ...process.env,
  STATIC_EXPORT: '1',
  GIT_COMMIT_SHA: process.env.GIT_COMMIT_SHA ?? (sha || 'local'),
  NEXT_TELEMETRY_DISABLED: '1',
};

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
const rules = (keep, placeholders, ...first) =>
  `${[...first, ...keep.map((path) => `${path} ${path} 200`), ...placeholders].join('\n')}\n`;

/** 빌드한 /ko 폴더(한국어)를 루트로 옮겨 /, /swords/…가 한국어 화면이 되게 합니다. 영어는 /en 그대로입니다. */
function hoistKorean(out) {
  const ko = join(out, 'ko');
  renameSync(join(out, 'ko.html'), join(out, 'index.html'));
  renameSync(join(out, 'ko.txt'), join(out, 'index.txt'));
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
  for (const [dir, locale] of [
    ['', 'ko'],
    ['en', 'en'],
  ]) {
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
  cpSync(adminOut, dir, { recursive: true });
  renameSync(join(dir, 'index.html'), join(target, 'admin.html'));
  renameSync(join(dir, 'index.txt'), join(target, 'admin.txt'));
}

rmSync(dist, { recursive: true, force: true });
// --assemble: 앱 빌드는 건너뛰고 앞서 만든 apps/*/out으로 dist만 다시 조립합니다(조립 규칙을 고칠 때).
if (!process.argv.includes('--assemble')) {
  for (const app of ['shop', 'admin']) {
    const cwd = join(root, 'apps', app);
    run('pnpm', ['build-storybook'], cwd);
    run('pnpm', ['exec', 'next', 'build'], cwd);
  }
}

const shopOut = join(root, 'apps/shop/out');
const adminOut = join(root, 'apps/admin/out');

// 쇼핑몰 프로젝트: 쇼핑몰(루트) + 어드민(/admin)
const shopDist = join(dist, 'shop');
mkdirSync(shopDist, { recursive: true });
cpSync(shopOut, shopDist, { recursive: true });
hoistKorean(shopDist);
localize404(shopDist);
placeAdmin(adminOut, shopDist);
writeFileSync(join(shopDist, '_headers'), HEADERS);
writeFileSync(join(shopDist, '_redirects'), rules(KEEP, PLACEHOLDERS, '/ko / 301', '/ko/* /:splat 301'));

// 어드민 프로젝트: 어드민만(/admin)
const adminDist = join(dist, 'admin');
mkdirSync(adminDist, { recursive: true });
placeAdmin(adminOut, adminDist);
writeFileSync(join(adminDist, '_headers'), HEADERS);
writeFileSync(
  join(adminDist, '_redirects'),
  rules(['/admin/products/new'], ['/admin/products/* /admin/products/_ 200'], '/ /admin 302'),
);

console.log(`\n정적 파일을 만들었습니다: ${shopDist}, ${adminDist} (커밋 ${env.GIT_COMMIT_SHA.slice(0, 7)})`);
