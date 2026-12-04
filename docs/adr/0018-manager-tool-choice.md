---
status: accepted
---

# 관리자 도구를 프로젝트 설정으로 고른다

관리자 대화를 Claude Code뿐 아니라 Codex CLI와 Antigravity CLI(`agy`)에서도 돌린다. 어느 도구가 관리자인지는 프로젝트 설정 "관리자" 절의 `관리자 도구`(`claude` / `codex` / `antigravity`, 기본 `claude`)로 정하고, `configure`로 고른다. 사용자 결정이다(2026-11-30). 사용자는 세 도구 모두에서 같은 작업을 문제 없이 할 수 있는 형태를 원했다.

도구마다 다른 것은 `skills/v-mode/manager-tools.md` 한 파일에 모은다: 설치와 실행 표기, 스킬 폴더와 `<vstack>`을 구하는 법, 사용자에게 묻는 법, 조사 서브에이전트, 맥락 없는 새 세션에 묻는 법(`claude` 계열), 관리자 계열, PR 서명 줄, 도구에 묶인 기능. 다른 실행 문서는 이 파일을 가리킨다. 새 도구를 더할 때는 이 파일의 열을 하나 늘린다.

- **설치**: Claude Code는 플러그인 그대로다. Codex와 Antigravity는 저장소를 받아 `scripts/link-skills.mjs --tool <도구>`로 사용자가 이름으로 실행하는 스킬 여덟 개만 그 도구의 스킬 폴더(`~/.agents/skills/`, `~/.gemini/config/skills/`)에 링크한다. 나머지 스킬은 SKILL.md의 실제 경로 기준 상대 경로로 읽는다. 모두 링크하면 두 도구가 원칙 등을 스스로 부를 수 있고 mattpocock-skills와 이름이 겹친다. 두 도구의 플러그인 형식(`agy plugin install`, Codex 플러그인)은 쓰지 않았다. 매니페스트 형식을 문서로 다 확인하지 못했고, 링크는 두 도구가 문서로 밝힌 스킬 위치만 쓴다.
- **설정과 다른 도구에서 실행되면** 바로 갈래, 따라잡기, `configure`만 한다. 맡기기와 지휘는 시작하지도 이어 가지도 않는다. 관리자 계열이 한도 판정과 검토 계열 판정의 기준이고, 같은 기록을 두 도구가 번갈아 관리하지 않게 하려는 것이다.
- **관리자 계열**: 검토 목록의 `관리자`와 관리자 자신의 한도는 관리자 도구의 계열로 본다. 관리자 한도에 따른 동작은 Claude 절약 모드에서 떼어 `limits.md` "관리자 계열의 한도"로 옮겼다.
- **묻기**: 선택지 창(`AskUserQuestion`)은 Claude Code에만 있다. 다른 도구는 같은 질문과 선택지를 번호 붙은 글로 묻는다.
- **서브에이전트**: Claude Code만 `vstack:explorer`를 쓴다. 다른 도구는 직접 찾아 읽는다. 두 도구에도 서브에이전트가 있지만 읽기 전용 정의를 옮기지 않았다.
- **새 세션에 묻기**: `claude` 계열의 명세 점검과 2차 의견은 Claude Code 관리자면 서브에이전트, 다른 관리자면 `claude -p --permission-mode plan`이다. `codex`·`antigravity` 계열은 지금처럼 셸 명령(`codex exec -s read-only`, `agy -p --mode plan --sandbox`)이다.

작업자 쪽은 바뀌지 않는다. 작업자는 관리자 도구와 관계없이 Orca가 띄우고([ADR 0004](0004-orca-only.md)), 계열과 배치, 계약(`vstack-contract@7`)도 그대로다.

**기존 결정과 어긋나는 점.**
- [ADR 0008](0008-no-omp.md)과 `docs/design.md` 1절 "실행 도구"는 v-mode를 Claude Code에서만 돌리기로 했다(omp에서 돌리는 길을 뺐다). 이 결정은 v-mode를 다른 도구에서도 돌린다. 0008이 omp를 뺀 까닭(의존 도구가 하나 더 늘고, Orca가 omp의 턴을 관측하지 못하고, 모델을 관리자가 모름)은 작업자 omp에 대한 것이다. 이번 관리자 도구는 사용자가 이미 쓰는 도구이고, 작업자의 모델은 여전히 관리자가 표기로 정한다. 다만 Orca가 Codex·Antigravity 관리자를 깨우는지는 0008의 omp처럼 확인하지 못했다(아래).
- [ADR 0017](0017-antigravity-family.md)은 "Gemini는 작업자와, 관리자가 셸로 부르는 `agy -p`로만 쓴다"고 정했다. 이 결정으로 Antigravity가 관리자도 맡는다. 0017이 그렇게 정한 까닭(Claude Code의 Agent 도구는 Claude 모델만 받는다)은 Claude Code 관리자에서만 맞는다.
- [ADR 0009](0009-cross-family-review-via-orca-codex.md)의 "Claude Code 서브에이전트는 Claude 모델만" 전제는 Claude Code 관리자에만 남는다.

**`agy -p`는 바꾸지 않았다.** 관리자가 Antigravity일 때도 Antigravity 계열의 명세 점검·2차 의견·한도 측정은 0017의 `agy -p` 명령 그대로다. 개인 Google 계정에서 다른 에이전트가 `agy`를 감싸 부르는 위험과 `agy -p` 호출을 어떻게 할지는 따로 정한다. 이 결정은 그 판단을 대신하지 않는다. 다만 Antigravity를 관리자로 두면 사람이 `agy`를 직접 실행하므로, 관리자 자리에서는 Claude가 `agy`를 감싸 부르지 않는다.

**Considered Options**:
- 관리자 도구를 설정 없이 실행한 도구로만 정하는 길. 기록마다 관리자 계열이 달라질 수 있고, 사용자가 configure로 고르게 해 달라고 했다.
- Antigravity만 더하는 길. 사용자가 Codex까지 세 도구 모두를 원했다.
- 도구마다 실행 문서를 따로 두는 길. 같은 절차가 세 벌이 되어 어긋난다. 차이만 한 파일에 모았다.
- 각 도구의 플러그인 형식으로 설치하는 길. 매니페스트를 확인하지 못했고 세 벌의 매니페스트 버전을 맞춰야 한다.

**돌려 보지 않았다.** Codex·Antigravity 관리자로 하는 맡기기와 지휘 전부, Orca가 그 관리자를 깨우는지, `claude -p --permission-mode plan`의 읽기 전용 동작, Codex의 `agents/openai.yaml`이 암묵 실행을 막는지, Windows에서 `link-skills.mjs`의 정션, Antigravity가 링크된 스킬 폴더를 따라가는지(안 따라가면 복사 방식을 더한다). `link-skills.mjs`는 Linux의 임시 폴더로만 만들고 지워 봤다.

**바뀐 사실(2026-11-30, 0.32.0)**: 위 "설치"의 링크 방식은 [ADR 0019](0019-one-plugin-three-tools.md)가 바꿨다. Codex와 Antigravity에도 같은 저장소를 플러그인으로 설치하고, `link-skills.mjs`는 지웠다. 관리자 도구를 설정으로 고르는 나머지 결정은 그대로다.

**바뀜(2026-12-04)**: [ADR 0023](0023-manager-placement.md)이 단일값에 우선순위 목록과 관리자 배치를 더했다. 목록 설정의 이어 가기는 건별 기록의 도구가 맡고, 소진되면 명시적으로 인계한다.
