// 'use client': 파일 올리기와 상태를 다루는 클라이언트 컴포넌트입니다.
'use client';

// useRef: 숨긴 파일 입력을 가리킴, useState: 올리는 중인지.
import { useRef, useState } from 'react';
// 버튼에 쓰는 아이콘입니다.
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PictureOutlined } from '@ant-design/icons';
// Ant Design의 알림 띠·전역 알림·버튼·격자·폼·입력·글자입니다.
import { Alert, App, Button, Col, Flex, Form, Input, Row, Typography } from 'antd';

// 저장소 폴더에 넣어 둔 사진(폴더 사진)을 찾는 함수입니다.
import { folderPhotos } from '@snb/sword-art';

// 사진 한 장을 Mock API에 올리는 함수입니다.
import { uploadSwordImage } from '@/entities/sword';
// 어드민 주소 앞부분(basePath)이 든 설정입니다.
import { SITE } from '@/shared/config';
// 사진을 브라우저에서 줄이는 함수입니다.
import { resizeImage } from '@/shared/lib';

// 올릴 수 있는 사진의 최대 수입니다.
const MAX_IMAGES = 8;

/**
 * 상품 사진 여러 장을 다루는 폼 칸입니다: 올리기, 대체 텍스트(필수), 순서 바꾸기, 지우기.
 * antd Upload는 트리거가 role="button"인 span이라 버튼을 넣으면 대화형 요소가 겹치므로,
 * Button과 숨긴 파일 입력으로 만듭니다.
 */
