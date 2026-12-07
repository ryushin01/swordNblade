/**
 * 프로필 사진을 가운데 정사각형으로 잘라 256px JPEG로 줄입니다. 실패하면 원본을 돌려줍니다.
 * 큰 사진을 그대로 저장하면 localStorage(약 5MB) 용량을 금방 채우므로, 올리기 전에 브라우저에서 줄입니다.
 */
export async function resizeAvatar(file: File, size = 256): Promise<Blob> {
  // 이미지 해석·캔버스 그리기는 실패할 수 있으므로 통째로 try로 감쌉니다.
  try {
    // 파일을 브라우저가 그릴 수 있는 비트맵으로 해석합니다(사진 형식이 아니면 여기서 오류가 납니다).
    const bitmap = await createImageBitmap(file);
    // 화면에 붙이지 않는 캔버스를 메모리에 만듭니다. 그림을 그리는 도화지입니다.
    const canvas = document.createElement('canvas');
    // 도화지 크기를 결과 크기(기본 256×256)로 맞춥니다.
    canvas.width = size;
    canvas.height = size;
    // 원본의 가로·세로 중 짧은 쪽이 잘라 낼 정사각형의 한 변입니다.
    const side = Math.min(bitmap.width, bitmap.height);
    // drawImage(원본, 원본X, 원본Y, 원본폭, 원본높이, 대상X, 대상Y, 대상폭, 대상높이):
    // 원본의 가운데 정사각형을 도화지 전체에 줄여 그립니다. `?.`는 getContext가 null이면 건너뛰게 합니다.
    canvas
      .getContext('2d')
      ?.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
    // 비트맵이 잡고 있던 메모리를 바로 돌려줍니다.
    bitmap.close();
    // toBlob은 콜백 방식이라 Promise로 감싸 await 할 수 있게 합니다. 0.85는 JPEG 품질(0~1)입니다.
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    // 결과를 만들지 못했으면(null) 원본 파일을 대신 돌려줍니다.
    return blob ?? file;
  } catch {
    // 어디서든 실패하면 원본을 그대로 씁니다. 사진 올리기가 통째로 막히는 것보다 낫습니다.
    return file;
  }
}
