import { languageAlternates } from './metadata';

describe('languageAlternates', () => {
  it('언어별 RSS 피드 주소를 자동 발견용으로 내보낸다', () => {
    expect(languageAlternates('/compare', 'ko').types).toEqual({ 'application/rss+xml': '/feed.xml' });
    expect(languageAlternates('/compare', 'en').types).toEqual({ 'application/rss+xml': '/en/feed.xml' });
  });

  it('hreflang과 canonical은 그대로다', () => {
    expect(languageAlternates('/swords/x', 'en')).toMatchObject({
      canonical: '/en/swords/x',
      languages: { ko: '/swords/x', en: '/en/swords/x', 'x-default': '/swords/x' },
    });
  });
});
