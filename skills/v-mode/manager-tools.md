# 관리자 도구

관리자 대화를 돌리는 에이전트 도구마다 다른 것을 이 파일 하나에 모은다. 다른 실행 문서는 도구 이름을 적지 않고 이 파일의 절을 가리킨다. 관리자 도구는 셋이다([ADR 0018](../../docs/adr/0018-manager-tool-choice.md)).

| 값 | 도구 |
| --- | --- |
| `claude` | Claude Code |
| `codex` | Codex CLI |
| `antigravity` | Antigravity CLI(`agy`) |

값은 계열 이름과 같다. **관리자 계열**은 단일 설정이면 설정 도구(기본 `claude`), 목록 설정이면 그 건의 기록에 적힌 도구의 계열이다. 이 파일은 `<vstack>/skills/v-mode/manager-tools.md`다.

## 어느 도구가 관리자인가

프로젝트 설정 "관리자" 절의 `관리자 도구`는 한 값 또는 쉼표로 나눈 우선순위 목록이다. 값 하나는 단일 설정이고 ‘관리자’ 절이 없어도 단일 설정(`claude`)이다. 서로 다른 도구가 둘 이상일 때만 목록 설정이다. 기준은 도구 수이며, 단일 설정에 적힌 `관리자 배치` 줄은 쓰지 않는다. [설정 창](../orchestrate-issues/setup.md)에서 정한다.

관리자는 자기가 어느 도구에서 도는지 안다(도구의 안내). 셸로 확인할 수 있는 것은 Claude Code의 `CLAUDECODE=1`뿐이다. Codex와 Antigravity는 셸 변수를 문서에 두지 않았다. 어느 도구인지 모르면 사용자에게 묻는다.

현재 도구가 목록 밖이면 바로 갈래·읽기 전용 따라잡기·configure만 한다. 맡기기나 지휘를 요청하면 목록의 도구에서 열거나 configure로 목록을 바꾸도록 안내한다.

### 새 맡기기·지휘

직접 지휘를 실행했을 때도 현재 도구가 설정 목록에 없으면 여기서 멈춘다. **단일 설정**이면 설정 도구와의 일치 확인으로 관리자 선택을 마치고 바로 기존 갈래 절차로 간다. 아래 1~4는 모두 건너뛴다. 맡기기는 관리자 한도를 추가로 재거나 한도 상태로 시작을 막지 않는다. 지휘는 기존 [한도 측정과 모드](../orchestrate-issues/limits.md)를 따른다.

**목록 설정**에서는 새 건을 예약하거나 Run에 묶기 전에 다음을 판정한다. 진행 중인 지휘에 이슈를 더하는 것은 이어 가기다. 설치·기능 조건을 먼저 확인한다. [check-limits](../check-limits/SKILL.md)로 쓸 수 있는 후보의 **계정 단위 실측 한도**를 읽는다. 여러 프로젝트가 같은 계정을 쓰면 모두의 사용량이 이 숫자에 들어간다. 관리자 비교에는 다른 프로젝트의 최근 사용도 반영하도록 Antigravity의 구현자 비교용 6시간 보관을 쓰지 않고 기본 측정을 쓴다.

1. 도구가 설치되고 해당 지휘에 필요한 기능이 있는 후보만 본다([설정 전제 확인](../orchestrate-issues/setup.md)의 CLI·플러그인·로그인 점검과 아래 "도구에 묶인 기능"). 현재 도구가 `exhausted`면 새 건을 시작할 수 없다.
2. 목록에서 `ok`인 첫 도구가 기준이다. `관리자 배치`가 없거나 `고정`이면 기준을 추천한다. `여유 균형`이면 현재 도구가 `ok` 후보일 때 현재 도구를 기준으로 삼는다(이미 연 대화를 격차 안에서 유지한다). [tiers.md](../orchestrate-issues/tiers.md) "배치 방식"의 주간 여유 계산, 격차(기본 25%p) 및 짧은 창 상한(기본 60%)을 적용한다. 설정 예는 `관리자 배치: 여유 균형(격차 20%p, 짧은 창 70%)`다. 설치·기능 조건을 채운 목록의 `ok` 도구만 추천한다. `warning`, `exhausted`, `unknown`은 여유가 커도 옮길 대상에서 뺀다. 기준보다 격차 이상 남고 열린 짧은 창이 모두 상한 미만인 후보 중 여유가 가장 큰 도구를 추천한다. 정상 보고에서 아직 열리지 않은 짧은 창은 상한에 걸리지 않는다. 측정 실패나 불완전한 보고를 미사용으로 보지 않는다. 동률이면 목록 앞순이다. 주간 수치가 없는 기준은 유지하고 비교 수치가 없는 대상으로는 옮기지 않는다. 다른 계열 검토자 보존 조건은 구현자를 고를 때만 쓴다.
3. 현재 도구가 추천이면 진행한다. 추천이 다르면 이유와 함께 "○○에서 여는 것을 권합니다"라고 알리고 기다린다. 사용자가 그 도구에서 직접 열거나, 현재 도구가 목록에 있고 필요한 기능을 갖췄고 한도가 `ok` 또는 `warning`이면 여기서 진행하겠다고 답할 수 있다. `exhausted`는 승인으로 넘길 수 없다. 목록에서 추천할 `ok`가 없으면 상태와 초기화 시각(측정 실패면 원인)을 알린다. 목록에 있고 필요한 기능을 갖춘 현재 도구가 `warning`이면 사용자 선택으로 진행할 수 있다. 초기화 시각과 사용률을 알리고 지휘는 [관리자 계열의 한도](../orchestrate-issues/limits.md), 맡기기는 [delegate.md](delegate.md)의 배치·검토 규칙을 따른다. 현재 도구가 `unknown`이면 측정이 될 때까지 새 건을 맡지 않는다. 사용자의 응답이 측정 후 5분을 넘겼거나 창 초기화·계정 변경을 거쳤으면 시작 직전 다시 판정한다. 계정을 바꿨으면 그 계정의 새 측정을 확인한다(Antigravity는 `--max-age 0`).
4. 첫 배정 전에 현재 소유자의 도구와 세션을 기록한다. 맡기기는 `state.md`의 관리자 도구·관리자 칸, 지휘는 [계약의 기록 형식](contracts/state-and-rollback.md)을 따른다. 지휘는 같은 기준 브랜치의 지휘 한 건에 이 값을 고정하고 이슈별 기록을 만들 때 같은 값을 쓴다. 검토 목록의 `관리자`와 관리자 자신의 한도는 이 기록의 계열이다.

