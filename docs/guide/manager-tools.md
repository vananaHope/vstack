# 관리자 도구 고르기

관리자(사용자와 이야기하는 대화)는 Claude Code, Codex CLI, Antigravity CLI(`agy`) 가운데 하나에서 돈다. 어느 도구를 쓸지는 프로젝트마다 프로젝트 설정 "관리자" 절로 정한다. 정하지 않으면 Claude Code다. 도구마다 다른 점의 정본은 [manager-tools.md](../../skills/v-mode/manager-tools.md)이고, 결정은 [ADR 0018](../adr/0018-manager-tool-choice.md)에 있다.

## 설치

세 도구 모두 같은 저장소를 각자의 플러그인으로 설치한다([ADR 0019](../adr/0019-one-plugin-three-tools.md)).

| 도구 | 설치 | 갱신 | v-mode 실행 | 설정 |
| --- | --- | --- | --- | --- |
| Claude Code | [first-run.md](first-run.md) "설치" | `/plugin update vstack` | `/vstack:v-mode` | `/vstack:configure` |
| Codex CLI | `codex plugin marketplace add vananaHope/vstack` 뒤 `codex plugin add vstack@vstack` | `codex plugin marketplace upgrade` | `$vstack:v-mode` | `$vstack:configure` |
| Antigravity CLI | `agy plugin install https://github.com/vananaHope/vstack` | 같은 명령을 다시 실행 | `/vstack:v-mode` | `/vstack:configure` |

- 한 저장소에 매니페스트가 둘 있다. Claude Code는 `.claude-plugin/plugin.json`을, Codex와 Antigravity는 뿌리의 `plugin.json`을 읽는다. 버전은 `.claude-plugin/plugin.json`이 정본이고 검사 스크립트가 둘을 맞춘다. Codex는 마켓플레이스로 `.claude-plugin/marketplace.json`을 그대로 읽는다.
- 원칙 같은 내부 스킬은 세 도구 모두 스스로 부르지 않는다. Claude Code와 Antigravity는 SKILL.md의 `disable-model-invocation`, Codex는 스킬 폴더의 `agents/openai.yaml`을 본다.
- 세 도구 모두 플러그인 스킬 이름에 플러그인 이름이 붙는다(`vstack:v-mode`). 그래서 mattpocock-skills의 같은 이름 스킬(`tdd`, `diagnosing-bugs`)과 함께 설치해도 된다. Codex에서 `~/.agents/skills/`의 두 스킬과 함께 로드되는 것을 확인했다.
- mattpocock-skills(정렬 단계)는 Claude Code에서만 vstack과 함께 설치된다. Codex·Antigravity에서 정렬 단계를 쓰려면 그 도구에 따로 설치한다.

## 관리자 도구 정하기

관리자로 쓸 도구에서 설정 스킬을 실행하고 "관리자" 창을 고른다. 지금 실행한 도구가 추천으로 나온다. 고르면 설정에 이렇게 남는다(Claude Code면 절을 쓰지 않는다).

```
## 관리자 (선택)

- 관리자 도구: antigravity
```

설정과 다른 도구에서 v-mode를 실행하면 바로 갈래(질문, 조사, 문서 수정)와 따라잡기만 하고, 맡기기와 지휘는 시작하지 않는다. 그 도구에서 다시 실행하거나 설정을 바꾸라고 알린다. 관리자 자신의 한도와 검토 목록의 `관리자`가 관리자 도구의 계열을 기준으로 하기 때문이다.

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

사용자 컴퓨터(Windows)의 격리 환경에서 0.32.0을 설치해 봤다(2026-12-01). Claude Code 2.1.333과 Codex CLI 0.172.0은 설치와 스킬 35개 로드가 오류 없이 됐다. Codex는 `.claude-plugin/marketplace.json`과 뿌리 `plugin.json`을 읽었다. Antigravity CLI 1.5.20은 설치와 다시 설치가 됐지만, SKILL.md를 24,000바이트까지만 읽어 긴 SKILL.md 둘이 잘렸고 `agents/explorer.md`의 `tools` 줄을 읽지 못했다. 0.32.1에서 둘 다 고쳤다(SKILL.md를 20,000바이트 아래로 나누고 `check-manifests.mjs`가 본다).

## 아직 돌려 보지 않은 것

두 도구의 관리자로 하는 맡기기와 지휘, Orca가 그 관리자를 깨우는지(못 깨우면 말을 걸 때마다 받은 편지함을 읽는다), `claude -p`의 계획 모드는 아직 시범이 없다. 처음 쓸 때 관리자가 그 사실을 알리고 진행한다.
