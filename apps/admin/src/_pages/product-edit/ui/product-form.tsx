// 상품 등록·수정 폼입니다. 칸이 많아 길지만 구조는 단순합니다: 카드(기본 정보·판매·할인·일러스트·이야기·사진·영어)마다 Form.Item이 줄지어 있습니다.
'use client';

// 본뜰 그림의 기준을 기억하는 state입니다.
import { useState } from 'react';
// 저장 뒤 이동하는 데 씁니다.
import { useRouter } from 'next/navigation';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
// Ant Design의 폼 부품들입니다.
import {
  Button,
  Card,
  Checkbox,
  Col,
  ColorPicker,
  Flex,
  Form,
  Input,
  InputNumber,
  Radio,
  Row,
  Select,
  Typography,
} from 'antd';

// 분류·국가·형태 이름표, 할인 계산·상태 판정 함수와 타입입니다.
import {
  CATEGORY_LABEL,
  COUNTRY_NAME,
  type CountryCode,
  discountedPrice,
  type DiscountStatus,
  discountStatus,
  formatKRW,
  KIND_LABEL,
  MAX_DISCOUNT_RATE,
  MIN_DISCOUNT_RATE,
  type Sword,
  SWORD_CATEGORIES,
  SWORD_KINDS,
  type SwordArt,
} from '@snb/domain';
// 미리보기용 도검 부조입니다.
import { SwordRelief } from '@snb/sword-art';

// 저장 값 타입, 저장 훅, 상품 목록 훅입니다.
import { type SwordInput, useSaveSword, useSwords } from '@/entities/sword';
import { ApiRequestError } from '@/shared/api';
import { SITE } from '@/shared/config';
import { useNow } from '@/shared/lib';

// 폼 값을 저장하기 좋게 정리하는 함수들입니다.
import {
  type DiscountFields,
  mergeArt,
  normalizeArt,
  normalizeDiscount,
  normalizeImages,
  normalizeStories,
  normalizeTranslation,
} from '../model/normalize-art';
// 사진 여러 장을 다루는 폼 칸입니다.
import { ImagesField } from './images-field';

import type { Color } from 'antd/es/color-picker';

// 출고지 선택지입니다. 국가 이름표의 키에서 뽑습니다.
const ORIGINS = Object.keys(COUNTRY_NAME) as CountryCode[];

// 그림 부품별 선택지의 한국어 이름입니다. Record<타입, string>이라 부품 종류가 늘면 이름을 빠뜨렸을 때 타입 오류로 알려 줍니다.
const GUARD_LABEL: Record<SwordArt['guard']['type'], string> = {
  disc: '원판형(코등이)',
  cross: '십자형',
  quillon: '굽은 십자형',
  jian: '중국 검식',
  block: '덩어리형',
  none: '없음',
  dguard: '손등 보호대(세이버)',
  swept: '스웹트 힐트(레이피어)',
  cup: '컵 힐트',
  basket: '바구니 힐트',
  katar: '카타르 H자 틀',
  crescent: '초승달(호두구)',
  ring: '총구 고리(총검)',
  ganja: '비대칭 받침(크리스)',
  plate: '두툼한 원판(쌍수도)',
};
const WRAP_LABEL: Record<SwordArt['grip']['wrap'], string> = {
  diamond: '마름모 끈 감기',
  cord: '사선 끈 감기',
  wire: '철사 감기',
  leather: '가죽',
  ribbed: '홈 파인 뼈',
  helix: '촘촘한 나선 끈',
  plain: '민무늬',
  split: '둘로 나뉜 손잡이(발리송)',
  katar: '가로 손잡이(카타르)',
};
const TIP_LABEL: Record<SwordArt['blade']['tip'], string> = {
  kissaki: '휜 칼끝(기사키)',
  spear: '뾰족한 칼끝',
  round: '둥근 칼끝',
  sickle: '낫 모양 갈고리',
  square: '사각(처형검)',
  clip: '클립 포인트',
  hook: '갈고리(호두구)',
  needle: '바늘(찌르기 검)',
  fork: '두 갈래(줄피카르)',
  angled: '각진 칼끝(버스터 소드)',
};
const INSCRIPTION_OPTIONS = [
  { value: 'stars', label: '별자리 상감' },
  { value: 'runes', label: '룬 문양 새김' },
  { value: 'inlay', label: '금상감 명문' },
];
const POMMEL_LABEL: Record<SwordArt['pommel']['type'], string> = {
  cap: '캡',
  wheel: '바퀴형',
  lobed: '세 갈래',
  ball: '공 모양',
  ring: '고리(환두)',
  jian: '중국 검식',
  gem: '보석 박힘',
  none: '없음',
  crook: '굽은 지팡이 머리',
  beak: '새부리(세이버)',
  spike: '뾰족한 끝',
};

