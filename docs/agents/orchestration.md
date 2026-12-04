# 프로젝트 설정

vstack 플러그인의 관리자와 맡기기, 지휘(`orchestrate-issues`)가 읽는 이 프로젝트의 설정이다. 이슈 저장소, 병합, UI 작업, 간단한 구현에서 뺄 영역, 등급별 배치, Codex fast, 명세 점검은 지휘만 읽는다.

## 이슈 저장소

- 종류: GitHub 이슈(`vananaHope/vstack`, `gh` 사용. `docs/agents/issue-tracker.md` 참고)
- 맡길 이슈: 라벨 `ready-for-agent`(트리아지 라벨 다섯 개는 `docs/agents/triage-labels.md` 참고)
- 선행 관계: GitHub 이슈 의존 관계(사용할 수 없을 때는 본문 상단의 `Blocked by: #<번호>` 줄)
- 완료 기준: 본문의 체크리스트(`## 완료 기준` 또는 `## Acceptance criteria`)

## 병합

- 기본 브랜치: main
- 병합 방식: 자동
- 병합 방법: squash
- 병합 위치: 원격
- PR 생성·검증·CI 확인 및 스쿼시 자동 병합 실행은 QA, PR 담당 봇(bot:QA, PR 담당)에 위임한다.
- 커밋과 PR 제목은 `feat|docs|chore: <한국어 문장>(<플러그인 버전>)` 형식으로 쓴다. 문서만 고친 변경은 버전을 올리지 않는다.
- 레시피나 계약을 바꾸는 PR은 저장소 주인이 병합을 승인한다(`docs/design.md` 7절, `CONTRIBUTING.md`).

## 작성 규칙

- 메시지 언어: 한국어(명세·커밋·PR·이슈 댓글 모두). 문서는 한국어 평서문으로 쓴다.
- PR 서명 줄: 넣음

## 스펙과 먼저 읽을 문서

- `README.md`: vstack 개요, 설치 방법, 세 갈래(바로·맡기기·지휘) 요약.
- `AGENTS.md`, `docs/agents/`: 이슈 저장소(`issue-tracker.md`), 트리아지 라벨(`triage-labels.md`), 도메인 문서(`domain.md`) 규칙.
- `CONTRIBUTING.md`: 저장소 구성, 관례, 버전·계약 갱신 규칙, 검사 명령.
- `GLOSSARY.md`: 도메인 용어 정본(`_Avoid_` 동의어 금지).
- `docs/design.md`: 설계와 변경 이력.
- `docs/adr/`: 되돌리기 어려운 결정 기록. 작업 영역과 관련된 ADR을 먼저 읽고, 어긋나면 그 사실을 밝힌다.
- `UPSTREAM.md`, `upstream.json`: 외부 출처(`pstack`, `mattpocock-skills`) 가져오기 목록, 고친 내용, 갱신 절차.

## 구현 제약

- Node.js(ESM `.mjs`, 외부 npm 의존성 없음)와 Python 3 표준 라이브러리(`python -I`)만 쓰는 플러그인·문서 저장소다.
- 용어는 `GLOSSARY.md`의 정본을 따르고 `_Avoid_`로 표시된 동의어는 쓰지 않는다. 문서는 한국어 평서문으로 쓴다.
- 되돌리기 어려운 결정은 `docs/adr/`에 ADR로 남긴다. 기존 ADR과 어긋나면 이유와 충돌 사실을 명시한다.
- 원문 그대로 가져온 파일(`upstream.json`의 `verbatim`: `skills/principle-*`, `skills/benchmark-checklist/`, 원문 스킬 열 개 등)은 고치지 않는다. 고쳐 쓴 사본(`adapted`)을 바꾸면 `UPSTREAM.md`의 "고친 내용"에 기록한다.
- 동작이 바뀌는 변경은 `.claude-plugin/plugin.json` 버전을 올리고 `node scripts/check-manifests.mjs --write`로 뿌리 `plugin.json`을 맞춘 뒤 `docs/design.md`에 절과 변경 이력을 더한다. 계약을 바꾸면 `skills/v-mode/contracts/README.md`의 계약 번호도 올린다. 문서만 고친 변경은 버전을 올리지 않는다.
- 실행 문서에 특정 관리자 도구의 기능(선택지 창, 서브에이전트, 플러그인 명령 표기)을 새로 쓰면 `skills/v-mode/manager-tools.md`에 세 도구(`claude`, `codex`, `antigravity`)의 방법을 함께 적는다(`docs/adr/0018-manager-tool-choice.md`).
- 실행 문서의 동작을 바꾸면 그 동작을 설명하는 `docs/guide/` 사용 안내 문서도 같은 PR에서 고친다.
- 모든 `skills/*/SKILL.md`는 20,000바이트 이하를 유지한다(Antigravity는 24,000바이트까지만 읽는다). `agents/*.md`의 `tools:`는 YAML 흐름 목록(`[Read, Grep]`) 형식을 따른다.

