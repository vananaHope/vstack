# 원문 스킬

pstack에서 원문 그대로 가져온 사용자 명령 스킬(원문 스킬)과, 그 원문을 vstack에서 읽는 법이다. v-mode "그 밖의 요청", 조사 레시피([recipes/investigation.md](recipes/investigation.md)), 원문 스킬 넷의 제목 아래 한 줄이 이 파일을 가리킨다. 원문은 고치지 않는다. pstack과 다르게 읽어야 하는 것은 이 파일에만 적는다([ADR 0022](../../docs/adr/0022-verbatim-pstack-user-skills.md)).

이 파일은 `<vstack>/skills/v-mode/pstack-skills.md`다.

## 스킬

| 스킬 | 요청 | 하는 일 |
| --- | --- | --- |
| [how](../how/SKILL.md) | 사용자가 `/vstack:how`를 실행했을 때 | 읽기 전용 서브에이전트가 코드를 따라가 구조와 흐름을 설명한다 |
| [why](../why/SKILL.md) | "왜 이렇게 했지", "언제부터 이랬어" | 커밋과 PR 기록에서 이유를 찾아 인용한다 |
| [teach](../teach/SKILL.md) | "이거 제대로 이해하고 싶어", "이 변경을 설명해 줘" | `how`와 `why`를 돌려 한 설명으로 엮고, 사용자의 속도에 맞춰 깊이를 더한다 |
| [architect](../architect/SKILL.md) | "설계해 줘", "모양부터 잡자" | 코드를 쓰기 전에 타입, 시그니처, 모듈 경계의 모양 둘을 스케치하고 하나를 고른다 |
| [in-your-own-words](../in-your-own-words/SKILL.md) | "내 목표를 네 말로 말해 봐" | 사용자의 목표와 풀려는 문제를 다시 말한다 |
| [sharpen](../sharpen/SKILL.md) | "이 일을 더 깊게", "프롬프트를 다듬어 줘" | 일을 넓히지 않고 깊게 만드는 물음 넷에 답하고 요청문을 다시 쓴다 |
| [reframe](../reframe/SKILL.md) | "이걸 전문가는 뭐라고 불러" | 사용자가 만드는 것을 가리키는 전문 용어와 이웃 분야의 말을 가르치고, 설명을 그 말로 다시 쓴다 |
| [unslop](../unslop/SKILL.md) | "AI 티 나는 문장을 고쳐 줘" | 글에서 AI가 쓴 티가 나는 표현을 찾아 고쳐 쓴다 |
| [technical-writing](../technical-writing/SKILL.md) | "문서를 써 줘", "이 README를 봐 줘" | 기술 문서를 쓰거나 검토하는 기준(문서 종류, 문장, 지시문, 모호함) |
| [typescript-best-practices](../typescript-best-practices/SKILL.md) | "TypeScript를 어떻게 써야 해" | TypeScript 규칙 표와 예시 |

사용자가 `/vstack:<스킬>`로 실행한다(도구별 표기는 [manager-tools.md](manager-tools.md) "설치와 실행"). v-mode가 요청에서 고르면 관리자가 그 파일을 읽고 따른다.

**"X는 어떻게 동작해" 같은 질문은 `how`가 아니라 조사 레시피로 간다.** pstack에서도 조사 플레이북은 대화가 코드를 직접 따라가고, `how`는 사용자가 `/how`로 실행하는 별도 명령이다. vstack에서 `how`를 따르는 때는 둘뿐이다. 사용자가 `/vstack:how`를 실행했을 때와, 사용자가 실행한 `teach`가 `how`를 부를 때다.

**v-mode 없이 직접 실행해도 이 파일이 읽힌다(넷).** Cursor의 이름이나 다른 스킬을 이름으로 쓰는 `architect`, `how`, `teach`, `technical-writing`은 제목 아래에 이 파일을 먼저 읽으라는 한 줄이 있다. pstack이 Claude Code용 생성본(`harness/pstack/claude-code/`)의 같은 네 스킬에 대응표를 읽으라고 넣는 줄과 같은 자리이고, 그 한 줄 말고는 원문과 같다(`upstream.json`의 `adapterLine`). 나머지 여섯은 Cursor의 이름도 다른 스킬의 이름도 쓰지 않아 원문만으로 따를 수 있고, 글자까지 원문과 같다.

