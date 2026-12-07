/**
 * 긴 변이 max를 넘지 않게 비율을 지켜 줄인 크기를 계산합니다. 이미 작으면 그대로입니다.
 */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  // 줄일 배율입니다. 1보다 크게(확대)는 하지 않습니다.
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * 사진을 브라우저에서 줄여 JPEG로 바꿉니다(긴 변 1600px, 품질 0.85).
 * Mock 저장소 용량을 아끼고, 원본이 아주 커도 화면에 빨리 뜨게 합니다.
 */
export async function resizeImage(file: File, max = 1600): Promise<Blob> {
  // 파일을 그릴 수 있는 비트맵으로 해석합니다.
  const bitmap = await createImageBitmap(file);
  // 화면에 붙이지 않는 캔버스를 만듭니다.
  const canvas = document.createElement('canvas');
  try {
    // 줄인 크기를 계산해 캔버스 크기로 정합니다.
    const { width, height } = fitWithin(bitmap.width, bitmap.height, max);
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    // 그리지 못하면 빈 사진이 올라가므로 오류로 알리고, 부르는 쪽이 원본을 올리게 합니다.
    if (!context) throw new Error('사진을 줄이지 못했습니다.');
    // 비트맵을 줄인 크기로 그립니다.
    context.drawImage(bitmap, 0, 0, width, height);
  } finally {
    // finally: 성공하든 실패하든 비트맵 메모리를 돌려줍니다.
    bitmap.close();
  }
  // 캔버스를 JPEG로 내보냅니다. 콜백 방식이라 Promise로 감쌉니다.
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('사진을 줄이지 못했습니다.'))),
      'image/jpeg',
      0.85,
    ),
  );
}