// 색 입력이 받는 props입니다. Form.Item이 자식에게 value·onChange·id·aria 속성을 넘겨 주는 약속에 맞춥니다.
interface ColorInputProps {
  id?: string;
  value?: string;
  onChange?: (value: string | undefined) => void;
  /** 있으면 색을 없애는 버튼을 함께 보여 줍니다(이 이름으로 읽힘). */
  clearLabel?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  'aria-describedby'?: string;
  'aria-required'?: boolean | 'true' | 'false';
}

/**
 * ColorPicker의 기본 트리거는 역할이 없는 div라서 레이블과 ARIA 속성을 받을 수 없습니다.
 * 버튼을 트리거로 써서 Form.Item이 주는 id·aria 속성이 버튼에 붙게 합니다.
 */
// aria 속성은 `...aria`로 모아 받아 버튼에 붙입니다.
function ColorInput({ id, value, onChange, clearLabel, ...aria }: ColorInputProps) {
  return (
    <Flex gap={4}>
      <ColorPicker
        // 색이 없을 때 색상 선택기에 보여 줄 기본 색입니다.
        value={value || '#b48a3c'}
        disabledAlpha
        format="hex"
        // 고른 색을 '#rrggbb' 글자로 바꿔 폼에 알립니다.
        onChange={(color: Color) => onChange?.(color.toHexString())}
      >
        <Button id={id} aria-invalid={aria['aria-invalid']} aria-describedby={aria['aria-describedby']}>
          {/* 지금 색을 보여 주는 작은 네모(장식)와 색 값 글자입니다. */}
          <span
            aria-hidden="true"
            style={{
              width: 16,
              height: 16,
              borderRadius: 2,
              background: value || 'transparent',
              border: '1px solid #d9d9d9',
            }}
          />
          {value ? value.toUpperCase() : '없음'}
        </Button>
      </ColorPicker>
      {/* 없앨 수 있는 색(선택 항목)이고 값이 있으면 '없애기' 버튼을 보여 줍니다. */}
      {clearLabel && value ? <Button onClick={() => onChange?.(undefined)}>{clearLabel}</Button> : null}
    </Flex>
  );
}

// 색 칸 하나(레이블 + 색 입력)입니다. 여러 번 써서 작은 컴포넌트로 뺐습니다.
function ColorField({ name, label, optional }: { name: (string | number)[]; label: string; optional?: boolean }) {
  return (
    <Form.Item
      name={name}
      label={label}
      rules={optional ? [] : [{ required: true, message: `${label}을 골라 주세요.` }]}
    >
      <ColorInput clearLabel={optional ? `${label} 없애기` : undefined} />
    </Form.Item>
  );
}

// 할인 상태를 설명하는 문구입니다.
const DISCOUNT_STATUS_LABEL: Record<DiscountStatus, string> = {
  active: '지금 할인 중',
  scheduled: '시작일 전이라 아직 정가로 팝니다',
  ended: '종료일이 지나 정가로 팝니다',
};

/** 할인 칸을 채우면 쇼핑몰 판매가와 지금 적용 여부를 미리 보여 줍니다. 영역은 늘 두고 내용만 바꿔 화면 낭독기가 읽게 합니다. */
function DiscountPreview({ price, discount }: { price?: number; discount?: DiscountFields }) {
  // 지금 시각, 입력한 할인율, 미리보기를 보여 줄 수 있는지(값이 모두 있고 범위 안인지)입니다.
  const now = useNow();
  const rate = discount?.rate;
  const ready = price != null && rate != null && rate >= MIN_DISCOUNT_RATE && rate <= MAX_DISCOUNT_RATE;
  const status = ready
    ? discountStatus({ rate, startsAt: discount?.startsAt || undefined, endsAt: discount?.endsAt || undefined }, now)
    : undefined;
  return (
    <Typography.Paragraph role="status" type="secondary" style={{ margin: 0 }}>
      {ready && status
        ? `판매가 ${formatKRW(discountedPrice(price, rate))} (정가 ${formatKRW(price)}에서 ${rate}% 할인, 100원 단위 반올림) · ${DISCOUNT_STATUS_LABEL[status]}`
        : null}
    </Typography.Paragraph>
  );
}

