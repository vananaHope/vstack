---
status: accepted
---

# pstack의 사용자 명령 스킬도 원문 그대로 가져오고, 다르게 읽을 것은 한 파일에만 적는다

vstack의 구조(v-mode 라우터, 바로·맡기기·지휘 세 갈래, 계약, 프로젝트 설정, 세 도구의 플러그인)는 그대로 둔다. 그 구조와 부딪치지 않는 pstack의 것은 원문 그대로 가져오고, 이미 가져온 것은 구조가 요구하는 줄만 다르게 둔다. 사용자 결정이다(2026-12-01, "현재 vstack 구조를 유지하면서 pstack과 동일하게 갈 수 있는 부분은 최대한 동일하게", 버전을 1.0.0으로).

정한 것은 다섯이다.

1. **pstack의 사용자 명령 스킬 열 개를 원문 그대로 가져온다**(`verbatim`). vstack에서는 **원문 스킬**이라고 부른다: `architect`, `how`, `why`, `teach`, `in-your-own-words`, `sharpen`, `reframe`, `unslop`, `technical-writing`, `typescript-best-practices`. 바로 갈래에서 관리자가 따른다. 읽기 전용이거나 글만 다루거나 스케치에서 멈추므로 관리자가 제품 코드를 쓰지 않는다([ADR 0010](0010-manager-writes-no-product-code.md)).
2. **원문과 다르게 읽을 것은 `skills/v-mode/pstack-skills.md` 한 파일에만 적는다.** Cursor의 이름을 세 관리자 도구에서 읽는 법, 갈래, vstack에 없는 스킬을 가리키는 참조다. pstack이 Claude Code용 대응표(`docs/harness/claude-code.md`)를 한 파일로 두는 것과 같은 방식이다. pstack은 Claude Code에 설치하는 생성본(`harness/pstack/claude-code/`)에서 Cursor의 이름이나 다른 스킬의 이름을 쓰는 스킬의 제목 아래에 그 대응표를 읽으라는 한 줄을 넣는다. vstack도 열 개 가운데 그 줄이 들어가는 넷(`architect`, `how`, `teach`, `technical-writing`)의 같은 자리에 `pstack-skills.md`를 읽으라는 한 줄을 넣는다(`upstream.json`의 `adapterLine`, `scripts/import.mjs`가 넣는다). 그 한 줄 말고는 원문과 같고, 나머지 여섯은 글자까지 같다. 그래서 pstack 버전을 올릴 때 `node scripts/import.mjs --stage 8 --source pstack=<원본> --skip-missing-sources`로 덮기만 하면 된다.
3. **고쳐 쓴 사본은 구조가 요구하는 줄만 고친다.** `benchmark-checklist`는 원문으로 되돌리고 vstack의 덧말을 그 스킬을 읽는 성능 레시피로 옮겼다. `blast-radius`는 vstack에 없던 스킬 때문에 바꿨던 두 문장을 되돌렸다. `no-comments`도 `why`와 `architect`를 풀어 썼던 두 문장을 되돌려 그 스킬을 경로로 가리킨다([ADR 0021](0021-comment-sicko-subagent.md)의 그 줄에 적었다). `ketchup`, 검증 스킬 한 쌍, `no-comments`는 작업자 계약과 vstack의 기록 때문에 고쳐 쓴 사본으로 남는다.
4. **조사 레시피를 지금의 pstack에 맞춰 줄인다**(`investigation@8`). pstack `playbooks/investigation.md`의 순서를 따른다. 관리자가 코드를 직접 따라가고 `why`만 경로로 읽는다. `how`는 pstack에서처럼 사용자가 실행하는 별도 명령이고 조사 레시피는 부르지 않는다.
5. **pstack의 원칙 색인을 원문 그대로 떼어 온다**(`skills/v-mode/principles.md`, `extracted`). 레시피 없는 일의 후보 원칙을 고를 때 본다.

## 어긋나는 앞선 결정

