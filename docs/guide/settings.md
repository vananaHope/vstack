# 프로젝트 설정

맡기기와 지휘가 함께 읽는 프로젝트마다의 설정이다. `/vstack:configure`로 만들고 고친다. 양식과 각 절의 뜻은 [setup.md](../../skills/orchestrate-issues/setup.md)가 정본이고, 여기서는 어디에 두는지, 어떤 절이 있는지, 빠졌을 때 무엇을 쓰는지만 모은다.

## 위치

두 곳 가운데 한 곳에 둔다. 앞쪽부터 찾는다.

| 위치 | 언제 |
| --- | --- |
| `docs/agents/orchestration.md`, `docs/agents/common-findings.md` | 저장소에 커밋해 다른 컴퓨터에서도 같이 쓸 때 |
| `.local/orchestration/settings.md`, `.local/orchestration/common-findings.md` | 회사 저장소처럼 개인 도구 설정을 커밋하지 않을 때 |

`.local/orchestration/`은 agent-orchestra 때의 이름이다. 경로를 바꾸지 않았다([ADR 0007](../adr/0007-keep-agent-orchestra-legacy-paths.md)). vstack의 작업 파일은 `.local/vstack/`(지휘)과 `.local/vstack-delegate/`(맡기기)에 따로 둔다.

## 절과 기본값

예전에 만든 설정에는 절이 빠져 있을 수 있다. 빠진 절은 아래 값으로 움직인다. "맡기기도 읽음"이 "예"인 절은 맡기기가 빠졌을 때 저장소를 훑어 정한다.

| 절 | 빠졌을 때 | 맡기기도 읽음 |
| --- | --- | --- |
| 이슈 저장소 | GitHub 이슈 | 아니오 |
| 병합 | 기본 브랜치 `main`, `자동`, `merge`, 병합 위치 `원격` | 아니오 |
| 작성 규칙 | `AGENTS.md`의 작성 규칙, 그것도 없으면 한국어·서명 줄 넣음 | 예 |
| 스펙과 먼저 읽을 문서 | `README`와 `AGENTS.md`만 | 예 |
| 구현 제약 | 없음 | 예 |
| 환경 준비 | 없음. 작업자가 저장소 문서에서 찾는다 | 예 |
| 테스트 | 없음. 작업자가 저장소 문서에서 찾는다 | 예 |
| UI 작업 | 없음. UI도 등급 목록으로 맡긴다 | 아니오 |
| 간단한 구현에서 뺄 영역 | 없음. 등급 기준만으로 정한다 | 아니오 |
| 등급별 배치 | [tiers.md](../../skills/orchestrate-issues/tiers.md)의 기본 배치, 배치 방식 `고정` | 아니오 |
| Codex fast (선택) | [codex-fast.md](../../skills/orchestrate-issues/codex-fast.md)의 기본값 | 아니오 |
| 명세 점검 (선택) | `claude`(Claude Code 관리자면 관리자와 같은 모델) | 아니오 |
| 추가 완료 조건 | 없음 | 예 |
| 실창 검사 (선택) | 실창 잠금을 명세에 넣지 않는다 | 예 |
| 확인 자료 (선택) | 없음 | 예 |
| 맡기기 배치 (선택) | 구현자 `claude:opus`, 검토자 `codex` → `antigravity` → `claude`, 배치 방식 `고정` | 예(맡기기만) |
| 관리자 (선택) | `claude`(Claude Code). [manager-tools.md](manager-tools.md) | 예 |

## 병합 절 예시

```
## 병합

- 기본 브랜치: main
- 병합 방식: 자동
- 병합 방법: squash
- 병합 위치: 로컬
```

병합 방식·방법·위치의 뜻은 [orchestrate.md](orchestrate.md) "병합 설정"에 있다.

## 배치 방식

세 계열(`claude`, `codex`, `antigravity`)의 주간 한도가 한쪽에 남은 채 초기화되는 일을 줄이려면 배치 방식을 `여유 균형`으로 둔다. 지휘는 "등급별 배치" 절, 맡기기는 "맡기기 배치" 절에 따로 적는다. 줄이 없으면 `고정`(목록 앞부터 한도가 `ok`인 첫 항목)이다.

```
## 등급별 배치

| 등급 | 구현 목록(앞부터) | 검토 목록(앞부터) |
| --- | --- | --- |
| `standard` | codex@medium → antigravity@medium → claude | claude → codex → antigravity |

- 배치 방식: 여유 균형

## 맡기기 배치 (선택)

- 구현자: claude:opus → codex@high → antigravity@high
- 배치 방식: 여유 균형(격차 20%p)
```

`여유 균형`은 평소에는 목록 순서대로 고르고, 계열의 여유(주간 창이 지난 비율 − 사용률)가 목록 앞 후보보다 격차(기본 25%p) 이상 큰 계열이 있으면 그 계열로 옮긴다. 5시간 창 같은 짧은 창을 상한(기본 60%) 이상 쓴 계열로는 옮기지 않고, 옮기면 다른 계열 검토자가 남지 않는 경우도 옮기지 않는다. 두 절의 배치 방식은 구현자를 고를 때 쓰고 검토자 고르기는 그대로다. 맡기기는 구현자가 목록일 때만 쓴다. 관리자는 별도로 `관리자 도구: claude, antigravity`와 `관리자 배치: 여유 균형`을 쓴다([관리자 도구 고르기](manager-tools.md)). 단일값이나 관리자 절 생략은 기존 시작·재개 절차를 쓴다. 관리자 추천은 둘 이상인 목록의 `ok` 도구만 비교하고, 복수 후보에서 현재 도구가 `unknown`이면 시작을 보류한다. 구현자 규칙은 [tiers.md](../../skills/orchestrate-issues/tiers.md) "배치 방식"에 있다.

## 전제 확인

`/vstack:configure`는 저장한 뒤 다음을 점검해 항목마다 알린다. 고치는 일은 하지 않는다. "지휘 전제" 항목이 빠졌으면 지휘는 시작하지 않는다.

- 이 대화의 도구가 설정의 관리자 도구 목록에 있는가. 목록에 든 다른 후보도 CLI·플러그인을 쓸 수 있고 Antigravity는 로그인돼 있는가. 목록과 단일값 사이를 바꾼다면 진행 중인 승인·기록이 있는지 저장 전에 확인한다.
- Orca 안에서 실행 중인가(맡기기와 지휘 모두).
- `gh`가 로그인돼 있는가(지휘 전제).
- `claude`, `codex` 명령이 있는가(지휘 전제). `antigravity`를 쓰는 목록이 있으면 `agy`가 있고 로그인돼 있는가(없으면 건너뛴다고 알릴 뿐 막지 않는다).
- Codex와 Claude의 한도를 잴 수 있는가(지휘 전제). `agy`가 있으면 Antigravity도 잰다.
- `.local/`이 Git에서 빠졌는가.
- mattpocock 설정(`docs/agents/issue-tracker.md` 또는 `AGENTS.md`의 `## Agent skills` 절)이 있는가. 없으면 `/mattpocock-skills:setup-matt-pocock-skills`를 안내한다.
- 테스트 명령 같은 검증 수단이 있는가.
- "실창 검사" 절이 있으면 실창 잠금 스크립트가 있는가.

설정을 고치지 않고 점검만 하려면 `/vstack:configure`에 "점검만 해 줘"라고 말한다.
