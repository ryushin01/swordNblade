// 도검 그림·할인·사진·이야기·번역의 타입입니다.
import type { SwordArt, SwordDiscount, SwordImage, SwordStory, SwordTranslation } from '@snb/domain';

/**
 * 폼에서 비운 선택 값을 그림 데이터에 맞게 정리합니다.
 * - 칼날 고리·술·상감·코등이 장식 색·보석 색을 비우면 그 속성을 없앱니다(빈 값이면 그림에 그려지지 않음).
 * - 칼날 길이는 제원의 칼날 길이와 맞춥니다.
 * 원본을 고치지 않고 새 객체를 만들어 돌려주는 순수 함수라, 화면 없이 테스트할 수 있습니다.
 */
export function normalizeArt(art: SwordArt, bladeLength?: number): SwordArt {
  // 구조 분해로 따로 다룰 속성(collar·tassel·guard)을 꺼내고 나머지는 rest에 모읍니다.
  const { collar, tassel, guard: rawGuard, ...rest } = art;
  // 코등이에서 장식 색(accent)을 떼어 냅니다.
  const { accent, ...guardRest } = rawGuard;
  // 장식 색이 있을 때만 다시 넣습니다.
  const guard = accent ? { ...guardRest, accent } : guardRest;
  // 칼날 길이는 제원의 값이 있으면 그것을 씁니다.
  const blade = { ...art.blade, length: bladeLength || art.blade.length };
  // 상감을 고르지 않았으면 속성을 지웁니다.
  if (!blade.inscription) delete blade.inscription;
  const pommel = { ...art.pommel };
  // 폼멜이 보석형이 아니거나 보석 색이 없으면 보석 속성을 지웁니다.
  if (pommel.type !== 'gem' || !pommel.gem) delete pommel.gem;
  return {
    ...rest,
    guard,
    blade,
    pommel,
    // 고리 색과 술은 값이 있을 때만 넣습니다(조건부 속성 펼치기).
    ...(collar?.color ? { collar: { color: collar.color } } : {}),
    ...(tassel ? { tassel } : {}),
  };
}

/**
 * 저장된 그림 위에 폼 값을 덮어씁니다.
 * 폼에 칸이 없는 그림 값(덧쇠, 물결 칼날, 재질, 쇠 깃 등)은 antd가 돌려주지 않으므로, 저장된 값 위에 폼 값을 덮어 지키지 않으면 사라집니다.
 */
export function mergeArt(saved: SwordArt | undefined, form: SwordArt): SwordArt {
  // 새 상품이면 저장된 값이 없으니 폼 값 그대로입니다.
  if (!saved) return form;
  return {
    ...saved,
    ...form,
    // 객체 펼치기는 한 단계만 합쳐지므로, 안쪽 객체(blade·guard·grip·pommel)는 따로 합칩니다.
    blade: { ...saved.blade, ...form.blade },
    guard: { ...saved.guard, ...form.guard },
    grip: { ...saved.grip, ...form.grip },
    pommel: { ...saved.pommel, ...form.pommel },
  };
}

/**
 * 내용이 빈 이야기 줄은 버리고(쇼핑몰에 빈 항목이 보이지 않게) 앞뒤 공백을 지웁니다.
 */
export function normalizeStories(stories: Array<Partial<SwordStory>> | undefined): SwordStory[] {
  return (stories ?? [])
    .map((story) => ({ when: (story.when ?? '').trim(), text: (story.text ?? '').trim() }))
    .filter((story) => story.text);
}

/**
 * 영어 글을 정리합니다. 모든 칸이 비면 undefined를 돌려줘 번역을 지웁니다
 * (쇼핑몰 영어 화면은 그때 한국어 원문을 보여 줍니다).
 */
export function normalizeTranslation(
  translation: (Partial<Omit<SwordTranslation, 'stories'>> & { stories?: Array<Partial<SwordStory>> }) | undefined,
): SwordTranslation | undefined {
  // 칸마다 없으면 빈 글자로 보고 앞뒤 공백을 지웁니다.
  const summary = (translation?.summary ?? '').trim();
  const description = (translation?.description ?? '').trim();
  const era = (translation?.era ?? '').trim();
  const material = (translation?.material ?? '').trim();
  const stories = normalizeStories(translation?.stories);
  // 모두 비었으면 번역이 없는 것으로 봅니다.
  if (!summary && !description && !era && !material && stories.length === 0) return undefined;
  return { summary, description, era, material, stories };
}

/**
 * 사진 목록을 정리합니다. 주소가 없는 줄은 버리고 대체 텍스트의 공백을 지웁니다. 영어 대체 텍스트가 비면 속성을 없앱니다.
 */
export function normalizeImages(images: Array<Partial<SwordImage>> | undefined): SwordImage[] {
  return (
    (images ?? [])
      // 타입 가드로 "url이 있는 사진"만 남깁니다.
      .filter((image): image is Partial<SwordImage> & { url: string } => Boolean(image.url))
      .map((image) => {
        const altEn = (image.altEn ?? '').trim();
        return { url: image.url, alt: (image.alt ?? '').trim(), ...(altEn ? { altEn } : {}) };
      })
  );
}

/**
 * 폼의 할인 칸 값입니다. 비운 숫자 칸은 null, 비운 날짜 칸은 빈 글자나 undefined입니다.
 */
export interface DiscountFields {
  rate?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
}

/**
 * 할인을 정리합니다. 할인율을 비우면 할인을 없앱니다(undefined). 비운 날짜는 속성을 없애 기한 없이 둡니다.
 */
export function normalizeDiscount(discount: DiscountFields | undefined): SwordDiscount | undefined {
  // `== null`은 null과 undefined를 함께 걸러 냅니다(0은 통과).
  if (discount?.rate == null) return undefined;
  return {
    rate: discount.rate,
    ...(discount.startsAt ? { startsAt: discount.startsAt } : {}),
    ...(discount.endsAt ? { endsAt: discount.endsAt } : {}),
  };
}
