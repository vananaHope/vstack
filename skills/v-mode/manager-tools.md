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

직접 지휘를 실행했을 때도 현재 도구가 설정 목록에 없으면 허용된 도구에서 열거나 configure로 목록을 바꾸라고 안내하고 멈춘다. **단일 설정**이면 설정 도구와의 일치 확인으로 관리자 선택을 마치고 바로 기존 갈래 절차로 간다. 아래 1~4는 모두 건너뛴다. 맡기기는 관리자 한도를 추가로 재거나 한도 상태로 시작을 막지 않는다. 지휘는 기존 [한도 측정과 모드](../orchestrate-issues/limits.md)를 따른다.

**목록 설정**에서는 새 건을 예약하거나 Run에 묶기 전에 다음을 판정한다. 진행 중인 지휘에 이슈를 더하는 것은 이어 가기다. 설치·기능 조건을 먼저 확인한다. [check-limits](../check-limits/SKILL.md)로 쓸 수 있는 후보의 **계정 단위 실측 한도**를 읽는다. 여러 프로젝트가 같은 계정을 쓰면 모두의 사용량이 이 숫자에 들어간다. 관리자 비교에는 다른 프로젝트의 최근 사용도 반영하도록 Antigravity의 구현자 비교용 6시간 보관을 쓰지 않고 기본 측정을 쓴다.

1. 도구가 설치되고 해당 지휘에 필요한 기능이 있는 후보만 본다([설정 전제 확인](../orchestrate-issues/setup.md)의 CLI·플러그인·로그인 점검과 아래 "도구에 묶인 기능"). 현재 도구가 `exhausted`면 새 건을 시작할 수 없다.
2. 목록에서 `ok`인 첫 도구가 기준이다. `관리자 배치`가 없거나 `고정`이면 기준을 추천한다. `여유 균형`이면 현재 도구가 `ok` 후보일 때 현재 도구를 기준으로 삼는다(이미 연 대화를 격차 안에서 유지한다). [tiers.md](../orchestrate-issues/tiers.md) "배치 방식"의 주간 여유 계산, 격차(기본 25%p) 및 짧은 창 상한(기본 60%)을 적용한다. 설정 예는 `관리자 배치: 여유 균형(격차 20%p, 짧은 창 70%)`다. 설치·기능 조건을 채운 목록의 `ok` 도구만 추천한다. `warning`, `exhausted`, `unknown`은 여유가 커도 옮길 대상에서 뺀다. 기준보다 격차 이상 남고 열린 짧은 창이 모두 상한 미만인 후보 중 여유가 가장 큰 도구를 추천한다. 성공한 `ok` 보고의 `windows`에서 짧은 창이 없으면 보고된 짧은 창에 상한 초과가 없는 것으로 처리한다. 출력만으로 누락인지 미개설인지 구별하지 않는다. 측정 실패·`unknown`은 제외한다. 동률이면 목록 앞순이다. 주간 수치가 없는 기준은 유지하고 비교 수치가 없는 대상으로는 옮기지 않는다. 다른 계열 검토자 보존 조건은 구현자를 고를 때만 쓴다.
3. 현재 도구가 추천이면 진행한다. 추천이 다르면 이유와 함께 "○○에서 여는 것을 권합니다"라고 알리고 기다린다. 사용자가 그 도구에서 직접 열거나, 현재 도구가 목록에 있고 필요한 기능을 갖췄고 한도가 `ok` 또는 `warning`이면 여기서 진행하겠다고 답할 수 있다. `exhausted`는 승인으로 넘길 수 없다. 목록에서 추천할 `ok`가 없으면 상태와 초기화 시각(측정 실패면 원인)을 알린다. 목록에 있고 필요한 기능을 갖춘 현재 도구가 `warning`이면 사용자 선택으로 진행할 수 있다. 초기화 시각과 사용률을 알리고 지휘는 [관리자 계열의 한도](../orchestrate-issues/limits.md), 맡기기는 [delegate.md](delegate.md)의 배치·검토 규칙을 따른다. 현재 도구가 `unknown`이면 측정이 될 때까지 새 건을 맡지 않는다. 사용자의 응답이 측정 후 5분을 넘겼거나 창 초기화·계정 변경을 거쳤으면 시작 직전 다시 판정한다. 이 재판정과 인계 승인에는 지금 로그인한 계정의 새 측정만 쓴다. Antigravity는 `--max-age 0`, Claude는 `source: usage-api`를 확인한다. Claude가 `source: cache`이면 60초 보관 만료 뒤 재조회하고 `api_error`가 붙은 대체 보관값만 나오면 보류한다. Codex는 이때 30분 안의 `exec` 결과도 재사용하지 않는다.
4. 목록 설정에서 현재 도구가 `ORCA_AGENT_SESSION_ID`를 읽을 수 없으면 새 맡기기·지휘를 시작하지 않고 이유와 사용 가능한 다른 후보를 알린다. 첫 배정 전에 현재 소유자의 도구와 세션을 기록한다. 맡기기는 `state.md`의 관리자 도구·관리자 칸, 지휘는 [계약의 기록 형식](contracts/state-and-rollback.md)을 따른다. 지휘는 같은 기준 브랜치의 지휘 한 건에 이 값을 고정하고 이슈별 기록을 만들 때 같은 값을 쓴다. 검토 목록의 `관리자`와 관리자 자신의 한도는 이 기록의 계열이다.

