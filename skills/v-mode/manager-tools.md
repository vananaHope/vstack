# 관리자 도구

관리자 대화를 돌리는 에이전트 도구마다 다른 것을 이 파일 하나에 모은다. 다른 실행 문서는 도구 이름을 적지 않고 이 파일의 절을 가리킨다. 관리자 도구는 셋이다([ADR 0018](../../docs/adr/0018-manager-tool-choice.md)).

| 값 | 도구 |
| --- | --- |
| `claude` | Claude Code |
| `codex` | Codex CLI |
| `antigravity` | Antigravity CLI(`agy`) |

값은 계열 이름과 같다. **관리자 계열**은 관리자 도구의 값이다. 이 파일은 `<vstack>/skills/v-mode/manager-tools.md`다.

## 어느 도구가 관리자인가

프로젝트 설정 "관리자" 절의 `관리자 도구`가 정한다. 절이 없으면 `claude`다. 설정은 `configure`로 고른다([../orchestrate-issues/setup.md](../orchestrate-issues/setup.md) 2단계 "관리자").

관리자는 자기가 어느 도구에서 도는지 안다(도구의 안내). 셸로 확인할 수 있는 것은 Claude Code의 `CLAUDECODE=1`뿐이다. Codex와 Antigravity는 셸 변수를 문서에 두지 않았다. 어느 도구인지 모르면 사용자에게 묻는다.

**설정과 다른 도구에서 실행됐을 때**: 바로 갈래와 따라잡기, `configure`는 그대로 한다. 새 맡기기와 지휘는 시작하지 않고, 진행 중인 맡기기와 지휘도 이어 가지 않는다. 사용자에게 "이 프로젝트의 관리자 도구는 `<값>`이다. 그 도구에서 v-mode를 실행하거나, `configure`로 관리자 도구를 바꾼다"고 알리고 멈춘다. 관리자 계열이 한도 판정과 검토 계열 판정의 기준이고, 같은 기록을 두 도구가 번갈아 관리하지 않게 하려는 것이다.

## 설치와 실행

세 도구 모두 같은 저장소를 각자의 플러그인으로 설치한다([ADR 0019](../../docs/adr/0019-one-plugin-three-tools.md)). 저장소 전체가 플러그인 폴더에 들어오므로 스킬, 계약, 스크립트, 문서가 Claude Code와 같은 자리에 있다.

| 할 일 | Claude Code | Codex | Antigravity |
| --- | --- | --- | --- |
| 매니페스트 | `.claude-plugin/plugin.json` | 뿌리의 `plugin.json` | 뿌리의 `plugin.json` |
| 설치 | `/plugin marketplace add vananaHope/vstack`, `/plugin install vstack@vstack` | `codex plugin marketplace add vananaHope/vstack`(마켓플레이스는 `.claude-plugin/marketplace.json`) 뒤 `codex plugin add vstack@vstack` | `agy plugin install https://github.com/vananaHope/vstack` |
| 갱신 | `/plugin update vstack` | `codex plugin marketplace upgrade` | 같은 설치 명령을 다시 실행 |
| v-mode 실행 | `/vstack:v-mode` | `$vstack:v-mode` | `/vstack:v-mode` |
| 설정 | `/vstack:configure` | `$vstack:configure` | `/vstack:configure` |

- 버전은 `.claude-plugin/plugin.json`이 정본이고, 뿌리의 `plugin.json`은 같은 값을 갖는다(`node <vstack>/scripts/check-manifests.mjs`가 본다).
- mattpocock-skills(정렬 단계의 `grill-with-docs`, `to-spec`, `to-tickets`)는 Claude Code에서만 의존성으로 함께 설치된다. Codex와 Antigravity의 플러그인은 의존성을 받지 않으므로 그 도구에 따로 설치한다. 없으면 v-mode 지휘 1단계대로 사용자가 쓰는 다른 방법을 받는다.
- 세 도구 모두 플러그인 스킬 이름에 플러그인 이름이 붙는다(`vstack:<스킬>`). 실행 문서의 `/vstack:<스킬>`은 Claude Code와 Antigravity의 표기이고, Codex에서는 `$vstack:<스킬>`로 읽는다.
- Antigravity는 SKILL.md를 24,000바이트까지만 읽는다. 그래서 SKILL.md는 20,000바이트 아래로 두고 긴 절차는 링크한 파일로 뺀다(`node <vstack>/scripts/check-manifests.mjs`가 본다).