- **[ADR 0002](0002-import-only-closed-execution-paths.md)를 넓힌다.** 0002는 원칙 24개만 원문 그대로 두고, 그 밖의 스킬은 실행 경로가 vstack 안에서 닫히게 고쳐서 가져오게 했다. 일괄 복사가 vstack에 없는 스킬을 부르는 문장을 들여오기 때문이다. 이번에는 원칙이 아닌 스킬 열 개를 원문 그대로 둔다(넷은 제목 아래 한 줄만 더한다). 0002의 "경로마다 포함, 대체, 삭제 가운데 하나로 정한다"는 지킨다. 열 개의 원문이 가리키는 스킬은 모두 함께 가져왔고(포함), 남는 하나(`architect`의 `arena`)는 출처 참조 목록에 대신 따를 것을 작업자와 관리자로 나눠 적었다(대체). 그 대체는 `pstack-skills.md`를 읽어야 성립하므로, `architect`의 제목 아래 한 줄이 사용자가 바로 실행한 길에서도 그 파일을 읽게 한다. 작업자가 원문 안의 참조를 따르지 않는 규칙은 그대로이고, 관리자가 사용자 명령으로 따를 때만 vstack 안을 가리키는 참조를 따라간다.
- **2026-11-14 전체 검수의 "뺌"을 뒤집는다.** 검수는 `unslop`·`technical-writing`을 "실행 경로가 쓰는 단계가 아니다"로, `typescript-best-practices`를 "언어별 규칙은 프로젝트의 몫"으로 뺐다([audit-2026-11-14.md](../audit-2026-11-14.md) 7절). 이번에 `unslop`은 `blast-radius`, `teach`, 조사 레시피가 쓰는 단계가 됐다. `typescript-best-practices`는 스스로 돌지 않고 사용자가 실행하거나 v-mode가 요청에서 고를 때만 읽힌다. 명세에는 싣지 않는다. 프로젝트의 규칙은 사용자 지시라서 vstack 문서보다 앞서므로 덮이지 않는다.
- **[ADR 0009](0009-cross-family-review-via-orca-codex.md)에 맞닿는다.** 0009는 서브에이전트를 읽기 전용 조사에만 쓰게 했고, vstack은 그것을 조사 에이전트 `vstack:explorer`(Sonnet, 자료만 모으고 판단하지 않는다)로 구현했다. `how`는 읽기 전용 서브에이전트 하나가 탐색과 설명을 한 번에 하고, 부른 쪽은 그 설명을 가볍게만 고쳐 낸다. 읽기 전용이라는 0009의 선은 넘지 않는다. 다만 종류가 `vstack:explorer`가 아니라 Claude Code의 `Explore`이고, 서브에이전트가 설명까지 쓴다. `subagents.md`가 이미 "사용자가 실행한 스킬이 서브에이전트를 정하면 그 스킬을 따른다"고 한 경우다. 그 경우는 사용자가 `/vstack:how`를 실행했을 때와 사용자가 실행한 `teach`가 `how`를 부를 때로 좁다. v-mode가 조사 레시피로 보낸 질문은 들지 않고, 거기서는 지금처럼 관리자가 직접 읽거나 `vstack:explorer`를 쓴다. `Explore`로 바꿔 띄우는 법은 `pstack-skills.md`에 있고, `how`의 제목 아래 한 줄이 그 파일을 읽게 한다. 설명이 기대는 핵심 주장은 관리자가 다시 읽어 확인한다. 코드를 쓰는 서브에이전트와 서브에이전트의 코드 검토는 여전히 없다(Comment Sicko는 [ADR 0021](0021-comment-sicko-subagent.md)).
- **조사 레시피에서 vstack이 가꿔 온 것을 버린다.** `investigation@7`까지 있던 크기 나누기와 각도별 조사 에이전트, 코드 기준점 명령, 근거 범주 일곱, 신뢰 단계 다섯은 pstack 0.15.36의 `how`·`why`에서 왔고, pstack은 0.15.46에서 그것을 스스로 지웠다. 0.25.0은 "나누기를 없앨지는 따로 정한다"로 미뤘다. 이번에 없앤다. 이유를 묻는 답에서 찾아본 곳 목록과 신뢰 단계, 기록끼리 다를 때 나란히 적으라는 규칙이 사라지고, 고정 규칙 2의 (측정)·(추론)·(추측) 표시와 `why`의 "추론은 추론이라고 밝히고 기록이 답하지 않는 것을 말한다"만 남는다. 넓게 훑을 때 조사 에이전트를 쓰는 것은 `subagents.md`의 규칙으로 그대로다.

[ADR 0003](0003-mattpocock-dependency-with-adapted-copies.md)(mattpocock-skills 의존, `tdd`·`diagnosing-bugs` 사본)과 [ADR 0010](0010-manager-writes-no-product-code.md)은 그대로다. 그래서 pstack의 `tdd`, `bro`, 플레이북 `prototype`은 가져오지 않는다(mattpocock-skills와 겹친다).

## 가져오지 않은 것