### 이어 가기와 인계

단일 설정이면 현재 도구가 설정값과 같은지만 보고 기존 Run·세션 재시작 절차로 곧장 이어 간다. 관리자 도구 줄이 없는 옛 기록도 그대로 읽는다. 시작 도구를 묻거나 새 소유 칸을 보충하지 않는다. 아래의 인계와 소유 확인은 목록 설정 전용이다.

목록 설정이면 Run 연결, 메시지 처리, 기록 변경 전에 현재 도구가 목록에 있고 기록의 도구와 같은지 확인한다. 진행 중인 인계가 있으면 일반 재시작보다 아래 중단 복구가 먼저다. 추천을 다시 계산하지 않는다. 같은 도구여도 기존 세션 소유·재시작 확인을 거친다. 옛 기록에 도구가 없으면 당시 세션 정보나 사용자의 확인으로 시작 도구를 확인하고, 그 도구에서 이어받을 때 기록한다. 현재 목록 순서로 추정하지 않는다. 복수 후보에서 확인한 옛 도구가 이미 소진됐으면 옛 세션을 먼저 열지 않고 그 확인을 인계 기록에 남긴다. 소진되지 않은 기록 도구가 목록에서 빠졌으면 configure로 그 도구를 다시 넣어 이어 간다.

다른 도구에서 따라잡기는 읽기 전용이다. 소진 인계는 작업자를 다시 띄우지 않고 다음 순서로 한다.

1. **범위와 승인.** 메인 저장소에서 같은 Run을 쓰는 활성 맡기기와 지휘의 모든 이슈 기록을 찾는다. 같은 Run 전체를 함께 넘기는 데 동의하는지 대상 경로·Run·이전과 받을 도구 및 Orca 세션 ID를 보여 주고 승인받는다. 일부만 원하면 다른 기록이 끝난 뒤 다시 인계한다. 받을 세션에 다른 활성 Run이 있으면 빈 세션에서 시작한다. 이전 계정이 `exhausted`이고 받을 도구가 모든 대상의 목록·기능 조건을 만족하는 `ok`인지 승인 시 다시 확인한다(Antigravity는 `agy_limit.py --json --max-age 0`). 측정 실패면 보류한다.
2. **승인 기록과 정지.** 메인 저장소의 `.local/vstack-handoffs/<Run ID>/pending.md`에 승인 시각·소진 근거·두 도구와 세션 ID·대상 경로 전부를 담는다. 임시 파일을 완성한 뒤 기존 파일을 덮지 않는 이름 변경으로 게시한다. 이미 진행 중인 승인이 있으면 복구부터 한다. 이 파일이 있는 동안 양쪽 모두 그 Run의 배정·보고 처리·반영을 보류한다. 이전 세션은 다음 소유 확인에서 물러나고, 진행 중인 명령이 끝나면 같은 폴더에 승인 시각과 자기 세션 ID로 정지 확인을 남긴다. 이전 버전 세션처럼 이 규칙을 읽을 수 없으면 종료 확인을 쓴다. 깨울 수 없으면 사용자가 이전 세션을 종료하고 진행 중인 명령도 끝났음을 확인해 준 내용을 대신 남긴다. 어느 쪽도 확인되지 않으면 기다린다. 정지 뒤 활성 기록을 다시 열거해 최초 승인과 비교한다. 범위나 소유자가 달라졌으면 Run을 보류한 채 변경된 대상을 다시 승인받아 갱신한다. 연결 전 인계를 취소하기로 했다면 소유 칸이 모두 원래 값인지 확인한 뒤 승인을 취소 이력으로 옮긴다.
3. **연결 뒤 소유 변경.** 승인된 받을 세션만 기록의 Run에 `run-use`하고 `run-current`로 일치를 확인한다. 연결 실패면 소유 칸을 그대로 두고 재시도한다. 각 대상의 기존 상태를 읽어 관리자 도구와 세션, 인계 이력(승인 시각·Run·양쪽 세션과 도구·이유·대상 경로 전체)을 한 파일 단위로 함께 교체한다. 같은 승인 시각·세션 조합으로 이미 반영된 기록은 건너뛴다. 모두 대조한 뒤 정지 확인을 지우고 마지막으로 승인 파일을 같은 폴더의 완료 이력으로 이름 바꾼다. 그 뒤 새 세션에서 맡기기는 [delegate.md](delegate.md) "관리자가 다시 시작했을 때", 지휘는 [vstack.md](../orchestrate-issues/vstack.md) "관리자 재시작"으로 기존 Dispatch를 복구한다.
4. **중단 복구.** 양쪽 모두 깨어날 때 승인 파일을 먼저 본다. 승인된 세션은 같은 Run 연결을 확인하고 미반영 기록만 마친다. 모든 기록이 반영됐으면 Run 일치를 확인하고 완료 이력 처리만 마친다. 연결 실패나 부분 반영 중에도 승인 파일을 지우지 않는다. 일부라도 소유자가 승인 내용과 다르고 같은 인계의 결과도 아니면 중단한다. 받을 세션을 잃었으면 사용자가 그 세션의 종료를 확인하고 새 세션 ID를 지정해 다시 승인한다. 기존 승인·부분 반영 목록을 보존하고 새 승인에 적어 같은 범위 전체를 복구한다. 원래 세션도 새 승인을 받지 않고는 관리를 되찾지 않는다.