## 스킬 폴더와 `<vstack>`

실행 문서는 경로를 자기 파일 기준 상대 경로와 `<vstack>`(플러그인 뿌리)으로 적는다. 세 도구 모두 플러그인 폴더에 저장소 전체가 있으므로 같은 규칙으로 읽는다.

- 스킬 폴더는 그 도구가 SKILL.md를 읽은 폴더다. Claude Code는 스킬을 실행하면 받는 기본 디렉터리(`Base directory for this skill`)다. Codex와 Antigravity는 플러그인 폴더(Codex `~/.codex/plugins/cache/<마켓플레이스>/vstack/<버전>/`, Antigravity `~/.gemini/config/plugins/vstack/`) 안의 `skills/<스킬>/`다.
- 작업자 명세에는 그 경로를 절대 경로로 쓴다. 작업자는 관리자 도구와 관계없이 그 파일을 읽는다.

## 사용자에게 묻기

실행 문서가 "설정 창", "창으로 묻는다"라고 하면 다음과 같이 묻는다.

- Claude Code: `AskUserQuestion` 창. 실행 문서가 적은 질문 수, 여러 개 고름, `preview`를 그대로 쓴다.
- Codex, Antigravity: 글로 묻는다. 질문마다 번호를 붙이고 선택지를 번호 목록으로 적는다(예: 질문 1의 선택지 `1-1`, `1-2`). "(추천)"·"(현재)" 표시와 설명은 창과 같게 적고, 마지막 선택지로 "직접 쓰기"를 둔다. 창 하나에 들어갈 질문은 한 메시지에 모은다. 여러 개 고름이면 그렇다고 적는다. `preview`에 넣을 초안은 본문에 코드 블록으로 넣는다. 사용자가 답하기 전에는 그 답에 기대는 일을 하지 않는다.

## 조사 서브에이전트

- Claude Code: [subagents.md](subagents.md)대로 `vstack:explorer`를 쓴다.
- Codex, Antigravity: 서브에이전트를 쓰지 않고 관리자가 직접 찾아 읽는다. 두 도구에도 서브에이전트가 있지만 vstack의 읽기 전용 정의(도구 제한)를 옮기지 않았고 돌려 보지 않았다.

맡기기의 구현자는 관리자 도구가 아니라 자기 계열을 따른다([delegate-spec.md](delegate-spec.md) "서브에이전트 규칙"). Antigravity 구현자는 서브에이전트 대신 swarm으로 구현을 나눈다([swarm.md](swarm.md)). 주석 정리 스킬의 Comment Sicko 서브에이전트는 구현자만 띄우고, 구현자의 도구에 없으면 구현자가 직접 한다([subagents.md](subagents.md) "Comment Sicko"). 관리자는 어느 도구에서도 띄우지 않는다. 관리자 도구가 Antigravity여도 관리자는 swarm을 쓰지 않는다.

## 새 세션에 묻기

명세 점검([../orchestrate-issues/spec-check.md](../orchestrate-issues/spec-check.md))과 2차 의견([../orchestrate-issues/tiers.md](../orchestrate-issues/tiers.md) "2차 의견")이 맥락 없는 새 세션에 묻는 방법이다. `codex`와 `antigravity` 계열은 관리자 도구와 관계없이 spec-check.md "누구에게" 1·3의 셸 명령으로 묻는다. `claude` 계열만 관리자 도구에 따라 다르다.

