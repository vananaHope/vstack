# vstack 고치기

vstack 자체를 고치는 사람을 위한 문서다. vstack을 쓰는 방법은 [docs/guide/](docs/guide/)에 있다. 에이전트가 따르는 저장소 규칙은 [AGENTS.md](AGENTS.md)와 [docs/agents/](docs/agents/)에 있다.

## 관례

- 이슈와 스펙은 GitHub Issues에 둔다. 트리아지 라벨 다섯 개(`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`)를 이름 그대로 쓴다([issue-tracker.md](docs/agents/issue-tracker.md), [triage-labels.md](docs/agents/triage-labels.md)).
- 커밋과 PR 제목은 `feat|docs|chore: <한국어 문장>(<플러그인 버전>)` 형식으로 쓴다. PR은 squash 병합한다.
- 동작이 바뀌는 변경은 [plugin.json](.claude-plugin/plugin.json) 버전을 올리고(뿌리 `plugin.json`은 `node scripts/check-manifests.mjs --write`로 맞춘다) [design.md](docs/design.md)에 절과 변경 이력을 더한다. 계약을 바꾸면 계약 번호도 올린다([contracts/README.md](skills/v-mode/contracts/README.md)). 문서만 고친 변경은 버전을 올리지 않는다.
- 레시피나 계약을 바꾸는 일은 PR로 하고, 병합은 저장소 주인이 승인한다(design.md 7절).
- 되돌리기 어려운 결정은 [docs/adr/](docs/adr/)에 ADR로 남긴다. 기존 ADR과 어긋나면 그 사실을 밝힌다.
- 문서는 한국어 평서문으로 쓰고, 용어는 [GLOSSARY.md](GLOSSARY.md)의 말을 쓴다. _Avoid_로 표시된 동의어는 쓰지 않는다.
- 원문 그대로 가져온 파일(`skills/principle-*` 등)은 고치지 않는다. 고쳐 쓴 사본을 바꾸면 [UPSTREAM.md](UPSTREAM.md)의 "고친 내용"에 기록한다. pstack에서 무언가 가져오기 전에 mattpocock-skills와 겹치는지 먼저 판정한다.
- 실행 문서에 특정 관리자 도구의 기능(선택지 창, 서브에이전트, 플러그인 명령 표기)을 새로 쓰면 [manager-tools.md](skills/v-mode/manager-tools.md)에 세 도구의 방법을 함께 적는다([ADR 0018](docs/adr/0018-manager-tool-choice.md)).
- 사용 안내([docs/guide/](docs/guide/))는 실행 문서를 줄여 옮긴 것이다. 실행 문서의 동작을 바꾸면 그 동작을 설명하는 안내 문서도 같은 PR에서 고친다.

## 구성

