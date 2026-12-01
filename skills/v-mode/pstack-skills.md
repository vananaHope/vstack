# pstack 원문 스킬

pstack에서 원문 그대로 가져온 사용자 명령 스킬과, 그 원문을 vstack에서 읽는 법이다. v-mode "그 밖의 요청"과 조사 레시피([recipes/investigation.md](recipes/investigation.md))가 이 파일을 가리킨다. 원문은 고치지 않는다. pstack과 다르게 읽어야 하는 것은 이 파일에만 적는다([ADR 0022](../../docs/adr/0022-verbatim-pstack-user-skills.md)).

이 파일은 `<vstack>/skills/v-mode/pstack-skills.md`다.

## 스킬

| 스킬 | 요청 | 하는 일 |
| --- | --- | --- |
| [how](../how/SKILL.md) | "X는 어떻게 동작해", "어디에 둬야 해" | 코드를 따라가 구조와 흐름을 설명한다 |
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

**v-mode 없이 직접 실행하면 이 파일은 읽히지 않는다.** v-mode를 읽지 않은 대화에서 사용자가 `/vstack:how` 같은 명령을 바로 치면 도구는 원문만 싣는다. 원문은 고치지 않으므로 이 파일을 먼저 읽으라는 줄을 원문에 넣을 수 없다. 그때 관리자는 Cursor의 이름으로 쓰인 원문을 그대로 따르고, 아래 "갈래", "Cursor 이름 읽기", "다른 스킬을 가리키는 참조"의 규칙은 적용되지 않는다. 이 파일의 규칙대로 돌리려면 v-mode를 먼저 실행한 대화에서 쓰거나 v-mode로 요청한다(`/vstack:v-mode X는 어떻게 동작해`). pstack도 Claude Code용 대응표를 스킬이 스스로 싣지 않고 설치 안내로 읽게 한다.

## 갈래

- **바로 갈래다.** 관리자가 직접 따른다. 계약 밖이고 검토가 붙지 않는다.
- **제품 코드를 쓰지 않는다**([ADR 0010](../../docs/adr/0010-manager-writes-no-product-code.md)). `how`·`why`·`teach`·`in-your-own-words`·`sharpen`·`reframe`은 읽기 전용이다. `architect`는 스케치에서 멈춘다. 스케치를 코드로 만드는 일은 v-mode 고르기로 다시 보낸다(맡기기 또는 지휘).
- `unslop`과 `technical-writing`이 고치는 글이 문서나 vstack 자신의 스킬이면 관리자가 고친다(v-mode "바로"의 규칙: 작업 브랜치, push는 지시로만). 화면에 보이는 문구나 검증이 읽는 파일이면 맡긴다.
- `unslop`과 `technical-writing`의 규칙은 영어 글을 기준으로 쓰였다. 한국어 글에는 뜻이 통하는 규칙만 쓴다. 프로젝트가 정한 문서 규칙과 용어집이 먼저다.
- `typescript-best-practices`는 TypeScript 저장소의 일을 맡길 때 관리자가 명세의 후보 원칙 `type-system-discipline` 옆에 이 스킬의 경로를 함께 줄 수 있다. 작업자는 명세가 준 것만 읽는다.
- 진행 중인 지휘 작업이나 맡기기에 속한 요청이면 여기서 하지 않고 v-mode "고르기" 0으로 간다.

## Cursor 이름 읽기

원문은 Cursor의 이름으로 쓰였다. 이렇게 바꿔 읽는다. pstack이 Claude Code용으로 둔 대응표(`docs/harness/claude-code.md`)를 세 관리자 도구에 맞춘 것이다. 표에 없는 Cursor 필드는 버리고 그렇게 말한다.

| 원문 | vstack에서 |
| --- | --- |
| 다른 스킬을 돌리라는 말(`/이름`, "the **이름** skill", "run `이름`") | `<vstack>/skills/<이름>/SKILL.md`를 읽고 따른다. 사용자에게 치라고 할 때는 `/vstack:<이름>`이라고 쓴다 |
| `Task` 서브에이전트, `subagent_type: generalPurpose`, `readonly: true` | Claude Code: 읽기 전용 종류 `Explore`로 띄운다. 요청문에 "파일을 고치지 않는다"를 적고, 끝나면 `git status`로 확인한다. 원문이 준 요청문을 그대로 준다. Codex, Antigravity: 띄우지 않고 관리자가 그 요청문대로 직접 읽고 쓴다 |
| 서브에이전트의 모델과 강도, pstack `poteto-mode`의 "Subagents" 절, pstack의 모델 설정 명령 | 가져오지 않았다. 모델을 따로 정하지 않는다 |
| `AskQuestion` | [manager-tools.md](manager-tools.md) "사용자에게 묻기" |
| 할 일 목록(todolist) | 도구에 할 일 목록이 있으면 쓰고, 없으면 답에 적어 단계마다 고친다 |
| 그림 생성 도구(`teach`) | 도구가 있을 때만 쓴다. 없으면 Mermaid 그림이나 글로 한다 |

`how`의 서브에이전트는 설명까지 쓰므로 조사 에이전트 `vstack:explorer`(자료만 모으고 판단하지 않는다)로 띄우지 않는다. 사용자가 실행한 스킬이 정한 서브에이전트를 따르는 경우다([subagents.md](subagents.md) "누구에게 적용하는가"). 읽기 전용이라는 점은 같다. 받은 설명을 사용자에게 내기 전에, 설명이 기대는 핵심 주장은 관리자가 그 파일과 줄을 다시 읽어 확인하고 v-mode 고정 규칙 2의 표시를 붙인다.

## 다른 스킬을 가리키는 참조

- **vstack에 있는 스킬을 가리키는 참조는 따라간다.** `teach`의 `how`·`why`·`unslop`, `technical-writing`의 `unslop`, `typescript-best-practices`의 원칙 둘이다. 관리자가 사용자 명령으로 따를 때의 규칙이다. 작업자는 계약대로 명세와 레시피가 준 것만 읽는다([contracts/priority.md](contracts/priority.md) "출처 참조").
- **vstack에 없는 스킬을 가리키는 참조는 실행하지 않는다.** 대신 따를 것은 [contracts/reference-policy.md](contracts/reference-policy.md)의 오른쪽 열에 있다. 지금은 `architect`의 `arena` 하나다. 크거나 다투는 설계면 혼자 스케치한 것이라고 밝히고, 다른 계열의 두 번째 의견이 필요한지 사용자에게 묻는다.

## 출처

pstack 0.15.50의 스킬 열 개를 원문 그대로 가져왔다. 가져온 것, 가져오지 않은 것, mattpocock-skills와의 겹침 판정은 저장소의 `UPSTREAM.md`에 있다.