pstack 플러그인을 함께 설치한 Claude Code에는 이름이 같은 명령이 플러그인마다 하나씩 뜬다(pstack의 `how`와 `/vstack:how`). vstack을 쓰는 프로젝트에서는 `/vstack:` 쪽을 쓴다. mattpocock-skills에도 이름이 같은 `teach`가 있는데 다른 일이다(주제를 여러 세션에 걸쳐 배운다).

## 갈래

- **바로 갈래다.** 관리자가 직접 따른다. 계약 밖이고 검토가 붙지 않는다.
- **제품 코드를 쓰지 않는다**([ADR 0010](../../docs/adr/0010-manager-writes-no-product-code.md)). `how`·`why`·`teach`·`in-your-own-words`·`sharpen`·`reframe`은 읽기 전용이다. `architect`는 스케치에서 멈춘다. 스케치를 코드로 만드는 일은 v-mode 고르기로 다시 보낸다(맡기기 또는 지휘).
- `unslop`과 `technical-writing`이 고치는 글이 문서나 vstack 자신의 스킬이면 관리자가 고친다(v-mode "바로"의 규칙: 작업 브랜치, push는 지시로만). 화면에 보이는 문구나 검증이 읽는 파일이면 맡긴다.
- **답은 사용자의 언어로 쓴다.** 원문의 "plain spoken English"(`teach`)와 영어 요청문(`how`)은 Cursor의 영어 사용자를 기준으로 쓰였다. 서브에이전트에게는 원문의 요청문을 그대로 주고, 받은 설명을 사용자의 언어로 옮기는 것은 `how`가 허락한 가볍게 고치기에 든다.
- `unslop`과 `technical-writing`의 규칙은 영어 글을 기준으로 쓰였다. 한국어 글에는 뜻이 통하는 규칙만 쓴다. 프로젝트가 정한 문서 규칙과 용어집이 먼저다.
- `typescript-best-practices`는 사용자가 실행하거나 v-mode가 요청에서 고를 때만 읽는다. 명세에는 싣지 않는다. 명세의 후보 원칙 칸은 원칙만 받고, 작업자에게는 원칙 `type-system-discipline`을 준다. 이 스킬의 머리말에 `paths`가 있어 Claude Code는 `.ts` 파일을 다루기 전에는 `/vstack:typescript-best-practices`를 명령 목록에 띄우지 않을 수 있다(추론, 돌려 보지 않았다). v-mode는 경로로 읽으므로 상관없다.
- 진행 중인 지휘 작업이나 맡기기에 속한 요청이면 여기서 하지 않고 v-mode "고르기" 0으로 간다.

## 작업자가 읽을 때

작업자는 명세나 레시피, 고쳐 쓴 사본이 경로로 준 원문 스킬만 읽는다. 지금은 셋이다. `no-comments`가 주는 `why`와 `architect`, `blast-radius`가 주는 `unslop`이다. 작업자가 그 길로 와서 이 파일을 읽으면 이 절과 "다른 스킬을 가리키는 참조"만 따른다. 위 "갈래"는 관리자의 규칙이다.

- 원문 안의 다른 스킬 언급은 출처 참조다. 따라가지 않는다([contracts/priority.md](contracts/priority.md) "출처 참조").
- 사용자에게 묻지 않는다. `architect`의 `arena`처럼 원문이 다른 의견을 받으라고 하는 곳에서는 혼자 스케치한 것이라고 완료 보고에 적는다. 두 번째 의견을 받을지는 관리자가 정한다.
- 서브에이전트를 띄우지 않는다. 구현자의 Comment Sicko만 예외다([subagents.md](subagents.md) "Comment Sicko").

## Cursor 이름 읽기

