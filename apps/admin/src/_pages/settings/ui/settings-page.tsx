// 'use client': 폼을 다루는 클라이언트 컴포넌트입니다.
'use client';

// Ant Design의 알림 띠·버튼·카드·격자·폼·숫자 입력·표·글자입니다.
import { Alert, Button, Card, Col, Form, InputNumber, Row, Table, Typography } from 'antd';

// 가로 스크롤 영역입니다.
import { ScrollRegion } from '@/shared/ui';

// 설정 읽기·저장 훅입니다.
import { useCustomsConfig, useSaveCustomsConfig } from '../api/customs-config';
// 폼 값 ↔ 저장 값 변환 함수입니다.
import { fromForm, type SettingsForm, toForm } from '../model/convert';

// 통화 코드 타입입니다.
import type { CurrencyCode } from '@snb/domain';

// 환율을 입력받는 통화 목록입니다.
const CURRENCIES: CurrencyCode[] = ['USD', 'JPY', 'CNY', 'GBP', 'EUR', 'AUD', 'CAD'];

/**
 * 관세·환율 설정 화면입니다: 환율, 배송비, 국가별 관세 규칙을 고쳐 저장합니다.
 * 저장하면 같은 브라우저의 쇼핑몰 관세 계산에 바로 반영됩니다.
 */
export function SettingsPage() {
  // 설정과 저장 요청, 폼 객체입니다.
  const { data, isPending, isError } = useCustomsConfig();
  const save = useSaveCustomsConfig();
  const [form] = Form.useForm<SettingsForm>();

  return (
    <>
      <Typography.Title level={1}>관세·환율 설정</Typography.Title>
      {/* 데모 값이라는 안내입니다. */}
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        title="포트폴리오용 예시 값입니다."
        description="여기서 바꾼 값은 이 브라우저의 Mock 데이터에 저장되고, 같은 브라우저의 쇼핑몰(같은 주소의 /) 관세 계산에 바로 반영됩니다. 이미 열려 있는 쇼핑몰 탭도 바뀐 값을 다시 받습니다."
      />
      {isError ? <Alert type="error" showIcon title="설정을 불러오지 못했습니다." /> : null}
      {/* 받는 중에는 뼈대를, 받았으면 폼을 보여 줍니다. */}
      {isPending || !data ? (
        <Card loading />
      ) : (
        <Form<SettingsForm>
          form={form}
          layout="vertical"
          // 처음 값으로 저장된 설정(세율은 %)을 넣습니다.
          initialValues={toForm(data)}
          // 저장 중에는 폼 전체를 잠급니다.
          disabled={save.isPending}
          // 검사에 걸리면 첫 번째 틀린 칸으로 스크롤하고 초점을 옮깁니다.
          scrollToFirstError={{ focus: true }}
          // 검사를 통과하면 폼 값을 저장 모양으로 바꿔 보냅니다.
          onFinish={(values) => save.mutate(fromForm(values, data))}
        >
          <Row gutter={16}>
            <Col xs={24} xl={12}>
              <Card title={<h2 style={{ margin: 0, fontSize: 16 }}>환율 (1단위당 원)</h2>} style={{ marginBottom: 16 }}>
                <Row gutter={16}>
                  {/* 통화마다 환율 칸을 그립니다. */}
                  {CURRENCIES.map((currency) => (
                    <Col key={currency} xs={12} md={8}>
                      <Form.Item
                        // name을 배열로 주면 안쪽 속성(exchangeRates.USD)을 가리킵니다.
                        name={['exchangeRates', currency]}
                        label={currency}
                        rules={[{ required: true, type: 'number', min: 0.01, message: '0보다 큰 값을 입력해 주세요.' }]}
                      >
                        {/* 엔화는 단위가 작아 0.1씩 움직이게 합니다. */}
                        <InputNumber min={0.01} step={currency === 'JPY' ? 0.1 : 1} style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                  ))}
                </Row>
              </Card>
            </Col>
            <Col xs={24} xl={12}>
              <Card
                title={<h2 style={{ margin: 0, fontSize: 16 }}>배송비 (출고지 한 곳당, 원)</h2>}
                style={{ marginBottom: 16 }}
              >
                <Row gutter={16}>
                  <Col xs={12}>
                    <Form.Item
                      name={['shipping', 'domestic']}
                      label="국내"
                      rules={[{ required: true, message: '국내 배송비를 입력해 주세요.' }]}
                    >
                      <InputNumber min={0} step={1000} style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                  <Col xs={12}>
                    <Form.Item
                      name={['shipping', 'international']}
                      label="국제"
                      rules={[{ required: true, message: '국제 배송비를 입력해 주세요.' }]}
                    >
                      <InputNumber min={0} step={1000} style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                </Row>
              </Card>
            </Col>
          </Row>

          <Card title={<h2 style={{ margin: 0, fontSize: 16 }}>국가별 관세 규칙</h2>}>
            {/* 국가별 규칙은 배열이라 Form.List로 다룹니다. */}
            <Form.List name="countries">
              {(fields) => (
                <ScrollRegion label="국가별 관세 규칙 표">
                  <Table
                    rowKey="key"
                    dataSource={fields}
                    pagination={false}

                    columns={[
                      {
                        title: '배송 국가',
                        key: 'name',
                        // 국가 이름과 과세 기준(CIF/FOB)입니다.
                        render: (_, field) => {
                          const rule = data.countries[field.name]!;
                          return `${rule.name} (${rule.valuation})`;
                        },
                      },
                      // 네 개의 숫자 열은 모양이 같아 [속성, 제목, 증감 단위]의 배열로 만들어 냅니다.
                      ...(
                        [
                          ['dutyRate', '관세율(%)', 0.1],
                          ['vatRate', '부가세율(%)', 0.1],
                          ['dutyFreeLimit', '관세 면세 한도', 1],
                          ['vatFreeLimit', '부가세 면세 한도', 1],
                        ] as const
                      ).map(([key, title, step]) => ({
                        title,
                        key,
                        render: (_: unknown, field: { name: number }) => {
                          const rule = data.countries[field.name]!;
                          // 면세 한도 열에는 통화 단위를 이름에 붙입니다.
                          const suffix = key.endsWith('Limit') ? ` (${rule.limitCurrency})` : '';
                          return (
                            <Form.Item
                              name={[field.name, key]}
                              rules={[{ required: true, message: '값을 입력해 주세요.' }]}
                              style={{ margin: 0 }}
                            >
                              <InputNumber
                                min={0}
                                // 세율은 100%를 넘을 수 없습니다.
                                max={key.endsWith('Rate') ? 100 : undefined}
                                step={step}
                                // 표 안의 입력에는 보이는 레이블이 없으므로 '국가 + 항목' 이름을 aria-label로 붙입니다.
                                aria-label={`${rule.name} ${title}${suffix}`}
                                style={{ width: 130 }}
                              />
                            </Form.Item>
                          );
                        },
                      })),
                    ]}
                  />
                </ScrollRegion>
              )}
            </Form.List>
          </Card>

          {/* 저장 버튼입니다. 저장 중에는 돌아가는 표시가 보입니다. */}
          <Button type="primary" htmlType="submit" loading={save.isPending} style={{ marginTop: 16 }}>
            설정 저장
          </Button>
        </Form>
      )}
    </>
  );
}