### 이어 가기와 인계

**설정을 바꾸는 경계.** 목록을 단일로 줄이기 전 configure는 메인 저장소의 진행 중 승인 파일과 관리자 도구 칸이 있는 활성 기록을 확인한다. 승인이 있으면 기존 목록에서 아래 절차로 완료하거나 취소하고, 목록으로 시작한 활성 기록이 남아 있으면 그 건들을 끝낸 뒤 단일값을 저장한다. 파일을 직접 편집해 먼저 단일값이 된 경우에도 해당 Run의 승인 파일이나 활성 기록의 도구 칸이 있으면 그 Run을 보류하고 원래 목록을 복원하도록 안내한다. 진행 중 승인 복구가 우선이다. 이 경계에 해당하지 않는 단일 설정은 설정 도구 일치만 보고 기존 Run·세션 절차로 간다. 시작 도구 확인이나 새 소유 칸 추가는 없다.

단일에서 목록으로 돌아올 때 활성 기록이 있으면 설정을 적용하기 전에 현재 관리 중인 도구·세션과 기록을 대조한다. 구버전 절차로 단일에서 이미 이어받아 소유 칸이 낡았으면 예전 값을 신뢰하지 않는다. 사용자가 실제 관리자와 대상 Run을 확인한다. 설정 전환도 아래 순서로 승인 파일을 게시해 일단 Run을 보류한 뒤 목록을 저장하고, 정지 확인과 대상 재열거 후 실제 소유를 기록한다(사유 `설정 전환`). 저장 전에 끊겼으면 승인에 적은 목표 목록을 확인해 저장부터 마치거나 연결 전에 취소한다. 승인에 경로별로 낡은 칸의 값과 실제 소유자를 구분해 남긴다. 대조·갱신할 때는 승인받은 기존 칸의 값과 비교한다. 직접 편집한 경우도 첫 재개 전에 같은 대조를 한다. 충돌을 풀기 전에는 어느 쪽도 작업을 처리하지 않는다.

**목록 설정의 재개.** 같은 도구·같은 세션은 아래 소유 확인 후 이어 간다. 같은 도구의 새 세션은 사용자 요청이 있을 때 아래의 승인·정지·연결 순서로 재시작한다(사유 `세션 재시작`). 둘 다 추천을 다시 계산하지 않는다. 옛 단일 설정에서 진행한 기록에 소유 칸이 없으면 같은 세션의 재개도 앞 문단의 확인으로 실제 소유를 보충한 뒤 진행한다. 구버전 기록의 도구·세션은 당시 세션 정보나 사용자 확인으로 식별한다. 이전 세션 ID를 구할 수 없으면 임의 ID 대신 `옛 세션 ID 미상`과 대상 Run을 기록하고, 사용자가 그 Run의 모든 이전 관리자 종료와 명령 완료를 확인한 경우에만 넘긴다. 소진되지 않은 기록 도구가 목록에서 빠졌으면 configure로 그 도구를 다시 넣는다.