원문은 Cursor의 이름으로 쓰였다. 이렇게 바꿔 읽는다. pstack이 Claude Code용으로 둔 대응표(`docs/harness/claude-code.md`)를 세 관리자 도구에 맞춘 것이다. 표에 없는 Cursor 필드는 버리고 그렇게 말한다.

| 원문 | vstack에서 |
| --- | --- |
| 다른 스킬을 돌리라는 말(`/이름`, "the **이름** skill", "run `이름`") | `<vstack>/skills/<이름>/SKILL.md`를 읽고 따른다. 사용자에게 치라고 할 때는 `/vstack:<이름>`이라고 쓴다 |
| `Task` 서브에이전트, `subagent_type: generalPurpose`, `readonly: true` | Claude Code: 읽기 전용 종류 `Explore`로 띄운다. 파일을 고칠 수 있는 종류(`general-purpose`)로 띄우지 않는다. 요청문에 "파일을 고치지 않는다"를 적고, 끝나면 `git status`로 확인한다. 원문이 준 요청문을 그대로 준다. Codex, Antigravity: 띄우지 않고 관리자가 그 요청문대로 직접 읽고 쓴다 |
| 서브에이전트의 모델과 강도, pstack `poteto-mode`의 "Subagents" 절, pstack의 모델 설정 명령 | 가져오지 않았다. 모델을 따로 정하지 않는다 |
| `AskQuestion` | [manager-tools.md](manager-tools.md) "사용자에게 묻기" |
| 할 일 목록(todolist) | 도구에 할 일 목록이 있으면 쓰고, 없으면 답에 적어 단계마다 고친다 |
| 그림 생성 도구(`teach`) | 도구가 있을 때만 쓴다. 없으면 Mermaid 그림이나 글로 한다 |

`how`의 서브에이전트는 설명까지 쓰므로 조사 에이전트 `vstack:explorer`(자료만 모으고 판단하지 않는다)로 띄우지 않는다. 사용자가 실행한 스킬이 정한 서브에이전트를 따르는 경우다([subagents.md](subagents.md) "누구에게 적용하는가"). 읽기 전용이라는 점은 같다. 받은 설명을 사용자에게 내기 전에, 설명이 기대는 핵심 주장은 관리자가 그 파일과 줄을 다시 읽어 확인하고 v-mode 고정 규칙 2의 표시를 붙인다.

## 다른 스킬을 가리키는 참조

- **vstack에 있는 스킬을 가리키는 참조는 관리자가 따라간다.** `teach`의 `how`·`why`·`unslop`, `technical-writing`의 `unslop`, `typescript-best-practices`의 원칙 둘이다. 관리자가 사용자 명령으로 따를 때의 규칙이다. 작업자는 위 "작업자가 읽을 때"대로 한다.
- **vstack에 없는 스킬을 가리키는 참조는 실행하지 않는다.** pstack 플러그인이 함께 설치돼 있어도 그쪽 스킬로 넘어가지 않는다. 대신 따를 것은 [contracts/reference-policy.md](contracts/reference-policy.md)의 오른쪽 열에 있다. 지금은 `architect`의 `arena` 하나다. 관리자는 크거나 다투는 설계면 혼자 스케치한 것이라고 밝히고, 다른 계열의 두 번째 의견이 필요한지 사용자에게 묻는다.

## 출처

pstack 0.15.50의 스킬 열 개를 가져왔고, 0.15.51에서도 바뀌지 않았다. 여섯은 글자까지 원문과 같고, 넷은 제목 아래 한 줄만 더했다. 0.15.51에 새로 생긴 `no-prose`는 원문 스킬이 아니다. 제품 파일과 검사를 고치는 단계가 있어 관리자가 원문대로 따를 수 없으므로 고쳐 쓴 사본으로 가져왔다([../no-prose/SKILL.md](../no-prose/SKILL.md)). 가져온 것, 가져오지 않은 것, mattpocock-skills와의 겹침 판정은 저장소의 `UPSTREAM.md`에 있다.