pstack의 나머지는 vstack 구조 때문에 원문 그대로 둘 수 없거나 Cursor의 기능에 묶여 있다. 항목마다의 판정과 까닭은 `UPSTREAM.md` "pstack 0.15.50 대조"에 있다. 큰 줄기는 셋이다.

- 라우터와 그 설정(`poteto-mode`, `worker.md`, `setup-pstack`, `poteto-help`, 플레이북): v-mode, 명세와 작업자 계약, 프로젝트 설정, 레시피가 그 자리에 있다.
- 여러 계열 모델의 서브에이전트가 코드를 쓰거나 판정하는 스킬(`arena`, `interrogate`, `swarm`, `figure-it-out`, `show-me-your-work`, `poteto-agent`): vstack에서 다른 계열은 Orca 작업자이고, 구현과 검토는 맡기기와 지휘가 한다(ADR 0009).
- Cursor에 묶인 것과 미룬 것(`recall`, `reflect`, `automate-me`, `ketchup-video`, `make-bot-ui`, `benny`, `statechart`, 형식 검증 스킬 한 쌍, forensics 플레이북).

## Considered Options

- **pstack 플러그인을 의존성으로 함께 설치하고 사본을 두지 않는 길**(mattpocock-skills처럼). 사본이 없어 원문과 어긋날 일이 없다. 그러나 pstack은 Cursor 마켓플레이스의 플러그인이고 Codex와 Antigravity에 설치되는지 확인하지 못했다. 원칙 24개와 `ketchup` 같은 이름이 두 플러그인에 겹치고, 조사 레시피와 `blast-radius`가 읽을 경로가 도구마다 달라진다. 한 저장소를 세 도구에 같게 설치한다는 [ADR 0019](0019-one-plugin-three-tools.md)와 맞지 않는다.
- **고쳐 쓴 사본을 모두 원문으로 되돌리고 덧말을 한 파일에 모으는 길.** 작업자가 읽는 사본(`blast-radius`, 검증 스킬 한 쌍, `no-comments`)에는 쓰지 않았다. "PR을 연다", "사용자에게 묻는다" 같은 원문 문장을 작업자가 그대로 따르면 작업자 계약을 어긴다. 덧말 파일을 함께 읽게 하는 것보다 그 줄을 고친 사본이 무인 작업자에게 더 확실하다. `benchmark-checklist`는 작업자가 읽지만 예외로 원문으로 되돌렸다. 그 스킬을 읽는 길이 성능 레시피 하나뿐이고 덧말을 그 레시피의 "실행 조건"에 두었으므로, 작업자는 덧말을 먼저 읽고 스킬로 간다.
- **조사 레시피를 그대로 두는 길.** 신뢰 단계와 근거 범주가 남지만, pstack이 버린 절차를 vstack만 이고 가게 되고 pstack의 `how`·`why`와 두 벌이 된다.

## Consequences

- 명시적 호출이 필요한 스킬이 35개에서 45개로 늘고(스킬은 모두 46개), 명령 목록에 열 개가 더 뜬다.
- pstack 버전을 올릴 때 원문 그대로인 스킬은 덮기만 하면 된다. 제목 아래 한 줄은 스크립트가 다시 넣는다. 손으로 다시 맞출 사본은 여섯(검증 스킬 한 쌍, `blast-radius`, `ketchup`, `no-comments`, `comment-sicko`)이다.
- 원문 스킬 넷은 글자까지 원문과 같지는 않다. 제목 아래 한 줄이 더 있다. 처음에는 열 개를 모두 글자까지 같게 두었는데, 사용자가 v-mode 없이 `/vstack:how`를 바로 치면 `pstack-skills.md`가 읽히지 않아 `Explore`로 바꿔 띄우기와 `arena`를 실행하지 않기가 빠진다고 PR #66의 Codex 자동 리뷰와 독립 리뷰가 짚었다. 나머지 여섯은 직접 실행하면 원문만 실리지만 Cursor의 이름도 다른 스킬의 이름도 쓰지 않는다(pstack의 생성 스크립트가 가른 기준 그대로).
- pstack 플러그인을 함께 설치하면 이름이 같은 명령이 둘씩 뜬다(`/pstack:how`, `/vstack:how`). 이름공간이 달라 부딪치지 않는다.
- `unslop`과 `technical-writing`은 영어 글을 기준으로 쓰였다. 한국어 문서에는 뜻이 통하는 규칙만 쓰고, 프로젝트의 문서 규칙과 용어집이 먼저다.
- 되돌리려면 8단계 스킬 폴더 열 개와 `pstack-skills.md`, `principles.md`를 지우고, 조사 레시피와 `benchmark-checklist`, `blast-radius`의 두 문장을 0.35.0의 것으로 되돌린다.