### Run 소유자를 바꾸는 순서

1. **범위와 승인.** 읽기 전용 따라잡기로 같은 Run의 활성 맡기기 및 지휘 이슈 기록 전체를 열거한다. 받을 세션에 다른 활성 Run이 있으면 빈 세션에서 시작한다. 지휘가 포함되면 [기준 브랜치](../orchestrate-issues/base-branch.md)에 따라 받는 관리자 작업 트리의 현재 브랜치와 모든 대상 지휘의 기준 브랜치를 대조한다. 다르거나 detached HEAD면 승인·연결·기록 변경 전에 멈추고 맞는 작업 트리에서 다시 연다. 받을 도구가 모든 대상의 설정과 기능 조건을 만족해야 한다. 소유 도구를 새 도구로 교체할 때는 이전 계정이 `exhausted`, 받을 계정이 `ok`인지 위의 새 측정으로 확인한다. 같은 도구의 재시작에는 이 한도 조건을 걸지 않는다. 설정 전환은 사용자가 확인한 실제 소유를 복원하는 데만 쓴다. 현재 소유 세션이 그대로 받는 경우에는 승인 파일 게시 후 자기 작업·진행 명령을 모두 멈추고 정지 확인을 남긴 세션이 연결과 소유 칸 정리를 마친다. 대상 경로·Run·사유·이전/받을 도구와 세션을 제시하고 사용자 승인을 받는다. 일부만 원하면 나머지가 끝난 뒤 다시 시도한다.
2. **승인 기록과 정지.** 메인 저장소의 `.local/vstack-handoffs/<Run ID>/pending.md`에 승인 ID(UUID), 시각, 1단계 승인 내용과 소진 근거 또는 설정 전환의 목표 목록(해당 시)를 쓴다. 같은 폴더에서 파일을 완성해 기존 파일을 덮지 않는 이름 변경으로 게시한다. 이미 있으면 4단계로 간다. 게시 직후부터 양쪽 모두 배정·보고 처리·반영을 보류한다. 소유 확인은 이미 실행 중인 명령을 중단시키지 않는다. 이전 세션은 명령이 모두 끝난 뒤에만 `stopped-<승인 ID>.md`에 자기 세션 ID와 시각을 남기고 물러난다. 대신 사용자가 해당 세션의 종료와 진행 명령 완료를 확인한 내용도 같은 파일에 남길 수 있다. 어느 확인도 없으면 기다린다.
3. **정지 뒤 대조와 연결.** 현재 승인과 일치하는 정지 확인을 읽은 뒤 활성 기록을 다시 열거하고 경로·소유자·Run·받을 세션의 기준 브랜치를 대조한다. 변경이 있으면 자동 진행하지 않고 아래 재승인을 따른다. 모두 일치해야 승인된 받을 세션이 `run-use`하고 `run-current`로 대상 Run을 확인한다. 이는 세션 ID가 다른 경우 **Run 연결과 연결 확인 뒤의 소유 칸·인계 이력 갱신에만** 허용하는 예외다. 연결 실패면 소유 칸을 건드리지 않는다. 연결 확인 뒤 각 대상에서 도구·세션과 이력(승인 ID·시각·Run·양쪽 세션과 도구·사유·대상 전체)을 한 파일 단위로 함께 갱신한다. 전체가 같은 승인과 일치한 뒤 `pending.md`를 `completed-<승인 ID>.md`로 이름 바꾸고 해당 정지 파일을 정리한다. 그때부터 새 세션이 기존 Dispatch를 복구한다. 맡기기는 [delegate-recovery.md](delegate-recovery.md) ‘관리자가 다시 시작했을 때’, 지휘는 [vstack.md](../orchestrate-issues/vstack.md) ‘관리자 재시작’에 따라 받은 편지함에서 놓친 보고를 확인한다.
4. **중단 복구.** 승인 파일이 있으면 일반 재시작에 앞서 2단계의 해당 승인 정지 확인부터 읽는다. 없으면 2단계에서 기다린다. 확인이 있더라도 매번 3단계의 정지 뒤 재열거·브랜치 대조를 먼저 마쳐야 연결하거나 소유를 바꿀 수 있다. 부분 반영된 기록은 승인 ID와 새 소유가 일치하면 건너뛰고 나머지는 승인된 이전 소유인지 확인한다. 모두 반영됐어도 같은 확인 후 완료 이력을 남긴다. 완료·취소된 다른 승인의 정지 파일은 효력이 없다.

