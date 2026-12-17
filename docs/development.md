# 개발 안내

[web](../web)에 실행용 WebAssembly와 음원이 포함돼 있다. 저장소 루트에서 변경한 부분만 다시 빌드한다.

| 대상 | 명령 | 필요한 도구 |
| --- | --- | --- |
| WebAssembly | `./build.sh` | WebAssembly를 지원하는 Clang과 Rust의 `wasm32-unknown-unknown` 타깃 |
| 음원 | `./audio.sh` | C++17 컴파일러와 FFmpeg |
| 오프라인 HTML | `python3 pack.py` | Python 3 |

## 검사

Node.js 22.7 이상에서 `node --test tests/*.mjs`를 실행한다. 브라우저 검사에는 Chrome과 Playwright가 필요하다.

```sh
npm install --no-save --package-lock=false playwright
python3 pack.py
node tests/browser.cjs ABYSS.html
```

## 영상 제작

브라우저 검사 환경에 libx264를 지원하는 FFmpeg가 필요하다. 처음 네 프레임만 확인하려면 `node film/render.cjs tmp/preview 4`를 실행한다.

```sh
node film/render.cjs film-build
./film/finish.sh film-build
```

같은 폴더에서 다시 실행하면 `film-build/ABYSS-4K.mp4`를 덮어쓴다.

## 참고 자료

[생물별 관찰 자료](../web/species.js)를 바탕으로 크기와 수심을 장면에 맞게 조정했다. 고래 소리는 [NOAA 음향 자료](https://pmel.noaa.gov/acoustics/whales/sounds/sounds_52blue.html)를 참고해 합성했다.