**소유 확인(목록 설정).** 사용자 지시나 작업자 메시지에 깨어날 때, 배정·답장·상태 쓰기·병합 직전마다 승인 파일과 대상 기록을 다시 읽는다. 인계 중이거나 기록의 도구·세션이 자신과 다르면 작업 처리를 멈춘다. 구버전 기록에 칸이 없으면 먼저 위의 옛 기록 절차로 소유자를 확인한다. 같은 Run에 연결돼 있거나 예전에 시작한 작업이어도 자동으로 이어받지 않는다. 인계 완료 뒤 예전 세션에 도착한 메시지는 읽기만 하고 새 소유자가 기존 Run의 받은 편지함에서 처리한다.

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
- 관리자 자신의 한도는 관리자 계열의 한도다. 지휘에서 판정에 따른 관리자 쪽 변화는 [../orchestrate-issues/limits.md](../orchestrate-issues/limits.md) "관리자 계열의 한도"에 있다. 한도는 지휘를 시작할 때 관리자 계열을 늘 잰다(Antigravity도 `agy`가 있으면 재는 것과 같다).

## PR 서명 줄

프로젝트 설정 "작성 규칙"의 PR 서명 줄이 "넣음"이면 관리자 도구의 줄을 넣는다([../orchestrate-issues/pr-template.md](../orchestrate-issues/pr-template.md)).

| 관리자 도구 | 줄 |
| --- | --- |
| `claude` | `🤖 Generated with [Claude Code](https://claude.com/claude-code)` |
| `codex` | `🤖 Generated with Codex` |
| `antigravity` | `🤖 Generated with Antigravity` |

## 도구에 묶인 기능

- **아티팩트 이슈 저장소**([../orchestrate-issues/trackers.md](../orchestrate-issues/trackers.md) "아티팩트"): `Artifact`·`ArtifactData` 도구가 있는 Claude Code 관리자만 쓴다. 다른 관리자 도구에서 이 종류를 고른 설정을 만나면 지휘를 시작하지 않고 알린다.
- **사용자만 실행하는 스킬**: Claude Code와 Antigravity는 SKILL.md의 `disable-model-invocation: true`로 모델이 스스로 부르지 못하게 한다. Codex는 같은 뜻을 스킬 폴더 안 `agents` 폴더의 `openai.yaml`(`policy.allow_implicit_invocation: false`, 예: [agents/openai.yaml](agents/openai.yaml))로 받으므로, `disable-model-invocation: true`인 스킬 45개(`check-limits` 말고 모두)에 그 파일을 둔다. `check-manifests.mjs`가 둘이 맞는지 본다.

## Orca 안에서 열기

맡기기와 지휘는 관리자 도구와 관계없이 Orca 안의 터미널에서 관리자 도구를 연다([ADR 0004](../../docs/adr/0004-orca-only.md)). 작업자는 관리자 도구와 관계없이 [../orchestrate-issues/backends/orca.md](../orchestrate-issues/backends/orca.md)대로 띄운다.

Codex와 Antigravity 관리자에서는 아직 돌려 보지 않았다. 처음 맡길 때 작업자의 보고가 관리자를 깨우는지 보고 `state.md`에 적는다. 깨우지 않으면 사용자가 말을 걸 때마다 orca.md "기다리기"의 `inbox`로 보고를 읽는다.
