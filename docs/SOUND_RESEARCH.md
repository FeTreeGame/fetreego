# FeTreeGO — 사운드 시스템 조사 및 설계

## 조사 대상: interactive-plains 사운드 아키텍처

### 파일 구조 (`lib/audio/`)

| 파일 | 역할 |
|------|------|
| `soundEngine.ts` | 통합 오케스트레이터 — SFX/BGM 재생, 볼륨, 모드 전환 |
| `sfx.ts` | ZzFX 파라미터 배열로 효과음 15종 정의 |
| `songs.ts` | ZzFXM 곡 데이터 4곡 + YouTube 트랙 15곡 |
| `zzfxm.ts` | ZzFXM 렌더러 (곡 데이터 → stereo PCM 버퍼) |
| `youtubeBGM.ts` | YouTube IFrame API BGM (페이드/크로스페이드/루프) |

### BGM 이중 모드

1. **칩튠 (ZzFXM)** — 코드로 생성되는 절차적 음악
   - 악기 파라미터 + 패턴(노트 시퀀스) + 시퀀스(패턴 순서) + BPM
   - `AudioBufferSourceNode.loop = true`로 무한 재생
   - 곡: 평원(100BPM, C major), 황혼(80BPM, A minor), 모험(130BPM, G major), 밤하늘(70BPM, E minor)

2. **YouTube** — YouTube Audio Library 무료 곡
   - 숨겨진 1×1 iframe으로 재생
   - 페이드인/아웃, 크로스페이드 전환
   - iOS 제약: `setVolume()` 불가 → mute/unmute만 가능

### SFX (ZzFX)

- ZzFX 디자이너에서 파라미터 배열 하나로 효과음 정의
- 파일 에셋 불필요, 코드만으로 완결
- 파라미터: volume, randomness, frequency, attack, sustain, release, shape, shapeCurve, slide, deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation, bitCrush, delay, sustainVolume, decay, tremolo

### iOS 대응 패턴

- `touchend`에서 `AudioContext.resume()` (touchstart는 trusted gesture 미인정)
- 무음 `<audio>` 루프로 미디어 채널 전환 (무음 스위치 우회)
- YouTube는 `setVolume()` 불가 → mute/unmute 전용

### 핵심 도구

- **ZzFXM 트래커**: https://keithclark.github.io/ZzFXM/ (브라우저 작곡 도구)
- **ZzFX 디자이너**: https://killedbyapixel.github.io/ZzFX/ (효과음 파라미터 설계)

---

## FeTreeGO 적용: 설계 결정

### 방향

| 항목 | interactive-plains | FeTreeGO |
|------|---|---|
| 의존성 | zzfx npm 패키지 | 없음 — 순수 Web Audio API |
| BGM 렌더링 | ZzFXM 라이브러리 | ZzFXM 형식 호환 자체 미니 렌더러 |
| SFX | ZzFX 라이브러리 | 자체 `playTone()` (이미 구현) |
| YouTube | 사용 | 미사용 (외부 의존 최소화) |

### BGM 구조

ZzFXM 곡 데이터 형식을 그대로 활용하되, 렌더러는 자체 구현:

```
[instruments, patterns, sequence, BPM]
```

- **instruments**: `[, randomness, freq, attack, sustain, release, shape, ...]`
- **patterns**: `[[instIdx, pan, note, note, ...], ...]` 채널 배열
- **sequence**: 패턴 인덱스 재생 순서
- **BPM**: 템포

### 별자리 BGM "Starfield" 작곡 노트

- **조성**: C# minor — 어둡지만 아름다운, 밤하늘의 신비
- **BPM**: 76 — 고요한 흐름, 탐험의 여유
- **악기 구성**:
  - 패드 (사인파, 긴 릴리즈) — 별빛이 퍼지는 느낌
  - 아르페지오 (삼각파, 짧은 음) — 별 반짝임
  - 베이스 (사인파, 깊은 음) — 우주의 깊이감
- **패턴 구조**:
  - 패턴 0: 도입부 — 차분한 상승, 관조적
  - 패턴 1: 전개 — 높은 레지스터, 움직임 증가
  - 패턴 2: 해소 — 하강, 평화로운 귀환
- **시퀀스**: `[0, 0, 1, 1, 2, 0, 1, 2]` — 자연스러운 루프

### 레퍼런스 분석

interactive-plains `nightSong`과의 비교:

| | nightSong | Starfield |
|--|--|--|
| 조성 | E minor | C# minor |
| BPM | 70 | 76 |
| 분위기 | 정적, 명상 | 정적 + 미세한 탐험감 |
| 패드 | 매우 긴 릴리즈 | 긴 릴리즈 (약간 짧게) |
| 아르페지오 | 높은 삼각파, 띄엄띄엄 | 중간 삼각파, 연속적 |
| 베이스 | 한 음 지속 | 패턴당 2음 이동 |

FeTreeGO는 수집+탐험이 핵심이므로, nightSong보다 약간 더 "움직이는" 느낌을 부여.

---

## 구현 완료

- [x] SFX 레지스트리 패턴 (`playSFX(key)` / `registerSFX(key, entry)`)
- [x] 파일 에셋 교체 경로 (`{ type: 'file', src, volume }` → fetch + decodeAudioData)
- [x] 상호작용 효과음 14종: collect, wrong, constellation, click, toggle, hover, mouseDown, mouseUp, panelOpen/Close, collectionOpen/Close, zoom, bboxHover(silent), bboxClick
- [x] bbox click — G6→C7 two-tone (panelOpen 스타일), bbox hover — 무음 (리버브 chime 제거)
- [x] mouseDown/mouseUp — 여백+bbox 클릭/드래그 시 재생 (stamp/panel 제외)
- [x] 패널 전환 시 panelClose SFX 생략 (스탬프 간 전환 시 open만 재생)
- [x] BGM 채널 활성화 배열 (`activeChannels`) — 코드 레벨 세션 전환
- [x] BGM FX 체인: reverb (4-tap feedback delay) + ping-pong stereo delay + fade-in/out

## 향후 확장

- [ ] BGM 레이어링: 별자리 완성 수 → 채널 점진 추가
- [ ] 별자리별 고유 BGM 테마 (Arbor: 자연/목관, Noctis: 어둠/현, Chroma: 색채/신스)
- [ ] 테마 전환 시 크로스페이드
- [ ] 볼륨 슬라이더 UI (controls 확장)
- [ ] iOS AudioContext resume 대응
- [ ] 직접 녹음 사운드 옵션 (효과음 + BGM)