```
.claude-plugin/          Claude Code 플러그인·마켓플레이스 정의(버전의 정본. Codex도 이 마켓플레이스를 읽는다)
plugin.json              Codex·Antigravity가 읽는 플러그인 매니페스트(check-manifests.mjs --write로 만든다)
.github/workflows/check-all.yml
                         PR과 main push마다 GitHub Actions(Windows)에서 check-all.mjs를 돌리는 워크플로
skills/v-mode/
  SKILL.md               라우터(고정 규칙, 갈래 고르기, 후보 원칙)
  contracts/             관리자와 작업자가 지키는 계약(vstack-contract@9)
  recipes/               레시피 형식과 레시피(bug-fix, feature, refactoring, ui-polish, investigation, correct, perf)
                         ui-polish는 맡기기 갈래에서만 쓴다. scripts/image_diff.py는 PNG 비교
  delegate*.md           한 단위의 일을 작업자에게 맡기는 절차(delegate.md), 조건부 절(delegate-special.md, delegate-concurrent.md, delegate-recovery.md), 명세 양식(구현, 검토)
  main-repo.md           메인 저장소와 관리자 작업 트리를 정하는 규칙
  subagents.md           바로·맡기기 갈래에서 서브에이전트를 쓰는 규칙
  pstack-skills.md       원문 스킬 열 개의 목록과 원문을 vstack에서 읽는 법(Cursor 이름, 갈래, 참조)
  principles.md          pstack의 원칙 색인(원문 그대로 떼어 옴). 레시피 없는 일의 후보 원칙을 고를 때 봄
  swarm.md               맡기기의 Antigravity 구현자가 /swarm으로 구현을 나누는 규칙
  manager-tools.md       관리자 도구(Claude Code, Codex CLI, Antigravity CLI)마다 다른 것. 다른 실행 문서는 도구 이름 대신 이 파일을 가리킨다
  agents/openai.yaml     Codex가 이 스킬을 스스로 부르지 않게 하는 설정(명시적 호출이 필요한 스킬에 같은 파일)
agents/explorer.md       읽기 전용 조사 에이전트 vstack:explorer(Sonnet, 읽기·검색 도구만)
agents/comment-sicko.md  주석을 찾아 지우는 에이전트 vstack:comment-sicko(pstack에서 고쳐 쓴 사본. 주석 정리 스킬이 띄움)
skills/principle-*/      pstack 원칙 24개(원문 그대로)
skills/diagnosing-bugs/, skills/tdd/, skills/create-verification-skill/
                         레시피가 경로로 읽는 스킬(고쳐 쓴 사본, UPSTREAM.md 참고)
skills/ketchup/          마지막 메시지 뒤로 바뀐 것과 사용자가 정할 것을 정리하는 스킬(pstack에서 고쳐 쓴 사본. v-mode가 경로로 읽음)
skills/benchmark-checklist/
                         성능 측정이 믿을 만한지 따지는 점검표(pstack 원문 그대로. perf 레시피가 경로로 읽음)
skills/architect/, skills/how/, skills/why/, skills/teach/, skills/in-your-own-words/, skills/sharpen/,
skills/reframe/, skills/unslop/, skills/technical-writing/, skills/typescript-best-practices/
                         원문 스킬 열 개(pstack의 사용자 명령 스킬, 원문 그대로. 넷은 제목 아래에 pstack-skills.md를 읽으라는 한 줄이 더 있음)
skills/maintain-verification-skill/
                         검증 스킬과 기능 지도가 앱과 맞는지 점검하는 스킬(pstack에서 고쳐 쓴 사본. 맡기기의 구현자가 경로로 읽음)
skills/blast-radius/     변경이 다른 곳에서 깨뜨릴 것을 찾아 실행으로 증명하는 스킬
                         (pstack에서 고쳐 쓴 사본. 검토 명세와 v-mode가 경로로 읽음)
skills/no-comments/      코드 주석을 정리하는 스킬(pstack에서 고쳐 쓴 사본. 맡기기와 지휘의 구현자가 경로로 읽음)
                         before-review.md는 구현자가 검토 전에 그 스킬을 돌리는 때와 범위(vstack이 씀. 구현 명세가 가리킴),
                         review-check.md는 검토자가 주석을 보는 법(vstack이 씀. 맡기기와 지휘의 검토 명세가 가리킴)
skills/correct/          반복 실수 막기 레시피의 맡기기 진입점
skills/no-prose/         에이전트가 읽는 산문을 줄이는 스킬(pstack에서 고쳐 쓴 사본. 목록은 관리자, 장치로 옮기기는 맡기기의 "산문 정리")
                         references/eval.md는 pstack Eval 플레이북의 사본(가리기·판정 기준),
                         ablation.md는 남은 산문의 소거 평가를 돌리는 법(후보는 Orca 작업자, 판정자는 저장소 밖 헤드리스 세션. vstack이 씀)
skills/orchestrate-issues/, skills/check-limits/, skills/configure/
                         지휘, 한도 확인, 프로젝트 설정 스킬(agent-orchestra에서 옮겨 와 vstack이 소유. v-mode가 경로로 읽음.
                         프로젝트 설정은 맡기기와 지휘가 함께 읽는다)
GLOSSARY.md              용어집
CONTRIBUTING.md          이 문서
docs/
  guide/                 사용 안내(사용자용. 규칙의 정본은 skills/의 실행 문서)
  design.md              설계와 변경 이력
  adr/                   되돌리기 어려운 결정 기록
  images/                README와 사용 안내의 그림(밝은·어두운 테마 SVG 두 벌. 고칠 원본은 images/src/의 HTML)
  contract-examples/     계약 판정 예시
upstream.json            가져오는 파일 목록(정본)
UPSTREAM.md              출처, 고친 내용, 갱신 절차
licenses/                출처별 라이선스 원문
scripts/
  import.mjs             upstream.json대로 가져오기(verbatim 덮어쓰기, adapted 처음 한 번, --skip-missing-sources로 준 출처만)
  collect-references.mjs 출처 참조 목록(reference-policy.md) 생성
  check-links.mjs        링크, 절 이름, 스킬 이름, upstream.json 덮임, 표 정합, import, UPSTREAM.md 절, 변경 이력 버전, 계약·레시피·핵심 절차 버전 누락 경고 검사
  version-bump.mjs       origin/main과의 공통 조상 기준 변경에서 계약·레시피·핵심 절차의 버전 누락을 경고로 판정(check-links.mjs가 불러 씀)
  version-bump.test.mjs  version-bump.mjs와 check-links.mjs 경고 동작의 Node 단위 테스트(node:test)
  check-all.mjs          check-manifests, check-links, Node·Python 단위 테스트를 차례로 돌리는 묶음 검사(--source는 check-links에 넘김)
  check-manifests.mjs    세 도구의 매니페스트 버전, 스킬 폴더 이름과 name: 일치, 스스로 부르기 허용 목록(check-limits)과 설정 짝, SKILL.md 크기(20,000바이트 이하. Antigravity는 24,000바이트까지만 읽는다), 링크된 실행 문서 크기 경고(40,000바이트 초과), 에이전트 tools 목록 형식 검사(--write로 뿌리 plugin.json을 다시 씀, --root 지원)
  check-manifests.test.mjs
                         check-manifests.mjs 가드와 링크된 실행 문서 크기 경고 동작의 Node 단위 테스트(node:test)
```