export function ImagesField() {
  // 숨긴 <input type="file">을 가리킵니다. 버튼을 누르면 이 입력의 click()을 불러 파일 고르기 창을 엽니다.
  const inputRef = useRef<HTMLInputElement>(null);
  // 올리는 중인지입니다.
  const [uploading, setUploading] = useState(false);
  // 전역 알림 기능입니다.
  const { message } = App.useApp();
  // 지금 폼의 주소(slug) 값을 지켜봅니다. 그 slug의 폴더 사진이 있으면 함께 보여 줍니다.
  const slug = Form.useWatch<string | undefined>('slug', Form.useFormInstance());
  const folder = slug ? folderPhotos(slug, SITE.basePath) : [];

  return (
    // Form.List: 개수가 변하는 칸 묶음(배열)을 다룹니다. fields는 지금 칸들, add·remove·move는 더하기·빼기·순서 바꾸기입니다.
    <Form.List name="images">
      {/* 자식으로 "함수"를 넘기는 패턴(render props)입니다. 폼이 지금 상태를 인자로 넣어 불러 줍니다. */}
      {(fields, { add, remove, move }) => (
        <Flex vertical gap={12}>
          <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
            사진이 한 장이라도 있으면 쇼핑몰은 부조 그림 대신 사진을 보여 줍니다(목록 칸은 첫 장, 상세는 이 순서대로).
            최대 {MAX_IMAGES}장, 긴 변 1600px로 줄여 저장합니다.
          </Typography.Paragraph>
          {/* 폴더 사진은 저장소 파일이라 여기서 고치지 못합니다. 무엇이 먼저 보이는지만 알려 줍니다. */}
          {folder.length > 0 ? (
            <Flex vertical gap={8}>
              <Typography.Text>
                폴더 사진 {folder.length}장이 먼저 보입니다. 저장소의 sword-photos/{slug}/ 폴더에서 바꿉니다.
              </Typography.Text>
              <Flex gap={8} wrap>
                {folder.map((photo, index) => (
                  // 위 문장이 장수를 알리므로 그림마다 '폴더 사진 1'처럼 짧게 이름을 붙입니다.
                  <picture key={photo.thumb} className="admin-thumb">
                    <img src={photo.thumb} alt={`폴더 사진 ${index + 1}`} className="admin-thumb__photo" />
                  </picture>
                ))}
              </Flex>
            </Flex>
          ) : null}
          {/* 사진이 없으면 안내를 보여 줍니다. */}
          {fields.length === 0 ? <Alert type="info" showIcon title="올린 사진이 없습니다." /> : null}
          {/* 사진마다 한 줄을 그립니다: 미리보기, 대체 텍스트 칸, 순서·지우기 버튼. */}
          {fields.map((field, index) => (
            <Row key={field.key} gutter={12} align="top" wrap>
              <Col flex="96px">
                {/* shouldUpdate: 폼 값이 바뀔 때마다 다시 그려 미리보기가 최신 주소를 읽게 합니다. */}
                <Form.Item noStyle shouldUpdate>
                  {({ getFieldValue }) => (
                    // eslint-disable-next-line @next/next/no-img-element -- Mock API가 브라우저에서 돌려주는 사진
                    <img
                      src={getFieldValue(['images', field.name, 'url'])}
                      // 미리보기는 옆의 대체 텍스트 칸이 설명하므로 장식(alt="")으로 둡니다.
                      alt=""
                      width={96}
                      height={96}
                      style={{ objectFit: 'cover', borderRadius: 12 }}
                    />
                  )}
                </Form.Item>
              </Col>
              <Col flex="auto">
                {/* onFinish는 등록된 칸의 값만 넘기므로 사진 주소도 숨은 칸으로 등록합니다. */}
                <Form.Item name={[field.name, 'url']} hidden>
                  <Input />
                </Form.Item>
                <Form.Item
                  // 대체 텍스트는 필수입니다. 사진을 볼 수 없는 사용자에게 사진을 대신 전하는 글입니다.
                  name={[field.name, 'alt']}
                  label={`사진 ${index + 1}: 대체 텍스트`}
                  extra="사진에 무엇이 보이는지 적습니다. 화면낭독기가 읽습니다."
                  rules={[{ required: true, whitespace: true, message: '대체 텍스트를 입력해 주세요.' }]}
                >
                  <Input />
                </Form.Item>
                {/* 영어 화면용 대체 텍스트입니다(선택). */}
                <Form.Item name={[field.name, 'altEn']} label={`사진 ${index + 1}: 영어 대체 텍스트`}>
                  <Input lang="en" />
                </Form.Item>
              </Col>
              <Col flex="none">
                <Flex vertical gap={4} style={{ paddingTop: 30 }}>
                  <Button
                    // 순서 바꾸기·지우기 버튼입니다. 눈에는 '앞으로'만 보이지만 화면 낭독기는 '사진 2 앞으로'처럼 읽습니다.
                    icon={<ArrowUpOutlined aria-hidden />}
                    // 첫 사진은 더 앞으로 갈 수 없습니다.
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    <span className="sr-only">사진 {index + 1} </span>앞으로
                  </Button>
                  <Button
                    icon={<ArrowDownOutlined aria-hidden />}
                    disabled={index === fields.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    <span className="sr-only">사진 {index + 1} </span>뒤로
                  </Button>
                  <Button danger icon={<DeleteOutlined aria-hidden />} onClick={() => remove(field.name)}>
                    <span className="sr-only">사진 {index + 1} </span>지우기
                  </Button>
                </Flex>
              </Col>
            </Row>
          ))}
          {/* 실제 파일 입력은 숨기고(화면·화면 낭독기·Tab 모두에서), 아래 버튼이 대신 엽니다. */}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            // 여러 장을 한 번에 고를 수 있습니다.
            multiple
            hidden
            // Ant Design 폼이 파일 입력을 display: block으로 그려 hidden 속성만으로는 보입니다. 인라인 스타일로 확실히 숨깁니다.
            style={{ display: 'none' }}
            aria-hidden="true"
            tabIndex={-1}
            // 파일을 고르면 실행됩니다.
            onChange={async (event) => {
              // 고른 파일 가운데 남은 자리만큼만 받습니다.
              const files = [...(event.target.files ?? [])].slice(0, MAX_IMAGES - fields.length);
              // 같은 파일을 다시 골라도 change가 나도록 입력을 비웁니다.
              event.target.value = '';
              if (files.length === 0) return;
              setUploading(true);
              // 몇 장을 올렸는지 셉니다(중간에 실패했을 때 알려 주려고).
              let uploaded = 0;
              try {
                // 한 장씩 차례로: 줄이고(실패하면 원본) → 올리고 → 폼에 줄을 더합니다. 차례로 올려야 순서가 유지됩니다.
                for (const file of files) {
                  const url = await uploadSwordImage(await resizeImage(file).catch(() => file));
                  add({ url, alt: '', altEn: '' });
                  uploaded += 1;
                }
                void message.success(`사진 ${files.length}장을 올렸습니다. 대체 텍스트를 입력해 주세요.`);
              } catch {
                // 일부만 올라갔으면 이미 올린 사진을 다시 고르지 않도록 알려 줍니다.
                void message.error(
                  uploaded > 0
                    ? `사진 ${uploaded}장을 올렸지만 나머지 ${files.length - uploaded}장은 올리지 못했습니다. 올리지 못한 사진만 다시 골라 주세요.`
                    : '사진을 올리지 못했습니다. 다시 시도해 주세요.',
                );
                // 성공·실패와 상관없이 올리는 중 표시를 끕니다.
              } finally {
                setUploading(false);
              }
            }}
          />
          {/* 눈에 보이는 '사진 올리기' 버튼입니다. */}
          <Button
            icon={<PictureOutlined aria-hidden />}
            loading={uploading}
            // 최대 수에 이르면 비활성화합니다.
            disabled={fields.length >= MAX_IMAGES}
            onClick={() => inputRef.current?.click()}
            style={{ alignSelf: 'flex-start' }}
          >
            사진 올리기
          </Button>
        </Flex>
      )}
    </Form.List>
  );
}