**재승인과 취소.** 범위나 받을 세션이 바뀌면 새 대상과 양쪽 소유를 사용자에게 다시 승인받는다. 받을 세션이 바뀌면 종전 받을 세션의 종료와 명령 완료도 확인한다. 기존 승인 원문과 부분 반영된 경로별 승인 ID·소유를 `superseded-<이전 승인 ID>.md`에 보존한다. 사용자가 재승인에서 지정한 세션만 기존 승인 ID를 재확인하고 새 UUID의 승인 파일로 `pending.md`를 원자적으로 교체한다(기존 파일을 먼저 치우지 않는다). 새 승인에는 이전 승인 ID와 각 경로의 실제 소유를 적고 2단계 정지 확인부터 새 ID로 다시 진행한다. 취소는 연결과 부분 반영 전이며 양쪽에서 작업 중인 명령이 없고 모든 소유가 원래 값일 때만 사용자가 승인한다. `pending.md`를 `cancelled-<승인 ID>.md`로 이름 바꾸고 해당 정지 파일을 정리한다.

**소유 확인.** 설정 전환 중이면 위 경계 규칙이 먼저다. 승인 파일·목록 소유 칸이 없는 단일 설정에서는 기존 세션/Dispatch 판정으로 돌아간다. 목록 설정에서는 사용자 지시·작업자 메시지에 깨어날 때와 배정·답장·상태 쓰기·반영 직전, 그 Run의 승인과 기록 소유를 다시 읽는다. 진행 중 승인이 있거나 기록 도구·세션이 자신과 다르면 일반 작업 처리를 멈추고, 승인 절차에 따른 정지 확인·연결·소유 갱신·복구만 수행한다. 같은 도구 재시작도 사용자 승인만으로 처리하지 않고 위 2~3단계 이후에만 재개한다. 이전 세션에 도착한 메시지는 새 소유자가 기존 Run의 받은 편지함에서 읽는다.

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
- **명시적으로 호출하는 스킬**: Claude Code와 Antigravity는 SKILL.md의 `disable-model-invocation: true`로 모델이 스스로 부르지 못하게 한다. Codex는 같은 뜻을 스킬 폴더 안 `agents` 폴더의 `openai.yaml`(`policy.allow_implicit_invocation: false`, 예: [agents/openai.yaml](agents/openai.yaml))로 받으므로, `disable-model-invocation: true`인 스킬(`check-limits` 말고 모두)에 그 파일을 둔다. `check-manifests.mjs`가 둘이 맞는지 본다.

## Orca 안에서 열기

맡기기와 지휘는 관리자 도구와 관계없이 Orca 안의 터미널에서 관리자 도구를 연다([ADR 0004](../../docs/adr/0004-orca-only.md)). 작업자는 관리자 도구와 관계없이 [../orchestrate-issues/backends/orca.md](../orchestrate-issues/backends/orca.md)대로 띄운다.

Codex와 Antigravity 관리자에서는 아직 돌려 보지 않았다. 처음 맡길 때 작업자의 보고가 관리자를 깨우는지 보고 `state.md`에 적는다. 깨우지 않으면 사용자가 말을 걸 때마다 orca.md "기다리기"의 `inbox`로 보고를 읽는다.