## 검사

```
node scripts/check-all.mjs [--source pstack=<cursor/plugins> --source mattpocock-skills=<mattpocock-skills>]   # collect-references를 뺀 아래 검사를 모두 돌림
node scripts/check-links.mjs --stage <현재 단계> [--source pstack=<cursor/plugins> --source mattpocock-skills=<mattpocock-skills>]
node scripts/collect-references.mjs --source pstack=<cursor/plugins> --check
node --test scripts/check-manifests.test.mjs                                     # 매니페스트 가드와 링크된 실행 문서 크기 경고 테스트
node --test scripts/version-bump.test.mjs                                        # 계약·레시피·핵심 절차 버전 누락 경고 테스트
python -I -m unittest discover -s skills/v-mode/recipes/scripts -p "test_*.py"   # 이미지 비교 스크립트의 테스트
python -I -m unittest discover -s skills/check-limits/scripts -p "test_*.py"     # 한도 측정 스크립트(Antigravity 보고 읽기, Claude 캐시)의 테스트
node scripts/check-manifests.mjs                                                 # 매니페스트 버전, 스킬 이름·스스로 부르기 허용 목록, SKILL.md 크기, 링크된 실행 문서 40,000B 경고
```

`main`으로 여는 PR과 `main` push에서는 GitHub Actions([check-all.yml](.github/workflows/check-all.yml))가 `node scripts/check-all.mjs`를 `--source` 없이 돌린다.

`check-links`가 잡는 것: 깨진 경로(`BROKEN`. `skills/`와 README, CONTRIBUTING, `AGENTS.md`, `docs/`), vstack 파일을 표준이 아닌 인라인 경로로 가리킴(`NONSTANDARD`), vstack에 없는 스킬 이름(`SKILL`. 사용자가 직접 실행하는 다른 플러그인 명령은 `upstream.json`의 `user_commands`에 적은 것만 허용), 특정 런타임의 스킬 도구 문장(`TOOL`), `upstream.json`에 없는 파일(`UNCOVERED`), 링크 뒤 따옴표로 쓴 절 이름이 그 파일에 없음(`SECTION`), 서로 맞아야 하는 표의 어긋남(`DRIFT`), 외부 의존성 import(`IMPORT`), `UPSTREAM.md`에 절이 없는 고쳐 쓴 사본(`UPSTREAM`), 변경 이력에 없는 지금 버전(`VERSION`), 기준 브랜치(`origin/main`)와 견줘 계약·레시피·핵심 절차를 바꾸고도 번호를 올리지 않았거나 번호를 읽지 못한 변경(`WARN`. 경고만 내고 종료 코드는 바꾸지 않으며 GitHub Actions에서는 `::warning::` 주석으로도 낸다. `git`이나 `origin/main`이 없으면 건너뛴다), `--source`를 주면 원본이 가리키던 파일의 누락(`NOT CARRIED`). `--source`를 주지 않은 출처의 폐쇄성 검사는 건너뛰고 그 수를 알린다. 항목별 규칙은 스크립트의 머리 주석, 표기 규칙은 [UPSTREAM.md](UPSTREAM.md)와 [FORMAT.md](skills/v-mode/recipes/FORMAT.md) "실행 경로 표기"에 있다.
