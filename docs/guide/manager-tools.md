# 관리자 도구 고르기

관리자(사용자와 이야기하는 대화)는 Claude Code, Codex CLI, Antigravity CLI(`agy`) 가운데 하나에서 돈다. 어느 도구를 쓸지는 프로젝트마다 프로젝트 설정 "관리자" 절로 정한다. 정하지 않으면 Claude Code다. 도구마다 다른 점의 정본은 [manager-tools.md](../../skills/v-mode/manager-tools.md)이고, 결정은 [ADR 0018](../adr/0018-manager-tool-choice.md)에 있다.

## 설치

| 도구 | 설치 | v-mode 실행 | 설정 |
| --- | --- | --- | --- |
| Claude Code | [first-run.md](first-run.md) "설치"의 플러그인 설치 | `/vstack:v-mode` | `/vstack:configure` |
| Codex CLI | 아래 링크 설치(`--tool codex`) | `$v-mode` | `$configure` |
| Antigravity CLI | 아래 링크 설치(`--tool antigravity`) | `/v-mode` | `/configure` |

Codex와 Antigravity는 vstack 저장소를 받아 두고, 사용자가 이름으로 실행하는 스킬 여덟 개(`v-mode`, `configure`, `orchestrate-issues`, `ketchup`, `check-limits`, `blast-radius`, `create-verification-skill`, `maintain-verification-skill`)를 그 도구의 스킬 폴더에 링크한다. 나머지 스킬은 그 여덟 개가 vstack 저장소에서 경로로 읽는다.

```
git clone https://github.com/vananaHope/vstack ~/vstack
node ~/vstack/scripts/link-skills.mjs --tool codex --dry-run   # 무엇을 만들지 먼저 본다
node ~/vstack/scripts/link-skills.mjs --tool codex             # ~/.agents/skills/<스킬>
node ~/vstack/scripts/link-skills.mjs --tool antigravity       # ~/.gemini/config/skills/<스킬>
```

- 링크라서 `git pull`하면 새 버전을 바로 쓴다. 지우려면 같은 명령에 `--remove`를 붙인다.
- 같은 이름의 다른 스킬이 이미 있으면 덮어쓰지 않고 `CONFLICT`로 알린다. 그 스킬을 옮긴 뒤 다시 돌린다.
- Windows는 링크 대신 디렉터리 정션을 만든다(관리자 권한이 필요 없다).
- mattpocock-skills(정렬 단계)는 함께 링크되지 않는다. 그 도구에서 정렬 단계를 쓰려면 따로 둔다. vstack은 `tdd`, `diagnosing-bugs`를 링크하지 않으므로 이름이 겹치지 않는다.
- Antigravity가 링크로 놓인 스킬 폴더를 따라가는지는 문서에 없다. 스킬이 보이지 않으면 [troubleshooting.md](troubleshooting.md)를 본다.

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

Codex와 Antigravity 관리자로 하는 맡기기와 지휘, Orca가 그 관리자를 깨우는지(못 깨우면 말을 걸 때마다 받은 편지함을 읽는다), `claude -p`의 계획 모드, Windows 정션은 아직 시범이 없다. 처음 쓸 때 관리자가 그 사실을 알리고 진행한다.