// 폼 본체입니다. initial이 있으면 수정, 없으면 등록입니다.
export function ProductForm({ initial }: { initial?: Sword }) {
  // 이동 도구와 폼 객체입니다.
  const router = useRouter();
  const [form] = Form.useForm<SwordInput>();
  // 폼에 칸이 없는 그림 값을 지킬 기준. 다른 도검의 형태를 본뜨면 그 도검의 그림으로 바꿔, 원래 덧쇠 등이 남지 않게 합니다.
  const [artBase, setArtBase] = useState(initial?.art);
  // 상품 목록(형태 본뜨기의 선택지)과 저장 요청입니다. 저장에 성공하면 그 상품의 수정 화면으로 갑니다.
  const swords = useSwords();
  const save = useSaveSword((sword) => router.push(`/products/${sword.id}`));
  // preserve: 화면에 칸이 없는 값(칼끝 모양, 코등이 너비 등)까지 포함해 미리보기에 씁니다.
  // Form.useWatch: 폼 값이 바뀔 때마다 다시 그려, 아래 미리보기가 따라오게 합니다.
  const watched = Form.useWatch([], { form, preserve: true }) as SwordInput | undefined;

  // 등록 화면에서는 첫 상품의 그림을 틀로 삼아 처음 값을 채웁니다.
  const template = initial ?? swords.data?.[0];
  const initialValues: Partial<SwordInput> | undefined = initial
    ? {
        ...initial,
        // 번역이 없던 예전 데이터는 Mock DB가 읽을 때 시드 번역을 채워 둡니다.
        translations: { en: initial.translations?.en },
      }
    : template
      ? {
          category: 'east',
          kind: 'straight',
          origin: 'KR',
          price: 1_000_000,
          stock: 1,
          stories: [],
          specs: {
            bladeLength: template.art.blade.length,
            totalLength: 1000,
            weight: 1000,
            material: '',
            edge: 'sharp',
          },
          art: template.art,
        }
      : undefined;

  // 미리보기에 쓸 그림입니다. 폼 값을 저장할 때와 같은 방식으로 정리해 실제 결과와 같게 보여 줍니다.
  const previewArt: SwordArt | undefined = watched?.art?.blade
    ? normalizeArt(watched.art, watched.specs?.bladeLength)
    : initialValues?.art;
  // 폼멜 종류입니다. 보석형일 때만 보석 색 칸을 보여 주는 데 씁니다.
  const pommelType = watched?.art?.pommel?.type;

  // 처음 값이 준비되지 않았으면(상품 목록을 받는 중) 뼈대를 보여 줍니다.
  if (!initialValues) return <Card loading />;

  return (
    <Form<SwordInput>
      form={form}
      layout="vertical"
      initialValues={initialValues}
      // 저장 중에는 폼 전체를 잠급니다.
      disabled={save.isPending}
      // 검사에 걸리면 첫 번째 틀린 칸으로 스크롤하고 초점을 옮깁니다.
      scrollToFirstError={{ focus: true }}
      onFinish={(values) => {
        // 저장할 데이터를 mutate에 그대로 넘깁니다. 칼날 길이는 제원과 그림을 맞춥니다.
        const data: SwordInput = {
          // 수정이면 원래 값 위에 폼 값을 덮어, 폼에 칸이 없는 값이 사라지지 않게 합니다.
          ...initial,
          ...values,
          id: initial?.id,
          stories: normalizeStories(values.stories),
          images: normalizeImages(values.images),
          art: normalizeArt(mergeArt(artBase, values.art), values.specs.bladeLength),
        };
        // 할인율을 비우면 할인을 뺍니다(PUT은 상품 전체를 바꾸므로 속성이 없으면 할인이 끝남).
        const discount = normalizeDiscount(values.discount as DiscountFields | undefined);
        if (discount) data.discount = discount;
        else delete data.discount;
        const en = normalizeTranslation(values.translations?.en);
        // 비우면 빈 객체로 저장해 '일부러 지움'을 남깁니다(쇼핑몰이 시드 번역으로 되돌아가지 않음).
        data.translations = en ? { en } : {};
        save.mutate(data, {
          // 다른 상품과 주소(slug)가 겹치면 알림만 띄우지 않고 그 칸에 오류를 붙이고 초점을 옮깁니다(오류 정정).
          onError: (error) => {
            if (!(error instanceof ApiRequestError) || !error.fields.slug) return;
            form.setFields([{ name: 'slug', errors: ['다른 상품이 쓰는 주소입니다. 다른 값을 입력해 주세요.'] }]);
            form.scrollToField('slug', { focus: true });
          },
        });
      }}
    >
      <Row gutter={24}>
        <Col xs={24} xl={16}>
          <Card title={<h2 style={{ margin: 0, fontSize: 16 }}>기본 정보</h2>} style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              <Col xs={24} md={8}>
                {/* Form.Item: name으로 값을 연결하고, label로 레이블을, rules로 검사 규칙을 붙입니다. 아래 칸들도 같은 모양입니다. */}
                <Form.Item name="name" label="이름" rules={[{ required: true, message: '이름을 입력해 주세요.' }]}>
                  <Input autoComplete="off" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  name="nameOriginal"
                  label="원어 이름"
                  rules={[{ required: true, message: '원어 이름을 입력해 주세요.' }]}
                >
                  <Input autoComplete="off" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  name="nameEn"
                  label="영문 이름"
                  rules={[{ required: true, message: '영문 이름을 입력해 주세요.' }]}
                >
                  {/* 영문 이름 칸은 영어로 읽히도록 lang을 붙입니다. */}
                  <Input autoComplete="off" lang="en" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  name="slug"
                  label="주소(slug)"
                  extra="쇼핑몰 주소 /swords/ 뒤에 붙습니다. 영문 소문자, 숫자, 하이픈만 씁니다."
                  rules={[
                    { required: true, message: '주소를 입력해 주세요.' },
                    // 정규식으로 허용하는 글자를 제한합니다.
                    { pattern: /^[a-z0-9-]+$/, message: '영문 소문자, 숫자, 하이픈(-)만 쓸 수 있습니다.' },
                  ]}
                >
                  <Input autoComplete="off" />
                </Form.Item>
              </Col>
              <Col xs={12} md={4}>
                {/* 분류·형태·출고지는 정해진 값 가운데 하나를 고르는 셀렉트입니다. 선택지는 도메인의 목록(SWORD_CATEGORIES 등)에서 만들어, 목록이 늘면 여기도 함께 늘어납니다. */}
                <Form.Item name="category" label="분류" rules={[{ required: true }]}>
                  <Select options={SWORD_CATEGORIES.map((value) => ({ value, label: CATEGORY_LABEL[value] }))} />
                </Form.Item>
              </Col>
              <Col xs={12} md={4}>
                <Form.Item name="kind" label="형태" rules={[{ required: true }]}>
                  <Select options={SWORD_KINDS.map((value) => ({ value, label: KIND_LABEL[value] }))} />
                </Form.Item>
              </Col>
              <Col xs={12} md={8}>
                <Form.Item
                  name="origin"
                  label="출고지"
                  extra="관세 계산의 출발 국가입니다."
                  rules={[{ required: true }]}
                >
                  <Select options={ORIGINS.map((value) => ({ value, label: COUNTRY_NAME[value] }))} />
                </Form.Item>
              </Col>
              <Col span={24}>
                {/* 시대·한 줄 소개·설명은 쇼핑몰 상세에 그대로 보이는 글입니다. */}
                <Form.Item name="era" label="시대" rules={[{ required: true, message: '시대를 입력해 주세요.' }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="summary"
                  label="한 줄 소개"
                  rules={[{ required: true, message: '한 줄 소개를 입력해 주세요.' }]}
                >
                  <Input maxLength={80} showCount />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="description"
                  label="설명"
                  rules={[{ required: true, message: '설명을 입력해 주세요.' }]}
                >
                  <Input.TextArea rows={4} />
                </Form.Item>
              </Col>
            </Row>
          </Card>

          {/* 판매·제원 카드입니다: 가격, 재고, 길이, 무게, 재질, 날 형태. */}
          {/* 판매·제원 카드: 가격·재고와, 도검의 치수·무게·소재·날 종류입니다. */}
          <Card title={<h2 style={{ margin: 0, fontSize: 16 }}>판매·제원</h2>} style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              <Col xs={12} md={6}>
                {/* InputNumber는 숫자만 받는 입력입니다. 가격처럼 큰 수는 천 단위로 끊어 보여 줍니다. */}
                <Form.Item name="price" label="가격(원)" rules={[{ required: true, message: '가격을 입력해 주세요.' }]}>
                  <InputNumber
                    min={0}
                    step={10000}
                    style={{ width: '100%' }}
                    formatter={(v) => `${v ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="stock" label="재고(점)" rules={[{ required: true, message: '재고를 입력해 주세요.' }]}>
                  <InputNumber min={0} max={999} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                {/* 칼날 길이는 제원이면서 그림의 길이이기도 합니다. 저장할 때 그림(art.blade.length)에도 같은 값을 넣습니다(normalizeArt). */}
                <Form.Item
                  name={['specs', 'bladeLength']}
                  label="칼날 길이(mm)"
                  rules={[{ required: true, message: '칼날 길이를 입력해 주세요.' }]}
                >
                  <InputNumber min={50} max={1500} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item
                  name={['specs', 'totalLength']}
                  label="전체 길이(mm)"
                  rules={[{ required: true, message: '전체 길이를 입력해 주세요.' }]}
                >
                  <InputNumber min={50} max={2200} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item
                  name={['specs', 'weight']}
                  label="무게(g)"
                  rules={[{ required: true, message: '무게를 입력해 주세요.' }]}
                >
                  <InputNumber min={50} max={6000} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name={['specs', 'material']}
                  label="소재"
                  rules={[{ required: true, message: '소재를 입력해 주세요.' }]}
                >
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                {/* 날 종류: 진검(sharp)이고 칼날이 15cm 이상이면 쇼핑몰이 소지허가 대상으로 표시합니다. */}
                <Form.Item
                  name={['specs', 'edge']}
                  label="날"
                  extra="칼날 15cm 이상 진검은 쇼핑몰에 '소지허가 대상'으로 표시됩니다."
                  rules={[{ required: true }]}
                >
                  <Radio.Group
                    options={[
                      { value: 'sharp', label: '진검' },
                      { value: 'blunt', label: '장식용' },
                    ]}
                  />
                </Form.Item>
              </Col>
            </Row>
          </Card>

          {/* 할인 카드입니다: 할인율과 시작일·종료일(선택). 아래에 판매가 미리보기가 나옵니다. */}
          {/* 할인 카드: 할인율과 기간(한국 시간 날짜)입니다. 모두 비우면 할인이 없습니다. */}
          <Card title={<h2 style={{ margin: 0, fontSize: 16 }}>할인</h2>} style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              <Col xs={24} md={6}>
                <Form.Item
                  name={['discount', 'rate']}
                  label="할인율(%)"
                  extra="비우면 할인하지 않습니다."
                  // dependencies: 다른 칸이 바뀌면 이 칸의 검사도 다시 돌립니다.
                  dependencies={[
                    ['discount', 'startsAt'],
                    ['discount', 'endsAt'],
                  ]}
                  rules={[
                    {
                      type: 'integer',
                      min: MIN_DISCOUNT_RATE,
                      max: MAX_DISCOUNT_RATE,
                      message: `할인율은 ${MIN_DISCOUNT_RATE}~${MAX_DISCOUNT_RATE} 사이의 정수로 입력해 주세요.`,
                    },
                    // 폼의 다른 값을 읽어 검사하는 "함수형 규칙"입니다.
                    ({ getFieldValue }) => ({
                      validator: (_, rate?: number | null) =>
                        rate == null &&
                        (getFieldValue(['discount', 'startsAt']) || getFieldValue(['discount', 'endsAt']))
                          ? Promise.reject(
                              new Error(
                                '할인 기간을 정했다면 할인율도 입력해 주세요. 할인하지 않으려면 날짜를 지워 주세요.',
                              ),
                            )
                          : Promise.resolve(),
                    }),
                  ]}
                >
                  <InputNumber
                    min={MIN_DISCOUNT_RATE}
                    max={MAX_DISCOUNT_RATE}
                    precision={0}
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={9}>
                {/* 시작일·종료일은 비워 둘 수 있습니다. 빈 글자('')는 "값 없음"(undefined)으로 바꿔 저장합니다(normalize). */}
                <Form.Item
                  name={['discount', 'startsAt']}
                  label="시작일"
                  extra="이날 0시(한국 시간)부터 할인합니다. 비우면 바로 시작합니다."
                  // 비운 날짜는 undefined로 바꿔 저장합니다.
                  normalize={(value?: string) => value || undefined}
                >
                  <Input type="date" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={9}>
                <Form.Item
                  name={['discount', 'endsAt']}
                  label="종료일"
                  extra="이날 23시 59분(한국 시간)까지 할인합니다. 비우면 기한이 없습니다."
                  normalize={(value?: string) => value || undefined}
                  dependencies={[['discount', 'startsAt']]}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator: (_, endsAt?: string) => {
                        const startsAt: string | undefined = getFieldValue(['discount', 'startsAt']);
                        return endsAt && startsAt && endsAt < startsAt
                          ? Promise.reject(new Error('종료일을 시작일과 같거나 그 뒤의 날짜로 골라 주세요.'))
                          : Promise.resolve();
                      },
                    }),
                  ]}
                >
                  <Input type="date" />
                </Form.Item>
              </Col>
            </Row>
            <DiscountPreview price={watched?.price} discount={watched?.discount as DiscountFields | undefined} />
          </Card>

          {/* 일러스트 카드입니다: 다른 도검의 형태를 본뜨거나, 부품(코등이·손잡이·폼멜·칼끝)과 색을 고릅니다. */}
          {/* 일러스트 카드: 부조 그림의 생김새를 정하는 값들입니다. 값을 바꾸면 오른쪽 미리보기가 바로 다시 그려집니다. */}
          <Card title={<h2 style={{ margin: 0, fontSize: 16 }}>일러스트</h2>}>
            <Form.Item label="형태 본뜨기" extra="다른 상품의 모양과 색을 그대로 가져온 뒤 고칠 수 있습니다.">
              <Select
                placeholder="상품을 고르세요"
                aria-label="형태를 가져올 상품"
                options={(swords.data ?? []).map((sword) => ({ value: sword.id, label: sword.name }))}
                // 도검을 고르면 그 도검의 그림 값으로 폼을 채우고, 폼에 칸이 없는 값의 기준(artBase)도 바꿉니다.
                // 고른 상품의 그림을 폼에 통째로 넣고, 폼에 칸이 없는 그림 값의 기준(artBase)도 그 상품의 것으로 바꿉니다.
                onChange={(id: string) => {
                  const source = swords.data?.find((sword) => sword.id === id);
                  if (source) {
                    form.setFieldValue('art', source.art);
                    setArtBase(source.art);
                  }
                }}
              />
            </Form.Item>
            <Row gutter={16}>
              <Col xs={12} md={6}>
                {/* 이름이 배열(['art', 'blade', 'width'])이면 "art 안의 blade 안의 width"처럼 깊은 값을 가리킵니다. */}
                <Form.Item name={['art', 'blade', 'width']} label="칼날 너비(mm)" rules={[{ required: true }]}>
                  <InputNumber min={10} max={80} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name={['art', 'blade', 'curve']} label="휘어짐(mm)" rules={[{ required: true }]}>
                  <InputNumber min={0} max={60} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name={['art', 'blade', 'edge']} label="칼날 형태" rules={[{ required: true }]}>
                  <Select
                    options={[
                      { value: 'single', label: '외날' },
                      { value: 'double', label: '양날' },
                    ]}
                  />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name={['art', 'grip', 'length']} label="손잡이 길이(mm)" rules={[{ required: true }]}>
                  <InputNumber min={60} max={450} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                {/* 코등이·손잡이 감기·끝장식·칼끝은 종류를 고르는 셀렉트입니다. Object.entries로 { 값: 이름 } 표를 [값, 이름] 쌍의 배열로 바꿔 선택지를 만듭니다. */}
                <Form.Item name={['art', 'guard', 'type']} label="코등이" rules={[{ required: true }]}>
                  {/* 선택지는 이름표 객체에서 만들어 냅니다. */}
                  <Select options={Object.entries(GUARD_LABEL).map(([value, label]) => ({ value, label }))} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name={['art', 'grip', 'wrap']} label="손잡이 감기" rules={[{ required: true }]}>
                  <Select options={Object.entries(WRAP_LABEL).map(([value, label]) => ({ value, label }))} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name={['art', 'pommel', 'type']} label="끝장식" rules={[{ required: true }]}>
                  <Select options={Object.entries(POMMEL_LABEL).map(([value, label]) => ({ value, label }))} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col xs={12} md={6}>
                <Form.Item name={['art', 'blade', 'tip']} label="칼끝" rules={[{ required: true }]}>
                  <Select options={Object.entries(TIP_LABEL).map(([value, label]) => ({ value, label }))} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name={['art', 'blade', 'inscription']} label="상감·새김">
                  <Select allowClear placeholder="없음" options={INSCRIPTION_OPTIONS} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name={['art', 'guard', 'width']} label="코등이 너비(mm)" rules={[{ required: true }]}>
                  <InputNumber min={0} max={320} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
            {/* 칼날 무늬는 켜고 끄는 값(boolean)이라 체크박스로 받습니다. valuePropName="checked"는 "값을 value가 아니라 checked 속성으로 주고받아라"는 뜻입니다. */}
            <Form.Item label="칼날 무늬" style={{ marginBottom: 16 }}>
              <Flex wrap gap={16}>
                <Form.Item name={['art', 'blade', 'fuller']} valuePropName="checked" noStyle>
                  <Checkbox>홈(피 홈)</Checkbox>
                </Form.Item>
                <Form.Item name={['art', 'blade', 'ridge']} valuePropName="checked" noStyle>
                  <Checkbox>능선</Checkbox>
                </Form.Item>
                <Form.Item name={['art', 'blade', 'hamon']} valuePropName="checked" noStyle>
                  <Checkbox>하몬(물결 무늬)</Checkbox>
                </Form.Item>
              </Flex>
            </Form.Item>
            <Flex wrap gap={16}>
              <ColorField name={['art', 'grip', 'color']} label="손잡이 바탕색" />
              <ColorField name={['art', 'grip', 'wrapColor']} label="손잡이 끈 색" />
              <ColorField name={['art', 'guard', 'color']} label="코등이 색" />
              <ColorField name={['art', 'guard', 'accent']} label="코등이 장식 색" optional />
              <ColorField name={['art', 'pommel', 'color']} label="끝장식 색" />
              {pommelType === 'gem' ? <ColorField name={['art', 'pommel', 'gem']} label="보석 색" /> : null}
              <ColorField name={['art', 'collar', 'color']} label="칼날 고리 색" optional />
              <ColorField name={['art', 'tassel']} label="술 색" optional />
            </Flex>
          </Card>

          {/* 이야기 카드입니다. 줄 수가 변하므로 Form.List로 다룹니다. */}
          <Card title={<h2 style={{ margin: 0, fontSize: 16 }}>전해지는 이야기</h2>} style={{ marginTop: 16 }}>
            <Form.List name="stories">
              {(fields, { add, remove }) => (
                <Flex vertical gap={12}>
                  {fields.map((field, index) => (
                    <Row key={field.key} gutter={12} align="top">
                      <Col xs={24} md={6}>
                        {/* 이야기 한 줄은 '때'와 '내용' 두 칸입니다. field.name은 줄의 순번이라 [순번, 'when']이 그 줄의 '때'를 가리킵니다. */}
                        <Form.Item name={[field.name, 'when']} label={`이야기 ${index + 1}: 때`}>
                          <Input placeholder="예: 1790, 전설" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={15}>
                        <Form.Item
                          name={[field.name, 'text']}
                          label={`이야기 ${index + 1}: 내용`}
                          // '때'를 적었으면 '내용'도 있어야 합니다. dependencies로 '때'가 바뀔 때 이 검사도 다시 돌립니다.
                          dependencies={[['stories', field.name, 'when']]}
                          rules={[
                            ({ getFieldValue }) => ({
                              // 때만 적고 내용을 비우면 쇼핑몰에 빈 항목이 보이므로 막습니다.
                              validator: (_, value?: string) =>
                                getFieldValue(['stories', field.name, 'when'])?.trim() && !value?.trim()
                                  ? Promise.reject(new Error('내용을 입력하거나 이 이야기를 지워 주세요.'))
                                  : Promise.resolve(),
                            }),
                          ]}
                        >
                          <Input.TextArea autoSize={{ minRows: 1, maxRows: 4 }} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={3}>
                        <Button
                          className="story-remove"
                          icon={<DeleteOutlined aria-hidden />}
                          onClick={() => remove(field.name)}
                          danger
                        >
                          <span className="sr-only">이야기 {index + 1} </span>지우기
                        </Button>
                      </Col>
                    </Row>
                  ))}
                  <Button icon={<PlusOutlined aria-hidden />} onClick={() => add({ when: '', text: '' })}>
                    이야기 추가
                  </Button>
                </Flex>
              )}
            </Form.List>
          </Card>

          {/* 사진 카드입니다. */}
          {/* 사진 카드: 여러 장을 올리고 대체 텍스트를 붙입니다(ImagesField). */}
          <Card title={<h2 style={{ margin: 0, fontSize: 16 }}>사진</h2>} style={{ marginTop: 16 }}>
            <ImagesField />
          </Card>

          <Card
            title={<h2 style={{ margin: 0, fontSize: 16 }}>영어(English)</h2>}
            extra={<Typography.Text type="secondary">쇼핑몰 /en 화면에 보입니다</Typography.Text>}
            style={{ marginTop: 16 }}
          >
            <Typography.Paragraph type="secondary">
              모두 비우면 영어 화면에서 한국어 원문을 보여 줍니다. 이름은 기본 정보의 영문 이름을 씁니다.
            </Typography.Paragraph>
            <Row gutter={16}>
              <Col xs={24} md={12}>
                {/* 영어 카드: 쇼핑몰 영어 화면(/en)에 보일 글입니다. 비워 두면 영어 화면에서도 한국어 글이 보입니다. */}
                <Form.Item name={['translations', 'en', 'era']} label="영어 시대">
                  <Input lang="en" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name={['translations', 'en', 'material']} label="영어 소재">
                  <Input lang="en" />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name={['translations', 'en', 'summary']} label="영어 한 줄 소개">
                  <Input lang="en" maxLength={160} showCount />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name={['translations', 'en', 'description']} label="영어 설명">
                  <Input.TextArea lang="en" rows={4} />
                </Form.Item>
              </Col>
            </Row>
            {/* 영어 이야기 목록입니다(영어 번역 카드 안). */}
            {/* 영어 이야기도 줄 수가 변하므로 Form.List로 다룹니다. */}
            <Form.List name={['translations', 'en', 'stories']}>
              {(fields, { add, remove }) => (
                <Flex vertical gap={12}>
                  {fields.map((field, index) => (
                    <Row key={field.key} gutter={12} align="top">
                      <Col xs={24} md={6}>
                        <Form.Item name={[field.name, 'when']} label={`영어 이야기 ${index + 1}: 때`}>
                          <Input lang="en" placeholder="e.g. 1790, Legend" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={15}>
                        <Form.Item name={[field.name, 'text']} label={`영어 이야기 ${index + 1}: 내용`}>
                          <Input.TextArea lang="en" autoSize={{ minRows: 1, maxRows: 4 }} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={3}>
                        <Button
                          className="story-remove"
                          icon={<DeleteOutlined aria-hidden />}
                          onClick={() => remove(field.name)}
                          danger
                        >
                          <span className="sr-only">영어 이야기 {index + 1} </span>지우기
                        </Button>
                      </Col>
                    </Row>
                  ))}
                  <Button icon={<PlusOutlined aria-hidden />} onClick={() => add({ when: '', text: '' })}>
                    영어 이야기 추가
                  </Button>
                </Flex>
              )}
            </Form.List>
          </Card>
        </Col>

        <Col xs={24} xl={8}>
          <Card
            title={<h2 style={{ margin: 0, fontSize: 16 }}>미리보기</h2>}
            style={{ position: 'sticky', top: 16, background: '#dddcd7' }}
          >
            {/* 오른쪽의 미리보기입니다. 폼 값이 바뀔 때마다 그림이 바로 바뀝니다. */}
            {previewArt ? (
              // 미리보기: 폼 값을 저장할 때와 같은 방식으로 정리한 그림(previewArt)을 그립니다.
              <SwordRelief
                art={previewArt}
                pigment={0.85}
                label={`${watched?.name || '새 상품'} 일러스트 미리보기`}
                className="admin-preview"
              />
            ) : null}
            <Typography.Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0, color: '#3a3934' }}>
              쇼핑몰 상세 화면과 같은 석고 부조로 그립니다.
            </Typography.Paragraph>
          </Card>
        </Col>
      </Row>

      <Flex gap={8} style={{ marginTop: 16 }}>
        {/* 저장 버튼입니다. htmlType="submit"이라 누르면 폼의 onFinish가 실행됩니다. */}
        <Button type="primary" htmlType="submit" loading={save.isPending}>
          {initial ? '변경 저장' : '상품 등록'}
        </Button>
        {/* 목록으로 돌아가는 링크입니다(href를 주면 a 요소로 그려짐). */}
        <Button href={`${SITE.basePath}/products`}>목록으로</Button>
      </Flex>
    </Form>
  );
}
