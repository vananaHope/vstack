# 관리자 도구 고르기

관리자(사용자와 이야기하는 대화)는 Claude Code, Codex CLI, Antigravity CLI(`agy`) 가운데 하나에서 돈다. 어느 도구를 쓸지는 프로젝트마다 프로젝트 설정 "관리자" 절로 정한다. 정하지 않으면 Claude Code다. 도구마다 다른 점의 정본은 [manager-tools.md](../../skills/v-mode/manager-tools.md)이고, 결정은 [ADR 0018](../adr/0018-manager-tool-choice.md)과 [ADR 0023](../adr/0023-manager-placement.md)에 있다.

## 설치

세 도구 모두 같은 저장소를 각자의 플러그인으로 설치한다([ADR 0019](../adr/0019-one-plugin-three-tools.md)).

| 도구 | 설치 | 갱신 | v-mode 실행 | 설정 |
| --- | --- | --- | --- | --- |
| Claude Code | [first-run.md](first-run.md) "설치" | `/plugin update vstack` | `/vstack:v-mode` | `/vstack:configure` |
| Codex CLI | `codex plugin marketplace add vananaHope/vstack` 뒤 `codex plugin add vstack@vstack` | `codex plugin marketplace upgrade` | `$vstack:v-mode` | `$vstack:configure` |
| Antigravity CLI | `agy plugin install https://github.com/vananaHope/vstack` | 같은 명령을 다시 실행 | `/vstack:v-mode` | `/vstack:configure` |

- 한 저장소에 매니페스트가 둘 있다. Claude Code는 `.claude-plugin/plugin.json`을, Codex와 Antigravity는 뿌리의 `plugin.json`을 읽는다. 버전은 `.claude-plugin/plugin.json`이 정본이고 검사 스크립트가 둘을 맞춘다. Codex는 마켓플레이스로 `.claude-plugin/marketplace.json`을 그대로 읽는다.
- 원칙 같은 내부 스킬은 세 도구 모두 스스로 부르지 않는다. Claude Code와 Antigravity는 `SKILL.md`의 `disable-model-invocation: true`, Codex는 스킬 폴더의 `agents/openai.yaml`(`allow_implicit_invocation: false`)을 본다. `check-manifests.mjs`가 허용 목록(`check-limits`) 밖의 모든 스킬에 두 설정이 빠짐없이 짝을 이루는지와, 스킬 폴더 이름이 `SKILL.md` 머리말의 `name:`과 같은지도 함께 검사한다.
- 세 도구 모두 플러그인 스킬 이름에 플러그인 이름이 붙는다(`vstack:v-mode`). 그래서 mattpocock-skills의 같은 이름 스킬(`tdd`, `diagnosing-bugs`)과 함께 설치해도 된다. Codex에서 `~/.agents/skills/`의 두 스킬과 함께 로드되는 것을 확인했다.
- mattpocock-skills(정렬 단계)는 Claude Code에서만 vstack과 함께 설치된다. Codex·Antigravity에서 정렬 단계를 쓰려면 그 도구에 따로 설치한다.

## 관리자 도구 정하기

설정 스킬의 ‘관리자’에서 한 도구를 고르거나 여러 도구를 우선순위대로 적는다. 다음 설정은 두 도구의 계정 한도를 비교한다.

```
## 관리자 (선택)

- 관리자 도구: claude, antigravity
- 관리자 배치: 여유 균형
```

**도구 하나 또는 ‘관리자’ 절 생략.** 지정한 도구(생략하면 Claude Code)에서 기존 방식으로 시작하고 이어 간다. 맡기기는 관리자 한도를 따로 재지 않는다. 지휘는 기존 한도 규칙을 쓴다. 예를 들어 관리자 7일 창이 소진되면 계속할지 묻는다. 옛 기록에 시작 도구를 채울 필요도 없다.

**도구 둘 이상.** 새 맡기기·지휘를 시작할 때 여러 프로젝트가 함께 쓰는 계정의 한도를 잰다. `관리자 배치`를 생략하면 목록 앞부터 한도가 `ok`인 첫 도구를 권한다. `여유 균형`이면 현재 도구가 `ok`일 때 그대로 시작한다. 다만 다른 `ok` 후보의 주간 여유(창이 지난 비율 − 사용률)가 25%p 이상 더 크고 짧은 창 사용률이 60% 미만이면 그 도구를 권한다. 예를 들어 여유가 Claude −10%p, Antigravity +15%p이고 두 도구 모두 후보라면 Claude에서 Antigravity로 옮길 것을 권한다(짧은 창 60%에서는 옮기지 않는다). 문턱은 `관리자 배치: 여유 균형(격차 20%p, 짧은 창 70%)`처럼 바꾼다.