## 환경 준비

별도 패키지 설치가 필요 없다(Node.js와 Python 3 표준 라이브러리만 사용한다).

## 테스트

- 매니페스트·`SKILL.md` 크기·`agents/*.md` `tools` 형식 검사:
  `node scripts/check-manifests.mjs`
- 실행 경로 링크·스킬 참조 검사(`skills/` 아래):
  `node scripts/check-links.mjs`
  출처 폴더가 있으면 `--source pstack=<경로> --source mattpocock-skills=<경로>`를 붙여 폐쇄성까지 검사한다.
- 출처 참조 목록 검사(출처 폴더가 있을 때):
  `node scripts/collect-references.mjs --source pstack=<경로> --check`
- Python 단위 테스트(관련 스크립트만 골라 실행 가능):
  - 이미지 비교 스크립트: `python -I -m unittest discover -s skills/v-mode/recipes/scripts -p "test_*.py"`
  - Antigravity 한도 보고 읽기: `python -I -m unittest discover -s skills/check-limits/scripts -p "test_*.py"`
- 전체 검사(병합 직전): `check-manifests.mjs`, `check-links.mjs`, 위 두 `unittest` 묶음을 모두 돌린다. `README.md`, `CONTRIBUTING.md`, `docs/`의 링크는 고칠 때 직접 확인한다.

## 간단한 구현에서 뺄 영역

- `skills/v-mode/contracts/`(계약 규칙·증거·병합 관문)
- `skills/v-mode/SKILL.md`, `skills/v-mode/delegate.md`, `skills/orchestrate-issues/SKILL.md`, `skills/orchestrate-issues/steps.md`(라우터·맡기기·지휘 핵심 절차)
- `skills/v-mode/manager-tools.md` 및 3도구 매니페스트 규칙(`.claude-plugin/`, `plugin.json`, `scripts/check-manifests.mjs`)
- `upstream.json`, `scripts/import.mjs`, `scripts/check-links.mjs`(출처 가져오기·링크 검사 정책)
- `docs/adr/`에 기록된 핵심 아키텍처 결정을 바꾸는 일

## 등급별 배치

| 등급 | 구현 목록(앞부터) | 검토 목록(앞부터) |
| --- | --- | --- |
| `light` | codex:gpt-6.2-astra@medium → antigravity:gemini-4-neon-high → claude:opus@medium | claude:opus@medium → antigravity:gemini-4-neon-high → codex:gpt-6.2-astra@medium |
| `standard` | codex:gpt-6.2-astra@high → antigravity:gemini-4-neon-high → claude:opus@high | claude:fable@high → antigravity:gemini-4-neon-high → codex:gpt-6.2-astra@high |
| `hard` | codex:gpt-6.2-astra@high → antigravity:gemini-4-neon-high → claude:fable@high | claude:fable@high → antigravity:gemini-4-neon-high → codex:gpt-6.2-astra@high |

- 2차 의견: 같은 계열 검토일 때만
- 배치 방식: 여유 균형

## 명세 점검 (선택)

- 점검자(앞부터): claude:opus

## 추가 완료 조건

- 모든 변경: `node scripts/check-manifests.mjs`와 `node scripts/check-links.mjs`가 새 실패 없이 통과해야 한다(`--source` 없이 돌릴 때의 `CLOSURE` 경고는 제외).
- `skills/v-mode/recipes/scripts/` 또는 `skills/check-limits/scripts/` 변경: 해당하는 `python -I -m unittest` 묶음이 통과해야 한다.
- 동작이 바뀌는 변경: `.claude-plugin/plugin.json`과 뿌리 `plugin.json`의 버전이 일치하고, `docs/design.md` 및 관련 `docs/guide/` 문서가 함께 갱신돼야 한다.
- `README.md`, `CONTRIBUTING.md`, `docs/` 변경: 고친 마크다운 링크가 실제로 존재하는 파일을 가리키는지 직접 확인한다.

## 맡기기 배치 (선택)

- 구현자: antigravity:gemini-4-neon-high → claude:fable@high → codex:gpt-6.2-astra@high
- 검토자: claude:fable@high → codex:gpt-6.2-astra@high → antigravity:gemini-4-neon-high
- 배치 방식: 여유 균형

## 관리자 (선택)

- 관리자 도구: claude, antigravity
- 관리자 배치: 여유 균형
