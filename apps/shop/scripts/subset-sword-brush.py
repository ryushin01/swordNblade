"""칼 이름에만 쓰는 붓글씨 글꼴을 이름에 쓰인 한글만 남겨 만듭니다.

원본: 나눔손글씨 붓(Nanum Brush Script, SIL OFL 1.1). OFL의 예약 이름(NanumBrush) 때문에
줄인 파일은 이름을 SwordBrush로 바꿉니다. 글자 목록은 sword-brush.test.ts가 만듭니다.

    pip install fonttools brotli
    pnpm --filter @snb/shop subset:sword-brush
"""

# io: 내려받은 바이트를 파일처럼 다루게 해 줍니다. urllib.request: 주소에서 파일을 내려받습니다. Path: 파일 경로를 다룹니다.
import io
import urllib.request
from pathlib import Path

# fontTools: 글꼴 파일을 읽고 고치는 라이브러리입니다. subset은 "필요한 글자만 남기기" 도구입니다.
from fontTools import subset
from fontTools.ttLib import TTFont

# 원본 글꼴의 주소, 결과를 둘 폴더(apps/shop/src/_app/fonts), 줄인 글꼴에 붙일 새 이름입니다.
# 이 스크립트는 원본을 인터넷에서 받습니다(글꼴을 다시 만들 때만 실행하며, 사이트가 실행 중에 바깥 요청을 하는 것은 아닙니다).
SOURCE = "https://raw.githubusercontent.com/google/fonts/main/ofl/nanumbrushscript/NanumBrushScript-Regular.ttf"
FONTS = Path(__file__).resolve().parent.parent / "src" / "_app" / "fonts"
FAMILY = "SwordBrush"


def main() -> None:
    # 남길 글자 목록을 읽습니다(칼 이름에 쓰인 한글).
    text = (FONTS / "sword-brush.chars.txt").read_text(encoding="utf-8").strip()
    # 원본 글꼴을 내려받아 메모리에서 바로 엽니다.
    with urllib.request.urlopen(SOURCE) as response:
        font = TTFont(io.BytesIO(response.read()))
    # 줄이는 설정입니다: 결과는 woff2(웹용 압축 형식), 이름 정보는 모두 남깁니다(아래에서 새 이름으로 바꿈).
    options = subset.Options()
    options.flavor = "woff2"
    options.name_IDs = ["*"]
    # 목록의 글자만 남기고 나머지 글자 모양을 지웁니다.
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    # 글꼴 안의 이름을 바꿉니다. OFL은 고친 글꼴에 원래의 예약 이름을 쓰지 못하게 합니다.
    # nameID 1·4·16·21은 글꼴 이름, 6은 PostScript 이름, 3은 고유 식별자입니다.
    for record in font["name"].names:
        if record.nameID in (1, 4, 16, 21):
            record.string = FAMILY
        elif record.nameID == 6:
            record.string = f"{FAMILY}-Regular"
        elif record.nameID == 3:
            record.string = f"{FAMILY} subset"
    # woff2로 저장하고 글자 수와 파일 크기를 알립니다.
    font.flavor = "woff2"
    target = FONTS / "sword-brush.woff2"
    font.save(target)
    print(f"{target.name}: {len(text)}자, {target.stat().st_size // 1024}KB")


# 이 파일을 직접 실행했을 때만 main()을 부릅니다(다른 파일이 import할 때는 실행하지 않음).
if __name__ == "__main__":
    main()