추천 도구에서 직접 대화를 열거나 현재 도구로 진행하겠다고 답한다. 현재 도구가 소진됐으면 새 건을 시작할 수 없다. 복수 후보에서 현재 도구가 `unknown`이면 시작을 보류한다. 예를 들어 macOS에서는 Claude 로그인 정보가 키체인에 있어 현재 측정기가 한도를 읽을 수 없다. 목록 밖 도구에서는 바로 갈래와 따라잡기, 설정을 쓸 수 있다.

도구가 둘 이상이면 이어 갈 때 기록에 적힌 도구에서 연다. 설정에서 그 도구를 뺐으면 configure로 다시 넣을 수 있다. 같은 도구를 새 세션에서 여는 경우에도 사용자 승인과 이전 세션의 정지 확인 뒤 연결을 복구한다. 소진되면 목록 안의 `ok` 도구에서 따라잡기를 하고, 같은 Run에 속한 활성 맡기기와 지휘 이슈 전체를 확인해 인계를 승인한다. 일부만 넘기려면 나머지가 끝날 때까지 기다린다. 받는 세션이 다른 활성 Run을 관리 중이면 빈 세션을 쓴다. 이전 세션이 물러난 뒤 받는 세션이 Run 연결을 확인하고 소유자를 바꾼다. 연결 중 끊겨도 승인 기록과 정지 확인을 대조해 이어 간다. 지휘가 있으면 받는 작업 트리의 기준 브랜치도 맞아야 한다. 목록을 단일값으로 줄이려면 기존 인계와 목록으로 시작한 활성 작업을 먼저 마친다. 검토 목록의 `관리자`와 관리자 한도는 현재 기록의 도구를 따른다.

## 도구마다 다른 점

| | Claude Code | Codex, Antigravity |
| --- | --- | --- |
| 설정 창 | 선택지 창 | 번호 붙은 글로 묻는다. 번호로 답한다 |
| 조사 서브에이전트 | `vstack:explorer` | 쓰지 않고 관리자가 직접 읽는다 |
| 원문 스킬 `how`의 서브에이전트 | 읽기 전용 종류 `Explore` | 띄우지 않고 관리자가 직접 읽고 설명한다 |
| `claude` 계열의 명세 점검·2차 의견 | 서브에이전트 | `claude -p --permission-mode plan`(그래서 `claude` 명령이 있어야 한다) |
| PR 서명 줄 | Claude Code | Codex, Antigravity |
| 아티팩트 이슈 저장소 | 쓸 수 있다 | 쓸 수 없다 |

작업자는 관리자 도구와 관계없이 Orca가 띄운다. 어느 도구든 Orca 안의 터미널에서 연다. Antigravity 계열의 명세 점검·2차 의견·한도 측정은 관리자 도구와 관계없이 `agy -p`를 쓴다(0.30.0과 같다).

## 확인한 것

사용자 컴퓨터(Windows)의 격리 환경에서 0.32.0을 설치해 봤다(2026-12-01). Claude Code 2.1.333과 Codex CLI 0.172.0은 설치와 스킬 35개 로드가 오류 없이 됐다. Codex는 `.claude-plugin/marketplace.json`과 뿌리 `plugin.json`을 읽었다. Antigravity CLI 1.5.20은 설치와 다시 설치가 됐지만, SKILL.md를 24,000바이트까지만 읽어 긴 SKILL.md 둘이 잘렸고 `agents/explorer.md`의 `tools` 줄을 읽지 못했다. 0.32.1에서 둘 다 고쳤다(`SKILL.md`를 20,000바이트 이하로 나누고 `check-manifests.mjs`가 본다). `check-manifests.mjs`는 `SKILL.md`가 링크하는 실행 문서가 40,000바이트를 넘을 때도 경고로 알려 준다.

## 아직 돌려 보지 않은 것

시험 Run에서 Codex 관리자가 만든 작업자의 완료 보고가 Run을 이어받은 Claude 관리자만 깨우는 것을 확인했다. Codex·Antigravity 관리자가 맡기기와 지휘를 끝까지 진행하는 경우, 이 두 도구가 완료 보고로 깨어나는지, `claude -p`의 계획 모드는 아직 시범이 없다. 처음 쓸 때 관리자가 그 사실을 알리고 진행한다.
