# 관리자 도구 고르기

관리자(사용자와 이야기하는 대화)는 Claude Code, Codex CLI, Antigravity CLI(`agy`) 가운데 하나에서 돈다. 어느 도구를 쓸지는 프로젝트마다 프로젝트 설정 "관리자" 절로 정한다. 정하지 않으면 Claude Code다. 도구마다 다른 점의 정본은 [manager-tools.md](../../skills/v-mode/manager-tools.md)이고, 결정은 [ADR 0018](../adr/0018-manager-tool-choice.md)에 있다.

## 설치

세 도구 모두 같은 저장소를 각자의 플러그인으로 설치한다([ADR 0019](../adr/0019-one-plugin-three-tools.md)).

| 도구 | 설치 | 갱신 | v-mode 실행 | 설정 |
| --- | --- | --- | --- | --- |
| Claude Code | [first-run.md](first-run.md) "설치" | `/plugin update vstack` | `/vstack:v-mode` | `/vstack:configure` |
| Codex CLI | `codex plugin marketplace add vananaHope/vstack` 뒤 플러그인 목록에서 `vstack` 설치 | `codex plugin marketplace upgrade` | `$v-mode` | `$configure` |
| Antigravity CLI | `agy plugin install https://github.com/vananaHope/vstack` | 같은 명령을 다시 실행 | `/v-mode` | `/configure` |

- 한 저장소에 매니페스트가 둘 있다. Claude Code는 `.claude-plugin/plugin.json`을, Codex와 Antigravity는 뿌리의 `plugin.json`을 읽는다. 버전은 `.claude-plugin/plugin.json`이 정본이고 검사 스크립트가 둘을 맞춘다. Codex는 마켓플레이스로 `.claude-plugin/marketplace.json`을 그대로 읽는다.
- 원칙 같은 내부 스킬은 세 도구 모두 스스로 부르지 않는다. Claude Code와 Antigravity는 SKILL.md의 `disable-model-invocation`, Codex는 스킬 폴더의 `agents/openai.yaml`을 본다.
- 플러그인 스킬은 플러그인 이름으로 묶이므로, mattpocock-skills의 같은 이름 스킬(`tdd`, `diagnosing-bugs`)과 함께 설치해도 된다(문서로 본 것이고 돌려 보지 않았다).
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
| `claude` 계열의 명세 점검·2차 의견 | 서브에이전트 | `claude -p --permission-mode plan`(그래서 `claude` 명령이 있어야 한다) |
| PR 서명 줄 | Claude Code | Codex, Antigravity |
| 아티팩트 이슈 저장소 | 쓸 수 있다 | 쓸 수 없다 |

작업자는 관리자 도구와 관계없이 Orca가 띄운다. 어느 도구든 Orca 안의 터미널에서 연다. Antigravity 계열의 명세 점검·2차 의견·한도 측정은 관리자 도구와 관계없이 `agy -p`를 쓴다(0.30.0과 같다).

## 아직 돌려 보지 않은 것

Codex와 Antigravity에 플러그인으로 설치해 쓰는 것, 두 도구의 관리자로 하는 맡기기와 지휘, Orca가 그 관리자를 깨우는지(못 깨우면 말을 걸 때마다 받은 편지함을 읽는다), `claude -p`의 계획 모드는 아직 시범이 없다. 처음 쓸 때 관리자가 그 사실을 알리고 진행한다.