**버전 1.0.0.** 이 결정으로 가져오는 방식이 정리됐고 맡기기와 지휘를 실제 프로젝트에서 끝까지 돌렸으므로, 사용자가 1.0.0으로 올리기로 했다. 계약 번호는 그대로다(`vstack-contract@8`). 작업자의 규칙을 바꾸지 않았다.

**돌려 보지 않았다.** 새로 가져온 스킬 열 개를 세 도구 어디에서도 실행해 보지 않았다. `how`가 `Explore` 서브에이전트로 도는 것, Codex와 Antigravity 관리자가 서브에이전트 없이 따르는 것, 줄인 조사 레시피의 답을 앞 버전과 견준 것이 없다.

**독립 리뷰.** 사용자가 자리를 비운 동안의 위임(2026-12-01, "기존 결정을 뒤집어야 하는 경우에는 별도 스레드에서 리뷰해서 문제 없다고 판단되면 진행")에 따라, 위 "어긋나는 앞선 결정" 넷을 다른 세션이 리뷰했다. 결과는 아래에 적는다.

- 1차(2026-12-01, 커밋 `65641de`): 지금 상태로는 병합하면 안 되고 차단 둘을 고치면 병합할 수 있다는 판정이었다. 넷 가운데 "검수가 뺀 셋"은 문제 없음, 나머지 셋은 고쳐야 병합 가능이었다. `benchmark-checklist`·`blast-radius`·`no-comments`를 되돌린 것과 계약 번호를 그대로 둔 것은 동의였다.
  - 차단 1: `/vstack:how` 같은 명령을 바로 치면 `pstack-skills.md`가 읽히지 않아, ADR 0009와 0002에 대해 든 근거(`Explore`로 바꿔 띄우기, `arena`를 실행하지 않기)가 그 길에서 빠진다. pstack은 Claude Code용 생성본의 네 스킬에 대응표를 읽으라는 한 줄을 넣는다. 고침: 같은 넷의 같은 자리에 한 줄을 넣었다(위 2항). 리뷰는 넷을 `adapted`로 바꾸라고 권했는데 `verbatim`에 `adapterLine` 표시를 붙이는 쪽으로 했다. `adapted`가 되면 출처 참조 목록에서 `arena`의 대체가 빠지고 원문의 이름 참조를 여러 줄 고쳐야 하기 때문이다.
  - 차단 2: 조사 레시피가 모든 "어떻게" 질문을 `how`로 보내는 것은 pstack의 플레이북과 다르고, "사용자가 실행한 스킬"이라는 예외의 글자 밖이다. 고침: 레시피 1단계는 관리자가 직접 따라가고 `how`는 사용자가 실행할 때만 따른다(위 4항).
  - 중요 셋: 작업자가 읽는 출처 참조 목록의 `arena` 줄이 "사용자에게 묻는다"고 한 것(작업자와 관리자로 나눠 적음), 답의 언어 규칙이 없는 것(`pstack-skills.md`에 더함), ADR 0002와 0009에 이 ADR을 가리키는 "바뀜" 줄이 없는 것(더함).
  - 사소 열둘도 반영했다. `skills/v-mode/SKILL.md`가 한도(20,000바이트)에 가깝다는 것은 그대로 남는다(19,505바이트).
- 2차(2026-12-01, 커밋 `7db2085`): 차단 지적이 남지 않았고 병합해도 된다는 판정이었다. 넷 모두 "문제 없음"이다. 리뷰어가 검사를 다시 돌려 통과를 확인했다(`import.mjs --check` drift 0, `check-links`, `check-manifests`, `collect-references --check`, python 단위 테스트, `claude plugin validate`). `adapted` 대신 `verbatim`에 `adapterLine`을 붙인 것에는 동의했다. 줄을 스크립트가 넣고 `--check`가 견주므로 어긋나면 잡히고, 출처 참조 목록에 `arena`의 대체가 남기 때문이다.
  - 남은 것(병합을 막지 않음): `skills/v-mode/SKILL.md`가 한도에 가까워 다음에 v-mode에 행을 더하려면 절을 파일로 빼야 한다. 새 스킬 열 개와 줄인 조사 레시피는 여전히 돌려 보지 않았다. 처음 쓸 때 `/vstack:how`가 `Explore`로 도는지와 답이 사용자의 언어로 나오는지를 본다.
