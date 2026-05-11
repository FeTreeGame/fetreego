# FeTreeGO — TODO

## Phase 1 (현재)

- [x] 수평 무한 스크롤 (2-layer wrap)
- [x] 스탬프 수집 + 해시 검증
- [x] 별자리 라인 드로잉 (완성 시)
- [x] 별자리 아트워크 플레이스홀더 (stroke-dasharray 애니메이션)
- [x] 도감 (오버레이, 별자리 프리뷰, 스탬프 상세)
- [x] 뷰포트 보간 + 드래그 관성
- [x] 별자리 화면 맞춤 점프
- [x] 마우스 파티클 + 별 반짝임
- [x] 토글 컨트롤 (그리드, 파티클, 보간)
- [x] 스탬프 수집 타임스탬프 기록
- [x] 별자리 바운딩 박스 시각화 + 클릭 점프
- [x] 시네마틱 연출 (레터박스 + 포커스) 별자리 완성 시
- [x] 모듈 분리 구조

## Phase 2 (예정)

- [ ] 모바일 핀치 줌
- [ ] 이미지 힌트 시스템 (정적 이미지 + 텍스트 답변)
- [ ] 유저 커스텀 별자리 생성
  - [ ] 게시 전 면책 안내문 확인 단계 (UGC 책임 고지)
- [ ] 별자리별 고유 아트워크 (플레이스홀더 교체)
- [ ] 파티클 테마 시스템
- [ ] 서버사이드 검증 (Supabase)
- [ ] 모험 일지 — FeTreeOS 연동
- [x] 바운딩 박스 상호작용 확장 (진입/퇴장 모드)
  - [x] 근접 감지 브로드페이즈 (bbox 외접원 × 1.3)
  - [x] point-in-rect 기반 hover 판정 (mouseenter 대체, dot 재트리거 방지)
  - [x] 호버 시 stamp glow + line glow + 리버브 SFX
  - [x] 경계 걸침 시 마우스 있는 쪽만 glow
  - [x] 클릭 시 glow lock (재진입 전까지)
  - [ ] bbox hover SFX debounce (stamp hover 후)
  - [ ] line-based hover detection 검토 (bbox 대신 라인 감지, 정확도 논의 필요)
- [ ] 사운드 디자인
  - [x] 칩튠 효과음 (Web Audio API) — collect, wrong, constellation, click, hover, toggle, panelOpen/Close, collectionOpen/Close, zoom, bboxHover, bboxClick
  - [x] 배경음악: interactive-plains 사운드 부문 조사 후 별자리 테마 BGM 제작·등록
  - [x] 효과음 재사용성 고려 설계 — 레지스트리 패턴 (playSFX/registerSFX), 파일 에셋 교체 지원
  - [x] bbox click SFX — G6→C7 two-tone (panelOpen 스타일), bbox hover — 무음
  - [x] mouseDown/mouseUp SFX — 여백+bbox 영역 (stamp/panel 제외)
  - [x] 패널 전환 시 panelClose SFX 생략 (열려있는 상태에서 다른 스탬프 클릭)
  - [ ] BGM 레이어링: 별자리 완성 수에 따라 채널 점진 추가 (arp → +pad → +chime → +bass)
  - [ ] 직접 녹음 사운드 테마 추가 (효과음 + 배경음악 모두)
- [ ] 유저 커스텀 별자리 — 그림(아트워크) 지원
  - [ ] 별자리 완성 시 직접 그리기 (점을 연결해 자기만의 형태를 해석·표현)
  - [ ] interactive-plains 그리기 메커니즘 확장 (벡터 스트로크 → SVG path 연결)
  - [ ] 유저가 그린 드로잉을 constellation `art` 필드로 변환·저장
- [ ] 카메라 환경 감지 (밝기/색상 기반 조건부 통과)

## UGC 정책 (커스텀 별자리)

유저 생성 별자리는 게시 전 면책 단계를 거침:
- 콘텐츠 책임은 제작자에게 귀속
- 금지: 저작권 이미지, 부적절한 콘텐츠, 개인정보
- 플랫폼은 위반 콘텐츠 삭제 권한 보유
- 구현: 체크박스 확인 모달 → 제출

## 알려진 이슈

- 긴 드래그 시 panX 값 누적 (드래그 종료 시 정규화)
- 별자리 아트워크 경로 길이와 stroke-dasharray 값(5000) 일치 필요
