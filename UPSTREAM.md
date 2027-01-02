# 출처

vstack은 세 곳에서 파일을 가져온다. 무엇을 어떻게 가져오는지의 정본은 [`upstream.json`](upstream.json)이다. 이 문서는 사람이 읽는 설명과 고친 내용의 기록이다.

## 출처 목록

| 출처 | 버전 | 커밋 | 라이선스 |
| --- | --- | --- | --- |
| [pstack](https://github.com/cursor/plugins/tree/main/pstack) | 0.15.51 | `aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb` | MIT, Copyright (c) 2026 Lauren Tan. [`licenses/pstack-LICENSE`](licenses/pstack-LICENSE) |
| [mattpocock-skills](https://github.com/mattpocock/skills)(claude-plugins-official) | 1.3.2 | `b2fb44151ea2afdfc7a15b5928eff495285e2dc4` | MIT, Copyright (c) 2026 Matt Pocock. [`licenses/mattpocock-skills-LICENSE`](licenses/mattpocock-skills-LICENSE) |
| [agent-orchestra](https://github.com/vananaHope/agent-orchestra)(아카이브된 원본, 2026-11-14) | 0.20.0 | `c62be33381a546fb7127088795a83378cfe35371` | MIT, Copyright (c) 2026 vananaHope. [`licenses/agent-orchestra-LICENSE`](licenses/agent-orchestra-LICENSE) |

- pstack 커밋은 가져올 때 받은 `cursor/plugins` 저장소의 HEAD다. 처음 가져온 것은 0.15.36(`6b03002`)이고, 2026-11-22에 0.15.46으로(아래 "pstack 0.15.46 대조"), 2026-12-01에 0.15.50으로(아래 "pstack 0.15.50 대조"), 2026-12-05에 0.15.51로 올렸다(아래 "pstack 0.15.51 대조").
- mattpocock-skills 커밋은 2026-12-07에 받은 `mattpocock/skills` 저장소의 HEAD다(아래 "mattpocock-skills 1.3.2 대조"). 처음 가져온 것은 설치 기록(`installed_plugins.json`의 `gitCommitSha`)에서 읽은 `49dd158`이고, 그때 `plugin.json`의 버전이 1.3.1이었다.
- agent-orchestra 커밋은 설치 기록(`installed_plugins.json`의 `gitCommitSha`)에서 읽었다. 설치 캐시 내용이 그 커밋과 같은지는 해시로 검증하지 않았다.
- agent-orchestra는 아카이브된 원본이다(2026-11-14, vstack 0.20.0). 옮겨 온 파일은 vstack이 소유하고, 원본과 다시 대조하지 않는다. 그래서 `check-links`의 closure 검사는 `moved` 항목을 보지 않고, `--source agent-orchestra`가 필요 없다.

## 가져오는 방식

| 방식 | 뜻 |
| --- | --- |
| `verbatim` | 원문 그대로. 고치지 않는다. 안의 다른 스킬·원칙 언급과 링크는 가리키는 곳이 vstack 안이든 밖이든 출처 참조이며, 작업자는 따라가지 않는다([reference-policy.md](skills/v-mode/contracts/reference-policy.md)). 관리자가 사용자 명령으로 따르는 원문 스킬(8단계)은 [pstack-skills.md](skills/v-mode/pstack-skills.md)대로 읽는다. `upstream.json`에서 `adapterLine`이 붙은 항목은 SKILL.md의 제목 아래에 그 파일을 읽으라는 한 줄만 더한다(아래 "원문 스킬 넷의 제목 아래 한 줄") |
| `adapted` | 복사한 뒤 고친다. 고친 내용은 아래 "고친 내용"에 적는다. 실행 경로라서 검사 대상이다: 경로는 표준 형태로 바꾸고(링크 또는 `<vstack>/` 경로, [FORMAT.md](skills/v-mode/recipes/FORMAT.md) "실행 경로 표기"), 남는 스킬 이름은 vstack 스킬이어야 하며, 특정 런타임의 스킬 도구 문장은 없앤다. 원본이 가리키던 파일은 가져오거나 `dropped`에 이유와 함께 적는다 |
| `extracted` | 원문의 일부만 떼어 새 파일로 만든다. 원본이 가리키던 파일 가운데 가져오지 않는 것은 `dropped`에 적는다 |
| `moved` | vstack이 이어받아 소유한다. 원본 저장소는 아카이브한다. 원본과 대조하지 않으므로 closure 검사 대상이 아니다 |

**가져온 스킬 폴더의 `agents/openai.yaml`.** 0.31.0·0.32.0부터 SKILL.md에 `disable-model-invocation: true`가 있는 스킬 폴더(verbatim 원칙 24개와 adapted 사본 포함)에 Codex용 `agents/openai.yaml`(`policy.allow_implicit_invocation: false`)을 vstack이 더해 둔다. 원본에 없는 새 파일이고 원문 SKILL.md는 고치지 않는다. `import.mjs`는 원본 파일만 덮으므로 갱신해도 남는다. 새 스킬을 가져오면 `node scripts/check-manifests.mjs`가 빠진 파일을 알려 준다([ADR 0019](docs/adr/0019-one-plugin-three-tools.md)).

**pstack에서 가져오기 전에 mattpocock-skills와 겹치는지 본다.** vstack은 mattpocock-skills를 의존성으로 함께 설치한다. 같은 역할의 스킬이 두 벌 생기면 무엇을 써야 할지 헷갈리고, pstack 사본은 원본이 바뀔 때마다 다시 맞춰야 한다. 그래서 pstack에서 가져오는 것(스킬, 플레이북을 바탕으로 만드는 레시피)마다 먼저 한다.

1. 설치된 mattpocock-skills의 스킬 목록에서 역할이 맞닿는 것을 고른다.
2. 그 스킬의 원문을 끝까지 읽어 비교한다. 설명 한 줄로 판단하지 않는다.
3. 아래 "mattpocock-skills와의 겹침" 표에 판정을 적는다.

| 판정 | 뜻 | 하는 일 |
| --- | --- | --- |
| 겹치지 않음 | 묻는 것이나 방법이 다르다 | 가져온다 |
| 겹침 | 같은 일을 한다 | 가져오지 않는다. mattpocock 것을 쓰고, 라우터가 그 명령을 안내한다(`upstream.json`의 `user_commands`) |
| 일부 겹침 | 맞닿는 부분이 있다 | 무엇이 겹치고 무엇이 다른지, 그래도 가져오는 이유를 적는다. 겹치는 부분은 mattpocock 것을 가리킬 수 있는지 먼저 본다 |

## 단계별 가져올 것

| 단계 | 출처 | 원본 | vstack | 방식 |
| --- | --- | --- | --- | --- |
| 2 | pstack | `skills/principle-*`(24개) | `skills/principle-*` | verbatim |
| 2 | pstack | `skills/create-verification-skill` | 같음 | adapted |
| 2 | mattpocock-skills | `skills/engineering/diagnosing-bugs` | `skills/diagnosing-bugs` | adapted(`agents/openai.yaml` 제외) |
| 2 | mattpocock-skills | `skills/engineering/tdd` | `skills/tdd` | adapted(`agents/openai.yaml` 제외) |
| 2 | mattpocock-skills | `skills/engineering/codebase-design/SKILL.md`의 용어 부분 | `skills/tdd/references/codebase-vocabulary.md` | extracted(`DEEPENING.md`, `DESIGN-IT-TWICE.md`는 dropped) |
| 3 | agent-orchestra | `skills/orchestrate-issues`, `skills/check-limits`, `skills/configure` | 같음 | moved |
| 7 | pstack | `skills/blast-radius` | 같음 | adapted |
| 7 | pstack | `skills/maintain-verification-skill` | 같음 | adapted |
| 7 | pstack | `skills/benchmark-checklist` | 같음 | verbatim(0.35.0까지 adapted, 1.0.0에서 원문으로 되돌림) |
| 7 | pstack | `skills/ketchup` | 같음 | adapted |
| 7 | pstack | `skills/no-comments` | 같음 | adapted |
| 7 | pstack | `agents/comment-sicko.md` | 같음 | adapted(원본처럼 에이전트 정의로 싣는다) |
| 8 | pstack | `skills/architect`, `skills/how`, `skills/in-your-own-words`, `skills/reframe`, `skills/sharpen`, `skills/teach`, `skills/technical-writing`, `skills/typescript-best-practices`, `skills/unslop`, `skills/why`(10개) | 같음 | verbatim(`architect`, `how`, `teach`, `technical-writing` 넷은 제목 아래 한 줄을 더함) |
| 8 | pstack | `skills/poteto-mode/SKILL.md`의 "Principles" 절 | `skills/v-mode/principles.md` | extracted(`playbooks/prototype.md`는 dropped) |
| 9 | pstack | `skills/no-prose` | 같음 | adapted(`ablation.md`는 vstack이 씀) |
| 9 | pstack | `skills/poteto-mode/playbooks/eval.md` | `skills/no-prose/references/eval.md` | adapted |

## 고친 내용

`adapted`·`extracted`·`moved` 파일을 고칠 때마다 여기에 적는다. 원본과의 차이는 `diff --strip-trailing-cr <원본> <vstack 파일>`로 다시 볼 수 있다. 아래 줄 번호는 원본 기준이다.

### 공통(2단계 adapted 3개)

- frontmatter에 `disable-model-invocation: true`(create-verification-skill은 원래 있음). 기존 mattpocock-skills 플러그인이 설치된 동안 같은 이름의 스킬이 두 벌 생겨 모델이 어느 쪽을 부를지 알 수 없기 때문이다. vstack에서는 레시피가 경로로 읽는다.
- 본문 첫머리에 "vstack 사본이며 고친 내용은 UPSTREAM.md에 있다"는 한 줄과, "관리자"가 누구인지 적은 한 줄.

### `skills/diagnosing-bugs/SKILL.md`(mattpocock-skills 1.3.2 `engineering/diagnosing-bugs`)

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 3 | description을 "vstack 레시피가 경로로 읽는다"로 | 모델이 스스로 부르지 않는다 |
| 16, 55 | "ask the user" → "ask the manager" | 작업자는 사용자에게 직접 묻지 않는다(worker-contract) |
| 35 | HITL 스크립트를 링크로, 무인 작업자는 직접 돌려 기다리지 않고 사본을 준비해 `막힘`으로 관리자에게 요청 | 실행 경로 표기, 스크립트가 `read`로 입력을 기다려 무인 실행에서 멈춘다 |
| 64 | HITL 스크립트를 링크로, "관리자를 통해" | 실행 경로 표기 |
| 74 | "the **user** described" → "the **ticket** describes" | 증상의 출처는 티켓이다 |
| 98 | 가설 목록을 "사용자에게 보여 주기" → "적어 두고 답을 기다리지 않기" | 작업자는 사용자와 대화하지 않는다. 원문도 "막지 말라"고 했다 |
| 138 | "commit / PR message" → "commit message and the completion report" | 작업자는 PR을 만들지 않는다 |

`scripts/hitl-loop.template.sh`는 원문 그대로. `agents/openai.yaml`은 제외.

### `skills/tdd/SKILL.md`(mattpocock-skills 1.3.2 `engineering/tdd`)

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 3 | description을 "vstack 레시피가 경로로 읽는다"로 | 모델이 스스로 부르지 않는다 |
| 22 | seam을 "사용자와 확인" → "작업과 함께 온다(배정 전에 사용자와 합의됨)" | seam은 정렬 단계에서 정한다(priority.md 충돌표) |
| 24 | "Ask: …" → "명명된 seam이 동작에 닿지 않으면 관리자에게 묻고 기다린다. 스스로 새 seam을 고르지 않는다" | 같은 이유 |
| 26 | "call the Skill tool with codebase-design" → `references/codebase-vocabulary.md` 링크 | 특정 런타임의 도구 문장 제거, 용어 부분만 추출해 둠 |
| 38 | "`code-review` skill" → "vstack's cross-review" | vstack에 없는 스킬. 검토는 orchestra 교차 검토가 맡는다 |

`tests.md`, `mocking.md`는 원문 그대로. `agents/openai.yaml`은 제외.

### `skills/tdd/references/codebase-vocabulary.md`(mattpocock-skills 1.3.2 `engineering/codebase-design/SKILL.md`에서 추출)

- 가져온 절: Glossary, Principles, Relationships, Rejected framings(원문 그대로)와 첫 문단의 목표 문장.
- 뺀 절: Deep vs shallow 그림, Designing for testability(`mocking.md`와 겹침), Going deeper.
- `dropped`: `DEEPENING.md`(용어 참고 범위 밖), `DESIGN-IT-TWICE.md`(하위 에이전트 3개 이상을 띄우는 절차라 작업자 계약과 맞지 않음).

### `skills/create-verification-skill/SKILL.md`(pstack 0.15.51, 처음 0.15.36)

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 3 | `/create-verification-skill` → `/vstack:create-verification-skill` | Claude Code의 플러그인 명령 접두사 |
| (새 파일) | `agents/openai.yaml`(`policy.allow_implicit_invocation: false`)을 더함. SKILL.md는 그대로 | Codex 관리자에서도 암시적 호출을 막게(0.31.0, [manager-tools.md](skills/v-mode/manager-tools.md) "도구에 묶인 기능") |
| 9, 25, 36 | `.cursor/skills/` → `.claude/skills/` | Claude Code 경로(pstack `docs/harness/claude-code.md` "Paths") |
| 13 | "ask the user" → "ask the manager" | 작업자 계약 |
| 30 | Evidence 끝에 "산출물 폴더를 호출하는 쪽이 정할 수 있게(인자나 환경 변수), 기본값을 명시. vstack 작업자는 명세의 증거 폴더를 넘긴다" | 생성되는 verify 스킬이 vstack 증거 폴더(evidence.md)에 쓸 수 있어야 한다 |
| 42~44 | "5. Offer the maintenance loop"(`/maintain-verification-skill` 안내) → "5. Report the map's coverage"(지도 범위를 보고, 지도가 낡으면 관리자에게 알림). 7단계(2026-11-14)에 maintain-verification-skill을 가져오면서 "첫 버전에는 없다" 문장을 그 사본을 가리키는 링크로 바꿨다. 지도를 지나가며 고치지 말고 관리자에게 알리는 문장은 그대로다 | 고치는 일은 따로 맡긴다(`delegate.md` "검증 스킬 점검") |

`references/feature-map-example/`은 원문 그대로.

### `skills/maintain-verification-skill/SKILL.md`(pstack 0.15.51, 처음 0.15.36, 7단계)

원본에는 딸린 파일이 없다. 맡기기의 구현자가 경로로 읽는다(`skills/v-mode/delegate.md` "검증 스킬 점검"). 원본의 판정(clean / changed / blocked), 편집 범위, 단계 0~6과 실행 확인의 세 불변식은 그대로 두었다.

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 3 | "at most one PR" → "at most one branch", `/vstack:maintain-verification-skill` 추가 | 작업자는 PR을 만들지 않는다. Claude Code의 플러그인 명령 접두사 |
| (새 파일) | `agents/openai.yaml`(`policy.allow_implicit_invocation: false`)을 더함. SKILL.md는 그대로 | Codex 관리자에서도 암시적 호출을 막게(0.31.0, [manager-tools.md](skills/v-mode/manager-tools.md) "도구에 묶인 기능") |
| 6 뒤 | "vstack copy of pstack …"과 "the manager"가 누구인지 한 줄 | 다른 adapted 사본과 같다 |
| 9, 25 | `/create-verification-skill` → vstack 사본 링크 | vstack 안의 실행 경로로 |
| 15~16 | clean의 "No branch, no PR" → "No commits", changed의 "one PR ships" → 작업 브랜치의 커밋, 반영은 관리자가 정하고 push·PR을 하지 않는다 | 맡기기의 권한(작업 브랜치에서 커밋까지) |
| 25 | `.cursor/skills/verify-*/` → `.claude/skills/verify-*/`, "ask which one" → "ask the manager which one" | Claude Code 경로, 작업자는 관리자에게 묻는다 |
| 29 | "launched concurrently" → 한 번에 셋까지, `vstack:explorer`, 없으면 직접 읽음 | `skills/v-mode/subagents.md` |
| 33 | "The coordinator owns all driving" → "You own all driving" | 이 스킬을 따르는 것은 구현자 한 명이다 |
| 37 | changed의 "one PR of proven corrections" → 작업 브랜치에 커밋. clean의 "no PR" → 커밋 없음. blocked의 "no PR" → 증명한 수정만 커밋하고 증명하지 못한 수정은 되돌려 diff로 보고(작업 트리를 깨끗하게). 어느 결과든 다룬 기능, `verified-unreachable` 전제, 확인된 어긋남, 고친 실행 수단, 찾은 제품 고장을 보고 | 맡기기의 권한과 관리자의 수용 기준(`delegate.md` "검증 스킬 점검"). blocked에서 이미 증명한 수정을 버리지 않으면서 관리자의 확인(깨끗한 작업 트리)과 사용자의 선택(이어 가기, 증명된 것만 받기, 그만두기)으로 이어지게 했다 |
| 39 | scratch → 저장소 밖(OS 임시 폴더) | 작업 트리를 깨끗하게 둔다 |

### `skills/ketchup/SKILL.md`(pstack 0.15.51, 처음 0.15.36, 7단계)

원본에는 딸린 파일이 없다. v-mode "그 밖의 요청"이 경로로 읽고, 바로 갈래에서 관리자가 따른다(읽기 전용). 모으기·답 쓰기·그림 규칙과 낱말 수는 그대로다.

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 3 | `/vstack:ketchup` 추가 | Claude Code의 플러그인 명령 접두사 |
| 6 뒤 | "vstack copy of pstack …"과 바로 갈래에서 관리자가 따른다는 한 줄 | 다른 adapted 사본과 같다 |
| 11 | "Use `/bro`'s voice, not its task" → "Use a plain voice"(뒤의 말투 설명은 그대로), 그리고 v-mode "답 쓰기"(맥락 먼저, 용어집, 고정 규칙 2의 표시)를 따른다는 문장 | `bro`는 vstack에 없다. v-mode의 답 규칙과 어긋나지 않게 |
| 15 | 모으는 곳에 vstack의 맡기기 기록, 지휘 작업 상태, Orca 받은 편지함을 더함. 기록은 메인 저장소([main-repo.md](skills/v-mode/main-repo.md))에서 읽음 | 관리자가 작업자의 결과와 기록이 기다리는 것을 따라잡게. `/vstack:ketchup`을 홈 레포에서 바로 불러도 제품 저장소의 기록을 읽게 |
| 37, 43 | `/visualize` 언급 → "a chart" | `visualize`는 vstack에 없다 |
| (새 파일) | `agents/openai.yaml`(`policy.allow_implicit_invocation: false`)을 더함. SKILL.md는 그대로 | Codex 관리자에서도 암시적 호출을 막게(0.31.0, [manager-tools.md](skills/v-mode/manager-tools.md) "도구에 묶인 기능") |

### `skills/no-comments/SKILL.md`(pstack 0.15.51, 7단계, vstack 0.35.0, 1.0.0에서 두 문장을 되돌림)

원본에는 딸린 파일이 없다. 원본이 이름으로 가리키던 것은 에이전트 `comment-sicko`, 스킬 `poteto-mode`·`why`·`architect`, 원칙 둘이다. 사용자가 pstack과 최대한 같게 두기로 정했다(2026-12-01, [ADR 0021](docs/adr/0021-comment-sicko-subagent.md)). 그래서 Comment Sicko 서브에이전트를 띄우는 것, 그 보고를 따지고 거절하면 한 번 다시 돌리는 것, 뿌리를 고치는 것, 제약을 장치로 옮기자고 제안하는 것은 원본 그대로다. 다른 것은 vstack에 없는 것(부모 대화가 코드를 쓰는 것, 사용자와 직접 말하는 것)뿐이다. 0.35.0에서는 `/why`와 `/architect`도 vstack에 없어서 풀어 썼다. 1.0.0에서 두 스킬을 원문 그대로 가져왔으므로([ADR 0022](docs/adr/0022-verbatim-pstack-user-skills.md)) 그 두 문장을 원문으로 되돌리고 경로로 적었다.

| 원본의 역할 | vstack에서 |
| --- | --- |
| 부모 대화(스킬을 실행하고 코드를 고친다) | 구현자(맡기기와 지휘). 관리자는 제품 코드를 쓰지 않는다([ADR 0010](docs/adr/0010-manager-writes-no-product-code.md)) |
| Comment Sicko 서브에이전트 | 같다. `agents/comment-sicko.md`로 싣고 구현자가 띄운다. 구현자의 도구가 그 이름으로 띄우지 못하면 구현자가 정의를 읽고 직접 한다 |
| 검토 전에 늘 돌린다(`poteto-mode` "Before review → **no-comments**") | 같다. 구현자가 완료 보고 전에 자기 변경에 돌린다(`skills/no-comments/before-review.md`) |
| 사용자의 승인(5단계) | 명세의 "제약 인코딩" 값. 주석 정리 맡기기에서는 구현자의 `ask`를 받은 관리자가 사용자에게 물어 답할 수도 있다 |

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 3 | description에 `/vstack:no-comments`와 "구현자가 검토 전마다 경로로 읽는다"를 더함 | Claude Code의 플러그인 명령 접두사. 누가 읽는지 |
| 6 뒤 | "vstack copy of pstack …"과, 관리자는 단계를 직접 하지 않고 구현자가 두 곳(검토 전, 주석 정리 맡기기)에서 따르며 다른 계열의 검토자가 따진다는 머리말 | 다른 adapted 사본과 같다. 위 역할 표 |
| 15 | "Use the caller's files or diff. Otherwise use the current diff against the base branch, default `main`, including the working tree." → 명세가 적은 파일이나 diff 범위. 없으면 손대기 전에 관리자에게 묻는다. 프로젝트 규칙과 레시피가 쓰라고 정한 주석과 억제는 남긴다 | 기준 브랜치가 `main`이 아닐 수 있고(기준 브랜치는 지휘마다 정한다), 범위는 명세가 정한다. 주석을 요구하는 프로젝트 규칙과 부딪치지 않게 |
| 19 | "Spawn `Task` with `subagent_type: "comment-sicko"`." → "Spawn the `comment-sicko` subagent (`vstack:comment-sicko` in Claude Code)." "Pick each subagent's reasoning level …, per the Subagents section of the **poteto-mode** skill."을 지움. 변경을 커밋하지 말고 범위 밖을 건드리지 말라고 전한다, 띄우기 전 `HEAD`를 적어 두고 `HEAD`를 옮긴 보고는 거절한다, 도구가 그 이름으로 띄우지 못하면 정의를 읽고 직접 하고 보고에 적는다, 다른 서브에이전트로 대신하지 않는다를 더함 | 플러그인 에이전트의 이름공간. `poteto-mode`는 vstack에 없다. Codex와 Antigravity 작업자가 이 정의를 서브에이전트로 읽는지 돌려 보지 않았다 |
| 20 | "run `/why` on it" → `run [why](../why/SKILL.md) on it`로 경로만 붙임(0.35.0에서는 "read its history (`git log -S`, `git blame`)"). "Reject a second, report it open, and fail `/no-comments`." → "Reject a second, revert it, and report the hunt failed and open." 받아들인 삭제만 따로 커밋한다, `MUST KILL` 억제는 그 심볼을 고치는 커밋에서 지운다를 더함 | 실행 경로 표기(`FORMAT.md`). 실패는 완료 보고로 알린다. 주석만 지운 커밋을 따로 두면 검토자가 "코드를 건드리지 않았다"를 diff로 확인한다. 억제를 먼저 지우면 검사 명령이 그 커밋에서 실패한다 |
| 21 | "run `/architect` once" → `run [architect](../architect/SKILL.md) once`로 경로만 붙임(0.35.0에서는 구현자가 직접 스케치하게 풀어 썼다). 모양이 모듈 경계나 공용 인터페이스를 넘거나 범위를 벗어나면 만들지 않고 스케치와 함께 열어 둔 것으로 보고한다는 문장을 더함 | 실행 경로 표기(`FORMAT.md`). 맡은 일의 범위를 넘는 모양은 따로 맡기거나 지휘한다. `architect` 원문 끝의 `arena`는 출처 참조라 작업자가 따르지 않는다 |
| 22 | 지목마다 커밋 하나, 열어 둔 지목의 억제는 그대로 둔다는 문장을 더함. 원칙 둘의 이름을 링크로 | 실행 경로 표기(`FORMAT.md`). 검사 명령이 마지막 커밋에서 통과해야 한다 |
| 23 | "Wait for interactive approval. Unattended and eval require caller pre-approval." → 작업자는 사람 없이 돌므로 승인은 명세가 싣는다. 사전 승인이면 장치로 옮기고 지움, 묻는다면 제안을 `ask` 하나에 모아 관리자에게 보내고 턴을 끝냄, 값이 없거나 하지 않는다면 지우고 열어 둠 | 원본의 사람 없는 실행 규칙을 vstack의 명세로 옮겼다. 작업자는 사용자와 직접 말하지 않는다 |
| 24 | 남긴 주석과 그 예외, `MUST KILL` 지목마다 심볼과 고침·열어 둠을 더함. 보고는 명세의 완료 보고에 싣는다 | 검토자가 남긴 주석의 근거를 따질 수 있게 |
| (새 파일) | `agents/openai.yaml`(`policy.allow_implicit_invocation: false`)을 더함 | Codex에서도 암시적 호출을 막게([manager-tools.md](skills/v-mode/manager-tools.md) "도구에 묶인 기능") |

### `agents/comment-sicko.md`(pstack 0.15.51 `agents/comment-sicko.md`, 7단계, vstack 0.35.0)

원본과 같이 플러그인의 에이전트 정의로 싣는다(Claude Code에서 `vstack:comment-sicko`). 도구 제한과 모델 줄이 없는 것도 원본과 같다. 예외 목록, 억제 규칙, 냄새 규칙, `MUST KILL` 규칙, 말투, 첫 출력은 그대로다. vstack에서 파일을 고치는 서브에이전트는 이것 하나다([ADR 0021](docs/adr/0021-comment-sicko-subagent.md), `skills/v-mode/subagents.md` "Comment Sicko"). 검토자는 이 파일의 판정 규칙만 읽고 띄우지 않는다.

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 3 | description 끝에 "Spawned only by the no-comments skill."을 더함 | 주석을 지우는 에이전트를 모델이 다른 일에서 스스로 고르지 않게 |
| 12 | "If none exists, feed me the current diff against `main`." → "If none exists, I stop and say so." | 기준 브랜치가 `main`이 아닐 수 있다. 범위는 띄우는 구현자가 늘 넘긴다 |
| 26 | "run `/why` from the **why** skill on it" → "read its history (`git log -S`, `git blame`, the pull request that added it)" | 0.35.0에서는 `why`가 vstack에 없었다. 1.0.0에서 `why`를 가져왔지만 이 문장은 그대로 둔다. 서브에이전트는 본문만 받고 자기 정의 파일의 위치를 모르므로 상대 경로로 `why`를 가리킬 수 없다(추론, 돌려 보지 않았다). 적어 둔 것은 `why`가 하는 일과 같다 |

### `skills/no-comments/before-review.md`(vstack이 씀, 0.35.0)

구현자가 검토 전에 주석 정리 스킬을 돌리는 때와 범위다. 분류는 `own`이다. pstack에서는 `poteto-mode/SKILL.md`의 한 줄("Before review → **no-comments**")이 이 일을 한다. vstack은 그 줄을 맡기기와 지휘의 구현 명세에 넣고, 명세가 이 파일을 가리킨다. vstack이 정한 것: 마지막 검증(맡기기의 수용 기준 명령, 지휘의 승인 증거) 전에 한다, 레시피마다 어느 단계 앞인지, 범위는 이 작업이 새로 쓰거나 글자를 고친 주석과 억제이고 글자가 그대로인 채 옮겨진 것은 뺀다, Comment Sicko의 요청문에 커밋 금지와 건드리지 말 곳을 적는다, 범위를 넘는 수정은 묻지 않고 열어 둔다, 명세에 값이 없으면 제약 인코딩은 하지 않는다.

### `skills/no-comments/review-check.md`(vstack이 씀, 0.35.0)

검토자가 Comment Sicko 정의의 판정 규칙을 읽기 전용으로 쓰는 법이다. 분류는 `own`이다. pstack에는 없는 것이다. 두 절이 있다.

- **검토의 주석 점검**: 맡기기의 검토와 지휘의 `scope: review` 검토에 늘 넣는다. 구현자가 검토 전에 주석 정리를 돌린 뒤에 남은 것을 다른 계열이 다시 본다. 구현자의 도구가 서브에이전트를 띄우지 못해 직접 했을 때는 자기 주석을 스스로 판정한 것이라 이 점검이 뒤를 받친다. 변경이 더한 줄만 보고, 찾는 것은 셋(우회를 정당화하는 주석, 정확성·안전 억제, 강제되지 않는 제약 주장)이다. 그 밖의 주석은 다섯 개 이상일 때 수만 알린다(다섯은 vstack이 정한 값이고 검증된 값이 아니다). 제약 주장은 지적이 아니라 사람이 확인할 항목으로 적는다(원본 5단계의 승인이 사용자의 것이기 때문이다).
- **주석 정리의 검토**: 원본 2단계의 거절 목록을 검토자의 항목 아홉으로 옮겼다. 인코딩한 장치를 어겨 보아 실패하는지 보는 항목은 vstack이 더했다.

### `skills/benchmark-checklist/SKILL.md`(pstack 0.15.51, verbatim. 0.35.0까지 adapted)

**1.0.0에서 원문 그대로(`verbatim`)로 되돌렸다.** 고친 줄 넷은 vstack 구조가 요구한 것이 아니었다. Windows 명령, 숫자를 싣는 곳(완료 보고), 플레이북 언급을 읽는 법은 이 스킬을 경로로 읽는 성능 레시피의 "실행 조건"으로 옮겼다(`perf@8`). 첫머리의 "vstack copy" 줄과 description의 덧말은 지웠다. 아래는 0.35.0까지의 기록이다.

원본에는 딸린 파일이 없다. 성능 레시피(`skills/v-mode/recipes/perf.md`)와 그 검토 명세가 경로로 읽는다. 질문 1~7과 "Report"의 앞 세 항목은 그대로다(마지막 항목은 아래 34줄).

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 3 | description 끝에 "vstack recipes (perf) read this file by path" | 다른 adapted 사본과 같다 |
| 6 뒤 | "vstack copy of pstack …"과 "the manager"가 누구인지 한 줄 | 같다 |
| 17 | `uptime`·`nproc`에 Windows에서 쓸 명령을 괄호로 더함 | 사용자의 환경이 Windows다 |
| 34 | "Keep a PR body to one primary number"(0.15.36까지는 뒤에 "per the **Opening a PR** playbook"이 있었다) → 머리 숫자는 하나, 실행 기록과 범위와 한계 요인은 작업이 정한 곳(맡기기면 완료 보고) | vstack에 그 플레이북이 없고, 작업자는 PR을 쓰지 않는다 |
| 38~39 | Perf issue·Hillclimb 플레이북 언급 → vstack 성능 레시피 링크 하나 | Hillclimb는 가져오지 않았다 |

### `skills/v-mode/recipes/perf.md`(vstack이 씀, pstack 0.15.36 `poteto-mode/playbooks/perf-issue.md`에서, 7단계)

성능 개선 레시피다. 맡기기 갈래에서만 쓴다. 원문 `playbooks/perf-issue.md`(26줄)를 읽었다. 전체 검수(#20)의 확정대로 vstack의 `diagnosing-bugs` 사본(Phase 4 "Perf branch")과 `benchmark-checklist` 위에 성능 주문 목록을 얹었다.

| 원본 | vstack에서 |
| --- | --- |
| 고치는 일마다 측정을 붙이고 소스 읽기로 측정을 대신하지 않는다 | 가져옴. 머리말과 단계 2 |
| 기준 추적을 control skill로 잡고 benchmark-checklist로 검증한다 | 가져옴. 단계 1. 측정 명령은 맡기기 전에 정하고, 없으면 고정 규칙 7(검증 수단 먼저) |
| `how`로 가설을 세우고, 돌려 보기 전에 한계를 주장하지 않는다 | 일부 가져옴. 한계 요인은 프로파일로 찾는다(단계 2). `how`는 vstack에서 조사 레시피라 작업자가 부르지 않는다 |
| 성능 주문 일곱(하지 않는다 … 싸게 한다), 앞의 것이 목표를 채우면 멈춘다 | 가져옴. 단계 3 |
| 함수 경계를 넘으면 `architect` 먼저, 구현을 하위 에이전트에게 위임, 모델 지정, diff 검토 | 가져오지 않음. 구현은 맡기기의 구현자가 하고 검토는 Codex 검토자가 한다. 공용 인터페이스나 예정 쓰기 영역 밖에 닿으면 묻는다 |
| `sequence-verifiable-units`로 시도마다 검증 | 가져옴. 단계 4와 후보 원칙 |
| 산출물을 파싱해 비교하고, "판단 못 함"이나 엉뚱한 경로는 통과가 아니다 | 가져옴. 단계 5(결론 넷, 목표를 못 채우면 그대로 보고) |
| PR에 측정을 인용, Opening a PR | 가져오지 않음. 측정은 완료 보고에 싣고 반영은 관리자가 사용자에게 묻는다 |
| 지속 개선은 Hillclimb | 가져오지 않음. "쓰지 않을 때"에 여러 번에 걸친 지표 올리기를 적었다 |
| Reply: 기준, 수정 뒤 숫자, 차이, 산출물 경로 | 가져옴. "완료 보고"에 두 중앙값의 차이와 실행마다의 원시 출력(하네스가 파일을 남기면 그 경로)을 적게 했다 |
| (원문에 없음) 판정 절차 | vstack이 더함. 원문의 "흔들림보다 큰가"(benchmark-checklist 5)를 맡길 때 고정하는 판정식으로 만들었다(입력 7: 비교 기준 `C`, 횟수, 하네스 통계 또는 범위가 겹치지 않음, 다시 재기 한 번). 관리자와 검토자가 같은 판정을 다시 하고, 기준이 움직이면 다른 변경의 효과를 이 변경의 개선으로 치지 않게 하려는 것이다. 목표 미달은 `--outcome failed`와 사용자 선택(더 시도, 목표 바꾸기, 그만두기)으로 잇는다 |

분류는 `own`이다(원문 문장을 복사하지 않았다).

### `skills/blast-radius/SKILL.md`(pstack 0.15.51, 처음 0.15.36, 7단계)

원본에는 딸린 파일이 없다. 원본이 이름으로 가리키던 스킬 가운데 `arena`는 vstack에 없어서 그 문장을 같은 뜻의 문장으로 바꿨다. `how`, `why`, `unslop`은 1.0.0에서 원문 그대로 가져왔으므로 그 문장을 원문으로 되돌렸다.

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 3 | description에 `/vstack:blast-radius` 추가 | Claude Code의 플러그인 명령 접두사 |
| (새 파일) | `agents/openai.yaml`(`policy.allow_implicit_invocation: false`)을 더함. SKILL.md는 그대로 | Codex 관리자에서도 암시적 호출을 막게(0.31.0, [manager-tools.md](skills/v-mode/manager-tools.md) "도구에 묶인 기능") |
| 6 뒤 | "vstack copy of pstack …" 한 줄 | 다른 adapted 사본과 같다 |
| 11 | (1.0.0에서 원문으로 되돌림. 0.35.0까지는 두 스킬의 이름 없이 "코드가 무엇을 하는지, 왜 그런 모양인지와는 다른 질문이다") | `how`·`why`를 원문 그대로 가져왔다 |
| 33 | "Pull the PR and its commits."(0.15.36은 "Use `why` step 2 to pull the PR and commits.") → 그 명령(`git log`, `gh pr view`)을 직접 적고, vstack 작업이면 대상이 `git diff <B>...<H>`라고 적음 | 원본은 명령을 적지 않는다. 0.15.36이 가리키던 `why`는 vstack에 없다. 0.15.36의 36줄 "Same rules as `why`."는 vstack이 지웠던 것을 0.15.46 원본도 지웠다 |
| 37 | 끝에 "스크립트는 아래 'Where the proof lives'가 말한 곳에 두고 제품 트리에 두지 않는다" | 검토자는 제품 소스·테스트를 고치지 않는다(작업자 계약) |
| 38 | "run it as an `arena`. Ask more than one model …" → "한 번 읽은 것으로는 부족하다고 보고하고 가장 자신 없는 부분을 적는다. 다른 계열의 두 번째 읽기는 관리자가 정한다. 스스로 다른 에이전트를 띄우지 않는다" | `arena`는 vstack에 없고, 작업자는 다른 작업자를 띄우지 않는다 |
| 43 | "If you couldn't prove it, write unproven." 뒤에 "돌려 보니 사실이 거짓이면(일부 조건에서만 거짓이어도) disproven이라고 쓰고 조건을 적고, 깨지는 것을 Risks에 적는다" | 평가에서 검토자가 "증명됨/증명 못 함" 둘뿐이라 반증된 경우의 표기를 스스로 만들었다 |
| 48 | `Write it through unslop` → `Write it through [unslop](../unslop/SKILL.md)`(0.35.0까지는 "Write it plainly"). 뒤에 "(in a report that is not in English, apply only the rules that carry over)"를 더함 | `unslop`을 원문 그대로 가져왔다. 작업자가 경로로 읽게 링크로 적는다(실행 경로 표기). `unslop`의 규칙은 영어 글 기준인데, 그 말이 관리자가 읽는 `pstack-skills.md`에만 있어 검토자가 읽는 이 문장 옆에도 둔다 |
| 48 뒤 | "Where the proof lives" 절 추가: vstack 작업이면 스크립트는 명세의 scratch, 명령과 출력은 증거 폴더 `process/`, 결과는 검토 보고서의 지적(증명 못 한 사실은 지적이나 사람이 확인할 항목). 5단계(실행 중인 앱)는 명세가 준 verify 스킬이나 준비 절차로만 띄우고, 실창이 뜨면 명세의 잠금 명령 안에서만. 작업 밖에서는 스크립트를 요청한 쪽이 정한 폴더(없으면 OS 임시 폴더)에 두고 앱 실행은 그 프로젝트의 안내를 따름 | 증거 계약과 역할별 권한에 맞춤 |
| 50 | Reply의 "either proven or marked unproven" → "proven, disproven, or unproven"으로, unproven은 증명도 반증도 못 한 경우라고 적음 | 43줄에 더한 disproven과 맞춤 |

### `skills/no-prose/SKILL.md`(pstack 0.15.51, 9단계, vstack 1.2.0)

원본은 46줄이고 딸린 파일이 없다. 원본이 가리키는 것은 원칙 `encode-lessons-in-structure`와 `poteto-mode`의 Eval 플레이북(`../poteto-mode/playbooks/eval.md`)이다. 플레이북은 함께 가져왔다(아래 `references/eval.md`). 4단계의 내용(목록과 분류, 장치 먼저, 가린 소거 평가, 기준대로 지우기)과 기준(가드레일을 추측으로 지우지 않는다, 사전 등록, 조건 A·B·C와 반복 셋, 대화 기록에서 실제로 연 파일과 누출, 가린 diff, 다른 벤더 판정, 순서 맞바꾸기, 기준에 못 미친 글을 남기지 않는다)은 그대로다. 다른 것은 vstack에 없는 것(대화가 직접 코드와 검사를 쓰는 것, 서브에이전트가 후보와 판정자가 되는 것, Cursor의 경로)뿐이다. 원문 그대로(`verbatim`)와 제목 아래 한 줄(`adapterLine`)로 두지 않은 까닭은 [docs/design.md](docs/design.md) 36절과 아래 "pstack 0.15.51 대조"에 있다.

| 원본의 역할 | vstack에서 |
| --- | --- |
| 대화가 1~4단계를 모두 한다 | 1단계는 관리자(바로). 2단계는 문서에서 지우기만 하면 관리자(바로), 장치를 만들거나 제품·검증이 읽는 파일을 고치거나 판단이 서지 않으면 맡기기의 "산문 정리"(구현자, 다른 계열 검토자). 3단계는 관리자가 설계·판정하고 후보는 Orca 작업자, 판정자는 저장소 밖 중립 폴더의 독립 헤드리스 세션(`ablation.md`). 4단계의 지우기는 2단계와 같은 나눔, 되풀이된 실패는 `correct` 레시피 맡기기([ADR 0010](docs/adr/0010-manager-writes-no-product-code.md)) |
| 후보 실행("fresh isolated replicates") | 조건 브랜치에서 새 worktree로 띄운 새 Orca 작업자 |
| 다른 벤더의 판정 모델 | 후보와 다른 계열의 독립 헤드리스 세션(읽기 전용, 저장소 밖 중립 폴더가 작업 폴더. Orca 작업자나 관리자의 서브에이전트가 아님) |

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 3 | description의 "Use for /no-prose."에 `/vstack:no-prose`와 "In vstack the manager routes each step through v-mode."를 더함 | 플러그인 명령 접두사. 단계를 나누는 쪽이 관리자다 |
| 6 뒤 | "vstack copy of pstack …" 머리말: 관리자는 제품 코드·검사·검증 수단을 쓰지 않으므로 단계마다 누가 하는지(위 역할 표), `correct` 레시피와 주석 정리 스킬과의 경계 | 다른 adapted 사본(`no-comments`)과 같은 자리. ADR 0010 |
| 11 | "Scope defaults to the repository root, or to the directories and files the caller names." → 사용자가 정한 범위, 없으면 저장소 뿌리. 맡긴 실행은 명세의 범위만, 명세에 없으면 손대기 전에 관리자에게 묻는다 | 맡기기의 범위는 명세가 정한다(`no-comments` 15줄과 같다) |
| 15 | `.cursor/rules/**`, `.cursor/skills/**` → 지침 파일(`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, 깊이와 관계없이), 도구마다의 규칙·스킬·에이전트·명령 폴더(예: `.claude/`, `.agents/`, `.cursor/rules/**`, `.cursor/skills/**`), vstack 프로젝트 설정(`docs/agents/orchestration.md`, `common-findings.md`). 파일마다 매 턴 실리는지 필요할 때만 읽히는지 적는다. 사람이 읽는 문서는 사용자가 정하지 않으면 범위 밖 | 세 관리자 도구와 Orca 작업자가 읽는 곳. vstack이 읽는 설정도 에이전트가 읽는 산문이다. 4항(뿌리 파일을 줄이고 판단은 필요할 때 읽히는 곳에)에 그 구분이 필요하다. 원문의 "agent-facing"을 좁힌 것이 아니라 풀어 쓴 것이다 |
| 19 | `**principle-encode-lessons-in-structure** skill` → 그 원칙의 링크 | 실행 경로 표기(`FORMAT.md`) |
| 22 | 새 검사를 검사 명령에 연결한다, 실패 증명은 커밋한 뒤 OS 임시 폴더의 새 폴더에 `git archive`로 풀고 위반을 넣어 검사 명령을 돌려 고칠 곳을 말하며 실패하는지 본다, 끝나면 폴더를 지운다를 더함 | 작업 폴더를 덮지 않는다. `correct` 레시피 단계 7과 같은 방식이라 검토자가 같은 증명을 다시 한다(`delegate-review-spec.md` 9) |
| 23 | vstack 프로젝트에서는 프로젝트 설정의 병합·승인·안전 규칙과 그것이 가리키는 파일이 여기에 든다를 더함 | 맡기기와 지휘의 운영 규칙이 그 설정에 있다. 원문의 가드레일 규칙을 vstack의 이름으로 짚었다 |
| 24 | 프로젝트 설정이 이름으로 읽는 절 제목은 남기고 그 안에서 줄인다를 더함 | 맡기기와 지휘가 절 이름으로 읽는다(`delegate.md` "프로젝트 설정") |
| 26 | 맡긴 구현자는 이것을 완료 보고에 싣고 멈추고, 3단계는 관리자의 것이라는 두 문장을 더함 | 작업자는 실험을 돌리지 않는다 |
| 30 | "Follow the `[Eval playbook](../poteto-mode/playbooks/eval.md)` of the **poteto-mode** skill" → `[Eval playbook](references/eval.md)`. vstack에서 각 단계를 돌리는 법으로 `ablation.md` 링크를 더함 | `poteto-mode`는 가져오지 않았다. 플레이북을 이 스킬 폴더로 가져왔다 |
| 37 뒤 | Condition 목록에 "In every condition, keep the unencoded operational, runtime, security, and policy guardrails that Step 2 kept, identical across A, B, and C, unless a verified enforcing mechanism already blocks the same violation."를 더함 | 후보는 실제 권한으로 실제 저장소에서 일한다. 가드레일을 뺀 조건은 그 규칙 없이 작업자를 띄우는 셈이다(`ablation.md` 1·2의 보호 주장) |
| 39 | "a separate judge model from another vendor" 뒤에 "(in vstack an independent headless session of another family than the candidates, run in a neutral folder outside the repo)" | 다른 계열 검토는 [ADR 0009](docs/adr/0009-cross-family-review-via-orca-codex.md)와 같은 뜻이다. 판정자가 worktree나 관리자 세션에서 돌면 저절로 실리는 지침과 조건 파일이 가리기를 깬다(`ablation.md` 7) |
| (새 파일) | `agents/openai.yaml`(`policy.allow_implicit_invocation: false`)을 더함 | Codex에서도 암시적 호출을 막게([ADR 0019](docs/adr/0019-one-plugin-three-tools.md)) |

### `skills/no-prose/references/eval.md`(pstack 0.15.51 `skills/poteto-mode/playbooks/eval.md`, 9단계, vstack 1.2.0)

`no-prose` 3단계가 가리키는 Eval 플레이북의 사본이다(25줄). 0.15.51에서 강화된 기준(변경 크기에 맞춘 규모, 사전 등록, 고치지 않은 대조군, 음성 대조 과제, 소거, 결정론적 검사 먼저, 순서를 맞바꾼 두 번 판정과 순서가 뒤집히면 비김, 장황함 편향, 시범 실행, `k >= 2`와 `pass^k`, 대화 기록으로 조작 준수와 오염 확인, 배정 전체 집계, 사람이 읽는 출력의 가린 쌍)과 가리기의 "Non-negotiables" 일곱 줄은 그대로다. `poteto-mode` 라우터와 다른 플레이북은 가져오지 않았다.

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 1 | `### Eval` → `# Eval`. 아래에 "vstack copy of pstack …" 머리말(실험자는 관리자, 실행은 `ablation.md`, 관리자는 코드를 쓰지 않는다, 후보는 격리된 worktree, 판정자는 저장소 밖 중립 폴더의 독립 헤드리스 세션이고 worktree나 관리자의 서브에이전트가 아니다) | 플레이북 절에서 독립 파일이 됐다. "You"가 누구인지. 판정자가 worktree나 관리자 세션에서 돌면 저절로 실리는 지침과 조건 파일이 가리기를 깬다 |
| 20 | "**Spawn N parallel candidates** on different models per the **arena** skill's Phase B. Each works in its own sanitized dir with the same prompt per `(task, model)` cell." → "**Start N candidates** as fresh Orca workers, each in its own new worktree, on the models each `(task, model)` cell names (`ablation.md` 4). Same prompt per `(task, model)` cell." "Pick each subagent's reasoning level for the job, per the Subagents section. An agent that only dispatches, polls, or packs results runs on `claude-opus-5-5-medium-fast`."를 지움 | `arena`와 모델 역할(Subagents 절)은 가져오지 않았다. vstack에서 코드를 쓰는 실행과 다른 계열은 Orca 작업자다(ADR 0009). 띄우고 모으는 것은 관리자가 한다 |
| 21 | "spawn one blinded judge from a vendor other than yours, per the **arena** skill's Phase C" → "start one blinded judge from a vendor other than the candidates', as an independent headless session in a neutral empty folder outside the repo, with a fresh session for the swapped second pass (`ablation.md` 7)" | `arena`. worktree에서는 저절로 실리는 지침과 조건 파일이 판정자에게 조건을 알려 주고, 같은 세션에 이어 보낸 두 번째 판정은 첫 점수를 본다. vstack의 실험자(관리자)는 후보와 같은 계열일 수 있다. 판정 편향은 후보와 같은 계열일 때 생기므로 후보 기준으로 적고, `ablation.md`가 가능하면 관리자와도 다른 계열을 고르게 한다 |
| 22 | "Read each candidate's local transcript under the active workspace's `agent-transcripts/` directory (the system prompt names this path). Do not glob across `~/.cursor/projects/*/`." → "Read each candidate's own session transcript, found by that run's worktree path or session ID (`ablation.md` 6). If neither leads to exactly one file, report the audit as not done. Do not glob across every project's transcripts." | Cursor의 기록 경로. 세 도구의 위치는 `ablation.md`에 있다. Codex의 기록은 날짜 폴더에 섞여 있어 세션 ID 없이 찾으려면 다른 세션을 열게 된다. 다른 프로젝트의 대화를 읽지 않는다는 작업 공간 경계는 그대로다 |

### `skills/no-prose/ablation.md`(vstack이 씀, 9단계, vstack 1.2.0)

`no-prose` 3·4단계와 Eval 플레이북의 기준을 vstack에서 돌리는 법이다(후보는 Orca 작업자, 판정자는 저장소 밖 헤드리스 세션). 분류는 `own`이다. 기준을 다시 쓰지 않고 실행 수단만 적는다: 역할(관리자가 설계·판정, 후보는 Orca 작업자, 판정자는 저장소 밖 헤드리스 세션, 맡기기도 지휘도 아니고 계약 밖), 비용 승인(작업자 수와 한도), 사전 등록 파일과 사용자의 승인(2단계가 남긴 가드레일은 보호 주장으로 적어 A·B·C 모든 조건에 같게 남기고 평가 결과로 지우지 않는다. 검증한 강제 장치가 있는 주장만 조건에서 뺄 수 있다. 섞인 파일은 주장마다 처분), 부모 없는 커밋으로 만든 조건 브랜치(`git log`로 다른 조건과 답을 보지 않게), 과제와 요청문(이력에 답이 없는 일, 프로브 테스트는 관리자가 쓰지 않고 맡겨 만들고 후보에게 숨긴다), `worker-start`로 후보 띄우기(후속 지시 금지, 같은 답, 동시 셋), 임시 인덱스로 작업 트리와 새 파일까지 담는 스냅샷(`GIT_INDEX_FILE`은 그 `git` 명령에만 건다)과 탈락 규칙(추적 변경도 사전 등록한 필수 산출물도 없을 때만 탈락, 탈락은 배정 전체 집계에 실패로 듦), 가린 diff, 도구별 대화 기록 위치(Claude Code는 worktree 경로, Codex는 먼저 얻은 세션 ID로 그 파일만 열고 날짜 폴더를 훑지 않음. Antigravity는 확인 전에 쓰지 않음), 판정자(OS 임시 폴더의 중립 폴더를 작업 폴더로 삼는 헤드리스 명령만, 순서를 바꾼 두 번째 판정은 새 세션, `judge.md`와 판정 결과는 모든 판정이 끝난 뒤 기록 폴더로 복사), 직접 읽기, 보고와 처분, 정리. vstack이 더한 것은 Orca 작업자 안내문을 바꿀 수 없다는 한계를 보고에 적는 것, 시작에 실패한 실행도 새 꼬리표로 남겨 배정 전체 집계에 넣는 것이다.

### agent-orchestra 옮기기(3-1단계, 0.20.0 `c62be33`)

`skills/orchestrate-issues`, `skills/check-limits`, `skills/configure`를 옮겼다. 원본은 `plugins/marketplaces/agent-orchestra` 클론(깨끗한 체크아웃)이다. 여기서부터 vstack이 소유한다.

| 파일 | 바꾼 것 | 이유 |
| --- | --- | --- |
| `orchestrate-issues/SKILL.md`, `check-limits/SKILL.md` | frontmatter에 `disable-model-invocation: true`, description 앞에 "vstack 사본", 머리말 한 줄 | 기존 agent-orchestra가 설치된 동안 이름이 겹친다. 사용자가 `/vstack:...`로 실행한다 |
| 모든 md | `/agent-orchestra:configure` → `/vstack:configure` | 플러그인 이름 |
| `orchestrate-issues/SKILL.md`, `limits.md`, `codex-fast.md`, `setup.md` | "`check-limits` 스킬로" → `[check-limits](../check-limits/SKILL.md)` 링크 | 스킬 이름 호출 대신 경로 |
| `orchestrate-issues/SKILL.md`, `check-limits/SKILL.md` | "스킬 폴더"를 `Base directory`만으로 정하지 않고, 경로로 읽는 경우 "이 SKILL.md가 있는 폴더" | v-mode·레시피가 파일을 경로로 읽어 따를 수 있다 |
| `configure/SKILL.md` | 인라인 경로 → `[setup.md](../orchestrate-issues/setup.md)` | 실행 경로 표기 |
| 작업 파일 경로 전부 | `.local/orchestration/<작업 이름>/`, `assign-log.md`, `*/review*.md`, `tracker-state.md` → `.local/vstack/...` | state-and-rollback.md "위치": 기존 관리자가 자동으로 읽지 않게. 설정 파일(`settings.md`)과 `common-findings.md`는 두 쪽이 함께 쓰므로 그대로 |
| `orchestrate-issues/SKILL.md` 1단계 | 기존 `.local/orchestration/*/state.md`에 끝나지 않은 작업이 있으면 이어받지 않고 알린다 | state-and-rollback.md "소유권" |
| `orchestrate-issues/SKILL.md`, `spec-check.md` | 결과 파일 `spec-check.md`를 `.local/vstack/<작업 이름>/spec-check.md` 전체 경로로 | 절차 문서 `spec-check.md`와 이름이 같아 구분이 안 됐다 |
| `orchestrate-issues/backends/orca.md` | 다시 씀. Orca 1.4.253 안내와 `--help` 기준: `check --wait` 대기·터미널 키 입력·`--terminal` 재사용 대신 턴 끝내기·`send`·`reply --id`, `worker-retain` → `worker-keep-open`, 명세는 `--spec-file`, 정지 확인(종료 코드 0 + `stop_unknown` 없음 + `worker-show`에서 settled, `processAction`만으로 판정하지 않음), 정리(시도별 터미널 상태표, 새 worktree 작업자는 기본으로 열린 채 남음, `released` 전에는 worktree 삭제 금지), `worktree create --branch`, `worktree rm --delete-branch`(지금은 기본으로 브랜치를 남김, squash·rebase 병합 브랜치는 `-D`로 강제 삭제하지 않고 보고), `.codex/` 제외는 `--git-path info/exclude` | 옛 방식은 지금 Orca 안내가 금지하거나 동작이 바뀌었다 |
| `orchestrate-issues/SKILL.md` 6단계 6 | 터미널 확인을 실행 환경 문서의 **정리** 완료로, 브랜치를 지울 수 없으면 남기고 알림 | Orca 정리 의미가 바뀌었다 |
| `orchestrate-issues/setup.md` | AGENTS.md 한 줄의 "agent-orchestra plugin" → "shared by the vstack and agent-orchestra plugins" | 설정을 두 플러그인이 함께 쓴다 |

`backends/herdr.md`, 나머지 문서, `scripts/*.py`는 그대로 옮겼다. herdr는 vstack 첫 버전에서 검증하지 않았고, 2026-11-14(0.20.1)에 `backends/herdr.md`를 지웠다(사용자가 herdr를 쓰지 않는다).

### agent-orchestra 은퇴(2026-11-14, vstack 0.20.0, #22)

agent-orchestra 플러그인을 지우고 원래 저장소를 아카이브하기로 하면서 옮긴 파일을 다시 고쳤다. 위 표의 일부를 되돌린다.

| 파일 | 바꾼 것 | 이유 |
| --- | --- | --- |
| `orchestrate-issues/SKILL.md`, `check-limits/SKILL.md` | description 앞의 "vstack 사본"과 "옮겨 온 사본" 머리말을 뺐다. `orchestrate-issues`의 머리말은 계약 문장만 남겼다 | 이름이 겹치는 플러그인이 없다 |
| `check-limits/SKILL.md` | `disable-model-invocation: true`를 뺐다 | 읽기 전용 측정이라 모델이 불러도 된다. "한도 확인해 줘"처럼 이름으로 부르던 습관을 받는다. 지휘(`orchestrate-issues`)와 설정(`configure`)은 그대로 사용자가 실행한다 |
| `orchestrate-issues/setup.md` | AGENTS.md 한 줄을 "of the vstack plugin"으로 | 설정을 쓰는 플러그인이 vstack 하나다 |
| `orchestrate-issues/SKILL.md` 1단계 | "기존 agent-orchestra의" → "agent-orchestra 때의 작업 파일" | 옛 작업을 이어받지 않는 규칙은 남긴다 |
| `orchestrate-issues/vstack.md`, `ui-polish.md`, `backends/orca.md` | agent-orchestra로 돌아가라는 안내를 뺐다. 출처 문장은 "(아카이브됨)"을 붙여 기록으로 남겼다 | 돌아갈 곳이 없다. 레시피가 없는 일은 맡기기로 하거나 레시피를 먼저 만든다 |

`upstream.json`: `user_commands`에서 `agent-orchestra:configure`를 뺐다(실행 경로에서 그 명령을 안내하는 곳이 없다). agent-orchestra 출처에 `status: archived`와 날짜를 적었다. `check-links`의 closure 검사에서 `moved` 항목을 뺐다.

옛 경로 이름(`.local/orchestration/`, `~/.agent-orchestra/`, `check-limits/scripts/claude_limit.py`의 캐시 폴더 이름)은 그대로 둔다(ADR 0007).

### vstack 계약 연결(3-2단계)

| 파일 | 바꾼 것 |
| --- | --- |
| `orchestrate-issues/vstack.md`(새 파일) | 단계별 계약 적용을 한곳에 모음: 레시피 없는 작업, 배정 전(입력 검사·시도·역할 자격·보관 준비·명세), 완료 보고 보관, 보고 없이 멈춤, 검토 보고 처리(실패·막힘·무효 증거), 교차 검토 배정, 대상이 바뀌면 재검증, 병합 관문, 사람이 병합, 그만둘 때, UI 다듬기 제외, worktree 지우기 전 정산, PR 본문 |
| `orchestrate-issues/SKILL.md` | 단계마다 vstack.md를 가리키는 연결, 실행 환경 표에 **정지**, `state.md`에 `병합 대기`와 계약 형식, 4단계 `관리자` 검토 제외, 6단계 병합 명령에 관문과 `--match-head-commit`, worktree 지우기 전 확인 넷(정산 추가), "그만둬"·UI 다듬기 경로 |
| `orchestrate-issues/task-template.md` | "vstack 계약" 절(역할·작업 종류·시도 ID·대상·계약·레시피·후보 원칙·맡은 수용 기준·seam·준비·증거 폴더·권한), 증거는 커밋하지 않고 증거 폴더에, 완료 보고 항목 |
| `orchestrate-issues/review-template.md` | "vstack 계약" 절(scope review, 대상 확인, 검토 범위, scratch, 권한), "파일 수정 금지·흔적 금지·화면은 사람 몫" → 역할별 권한과 실창 잠금·막힘, 수용 기준 판정표, 재검토를 새 대상의 `review` 시도로, "재실행 전용(rerun-only)" 양식 |
| `orchestrate-issues/tiers.md` | 검토 목록의 `관리자` 건너뜀, "구현자"를 변경 작성자로 읽고 역할 자격 확인, 관리자 확인은 검토 결론이 아님 |
| `orchestrate-issues/fixes.md` | 수정 명세에 계약 절과 필수 수용 기준 전부, 수정 뒤 항상 rev `review` 시도(사소 수정 포함), 완료 기준 |
| `orchestrate-issues/opencode.md` | rebase 검증에 재검증(range-diff가 같아도). 0.24.0에서 파일을 지웠다(ADR 0012). rebase 절차는 `vstack.md` "rebase", 2차 의견은 `tiers.md` "2차 의견"으로 옮겼다 |
| `orchestrate-issues/pr-template.md` | "검증"에 수용 기준별 판정과 증거 위치 |
| `orchestrate-issues/ui-polish.md` | 첫 버전에서 하지 않는다는 머리말 |

계약 쪽: 시도 ID의 가운데 8자를 dispatch ID에서 관리자가 띄우기 전에 정하는 세션 키로 바꿈(dispatch ID는 띄운 뒤에야 생겨 명세의 증거 폴더에 넣을 수 없었다). evidence.md·archive.md·state-and-rollback.md.

### `skills/v-mode/subagents.md`(pstack 0.15.36 `skills/poteto-mode/SKILL.md`의 "Subagents" 절에서 일부, 7단계)

vstack이 새로 쓴 파일이고, 아래 문장의 뜻을 pstack에서 가져왔다. 원문은 고정 커밋의 `https://raw.githubusercontent.com/cursor/plugins/6b0300214a09fd6029cfb7077043125758cd1fd2/pstack/skills/poteto-mode/SKILL.md`에서 2026-11-13에 받아 읽었다.

| 원본 줄 | 원본의 문장 | vstack에서 |
| --- | --- | --- |
| 100 | 서브에이전트의 일은 부른 쪽이 책임진다. diff를 직접 보고 자기 요약을 쓴다 | 가져옴. 읽기 전용 조사에 맞춰 "해당 파일과 줄을 직접 다시 읽는다"로 바꿈 |
| 96 | 내용을 붙여넣지 않고 파일 경로를 준다 | 가져옴 |
| 19 | 요청문마다 사용자의 목표를 다시 적는다 | 가져옴("Subagents" 절 밖의 줄이다) |
| 102 | 새 일은 새 서브에이전트에게 범위를 모아서 준다. 옮기기 비싼 상태가 있을 때만 이어 쓴다 | 앞 문장만 가져옴. 이어 쓰기 예외는 가져오지 않음(읽기 전용 조사에는 그런 상태가 없다) |
| 94 | 정해진 스킬(`how`, `why` 등)이 자기 서브에이전트 종류를 정하면 그것을 따른다 | 넓혀서 가져옴: 사용자가 실행한 스킬이 서브에이전트를 정하면 그 스킬을 따른다. 맡긴 작업자가 이것으로 제한을 풀지는 않는다 |
| 94 | 종류 `poteto-agent` | 가져오지 않음. vstack의 조사 에이전트 `vstack:explorer`를 쓴다(아래 `agents/explorer.md`) |
| 96, 98 | 역할별 모델과 `/setup-pstack`, 일에 맞춘 모델 강도 조절, 다른 계열 모델 | 가져오지 않음. Claude Code의 서브에이전트는 Claude 모델만 쓴다. 모델은 `sonnet` 하나이고, 다른 계열은 맡기기의 Codex 검토자로 얻는다 |
| 94 | 서브에이전트가 코드를 쓴다(code-writing delegates) | 가져오지 않음. 같은 worktree를 나눠 쓰므로 읽기 전용 조사만 맡긴다 |
| 96 | 백그라운드로 띄운다 | 가져오지 않음. Claude Code의 기본 동작이다 |

vstack이 더한 것: 누구에게 적용하는가(바로와 맡기기 갈래의 Claude. 2026-11-14 전에는 "한 세션 갈래"라고 불렀다. 계약 작업자와 Codex 검토자는 아님), 쓰는 때와 쓰지 않는 때, 맡기지 않는 일, 한 번에 셋까지, Orca 작업자를 띄우지 않는다.

분류: `upstream.json`에서는 레시피와 같은 `own`이다. 원문의 문장을 복사하지 않고 뜻만 가져와 한국어로 새로 썼기 때문이다(`extracted`는 원문의 일부를 떼어 파일로 만드는 방식이다). 계획(`docs/delegate-claude-plan.md`)은 `extracted`라고 적었는데 실행하면서 이렇게 바꿨다. 그래서 이 파일은 closure 검사와 import 갱신의 대상이 아니다. pstack 버전을 올릴 때는 `poteto-mode/SKILL.md`의 "Subagents" 절과 19줄이 바뀌었는지 손으로 비교한다. 위 표의 줄 번호는 0.15.36 기준이다. 0.15.46에서는 100 → 98, 96 → 88, 19 → 19, 102 → 100, 94 → 86, 96·98 → 88~96이다.

### vstack 자체 레시피의 변경(`own`, 7단계)

레시피는 vstack이 쓴 것(`own`)이라 출처와 대조하지 않는다. 버전을 올린 변경만 적는다.

- `bug-fix@13`, `perf@10`, `ui-polish@11`(2026-12-23, 1.3.2): 문구만 고쳤다. `bug-fix@13`은 "쓰지 않을 때"의 "조사 레시피(첫 버전 미포함)"를 `investigation` 레시피로 바꿨고, `perf@10`과 `ui-polish@11`은 되풀이된 "맡기기의"를, `ui-polish@11`은 "지금처럼"도 뺐다. 절차는 그대로다.
- `correct@9`(2026-12-12, 1.3.0): 머리말에서 직접 호출과 다른 계열 검토자를 안내한다.
- `correct@8`(2026-12-05, 1.2.0): "쓰지 않을 때"에 산문 정리 스킬(`no-prose`)과의 경계를 더했다. 문서에서 시작하는 일은 그 스킬이고, 그 평가에서 되풀이된 실패는 이 레시피의 근거가 된다. 절차는 그대로다.
- `bug-fix@12`, `feature@8`, `refactoring@9`, `investigation@9`, `correct@7`, `perf@9`, `ui-polish@10`(2026-12-04, 1.1.0): 관리자 소유·인계 기록을 추가한 계약 `vstack-contract@9`로 머리말을 갱신했다.
- `bug-fix@11`, `feature@7`, `refactoring@8`, `investigation@7`, `correct@6`, `perf@7`, `ui-polish@9`(2026-12-01, 0.35.0): 머리말의 `contract`를 `vstack-contract@8`로 올렸다. 절차는 그대로다. `correct@6`은 "쓰지 않을 때"에 한 번 나온 우회 주석과의 경계를, "입력" 1에 주석 정리의 완료 보고를 더했다.
- `bug-fix@7`, `feature@3`, `refactoring@4`, `investigation@3`, `correct@2`, `perf@3`, `ui-polish@5`(2026-11-14, #22): 머리말의 `contract`를 `vstack-contract@4`로 올렸다. `ui-polish@5`는 출처 문장에 "agent-orchestra(아카이브됨)"도 적었다. 절차는 그대로다.
- `perf@2`(2026-11-14, #21, 처음 싣는 버전): 반영 전 초안 `perf@1`(시범에서 그 사본을 씀)에서 Codex 검토로 바꿨다. 비교 기준을 현재 확인 기준 `C`로, 판정 절차(횟수, 개선 판정식, 다시 재기)를 맡길 때 고정하게, 목표 미달과 판단 못 함은 누가 쟀든 사용자 선택으로 잇게 했다.
- `bug-fix@6`(2026-11-14, #21): "쓰지 않을 때"의 "성능 레시피(첫 버전 미포함)"를 `perf` 레시피로 바꿨다.
- `investigation@2`(2026-11-14, #21): "쓰지 않을 때"의 "성능은 레시피가 없다"를 `perf` 레시피로 바꿨다.
- `bug-fix@5`(2026-11-14): "쓰지 않을 때"의 "원인과 수정 위치가 이미 정해진 한 줄 수정: v-mode가 바로 처리한다"를 지웠다. 동작이 바뀌는 수정은 한 줄이어도 맡긴다(ADR 0010).
- `ui-polish@4`(2026-11-14, 전체 검수): 문구만 고쳤다(가져온 곳의 수, "새 다듬기" 6에서 7의 끝 이름을 가리키는 말).
- `ui-polish@3`(2026-11-14): 한 세션에서 이 대화가 직접 하던 레시피를 맡기기 갈래에서 작업자에게 맡기게 바꿨다. 묻는 것과 알리는 것, 항목 확정("새 다듬기" 0), 기준 인계, 사진 폴더(기록 폴더의 `shots/`). 바탕이 된 pstack `visual-parity`·`hillclimb`의 규칙(기준을 고치지 않음, 허용 오차 없음, 하나 바꾸고 전·후를 봄)은 그대로다.

### `skills/v-mode/recipes/investigation.md`(vstack이 씀, pstack 0.15.36 `poteto-mode/playbooks/investigation.md`·`how`·`why`에서, 7단계)

**1.0.0(`investigation@8`)에서 지금의 pstack에 맞춰 줄였다.** pstack은 0.15.46에서 `how`를 서브에이전트 하나가 탐색과 설명을 한 번에 하는 스킬로, `why`를 "기록에서 답한다"는 한 문단으로 줄였다. vstack은 두 스킬을 원문 그대로 가져왔고(8단계), 레시피는 pstack `playbooks/investigation.md`의 순서(코드를 따라간다 → 왜는 `why`로 → 정해진 절의 답 → `unslop`)를 따른다. 코드는 관리자가 직접 따라가고(넓으면 `subagents.md`의 조사 에이전트), `why`와 `unslop`만 경로로 읽는다. `how`는 pstack에서처럼 사용자가 실행하는 별도 명령이라 레시피가 부르지 않는다. 레시피에 남긴 vstack의 것은 "바로 갈래에서 관리자가 따른다", 쓰지 않을 때(`bug-fix`, `research` 안내, `perf`), 고정 규칙 2의 표시, 후보 원칙이다. 이 표의 "가져옴" 가운데 크기 나누기와 각도별 조사 에이전트, 코드 기준점 명령, 근거 범주 일곱, 신뢰 단계 다섯과 말투, 왜 질문의 답 절(질문 … 신뢰 요약), Preserve / Change / Avoid / Risk는 레시피에서 뺐다. pstack이 스스로 지운 것들이다. 아래는 `investigation@7`까지의 기록이다.

조사 레시피다. 바로 갈래에서 관리자가 따른다(읽기 전용, ADR 0010). 고정 커밋의 원문 `playbooks/investigation.md`(14줄), `how/SKILL.md`(36줄)와 `references/explainer-prompt.md`·`explorer-prompt.md`, `why/SKILL.md`(98줄)와 `references/epistemics.md`·`synthesizer-prompt.md`·`source-playbook.md`를 읽었다.

| 원본 | vstack에서 |
| --- | --- |
| 플레이북: 조사는 읽기 전용이고 근거가 붙은 설명이나 추천을 낸다. PR과 코드 변경이 없다. 변경으로 이어지면 사용자에게 돌려 갈래를 다시 고른다 | 가져옴. "바로 갈래에서 관리자가 따른다"와 단계 6 |
| 플레이북: 처리량 확인 줄(`throughput checkpoint`), `unslop` 스킬 적용 | 가져오지 않음. vstack에 없는 절차와 스킬이다. 답 쓰기는 v-mode "답 쓰기"를 따른다 |
| 플레이북: "확실해?"에는 근거와 자기 판단, 전제가 틀리면 반박 | 가져옴. 단계 5와 후보 원칙 `attack-the-premise` |
| `how`: 단순·복잡 나누기(애매하면 단순), 복잡하면 2~4 각도로 나눠 탐색자를 동시에 띄움 | 가져옴. 탐색자는 `vstack:explorer`(한 번에 셋까지, `subagents.md`). 받은 답은 관리자가 원본을 다시 읽어 확인한다 |
| `how`: 설명자(explainer) 에이전트가 쓰고 부르는 쪽은 거의 고치지 않고 내놓음, 역할마다 모델 지정 | 가져오지 않음. 설명은 관리자가 직접 쓴다. 조사 에이전트는 쓰기와 판단을 하지 않는다(`agents/explorer.md`) |
| `how`: 답의 절(개요, 핵심 개념, 동작, 위치, 함정), 맞지 않는 절은 뺌 | 가져옴. "답의 형식" |
| `why`: 대상이 모호하면 맥락으로 추측하고 해석을 밝힌 뒤 진행 | 가져옴. "입력" |
| `why`: 코드 기준점(`git blame -L`, `git log --follow`, PR 번호, `gh pr view`)을 먼저 만든다 | 가져옴. 단계 3.1. `-p`와 `--json` 필드 목록은 뺐다 |
| `why`: MCP를 찾아 근거 범주 일곱에 대응시키고, 범주마다 조사 에이전트를 하나씩 띄우고, 종합 에이전트가 씀 | 가져오지 않음. `vstack:explorer`는 셸과 MCP가 없다. 범주 목록만 가져와 관리자가 차례로 본다. 소스 이력과 이슈 저장소는 늘 보고, 나머지는 도구가 있을 때만 보고 없으면 "찾지 못함"으로 적는다(원본의 "건너뛰면 이유를 적는다") |
| `why`: 방어 코드면 사건 기록(`incident-postmortem`)을 더 찾는다 | 가져옴. 단계 3.2. 범주별 플레이북 파일(`sources/*.md`)은 가져오지 않았다 |
| `why` `epistemics.md`: 신뢰 단계 다섯(Direct, Supported, Inferred, Speculative, Unknown)과 말투, 코드를 의도의 근거로 쓰지 않음, 깔끔한 이유를 덧씌우지 않음, 근거 없음을 없음의 근거로 쓰지 않음, 사용자 가설을 후보로 봄, 끝내기 전 점검 | 가져옴. 단계 4. v-mode 고정 규칙 2의 (측정)/(추론)/(추측)과 대응시켰다. 원본은 이유를 찾는 조사의 틀이라 이유와 의도에 대한 주장에만 붙이고, 직접 읽은 동작 사실에는 고정 규칙 2만 쓴다 |
| `why` `epistemics.md`·`synthesizer-prompt.md`: 근거끼리 어긋나면 둘 다 인용해 보이고 한쪽을 고르지 않는다 | 가져옴. 단계 4와 "답의 형식" |
| `why`: 답의 절(질문 … 신뢰 요약), 찾아본 곳은 범주마다 한 줄 | 가져옴. "답의 형식" |
| `why`: 변경의 전 단계면 Preserve / Change / Avoid / Risk | 가져옴. 단계 6. 원본은 `why`에만 있지만 `how`로 끝난 조사에도 쓴다 |
| `why`: 최근 커밋 편향 | 가져옴. 단계 3.3 |
| `disable-model-invocation`, Cursor의 `readonly`·`generalPurpose`·`mcps/` | 가져오지 않음. Cursor 설정이다 |

분류는 `own`이다(원문 문장을 복사하지 않고 뜻만 한국어로 새로 썼다). 그래서 closure 검사와 import 갱신의 대상이 아니다. pstack 버전을 올릴 때는 위 원본 파일들이 바뀌었는지 손으로 비교한다.

### `skills/correct/SKILL.md`(vstack이 씀, 10단계, vstack 1.3.0)

pstack 원문은 호출한 대화가 제품과 검사를 직접 고친다. vstack의 [/vstack:correct](skills/correct/SKILL.md)는 관리자가 [레시피](skills/v-mode/recipes/correct.md)의 입력을 모아 맡기도록 안내한다. 분류는 `own`이다. 산문 정리 스킬의 머리말도 반복 실패를 이 경로로 보낸다.

### `skills/v-mode/recipes/correct.md`(vstack이 씀, pstack 0.15.36 `skills/correct/SKILL.md`에서, 7단계)

반복 실수 막기 레시피다. 맡기기 갈래에서만 쓴다(지휘에는 연결하지 않았다). 고정 커밋의 원문 `correct/SKILL.md`(32줄, 참조 파일 없음)를 읽었다.

| 원본 | vstack에서 |
| --- | --- |
| 에이전트는 연 파일만 보고, 가까운 예를 베끼고, 컴파일되는 가장 짧은 길을 간다고 가정한다 | 가져옴. 머리말 |
| 실수 유형 찾기: 최근 커밋, 되돌림, 검토 지적, 에이전트 지침 파일, 우회 주석을 읽고 묶는다. 두 번 나와야 유형이다 | 가져옴. 읽기 전용이라 관리자가 맡기기 전에 한다("입력" 1). vstack의 검토 보고서 위치와 `common-findings.md`, 대화에서 바로잡은 것을 더했다. 막을 유형은 사용자가 고른다 |
| 높은 층부터: 구조 → 타입(안 되면 고칠 곳을 말하는 lint·검사, 이미 흔하면 늘어날 때만 실패) → 동작 테스트(깨져도 통과하거나 내부에 묶인 테스트는 고치거나 지움) → 문서·규칙은 마지막에 판단만 | 가져옴. 단계 2. 구조 층은 예정 쓰기 영역 안에서만 하고, 여러 모듈의 소유를 옮기거나 공용 인터페이스를 바꾸면 묻고 멈춘다(맡기기는 한 단위의 일이다). 테스트를 지우는 것은 이 유형에 걸린 것만, 이유를 보고에 |
| 빈도 높은 유형부터 지금 고치고 유형마다 커밋 하나 | 가져옴. 한 맡기기에 셋까지 권한다(vstack이 정한 값) |
| 새 검사가 실제 과거 실수에서 실패함을 보인다 | 가져옴. 단계 7. 방법(유형을 커밋한 뒤 그 커밋을 OS 임시 폴더에 `git archive`로 풀고 재현점을 넣어 검사 명령을 돌림, 이력 검사는 범위로, 끝에 `H`로 한 번 더)은 vstack이 정했다. 관리자와 검토자가 같은 증명을 다시 한다(`delegate-review-spec.md` 6) |
| 로컬과 CI가 같은 명령을 돌린다 | 가져옴. 단계 3. CI 설정이 없으면 새로 만들지 않고 보고한다 |
| 예외는 그 줄에 이유, 만료일, 사람의 승인 | 가져옴. 단계 4. 승인은 관리자를 거쳐 사용자에게 묻는다 |
| 에이전트 지침 파일에 규칙과 막는 장치의 표를 둔다 | 일부 가져옴. 단계 5. 위치는 Git이 추적하는 파일이어야 하고, `common-findings.md`가 추적되면 그 파일, 아니면 사용자가 정한다("입력" 4). 원문과 달리 표를 두지 않는 선택을 허용했다: 회사 저장소처럼 지침 파일을 커밋하지 않는 곳이 있다. 그때 문서 층 유형은 쓰지 않고 보고만 한다 |
| 운영자가 바로잡을 때마다 그 실수를 고치고 규칙을 더한다. 이미 있던 규칙인데 막는 것이 없으면 반복이므로 같은 변경에서 높은 층으로 막는다. 일어날 수 없게 된 규칙은 지운다 | 일부 가져옴. 표를 고치는 규칙(단계 5)은 가져왔다. "바로잡힐 때마다" 이 일을 하는 것은 관리자가 스스로 시작하지 않는다. "언제"에 사용자가 같은 실수를 두 번 바로잡은 경우를 넣어 사용자가 이 레시피를 고르게 했다. 지휘에서는 기존 "반복 지적"이 이 일을 한다 |
| 답: 유형마다 근거, 고른 층, 더 높은 층이 안 된 이유 | 가져옴. "완료 보고" |
| `disable-model-invocation`, `/correct` 명령 | 1.3.0부터 vstack의 명시적 호출 진입점으로 연결한다 |

분류는 `own`이다(원문 문장을 복사하지 않고 뜻만 한국어로 새로 썼다). 지휘의 "반복 지적"(`skills/orchestrate-issues/SKILL.md`)에는 막는 층의 순서와 이 레시피를 가리키는 문장만 더했다. 지휘 절차는 바꾸지 않았다.

### `agents/explorer.md`(vstack이 새로 씀, 방식만 pstack 0.15.36 `agents/poteto-agent.md`에서, 7단계)

플러그인의 조사 에이전트 정의다. Claude Code에서 `vstack:explorer`로 부른다. 모델 기본값 `sonnet`, 도구는 `Read`·`Grep`·`Glob`만 준다(허용 목록이라 셸과 MCP 도구가 빠진다). 본문 규칙은 `skills/v-mode/subagents.md`의 "요청문"과 "답을 다루는 법"에서 에이전트 쪽 의무만 옮겼다. 부르는 쪽의 의무(원본을 직접 다시 읽기, 요청문에 목표와 볼 곳)는 `subagents.md`에 남겼다.

원문은 고정 커밋의 `pstack/agents/poteto-agent.md`(3줄 설명, 9줄 본문)를 읽었다.

| 원본 | vstack에서 |
| --- | --- |
| 설명에 쓸 때와 쓰지 않을 때를 적는다("Use for delegates, not as the runner") | 가져옴. 쓸 때(넓게 훑기, 독립 조사 여러 개, 긴 출력 요약)와 쓰지 않을 때(볼 곳을 앎, 몇 번이면 끝남, 코드 쓰기·검토·판단)를 설명에 적었다 |
| 새 일마다 새로 띄운다("Spawn a fresh ... for each new task") | 가져옴. 이어 쓰기 예외는 가져오지 않음(`subagents.md`와 같은 이유) |
| 코드를 쓰는 위임(code-writing and helper tasks) | 가져오지 않음. 읽기 전용 조사만 한다(ADR 0009) |
| 일하기 전에 `poteto-mode` `SKILL.md`를 끝까지 읽는다, 플러그인 폴더에서 그 파일을 찾는 절차 | 가져오지 않음. 조사 에이전트는 vstack의 절차를 따르지 않고, 지킬 규칙을 정의 본문에 둔다 |
| `is_background: true` | 가져오지 않음. Cursor의 필드다. Claude Code에서는 부르는 쪽이 정한다 |

mattpocock-skills 1.3.1에는 에이전트 정의가 없다(설치본에서 확인). 겹치지 않는다. 분류는 `own`이다(원문 문장을 복사하지 않았다).

### `skills/v-mode/principles.md`(pstack 0.15.51 `skills/poteto-mode/SKILL.md`의 "Principles" 절, 8단계, vstack 1.0.0)

원칙 24개를 언제 쓰는지 한 줄씩 적은 색인이다. 원문 31~72줄을 그대로 떼어 왔고(`extracted`), 앞에 한국어 머리말 한 문단만 붙였다. v-mode "후보 원칙"이 레시피 없는 일의 후보를 고를 때 이 색인을 본다. 그 전에는 v-mode의 표가 지휘·이어받기와 정렬 두 경우만 다뤘다. 작업자가 명세와 레시피가 준 원칙만 쓰는 규칙은 그대로다. `dropped`: `playbooks/prototype.md`(원문의 "Non-negotiables"가 가리킨다. 색인 절 밖이고 플레이북은 가져오지 않는다).

### `skills/v-mode/pstack-skills.md`(vstack이 씀, 8단계, vstack 1.0.0)

8단계 원문 스킬 열 개의 목록과, 원문을 vstack에서 읽는 법이다. 분류는 `own`이다. Cursor 이름 대응표는 pstack `docs/harness/claude-code.md`의 "Tools"·"Subagent fields"에서 이 열 개가 쓰는 줄만 뜻을 가져와 세 관리자 도구에 맞췄다.

| pstack `docs/harness/claude-code.md` | vstack에서 |
| --- | --- |
| 다른 pstack 스킬은 `<pstack>/skills/<name>/SKILL.md`를 읽고 따른다. 사용자에게는 `/pstack:<name>` | 가져옴. `<vstack>/skills/<이름>/SKILL.md`, `/vstack:<이름>` |
| `readonly: true` → `subagent_type: "Explore"`. 요청문에 "do not edit files", 끝나면 `git status` | 가져옴(Claude Code). Codex와 Antigravity 관리자는 띄우지 않고 직접 읽는다(`manager-tools.md` "조사 서브에이전트"와 같다) |
| `AskQuestion` → `AskUserQuestion` | `manager-tools.md` "사용자에게 묻기"로 |
| 할 일 목록 | 가져옴 |
| Models, setup-pstack, `poteto-agent`, Cursor-only features | 가져오지 않음. 모델 역할과 `poteto-mode`를 가져오지 않았다 |

pstack은 Claude Code에 설치하는 생성본(`harness/pstack/claude-code/`)에서 Cursor의 이름이나 다른 스킬의 이름을 쓰는 스킬의 제목 아래에 이 대응표를 읽으라는 한 줄을 넣는다(`scripts/generate-pstack-harness-trees.mjs`). vstack도 같은 네 스킬에 같은 자리로 넣는다(아래 "원문 스킬 넷의 제목 아래 한 줄").

vstack이 더한 것: 갈래(바로, 제품 코드를 쓰지 않음), 영어 글 기준 규칙을 한국어 글에 쓰는 법, `how`가 받은 설명의 핵심 주장을 관리자가 다시 읽어 확인하는 것, 안쪽 참조는 관리자가 따라가고 바깥 참조(`arena`)는 실행하지 않는 것. 1.0.0의 독립 리뷰 뒤에 더한 것: 답은 사용자의 언어로 쓴다, 작업자가 읽을 때의 절(사용자에게 묻지 않고 완료 보고에 적는다), `how`를 따르는 때를 사용자가 실행한 경우로 좁힌 것, pstack 플러그인이 함께 있어도 그쪽 스킬로 넘어가지 않는다.

### 원문 스킬 넷의 제목 아래 한 줄(8단계, vstack 1.0.0)

`skills/architect`, `skills/how`, `skills/teach`, `skills/technical-writing`의 SKILL.md는 원문에 한 줄을 더한 것이다. 분류는 `verbatim`이고 `upstream.json`의 항목에 `adapterLine: true`가 붙는다. 그 한 줄 말고는 원문과 같고, 안의 참조는 다른 원문처럼 출처 참조다.

| 원본 줄 | 바꾼 것 | 이유 |
| --- | --- | --- |
| 제목(`# …`) 바로 아래 | `In vstack, read [pstack-skills.md](../v-mode/pstack-skills.md) once per session before you follow this skill. It maps the Cursor names in pstack skills to the vstack manager tools.` 한 줄과 빈 줄을 더함 | 사용자가 v-mode 없이 `/vstack:how`처럼 바로 실행하면 `pstack-skills.md`가 읽히지 않는다. 그러면 `Task`·`generalPurpose`·`readonly`를 `Explore`로 바꿔 읽는 것과 `arena`를 실행하지 않는 것이 빠진다(PR #66의 Codex 자동 리뷰와 독립 리뷰가 짚음) |

- pstack의 생성본이 넣는 줄은 `In Claude Code, read [the Claude Code adapter](../../docs/harness/claude-code.md) once per session before you follow this skill. It maps the Cursor names in pstack skills to Claude Code.`다. 자리와 꼴을 그대로 따랐다. 0.15.50의 생성본에서 열 개 가운데 그 줄이 든 것이 이 넷이다(`pstack/skills`와 `harness/pstack/claude-code/skills`를 `diff -r`로 견줌). 나머지 여섯은 원문과 생성본이 같다.
- 손으로 넣지 않는다. `scripts/import.mjs`가 `upstream.json`의 `adapterLine` 문장을 넣고(`scripts/lib.mjs`의 `withAdapterLine`, pstack 스크립트와 같은 치환), `--check`는 원문에 그 줄을 넣은 것과 견준다. `scripts/collect-references.mjs`의 줄 번호도 그 줄이 들어간 사본 기준이다.
- `adapted`로 바꾸지 않은 까닭: `adapted`가 되면 `collect-references.mjs`가 그 넷을 출처 참조 목록에서 빼서 `architect`의 `arena`에 대신 따를 것이 사라지고, `check-links.mjs`가 원문의 이름 참조(`arena`, `/how`)를 실행 경로 표기로 고치라고 한다. 그러면 원문을 여러 줄 고쳐야 한다.
- pstack 버전을 올릴 때는 생성본에서 그 줄이 든 스킬이 바뀌었는지 보고 `adapterLine`을 맞춘다.

### pstack 0.15.46 대조(2026-11-22, vstack 0.25.0)

0.15.36(`6b03002`)에서 0.15.46(`7a58391`)까지 pstack에 커밋 다섯이 들어왔다(#1236, #1249, #1283, #1284, #1292). 큰 흐름은 셋이다. 스킬 본문을 줄였다(`how`·`why`·`architect`·`reflect`의 참조 파일을 지우고 한 파일로 합침). 기본 모델을 Opus 5.5 중심으로 바꾸고 강도를 `xhigh`까지로 묶었다. 띄우는 에이전트에게 운영자의 규칙을 넘기는 `poteto-mode/worker.md`를 새로 두었다. `upstream.json`의 항목마다 `git diff 6b03002 7a58391 -- pstack/<from>`으로 비교했다.

**verbatim(원칙 24개).** 14개가 바뀌어 `node scripts/import.mjs`로 원문을 덮었다: `attack-the-premise`, `boundary-discipline`, `build-the-lever`, `explain-the-number`, `fix-root-causes`, `foundational-thinking`, `make-operations-idempotent`, `minimize-reader-load`, `model-the-domain`, `prove-it-works`, `separate-before-serializing-shared-state`, `sequence-verifiable-units`, `test-behavior-not-implementation`, `type-system-discipline`. 모두 같은 뜻을 더 짧게 쓴 것이고, 다른 원칙과 스킬을 가리키던 문장이 대부분 빠졌다. 나머지 10개는 그대로다. 덮기 전에 vstack 사본 24개가 0.15.36 원문과 같음을 확인했다.

**출처 참조.** `collect-references.mjs`로 [reference-policy.md](skills/v-mode/contracts/reference-policy.md)를 다시 만들었다. 바깥 참조는 `show-me-your-work`(`prove-it-works`에서 빠짐)가 없어지고 `typescript-best-practices` 하나가 남았다. 안쪽 참조는 14개에서 `benchmark-checklist` 하나로 줄었다. 참조를 따르지 않는다는 규칙과 남은 참조의 대신 따를 것은 그대로라서 계약 숫자는 올리지 않았다(`vstack-contract@5`).

**adapted.** `blast-radius`와 `benchmark-checklist`만 바뀌었다. 둘 다 원본이 vstack에 없는 스킬(`why`)과 플레이북(Opening a PR)을 가리키던 문장을 스스로 지운 것이고, vstack은 이미 같은 곳을 고쳐 두었다. 그래서 사본의 본문은 그대로 두고 "고친 내용" 표의 원본 문장만 0.15.46에 맞췄다(`blast-radius` 33줄, 지운 36줄 행, `benchmark-checklist` 34줄). 줄 번호는 바뀌지 않았다. `create-verification-skill`, `maintain-verification-skill`, `ketchup`은 바뀌지 않았다. 다섯 사본의 첫머리 버전 표시를 0.15.46으로 고쳤다. `create-verification-skill`이 근거로 든 `docs/harness/claude-code.md`의 "Paths"도 그대로다.

**vstack이 쓴 파일(`own`)의 바탕.** 원문을 손으로 비교했다. 레시피와 서브에이전트 규칙은 고치지 않았다.

| 바탕 | 0.15.46에서 바뀐 것 | vstack에서 |
| --- | --- | --- |
| `poteto-mode/SKILL.md` "Subagents" 절(`subagents.md`) | 자기 서브에이전트 종류를 정하는 스킬이 `interrogate`, `swarm` 둘로 줄었다(`how`, `why`가 빠짐). 역할별 기본 모델이 Opus 5.5 `xhigh-fast`와 세 계열 패널로 바뀌고, 강도는 `xhigh`까지다. Fable 5.2는 예외로만 쓴다. "새 일은 새 서브에이전트"와 "부른 쪽이 책임진다"는 짧아졌을 뿐 뜻이 같다 | 그대로. vstack은 "사용자가 실행한 스킬이 정하면 그 스킬을 따른다"로 넓혀 가져왔고, 모델 역할과 `/setup-pstack`은 가져오지 않았다 |
| `poteto-mode/worker.md`(새 파일) | 에이전트를 띄울 때 요청문 첫 줄에 이 파일을 읽으라고 쓴다. 운영자의 규칙(요청문의 기준이 전부, 묻는 도구를 쓰지 않음, PR 형식)이 에이전트에게 전해지게 하려는 것이다 | 가져오지 않음. 맡기기는 명세(`delegate-spec.md`)가, 지휘는 작업자 계약이 작업자에게 규칙을 경로로 넘긴다. 서브에이전트는 `agents/explorer.md` 본문에 규칙이 있다 |
| `how/SKILL.md`, `why/SKILL.md`, `playbooks/investigation.md`(`investigation.md`) | `how`가 단순·복잡 나누기와 탐색자 여러 개를 버리고 서브에이전트 하나가 탐색과 설명을 한 번에 한다. `why`는 "기록에서 답하고, 저자가 쓴 것을 인용하고, 추론은 추론이라고 밝히고, 기록이 답하지 않는 것을 말한다"는 한 문단만 남았고 참조 파일(신뢰 단계, 근거 범주, 종합 요청문)을 모두 지웠다. 플레이북은 "`how`로 보낸다"를 "코드를 따라간다"로 바꿨다 | 그대로. 조사 레시피(`investigation@3`)는 0.15.36에서 뜻을 가져와 vstack이 소유한다. `how`처럼 나누기를 없앨지는 레시피를 바꾸는 일이라 따로 정한다. `why`의 남은 한 문단은 레시피 단계 3·4와 같은 뜻이다 |
| `playbooks/perf-issue.md`(`perf.md`) | "`how`로 가설을 세운다"를 "코드를 따라가 가설을 세운다"로 바꿨다. 기본 모델이 바뀌었다 | 그대로. vstack은 이미 `how` 없이 프로파일로 한계 요인을 찾는다 |
| `playbooks/bug-fix.md`·`feature.md`·`refactoring.md`·`hillclimb.md`(`bug-fix`·`feature`·`refactoring`·`ui-polish` 레시피) | `how` 대신 "따라간다", `architect`의 "병렬 설계 탐색"을 "모양을 정한다"로, 기본 모델 변경, Comments 절 언급 삭제 | 그대로. vstack 레시피는 이 스킬과 모델 역할을 쓰지 않는다 |
| `agents/poteto-agent.md`(`agents/explorer.md`) | `model: claude-opus-5-5-xhigh-fast` 줄을 더했다 | 그대로. `vstack:explorer`는 `sonnet`이다(읽기 전용 조사라 가장 강한 모델이 필요 없다) |
| `correct/SKILL.md`(`correct.md`), `playbooks/visual-parity.md`(`ui-polish`) | 바뀌지 않음 | 그대로 |

가져온 적 없는 스킬(`statechart`, `setup-pstack`, `technical-writing`, `unslop`, `reflect`, `architect` 등)의 변경은 보지 않았다.

**mattpocock-skills와의 겹침(원칙 14개).** 이번에 손댄 원칙을 아래 "mattpocock-skills와의 겹침" 표에 채웠다. 비교한 것은 이 환경에 설치된 mattpocock-skills 1.3.2다(vstack이 가져온 기준은 1.3.1).

### pstack 0.15.50 대조(2026-12-01, vstack 1.0.0)

사용자 결정(2026-12-01)으로 지금의 vstack 구조(v-mode, 세 갈래, 계약, 프로젝트 설정, 세 도구의 플러그인)는 그대로 두고, pstack과 같게 갈 수 있는 것은 같게 맞췄다([ADR 0022](docs/adr/0022-verbatim-pstack-user-skills.md)). 0.15.46(`7a58391`)과 0.15.50(`43fc4fd`)의 차이를 보고, pstack의 스킬·에이전트·플레이북 전부를 다시 나눴다.

**0.15.46 뒤로 바뀐 것.** 커밋 넷이 들어왔다(#1324, #1326, #1366, #1389). 새 스킬 `reframe`이 생겼고, `statechart`가 Lean 4 증명을 다루게 됐고, `poteto-help`와 README와 안내 문서(`docs/guide/02`, `06`)가 그 둘을 소개한다. vstack이 가져온 파일(원칙 24개, adapted 사본, `comment-sicko`)과 vstack이 쓴 파일의 바탕(`poteto-mode/SKILL.md`, 플레이북, `correct`, `how`, `why`, `agents/poteto-agent.md`)은 바뀌지 않았다(`git diff 7a58391 43fc4fd --stat -- pstack`). 원칙 24개가 0.15.50 원문과 같음을 `diff -r`로 확인했다.

**나눈 결과.** "원문 그대로"는 `verbatim`이나 `extracted`로 원문 문장을 그대로 둔 것, "고쳐 씀"은 vstack 구조 때문에 고친 사본(`adapted`)이나 뜻만 가져와 새로 쓴 파일(`own`), "가져오지 않음"은 싣지 않은 것이다.

| pstack | 판정 | 까닭 |
| --- | --- | --- |
| `principle-*`(24개) | 원문 그대로(2단계) | 바뀐 것이 없다 |
| `how`, `why` | 원문 그대로(8단계, 새로. `how`는 제목 아래 한 줄을 더함) | 읽기 전용이다. 조사 레시피가 `why`를 경로로 읽는다. `how`는 사용자가 실행할 때만 따르고, 읽기 전용 서브에이전트는 `pstack-skills.md`의 대응표로 읽는다 |
| `teach` | 원문 그대로(8단계, 새로. 제목 아래 한 줄을 더함) | `how`·`why`·`unslop`에만 기대고 셋 다 가져왔다 |
| `architect` | 원문 그대로(8단계, 새로. 제목 아래 한 줄을 더함) | 스케치에서 멈추므로 관리자가 제품 코드를 쓰지 않는다. `arena`를 가리키는 한 줄은 출처 참조로 두고 대신 따를 것을 작업자와 관리자로 나눠 적었다 |
| `in-your-own-words`, `sharpen`, `reframe` | 원문 그대로(8단계, 새로) | 다른 스킬에 기대지 않는 사용자 명령이다. `reframe`은 0.15.46 뒤에 생겼다 |
| `unslop`, `technical-writing` | 원문 그대로(8단계, 새로. `technical-writing`은 제목 아래 한 줄을 더함) | 2026-11-14 전체 검수는 "실행 경로가 쓰는 단계가 아니다"로 뺐다. 이번에 `blast-radius`·`teach`·조사 레시피가 `unslop`을 쓰게 되어 실행 경로에 들어왔다 |
| `typescript-best-practices` | 원문 그대로(8단계, 새로) | 전체 검수는 "언어별 규칙은 프로젝트의 몫"으로 뺐다. 원칙 `type-system-discipline`이 가리키는 스킬이라 가져오면 원칙의 바깥 출처 참조가 없어진다. 스스로 돌지 않고(`disable-model-invocation`) 사용자가 실행하거나 v-mode가 요청에서 고를 때만 관리자가 읽는다. 명세에는 싣지 않는다 |
| `benchmark-checklist` | 원문 그대로(되돌림) | 고친 줄 넷이 vstack 구조 때문이 아니었다. 성능 레시피로 옮겼다 |
| `poteto-mode/SKILL.md`의 "Principles" 절 | 원문 그대로(8단계, `principles.md`) | 원칙을 언제 쓰는지의 색인이다. 라우터 자체는 가져오지 않는다(아래) |
| `blast-radius` | 고쳐 씀 | 검토자가 따른다. 증명 스크립트와 출력의 자리(증거 계약), 다른 작업자를 띄우지 않음(`arena`), 반증된 사실의 표기가 남는다. `how`·`why`·`unslop` 문장은 원문으로 되돌렸다 |
| `ketchup` | 고쳐 씀 | vstack의 기록(맡기기, 지휘, Orca 받은 편지함)을 읽어야 따라잡기가 된다. `/bro`는 가져오지 않았고(아래), `/visualize`는 pstack 스킬이 아니다 |
| `create-verification-skill`, `maintain-verification-skill` | 고쳐 씀 | 작업자가 따른다. 작업자는 관리자에게 묻고, PR을 만들지 않고, 증거 폴더에 쓴다(작업자 계약) |
| `no-comments`, `agents/comment-sicko.md` | 고쳐 씀(0.35.0, ADR 0021) | 구현자가 따른다. 이번에 `architect`와 `why`를 가져왔으므로 스킬에서 그 둘을 가리키던 두 문장을 원문으로 되돌렸다. 에이전트 정의의 `why` 문장은 그대로다 |
| `correct` | 고쳐 씀(`correct` 레시피) | 원본은 대화가 직접 고친다. 관리자는 제품 코드를 쓰지 않으므로 맡기기 레시피로 둔다(ADR 0010) |
| 플레이북 `investigation` | 고쳐 씀(`investigation@8`) | 원문 순서에 맞춰 줄였다. 관리자가 코드를 직접 따라가고 `why`만 거친다. 바로 갈래, 고정 규칙 2, 넓게 훑을 때의 조사 에이전트만 vstack의 것이다 |
| 플레이북 `bug-fix`, `feature`, `refactoring`, `perf-issue`, `hillclimb`, `visual-parity` | 고쳐 씀(레시피) | 원본은 대화가 서브에이전트에게 구현을 맡기고 PR을 연다. vstack은 작업자와 다른 계열 검토자, 계약, 증거를 쓴다 |
| `poteto-mode`의 "Subagents" 절, `agents/poteto-agent.md` | 고쳐 씀(`subagents.md`, `agents/explorer.md`) | 원본의 서브에이전트는 코드를 쓰고 역할마다 모델을 고른다. vstack은 읽기 전용 조사에만 쓴다(ADR 0009) |
| `poteto-mode`(라우터, `worker.md`, 스크립트), `poteto-help`, `setup-pstack` | 가져오지 않음 | vstack의 라우터는 v-mode이고, 작업자에게 규칙을 넘기는 것은 명세와 작업자 계약이고, 모델과 배치는 프로젝트 설정(`configure`)이 정한다. 사용자가 유지하기로 한 구조다 |
| `arena`, `interrogate`, `swarm` | 가져오지 않음 | 여러 계열 모델의 서브에이전트가 코드를 쓰거나 판정한다. vstack에서 다른 계열은 Orca 작업자이고(ADR 0009), Claude Code의 서브에이전트는 Claude 모델만 쓴다. `swarm`은 Antigravity의 `/swarm`(ADR 0020)과 이름이 부딪친다 |
| `figure-it-out`, `show-me-your-work` | 가져오지 않음 | `arena`와 다른 계열 서브에이전트의 검토에 기댄다. 결정과 증거의 기록은 vstack의 기록과 증거 계약이 맡는다 |
| `bro` | 가져오지 않음 | mattpocock `wait-what`과 겹친다(아래 표) |
| `tdd` | 가져오지 않음 | mattpocock `tdd`의 사본을 레시피가 쓴다(ADR 0003) |
| 플레이북 `prototype` | 가져오지 않음 | mattpocock `prototype`과 겹친다(아래 표) |
| 플레이북 `multi-phase-plan`, `authoring-a-skill` | 가져오지 않음 | 정렬·명세·티켓은 mattpocock 스킬로 사용자가 직접 한다(ADR 0003). 스킬 쓰기는 Cursor의 `create-skill`에 기댄다 |
| 플레이북 `opening-a-pr`, `babysit`, `shipping`, `worktree-cleanup` | 가져오지 않음 | PR 양식, 병합 관문, 정리는 지휘와 맡기기의 절차가 맡는다 |
| 플레이북 `autonomous-run`, `autopilot-full`, `autopilot-stack`, `session-pickup`, `pause-safely`, `eval` | 가져오지 않음 | Cursor의 `/loop`와 대화 기록 경로, `arena`에 기댄다. 이어받기와 중단은 v-mode `in-progress.md`와 기록이 맡는다 |
| 플레이북 `runtime-forensics`, `trace-forensics` | 가져오지 않음(미룸) | 전체 검수의 판정 그대로다 |
| `recall`, `reflect`, `automate-me` | 가져오지 않음 | Cursor의 대화 기록 경로와 스킬 폴더, `create-skill`에 기대어 원문 그대로 쓸 수 없다. `reflect`는 mattpocock `retro`와 맞닿는다 |
| `statechart` | 가져오지 않음(미룸) | 파일이 498개이고 실행은 Windows Node로 돌되, TLA+ 검증에는 TLC·Java가, Lean 증명에는 Lean v4.34.1이 별도로 필요하다. vstack 구조와 닿지 않으므로 pstack 플러그인으로 그대로 쓸 수 있다 |
| `create-formal-verification-skill`, `maintain-formal-verification-skill` | 가져오지 않음(미룸) | 검증 스킬 한 쌍처럼 맡기기에 맞춰 고쳐 써야 하는데 쓸 프로젝트가 아직 없다 |
| `ketchup-video`, `make-bot-ui`, `automations/benny` | 가져오지 않음 | Cursor의 기능(영상 만들기, Automations)에 묶여 있다 |
| `docs/harness/claude-code.md` | 뜻만(`pstack-skills.md`의 대응표) | pstack 자신의 이름(`pstack:poteto-agent`, 모델 규칙)을 다룬다 |
| `harness/pstack/claude-code/`(Claude Code에 설치하는 생성본. `pstack` 폴더 밖, 저장소 뿌리에 있다) | 방식만(제목 아래 한 줄) | `pstack/skills`에서 스크립트가 만든 것이다. 가져오는 원본은 `pstack/skills`로 둔다. 같은 저장소를 세 도구에 싣기 때문이다(ADR 0019). 대응표를 읽으라는 한 줄을 넣는 방식만 따랐다(위 "원문 스킬 넷의 제목 아래 한 줄") |

**adapted 다섯의 남은 차이.** `diff --strip-trailing-cr <원본> <vstack 파일>`로 다시 봤다. `benchmark-checklist`는 0이 됐다. `blast-radius`는 두 문장을 되돌렸다. `ketchup`, `create-verification-skill`, `maintain-verification-skill`은 그대로다. 남은 줄은 모두 작업자 계약(관리자에게 묻는다, PR을 만들지 않는다, 증거와 scratch의 자리, 다른 작업자를 띄우지 않는다), 플러그인 명령 접두사, vstack 기록 읽기 가운데 하나다.

**출처 참조.** [reference-policy.md](skills/v-mode/contracts/reference-policy.md)를 다시 만들었다. 바깥 참조는 `typescript-best-practices`가 안으로 들어오고 `architect`의 `arena` 하나가 생겼다. 대신 따를 것은 작업자(완료 보고에 적는다)와 관리자(사용자에게 묻는다)로 나눠 적었다. `priority.md` "출처 참조"의 예도 `arena`로 바꿨다. 작업자가 참조를 따르지 않는다는 규칙은 그대로라서 계약 숫자는 올리지 않았다.

**돌려 보지 않았다.** 새로 가져온 스킬 열 개를 세 도구 어디에서도 실행해 보지 않았다. `how`가 Claude Code에서 `Explore` 서브에이전트로 도는 것, Codex와 Antigravity 관리자가 서브에이전트 없이 따르는 것, 줄인 조사 레시피의 답이 앞 버전과 견줘 어떤지를 재지 않았다.

### pstack 0.15.51 대조(2026-12-05, vstack 1.2.0)

0.15.50(`43fc4fd`)에서 0.15.51(`aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb`)까지 `cursor/plugins`에 커밋 26개가 들어왔고, pstack을 고친 것은 #1422 하나다(나머지는 `third_party/` 플러그인). 바뀐 pstack 파일은 여덟이다(`gh api repos/cursor/plugins/compare/43fc4fd…aa9d1df`): `skills/no-prose/SKILL.md`(새로), `skills/poteto-mode/playbooks/eval.md`, `skills/poteto-help/SKILL.md`, `skills/poteto-help/references/recipes.md`, `README.md`, `docs/guide/09-make-it-yours.md`, `plugin.json`, `.cursor-plugin/plugin.json`. Claude Code용 생성본(`harness/pstack/claude-code/`)의 같은 파일도 다시 만들어졌고, 생성본의 `no-prose`에는 대응표를 읽으라는 한 줄이 들어갔다.

**이미 가져온 것.** `upstream.json`의 pstack 항목 42개(원칙 24, adapted 일곱, 원문 그대로 열하나, 원칙 색인)의 원본은 하나도 바뀌지 않았다(바뀐 파일 목록에 없고, `poteto-mode/SKILL.md`도 그대로다). 원문 그대로인 파일 36개를 `node scripts/import.mjs --stage 9 --source pstack=<cursor/plugins aa9d1df> --skip-missing-sources --check`로 견줘 drift 0을 확인했다. adapted 사본의 본문은 그대로 두고 첫머리 버전 표시와 위 "고친 내용"의 제목만 0.15.51로 고쳤다.

**나눈 결과.**

| pstack | 판정 | 까닭 |
| --- | --- | --- |
| `skills/no-prose` | 고쳐 씀(9단계, 새로) | 아래 "verbatim으로 두지 않은 까닭" |
| `skills/poteto-mode/playbooks/eval.md` | 고쳐 씀(`skills/no-prose/references/eval.md`, 새로) | `no-prose` 3단계가 가리킨다. 0.15.50 대조에서는 Cursor의 `/loop`와 기록 경로, `arena`에 기대어 가져오지 않았다. 이번에 `no-prose`가 기대므로 그 세 곳만 Orca 작업자로 바꿔 가져왔다. 기준 문장은 그대로다 |
| `skills/poteto-help`(SKILL.md, `references/recipes.md`) | 가져오지 않음(그대로) | 라우터의 도움말이다. `/correct`와 `/no-prose`의 구분은 v-mode "그 밖의 요청"의 줄, `correct@8`, `no-prose` 머리말에 옮겼다. `/reframe` 예시는 vstack에서 이미 v-mode, `pstack-skills.md`, 개념 안내가 `reframe`을 안내하고 있어 더할 곳이 없었다 |
| `README.md`, `docs/guide/09-make-it-yours.md` | 뜻만 | vstack의 README와 사용 안내(`docs/guide/delegate.md`, `concepts.md`)에 산문 정리를 적었다 |

**verbatim으로 두지 않은 까닭.** ADR 0022의 길(원문 그대로에 제목 아래 한 줄)은 관리자가 바로 갈래에서 원문대로 따를 수 있는 스킬을 위한 것이다(읽기 전용이거나 글만 다루거나 스케치에서 멈춘다). `no-prose`는 셋에 걸린다. (1) 2단계가 검사·테스트를 만들고 그 실패를 증명한다. 관리자가 원문대로 따르면 제품 코드와 검증 수단을 쓰게 된다(ADR 0010). (2) 원문의 `../poteto-mode/playbooks/eval.md` 링크는 vstack에서 깨지고, 한 줄로는 고칠 수 없다. `verbatim`은 `check-links.mjs`가 보지 않으므로 깨진 링크가 실행 경로에 남는다. (3) Cursor 경로와 "다른 벤더 판정 모델"을 세 도구와 vstack의 실행 수단(후보는 Orca 작업자, 판정자는 저장소 밖 헤드리스 세션)으로 읽어야 한다. 그래서 `no-comments`와 같이 고쳐 쓴 사본으로 두고, 단계마다 누가 하는지를 머리말에 적었다. `adapted`라서 `check-links.mjs`가 링크와 스킬 이름을 실행 경로로 검사하고, `--source pstack`을 주면 원본이 가리키는 파일이 들어왔는지(closure)도 본다. 원본의 `../poteto-mode/…` 링크는 원본 스킬 폴더 밖이라 closure 검사가 보지 않으므로, 플레이북을 별도 항목으로 가져와 이 스킬 안을 가리키게 했다.

**vstack 스킬과의 겹침.**

| vstack | 판정 | 근거 |
| --- | --- | --- |
| `correct` 레시피 | 일부 겹침 | 둘 다 글 규칙을 구조·타입·lint·테스트로 옮기고 새 검사가 위반에서 실패함을 보인다(원칙 `encode-lessons-in-structure`). 다른 점: `correct`는 되풀이된 실수(이력, 검토 지적, 사용자가 바로잡은 것)에서 시작해 유형마다 가장 높은 층을 고르고, 실제 과거 실수로 증명하고, 규칙과 막는 장치를 짝지은 표를 남긴다. `no-prose`는 이미 있는 문서의 주장 전부를 위에서부터 분류해 지우고, 남은 글은 가린 소거 평가로 가린다. 평가에서 되풀이된 실패는 `correct`로 넘긴다(`no-prose` 4단계 4, `correct@8`). 긴장 하나가 남는다: `correct`의 규칙 표 줄은 막는 장치를 가리키는 색인인데, `no-prose` 2단계 1은 검사가 이미 강제하는 규칙을 되풀이하는 글을 지운다. pstack도 두 스킬 사이에서 이것을 정하지 않았다. vstack도 정하지 않았고, 1단계 목록에서 사용자가 본다 |
| 주석 정리(`no-comments`) | 겹치지 않음 | 대상이 다르다. 주석 정리는 제품 코드의 주석과 검사 억제를 Comment Sicko 서브에이전트로 지우고 우회 코드를 뿌리에서 고친다. `no-prose`는 에이전트가 읽는 마크다운을 다룬다. "글은 제 몫을 증명해야 남는다"와 "제약은 장치로 옮긴다"는 생각이 같다 |

**mattpocock-skills와의 겹침.** 아래 표의 `skills/no-prose` 줄에 적었다. 원문은 이 환경에 설치된 mattpocock-skills 1.3.2(`C:\Users\gusdn\.gemini\config\plugins\mattpocock-skills`, `fe3b143`)에서 읽었다.

**출처 참조.** 새 verbatim 항목이 없어 [reference-policy.md](skills/v-mode/contracts/reference-policy.md)는 바뀌지 않는다(`collect-references.mjs --check` 통과). 계약 숫자는 그대로다(`vstack-contract@9`).

**돌려 보지 않았다.** 산문 정리 맡기기와 소거 평가를 시범으로 돌려 보지 않았다.

### mattpocock-skills 1.3.2 대조(2026-12-07, vstack 1.2.1)

기준을 `49dd158`(2026-10-09)에서 `b2fb44151ea2afdfc7a15b5928eff495285e2dc4`(2026-12-07, `mattpocock/skills`의 HEAD)로 올렸다. 그 사이에 커밋 52개가 들어왔다. `49dd158`은 태그 `v1.3.1`과 `v1.3.2` 사이의 커밋이고, 그때 `plugin.json`의 버전이 1.3.1이어서 1.3.1로 적어 두었다. 새 기준은 태그 `v1.3.2`(`d1478fc`, 2026-10-29)보다 커밋 47개 뒤이고, `plugin.json`의 버전은 1.3.2다. 그 47개는 아직 버전이 붙지 않은 변경이다.

**이미 가져온 것.** 사본의 원본 세 경로(`skills/engineering/diagnosing-bugs`, `skills/engineering/tdd`, `skills/engineering/codebase-design/SKILL.md`)는 `49dd158` 뒤로 바뀌지 않았다(`git diff --stat 49dd158 b2fb441 -- <경로>`). `codebase-design`에서 바뀐 것은 가져오지 않는 `DESIGN-IT-TWICE.md` 한 줄이다. 원문 그대로인 `tests.md`, `mocking.md`, `scripts/hitl-loop.template.sh`는 새 기준과 같다(`diff --strip-trailing-cr`). 1.3.2의 `tdd` 변경(seam마다 잡는 것과 놓치는 것을 한 줄로)과 `diagnosing-bugs` 변경(억지로 만든 실패를 깨끗한 사본과 `diff`로 확인)은 `49dd158`보다 먼저 들어와서 사본에 이미 있다. 사본의 본문은 그대로 두고 첫머리 버전 표시와 위 "고친 내용"의 제목만 1.3.2로 고쳤다.

**`docs/agents/issue-tracker.md`.** 이 파일은 `setup-matt-pocock-skills`의 `issue-tracker-github.md` 틀에서 만든 것이고, 틀이 `49dd158` 뒤로 바뀌어 새 틀로 다시 썼다. 바뀐 것: Blocking을 Conventions로 옮기고 `gh`의 `--blocked-by`를 앞에 둠, 열린 blocker를 세는 명령, 닫을 때 댓글을 먼저 달고 닫기, 사용자 자신의 저장소에만 이슈를 올린다는 문단, PR을 읽을 때 본문도 읽기, 지도의 sub-issue를 읽는 frontier query. `git remote`에서 저장소를 알아낸다는 한 줄은 1.2.1에서 지운 대로 넣지 않았다. `triage-labels.md`와 `domain.md`의 틀은 바뀌지 않았다.

**겹침 표.** 아래 "mattpocock-skills와의 겹침" 표의 판정은 다시 하지 않았다. 표가 비교한 스킬 가운데 `49dd158` 뒤로 바뀐 것은 `code-review`, `prototype`, `research`, `wayfinder`, `retro`, `handoff`, `chief-of-staff`, `improve-codebase-architecture`, `domain-modeling`, `grilling`, `ask-matt`, `implement-spec`, `setup-ts-deep-modules`, `codebase-design`의 `DESIGN-IT-TWICE.md`다. 그 diff를 읽었고, 판정의 근거로 적은 역할을 바꾸는 것은 없었다(서브에이전트를 새 맥락으로 시작한다는 문장, `code-review`가 커밋하지 않은 변경도 봄, `implement-spec`이 디버깅까지 서브에이전트에 넘기고 검토 보고를 PR에 댓글로 남김, `handoff`가 쓴 날짜를 적음, `domain-modeling`이 결정이 바뀐 ADR을 다루는 법, `chief-of-staff`가 위임과 기억 중심으로 다시 쓰임). 새로 생긴 `software-factory`(`in-progress`)는 어느 가져온 것과도 견주지 않았다.

**돌려 보지 않았다.** 새 틀의 `gh` 명령(`--blocked-by`, sub-issue frontier query)을 이 저장소에서 돌려 보지 않았다.

## mattpocock-skills와의 겹침

pstack에서 가져온 것마다 "가져오는 방식"의 확인 결과를 적는다. 비교한 mattpocock-skills는 1.3.1(`49dd158`)이고, 행에 따로 적은 것은 그 행의 버전이다. 기준을 1.3.2(`b2fb441`)로 올릴 때는 판정을 다시 하지 않았다(위 "mattpocock-skills 1.3.2 대조").

| 가져온 것 | 비교한 mattpocock 스킬 | 판정 | 근거 |
| --- | --- | --- | --- |
| `skills/blast-radius` | `code-review` | 겹치지 않음 | `code-review`는 변경이 저장소의 코딩 규칙을 지켰는지와 명세대로 만들었는지를 하위 에이전트 둘이 읽어서 판정한다. 변경이 diff 밖에서 깨뜨리는 것을 찾거나 코드를 돌려 증명하는 단계가 없다. 이 확인은 가져온 뒤(2026-11-13)에 했다 |
| `skills/v-mode/recipes/ui-polish.md`(pstack `visual-parity`·`hillclimb`를 조합) | `prototype` | 겹치지 않음 | 스킬 38개의 원문에서 화면·스크린샷·다듬기를 다루는 것을 찾았고, 맞닿는 것은 `prototype`의 UI 갈래뿐이다. 그것은 버릴 시안 여러 개로 "어떤 모양이어야 하나"를 정하는 일이다. `ui-polish`는 이미 정해진 모양의 화면을 다듬고, 모양을 새로 정하는 일은 시작하지 않는다. 그 일이 `prototype`의 몫이다. 이 확인도 만든 뒤(2026-11-13)에 했다. `ui-polish@2`부터 v-mode가 그런 요청에 `prototype` 명령을 안내한다(`upstream.json`의 `user_commands`) |
| `skills/v-mode/recipes/investigation.md`(pstack 조사 플레이북·`how`·`why`) | `research`, `wayfinder`, `codebase-design`, `teach`, `diagnosing-bugs` | 일부 겹침 | `research`는 1차 자료(공식 문서, 소스 코드, 명세, 직접 API)에서 주장마다 출처를 따라가 백그라운드 에이전트가 Markdown 파일 하나로 남긴다. 대화에서 답하지 않는다. 소스 코드도 1차 자료라서 이 저장소의 코드를 출처를 달아 조사하는 일 자체는 겹친다. 다른 점은 셋이다: 조사 레시피는 대화에서 답하고 파일을 남기지 않는다, 어떻게 질문에 정해진 설명 절(개요 … 함정)이 있다, 왜 질문에 이력 조사(코드 기준점, 근거 범주, 신뢰 단계, 경쟁 가설)가 있다. 바깥 자료(라이브러리 문서, 명세)를 모아 남기는 일을 `research` 명령으로 안내하는 것은 vstack이 정한 나눔이다(원본 `research`에 그런 제한은 없다. `upstream.json`의 `user_commands`). `wayfinder`의 `research` 티켓은 작업 폴더 밖의 지식이 필요할 때 같은 스킬을 부른다. `codebase-design`은 모듈의 인터페이스와 seam을 설계하거나 고치는 어휘와 원칙이다. 조사 레시피의 "어디에 둘까"는 지금 구조를 읽어 대안을 비교해 추천하는 데서 멈추고, 새 인터페이스나 seam을 설계하는 일은 하지 않는다(그 일은 변경이라 갈래를 다시 고른다). `teach`는 여러 세션에 걸쳐 주제를 가르치는 작업 폴더를 만든다. 코드 설명과 겹치지 않는다. `diagnosing-bugs`는 결함의 원인을 찾는 진단이라 "쓰지 않을 때"로 보냈다. 코드가 왜 이렇게 됐는지를 이력에서 찾는 스킬과 신뢰 단계는 mattpocock에 없다(2026-11-14, 스킬 38개의 설명과 위 다섯의 원문을 읽음) |
| `skills/v-mode/recipes/correct.md`(pstack `correct`) | `retro`, `code-review`, `writing-for-agents`, `setup-ts-deep-modules` | 일부 겹침 | `retro`는 한 세션을 돌아보고 에이전트 환경의 개선 후보(길 찾기, 자동 검사, 코딩 규칙, 지침 파일, 도구 비용, 효과 없는 지시, 정보 접근)를 사용자에게 심각도순으로 보인다. 고치지 않는다. 기계적인 위반은 글 규칙보다 검사로 막고, 판단만 `CODING_STANDARDS.md`에 둔다는 생각이 `correct`와 같다. `correct`는 한 세션이 아니라 저장소의 이력에서 두 번 이상 나온 실수를 묶고, 높은 층부터 직접 막고, 과거 실수에서 검사가 실패함을 보인다. 그래서 "찾아서 제안"과 "막고 증명"으로 나뉜다. 사용자가 mattpocock-skills를 쓰면 `retro`로 후보를 찾고 이 레시피로 막을 수 있다. `code-review`는 변경이 코딩 규칙을 지켰는지 판정할 뿐 규칙을 장치로 바꾸지 않는다. `writing-for-agents`는 지침 문서를 쓰는 법이라 문서 층에서만 맞닿는다`setup-ts-deep-modules`(`in-progress` 폴더, 사용자 실행 전용)는 TypeScript 저장소에 dependency-cruiser로 패키지 경계 규칙을 설치하고, 저장소의 검사 명령에 연결하고, 일부러 넣은 잘못된 import에서 실패함을 보인 뒤 지침 파일에 포인터를 남긴다. 이 레시피의 구조·검사 층과 "실패를 보인다"가 겹친다. 다른 점: 그 스킬은 정해진 한 규칙(패키지 경계)을 정해진 도구로 설치하고 예제 위반으로 증명한다. 이 레시피는 저장소 이력에서 되풀이된 실수를 골라 그에 맞는 층을 정하고 실제 과거 실수로 증명한다. 막을 유형이 TypeScript 패키지 경계면 구현자가 그 스킬의 방식을 참고할 수 있지만 레시피가 부르지는 않는다(2026-11-14, 스킬 38개의 설명과 위 넷의 원문을 읽음) |
| `skills/ketchup` | `handoff`, `wait-what`, `chief-of-staff` | 겹치지 않음 | `handoff`는 다음 에이전트가 이어 받을 문서를 OS 임시 폴더에 쓴다. `wait-what`은 직전 메시지 하나를 맥락과 쉬운 말로 다시 쓴다(v-mode가 "다시 설명 요청"으로 안내한다). `chief-of-staff`는 하위 에이전트로 오래 가는 목표를 쫓는 운영 방식이다. 사용자의 마지막 메시지 뒤로 바뀐 것과 사용자만 정할 것(그 결정에 필요한 근거, 위험, 추천)을 한 답에 모으는 스킬은 mattpocock에 없다(2026-11-14, 위 셋의 원문을 읽음) |
| `skills/no-comments`(pstack `no-comments`와 에이전트 `comment-sicko`) | `code-review`, `retro`, `chief-of-staff`, `improve-codebase-architecture` | 겹치지 않음 | 코드 주석을 다루는 스킬이 mattpocock-skills에 없다(설치된 1.3.2의 SKILL.md 40개와 딸린 파일에서 "comment", "suppress", "eslint-disable", "ts-ignore", "workaround"를 찾았고, 코드 주석이나 검사 억제를 판정하는 대목은 나오지 않음). `code-review`는 새 맥락의 서브에이전트 둘이 변경을 저장소의 문서화된 규칙과 명세에 견준다. 기본 냄새 목록(Fowler 3장에서 고른 열둘)에 주석이 없고, 주석을 지우거나 그 코드를 고치지 않는다. 저장소가 주석 규칙을 문서로 두면 Standards 축이 그 위반을 알릴 뿐이다. `retro`는 한 세션을 돌아보고 자동 검사 같은 환경 개선 후보를 보인다. `chief-of-staff`(`in-progress`)의 "Causes, not workarounds"는 서브에이전트가 깨진 관례를 돌아갔을 때 그 관례를 고치자고 제안하는 운영 습관이라 생각은 맞닿지만, 주석을 실마리로 코드를 찾는 절차가 아니다. `improve-codebase-architecture`는 얕은 모듈을 찾는다. 가져오기 전에 확인했다(2026-12-01, 위 넷의 원문을 읽음) |
| `skills/v-mode/recipes/perf.md`, `skills/benchmark-checklist` | `diagnosing-bugs` | 일부 겹침 | mattpocock `diagnosing-bugs`는 성능 회귀도 다룬다("Perf branch": 기준 측정 뒤 이분 탐색, 측정 먼저). vstack은 그 사본을 레시피가 경로로 읽고, 그 위에 측정 검증(benchmark-checklist의 질문 일곱, 교차 반복, 결론 넷)과 성능 주문 목록을 얹었다. 측정이 믿을 만한지 따지는 스킬과 회귀가 아닌 느림을 줄이는 절차는 mattpocock에 없다(스킬 38개의 원문에서 "benchmark", "profil"을 찾았고 `diagnosing-bugs`만 나옴, 2026-11-14) |
| `skills/maintain-verification-skill` | `retro`, `setup-pre-commit`, `diagnosing-bugs` | 겹치지 않음 | 프로젝트의 검증 스킬과 기능 지도를 앱에 맞춰 관리하는 스킬은 mattpocock-skills에 없다(스킬 38개의 원문에서 "feature map", "verification skill", "verify-"를 찾았고 나오지 않음). `retro`는 자동 검사가 연결되지 않았거나 깨진 것을 개선 후보로 보일 뿐이다. `setup-pre-commit`은 Husky·lint-staged 훅을 설치한다. `diagnosing-bugs`의 되먹임 고리는 버그 하나를 위한 것이다(2026-11-14, 위 셋의 원문을 읽음) |
| `skills/v-mode/subagents.md`(pstack `poteto-mode`의 "Subagents" 절에서 일부) | `code-review`, `codebase-design`(DESIGN-IT-TWICE), `implement-spec`, `ask-matt`(PHASE-BOUNDARIES), `research` | 일부 겹침 | 서브에이전트를 어떻게 쓸지 정하는 같은 역할의 스킬은 없다. 스킬마다 자기 서브에이전트를 따로 정할 뿐이다(두 검토 서브에이전트, 설계안 서브에이전트, 구현 서브에이전트, 혼자 돌릴 수 있는 일의 위임, 조사 맡기기). 같은 생각은 둘 있다: `implement-spec`의 "내용을 복제하지 말고 가리킨다", `code-review` 설명서(`docs/engineering/code-review.md`)의 "서브에이전트의 출력은 가설이지 증거가 아니다". 그래도 따로 두는 이유는, 맡긴 작업자가 레시피를 따르는 동안 지킬 규칙이 어디에도 없기 때문이다. 사용자가 mattpocock 스킬을 실행하면 그 스킬이 정한 서브에이전트를 따른다 |
| 원칙 `test-behavior-not-implementation`, `sequence-verifiable-units`(0.15.46) | `tdd` | 일부 겹침 | `tdd`의 "좋은 테스트"(공개 인터페이스로 동작을 확인)와 반패턴 "Implementation-coupled"·"Tautological"이 앞 원칙의 두 가지 가상 편집과 같은 생각이다. `tdd`의 "한 번에 한 조각"은 뒤 원칙의 "작은 단위, green이 아니면 나아가지 않음"과 맞닿는다. 다른 점: `tdd`는 red → green 고리와 seam을 사용자와 정하는 절차이고, 원칙은 레시피가 후보 원칙으로 가리키는 짧은 기준이다. 뒤 원칙은 테스트에 한정되지 않는다(일괄 수정, 이전, 기준선 먼저). 같은 말을 하므로 둘이 어긋나지 않는다 |
| 원칙 `boundary-discipline`, `minimize-reader-load`(0.15.46) | `codebase-design` | 일부 겹침 | `codebase-design`의 "의존을 받고, 결과를 돌려준다"가 앞 원칙의 "순수 함수와 얇은 셸"과, deletion test가 뒤 원칙의 "전달만 하는 층을 접는다"와 같은 판단이다. 다른 점: `codebase-design`은 모듈 인터페이스의 깊이를 말하는 어휘이고, 앞 원칙은 검증을 어디에 두는지, 뒤 원칙은 상태의 범위까지 다룬다. `codebase-design`은 "boundary"라는 말을 피하라고 하지만, 이 원칙의 boundary는 seam이 아니라 시스템 바깥과 맞닿는 곳(CLI 인자, 설정, 외부 API)이다 |
| 원칙 `model-the-domain`(0.15.46) | `domain-modeling` | 겹치지 않음 | 이름은 닮았지만 `domain-modeling`은 대화 중에 `GLOSSARY.md`와 ADR로 용어와 결정을 다듬는 일이다. 원칙은 코드에서 조건문 대신 데이터 구조(상태 기계, 타입 모델, 표)를 고르는 일이다 |
| 원칙 `fix-root-causes`, `prove-it-works`(0.15.46) | `diagnosing-bugs` | 일부 겹침 | `diagnosing-bugs`의 되먹임 고리, 재현, 계측이 앞 원칙의 "재현 먼저, 실제 상태를 읽는다"와 겹친다. 다른 점: `diagnosing-bugs`는 버그 하나를 진단하는 절차이고, 원칙은 고칠 곳(증상이 아니라 처음 잘못한 곳, 같은 결함 전부)과 확인 기준(대리 지표는 확인이 아니다)이다. vstack의 `diagnosing-bugs` 사본과 함께 레시피가 쓴다 |
| 원칙 `attack-the-premise`, `build-the-lever`, `explain-the-number`, `foundational-thinking`, `make-operations-idempotent`, `separate-before-serializing-shared-state`, `type-system-discipline`(0.15.46) | 전체 스킬 설명 | 겹치지 않음 | 같은 역할의 스킬이 없다. `explain-the-number`가 가리키는 `benchmark-checklist`는 vstack 안에 있다. `setup-ts-deep-modules`는 패키지 경계 검사를 설치하는 일이라 `type-system-discipline`과 다르다 |
| `skills/architect`(1.0.0) | `codebase-design`(`DESIGN-IT-TWICE.md` 포함), `improve-codebase-architecture`, `prototype` | 일부 겹침 | 셋 다 코드 전에 모양의 대안을 견준다. `codebase-design`은 깊은 모듈의 어휘와 원칙이고, 그 `DESIGN-IT-TWICE`는 이미 고른 모듈의 인터페이스를 서브에이전트 셋 이상이 서로 다르게 설계해 견준다. `improve-codebase-architecture`는 있는 코드에서 깊게 만들 곳을 찾아 HTML 보고서로 보이고 `grilling`으로 좁힌다. `architect`는 새 변경을 쓰기 전에 닿는 시스템을 따라가 모양 둘을 스케치하고 고르는 한 문단이다(상태의 주인 하나, 일마다 한 가지 길, 호출하는 쪽이 알 것이 가장 적은 쪽). 가져오는 이유: pstack의 `no-comments`와 플레이북이 이 스킬을 가리키고, 서브에이전트 없이 한 번에 끝난다. 모듈을 깊게 만드는 일은 mattpocock 스킬의 몫이다(2026-12-01, 위 넷의 원문을 읽음. mattpocock-skills 1.3.2) |
| `skills/how`, `skills/why`, `skills/teach`(1.0.0) | `research`, `teach` | 일부 겹침(`how`·`why`), 겹치지 않음(`teach`) | `how`·`why`와 `research`의 겹침은 위 조사 레시피 줄과 같다. mattpocock `teach`는 이름만 같다. 지금 폴더를 배움터로 삼아 목표 문서, 수업 HTML, 배움 기록을 여러 세션에 걸쳐 쌓으며 어떤 주제든 가르친다. pstack `teach`는 이 저장소의 코드 한 덩이를 `how`와 `why`로 조사해 대화에서 한 설명으로 엮는다. 파일을 남기지 않는다. 플러그인 이름공간이 달라 명령은 부딪치지 않는다(`/vstack:teach`, `/mattpocock-skills:teach`) |
| `skills/in-your-own-words`, `skills/sharpen`, `skills/reframe`(1.0.0) | `grilling`(`grill-me`, `grill-with-docs`), `wait-what`, `domain-modeling` | 겹치지 않음 | `grilling`은 설계의 결정 나무를 사용자에게 한 판씩 물어 좁힌다. `in-your-own-words`는 묻지 않고 사용자의 목표를 되짚어 말할 뿐이고, `sharpen`은 물음 넷에 스스로 답해 요청문을 다시 쓴다. `wait-what`은 에이전트의 직전 답을 다시 쓰는 일이라 방향이 반대다. `domain-modeling`은 프로젝트 자신의 용어집과 ADR을 대화 중에 다듬는다. `reframe`은 바깥 분야의 전문 용어를 링크를 확인해 가르친다 |
| `skills/unslop`, `skills/technical-writing`(1.0.0) | `writing-for-agents`, `pr`, `wait-what` | 일부 겹침 | `writing-for-agents`는 에이전트가 읽는 문서(스킬, `AGENTS.md`)를 쓰는 법이다(맥락 포인터, 정보의 층, 완료 기준, 가지치기). 가지치기의 "뜻이 없는 문장을 지운다"가 `unslop`의 군말 지우기와 맞닿는다. `pr`은 PR 본문의 틀(요약 그림, 증거, 병합 위험)이고, `technical-writing`은 PR 설명에도 문장 규칙이 적용된다고만 한다. 틀과 문장이라 어긋나지 않는다. `wait-what`이 쓰라는 STE를 `technical-writing`이 규칙으로 풀어 적는다. 사람이 읽는 기술 문서의 종류와 문장 규칙, AI가 쓴 티가 나는 표현의 목록은 등록된 mattpocock 스킬에 없다(2026-11-14 전체 검수의 판정과 같고, 이번에 `writing-for-agents`와 `pr`의 원문을 다시 읽음) |
| `skills/typescript-best-practices`(1.0.0) | `setup-ts-deep-modules`(`in-progress`), `migrate-to-shoehorn`(`misc`) | 겹치지 않음 | 앞의 것은 dependency-cruiser로 패키지 경계 규칙을 설치하고, 뒤의 것은 테스트의 `as`를 shoehorn으로 옮긴다. 둘 다 등록되지 않은 스킬이다. TypeScript를 쓰는 규칙 표(구별된 합집합, 브랜드 타입, 좁히기 순서, 경계에서 파싱)는 mattpocock에 없다 |
| `skills/no-prose`, `skills/no-prose/references/eval.md`(1.2.0) | `writing-for-agents`(`SKILL-MECHANICS.md` 포함), `retro`, `perfect-docs`(`in-progress`), `code-review` | 일부 겹침 | `writing-for-agents`는 에이전트가 읽는 문서를 쓰는 법이다(맥락 포인터, 두 부하, 정보의 층, 완료 기준, 가지치기). 가지치기의 셋이 `no-prose`와 같은 생각이다: 환경(스크립트, 설정)을 되풀이하는 글은 캐시이니 찾기 비쌀 때만 둔다(`no-prose` 2단계 1의 "코드를 되풀이하는 주장"), 매 턴 실리는 글은 더 세게 줄인다(2단계 4의 뿌리 파일 줄이기), 아무것도 바꾸지 않는 문장은 "논쟁이 아니라 문서를 돌려 보고" 지운다(3단계의 소거 평가). 다른 점: `writing-for-agents`는 쓰는 사람이 참고하는 기준이고 절차가 없다. 주장을 장치로 옮기고 실패를 보이는 단계, 사전 등록·조건 A·B·C·반복·가린 판정·대화 기록 감사로 남길 글을 가리는 실험이 없다. 반대로 `no-prose`는 살아남은 글을 어떻게 쓸지(포인터 문구, 층, 이끄는 낱말)를 말하지 않는다. 그래서 둘은 이어 쓴다: `no-prose`로 줄이고 남은 글은 사용자가 `writing-for-agents`로 다듬을 수 있다. vstack은 그 스킬을 부르지 않는다(mattpocock 플러그인이 스스로 부르는 스킬이고, 실행 경로에 다른 플러그인의 스킬을 넣지 않는다). `retro`는 한 세션을 돌아보고 환경 개선 후보를 사용자에게 보인다. 그 가운데 "뿌리 `AGENTS.md`의 지시를 코딩 규칙이나 자동 검사로 옮긴다", "효과 없는 지시(no-op)", 기계적 위반은 규칙 대신 검사로가 `no-prose` 2단계와 겹친다. 다른 점: `retro`는 고치지 않고 후보만 보이고, 한 세션의 기록에서 시작한다. `no-prose`는 범위의 모든 문서를 주장 단위로 분류해 지우거나 옮기고 남은 글을 실험으로 가린다. `perfect-docs`는 사람이 읽는 라이브러리 문서 사이트(빠른 시작, Learn, 안내, 참조)의 목표 상태와 "사실마다 집 하나", 예시를 소스에 견주는 검사다. 사람이 읽는 문서라 `no-prose`가 범위 밖으로 둔 쪽이다("코드 예시를 검사로 지킨다"는 생각만 같다). `code-review`는 변경을 저장소의 규칙 문서에 견줄 뿐 규칙 문서를 줄이지 않는다. 가린 소거 평가로 지침 글을 지우는 스킬은 mattpocock에 없다(설치된 1.3.2의 SKILL.md에서 "ablation", "blind", "AGENTS.md", "CLAUDE.md"를 찾아 나온 여섯 가운데 `writing-for-agents`와 `retro`는 원문을 끝까지 읽었고, `ask-matt`, `setup-matt-pocock-skills`, `setup-ts-deep-modules`, `writing-shape`는 설명과 걸린 줄을 읽어 맞닿지 않음을 봤다. `perfect-docs`는 머리말과 "The sections"까지 읽었다. 2026-12-05) |
| pstack `bro`(가져오지 않음) | `wait-what` | 겹침 | 둘 다 사용자가 실행해 에이전트의 직전 답을 쉬운 말로 다시 쓰게 하는 한 문단이다. `wait-what`은 맥락, STE, 용어집을 더 요구한다. v-mode "답 쓰기"가 이미 `wait-what`을 안내한다. 그래서 `ketchup` 사본의 "Use a plain voice"는 그대로 둔다 |
| pstack 플레이북 `prototype`(가져오지 않음) | `prototype` | 겹침 | 둘 다 버릴 코드로 설계 질문에 답한다. 격리된 곳에 가장 가벼운 것으로 만들고, 대안을 전환기 하나 뒤에 두고, 다듬지 않고, 결정만 남긴다. mattpocock 것은 논리 갈래와 화면 갈래를 나눠 더 자세하다. v-mode는 `/mattpocock-skills:prototype`을 안내한다 |

이 규칙을 두기 전에 pstack에서 가져온 것 가운데 원칙 10개(0.15.46에서 바뀌지 않음), `create-verification-skill`, 레시피 `bug-fix`·`feature`·`refactoring`의 바탕이 된 플레이북은 이 표에 없다. 다시 손댈 때 확인해 채운다. 원칙 14개는 0.15.46으로 올리며 채웠다(2026-11-22, mattpocock-skills 1.3.2의 스킬 설명 전부와 `tdd`·`codebase-design`·`domain-modeling`의 원문을 읽음). 이와 따로, `tdd`와 `diagnosing-bugs`는 pstack이 아니라 mattpocock-skills에서 고쳐 가져온 사본이고 레시피가 그 사본을 쓴다.

앞으로 가져올 후보와 먼저 비교할 스킬: `statechart`, 형식 검증 스킬 한 쌍(`create-formal-verification-skill`, `maintain-formal-verification-skill`), 플레이북 `runtime-forensics`·`trace-forensics` ↔ `diagnosing-bugs`.

## 출처 참조

verbatim 원문 안에서 vstack에 없는 스킬을 가리키는 곳은 [`skills/v-mode/contracts/reference-policy.md`](skills/v-mode/contracts/reference-policy.md)에 있다. 이 파일은 스크립트가 만든다.

## 갱신 절차

0. pstack에서 새로 가져오는 것이면 "가져오는 방식"의 mattpocock-skills 겹침 확인을 먼저 하고 판정을 적는다.
1. 출처의 새 버전을 받는다(pstack은 `cursor/plugins` 저장소, 나머지는 플러그인 캐시나 원격 저장소). 처음 가져올 때와 verbatim 갱신은 `node scripts/import.mjs --stage <n> --source …`로 한다. verbatim은 덮어쓰고, adapted는 파일이 없을 때만 원본으로 깔아 둔다(있으면 손대지 않는다). `--check`는 verbatim이 원본과 다른지만 본다. 받은 출처만 다루려면 `--skip-missing-sources`를 붙인다(예: pstack만 받았을 때 `node scripts/import.mjs --stage 8 --source pstack=<cursor/plugins> --skip-missing-sources`). 주지 않은 출처의 항목은 건너뛰고 몇 개인지 알린다.
2. 받은 체크아웃이 깨끗한지(`git status --short`가 빈 출력) 확인한다.
3. `upstream.json`의 각 항목을 이전 커밋과 비교한다. 경로는 출처의 `path`와 항목의 `from`을 이은 것이다. 예: pstack은 `git diff <이전 커밋> <새 커밋> -- pstack/skills/principle-prove-it-works`.
4. `verbatim`은 원문을 그대로 덮는다. `adapted`·`extracted`는 바뀐 부분을 보고 "고친 내용"을 다시 적용한다.
5. `upstream.json`과 이 문서의 버전·커밋을 고친다.
6. 출처 참조를 다시 만들고 검사한다. `--source` 경로는 각 출처의 저장소 루트다(pstack은 `cursor/plugins` 체크아웃, mattpocock-skills는 플러그인 캐시의 버전 폴더).

   ```
   node scripts/collect-references.mjs --source pstack=<cursor/plugins>
   node scripts/check-links.mjs --stage <현재 단계> --source pstack=<cursor/plugins> --source mattpocock-skills=<mattpocock-skills>
   ```

   `check-links`는 `--source`를 받으면 `adapted`·`extracted` 항목의 원본이 가리키던 파일이 모두 들어왔는지(`NOT CARRIED`)도 본다.

7. vstack 버전(`.claude-plugin/plugin.json`)을 올린다.