- **관리자가 Claude Code**: spec-check.md "누구에게" 2대로 Agent 도구로 새 서브에이전트를 띄운다. 관리자 세션 안에서 돌므로 한도를 따로 보지 않는다.
- **관리자가 Codex나 Antigravity**: Claude Code의 헤드리스 실행으로 묻는다: `cd <묻는 곳> && claude -p "<질문>" --permission-mode plan [--model <모델>] [--effort <강도>] --output-format json > <출력 파일> < /dev/null`. `--permission-mode plan`은 파일을 고치지 않고 명령을 돌리지 않는 계획 모드다. `--dangerously-skip-permissions`는 쓰지 않는다. 모델을 빼면 Claude Code 설정의 기본 모델이다. 출력 파일은 spec-check.md가 정한 이름의 `.json`이고, 답은 그 JSON의 `result`에서 읽는다.
  - 셸 도구의 시간 제한은 10분 이상으로 둔다.
  - 답을 쓰기 전에 종료 코드 0, JSON의 `is_error`가 `false`, `result`에 답이 있는지 본다. 표준 오류를 파이프로 버리지 않는다.
  - 건너뛰는 조건: Claude의 한도가 `ok`·`warning`이 아니다([../orchestrate-issues/limits.md](../orchestrate-issues/limits.md)), `claude` 명령이 없다, 로그인이 없다, 종료 코드가 0이 아니다.
  - 이 길은 아직 돌려 보지 않았다. 처음 쓸 때 걸린 시간과 확인한 값을 [spec-check.md](../orchestrate-issues/spec-check.md)에 적는다.

## 관리자 계열

- 검토 목록의 `관리자` 항목은 관리자 계열로 본다([../orchestrate-issues/tiers.md](../orchestrate-issues/tiers.md) "기본 배치").
- 관리자 자신의 한도는 관리자 계열의 한도다. 판정에 따른 관리자 쪽 변화는 [../orchestrate-issues/limits.md](../orchestrate-issues/limits.md) "관리자 계열의 한도"에 있다. 한도는 지휘를 시작할 때 관리자 계열을 늘 잰다(Antigravity도 `agy`가 있으면 재는 것과 같다).

## PR 서명 줄

프로젝트 설정 "작성 규칙"의 PR 서명 줄이 "넣음"이면 관리자 도구의 줄을 넣는다([../orchestrate-issues/pr-template.md](../orchestrate-issues/pr-template.md)).

| 관리자 도구 | 줄 |
| --- | --- |
| `claude` | `🤖 Generated with [Claude Code](https://claude.com/claude-code)` |
| `codex` | `🤖 Generated with Codex` |
| `antigravity` | `🤖 Generated with Antigravity` |

## 도구에 묶인 기능

- **아티팩트 이슈 저장소**([../orchestrate-issues/trackers.md](../orchestrate-issues/trackers.md) "아티팩트"): `Artifact`·`ArtifactData` 도구가 있는 Claude Code 관리자만 쓴다. 다른 관리자 도구에서 이 종류를 고른 설정을 만나면 지휘를 시작하지 않고 알린다.
- **사용자만 실행하는 스킬**: Claude Code와 Antigravity는 SKILL.md의 `disable-model-invocation: true`로 모델이 스스로 부르지 못하게 한다. Codex는 같은 뜻을 스킬 폴더 안 `agents` 폴더의 `openai.yaml`(`policy.allow_implicit_invocation: false`, 예: [agents/openai.yaml](agents/openai.yaml))로 받으므로, `disable-model-invocation: true`인 스킬 35개(`check-limits` 말고 모두)에 그 파일을 둔다. `check-manifests.mjs`가 둘이 맞는지 본다.

## Orca 안에서 열기

맡기기와 지휘는 관리자 도구와 관계없이 Orca 안의 터미널에서 관리자 도구를 연다([ADR 0004](../../docs/adr/0004-orca-only.md)). 작업자는 관리자 도구와 관계없이 [../orchestrate-issues/backends/orca.md](../orchestrate-issues/backends/orca.md)대로 띄운다.

Codex와 Antigravity 관리자에서는 아직 돌려 보지 않았다. 처음 맡길 때 작업자의 보고가 관리자를 깨우는지 보고 `state.md`에 적는다. 깨우지 않으면 사용자가 말을 걸 때마다 orca.md "기다리기"의 `inbox`로 보고를 읽는다.
