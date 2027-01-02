# 맡기기

티켓으로 나누지 않는 한 단위의 일을 작업자에게 넘기는 갈래다. 레시피(버그 수정, 기능, 리팩토링, UI 다듬기, 반복 실수 막기, 성능 개선)가 있으면 그것을 따르고, 없으면 수용 기준만으로 맡긴다. 절차의 정본은 [skills/v-mode/delegate.md](../../skills/v-mode/delegate.md)이며, 조건부 절차는 [delegate-special.md](../../skills/v-mode/delegate-special.md)(특수 맡기기), [delegate-concurrent.md](../../skills/v-mode/delegate-concurrent.md)(함께 진행·다른 관리자 기록), [delegate-recovery.md](../../skills/v-mode/delegate-recovery.md)(복구·예외)로 나뉜다.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../images/vstack-delegate-dark.svg">
  <img src="../images/vstack-delegate.svg" width="960" alt="맡기기의 흐름. 관리자가 맡기기 전 확인과 명세를 쓰고 새 worktree에 Claude 구현자를 띄운다. 구현자가 구현·커밋·완료 보고를 하면 관리자가 수용 기준을 다시 돌려 확인하고, Codex 검토자가 같은 worktree에서 읽기 전용으로 검토한다. 관리자가 지적을 판정해 고칠 것은 최대 두 번 구현자에게 되돌리고, 마지막 확인 뒤 사용자 지시로 반영하고 정리한다.">
</picture>

## 흐름

1. **맡기기 전 확인.** 관리자가 두 가지를 본다. 맡겨도 되는 일인가(틀리면 비싼 일이 아니다, 한 단위다, 수용 기준과 검증 명령을 정할 수 있다). 지금 맡길 수 있는가(Orca 안이다, 작업 유형을 정했다, 진행 중인 일과 겹치지 않는다, 기준 브랜치에 필요한 것이 다 있다). 어느 쪽이든 아니면 까닭을 알리고 멈춘다. 관리자가 대신 구현하지 않는다.
2. **구현.** 구현자(기본 Claude)가 기준 브랜치에서 만든 새 worktree에서 구현하고 커밋한 뒤 완료 보고를 한다.
3. **구현 확인.** 관리자가 그 worktree에서 필수 수용 기준 명령을 모두 다시 돌린다.
4. **검토.** 구현자와 다른 계열의 검토자(기본 Codex)가 같은 worktree에서 읽기 전용으로 검토한다. 검토 중 무작위·전수·변이 비교로 결함을 찾거나 반증하면 비교 방법과 시드를 지적에 남기고, 구현자가 시드를 고정한 작은 영구 테스트로 반영한다(남기지 못하면 이유를 적는다).
5. **판정과 수정.** 관리자가 지적마다 고칠지 정하고, 고칠 것은 구현자에게 보낸다. 재검토는 두 번까지다.
6. **마지막 확인과 반영.** 통과하면 검토 결론, 지적 처분, 수용 기준 결과를 알린다. 반영 방법(PR, 기준 브랜치에 로컬 병합, 그대로 둠)은 사용자가 정한다. 반영한 뒤 기준 브랜치에서 수용 기준을 다시 돌리고 작업자를 정리한다.

## 알아 둘 것

- **배치.** 기본은 Claude(Opus) 구현자와 Codex 검토자다. 프로젝트 설정 "맡기기 배치"로 구현자(`claude`, `codex`, `antigravity`, 또는 그 목록)와 검토자 목록을 바꿀 수 있다. 구현자가 목록이면 한도가 `ok`가 아닌 항목을 건너뛰고, 배치 방식 `여유 균형`이면 주간 여유가 크게 남은 계열로 옮긴다([settings.md](settings.md) "배치 방식"). 검토자는 목록에서 구현자와 다른 계열이고 쓸 수 있는 첫 항목이다([delegate.md](../../skills/v-mode/delegate.md) "배치").
- **Antigravity 구현자는 swarm으로 구현한다.** 구현자가 `antigravity`로 골라지면 Antigravity의 `/swarm`으로 구현 조각을 병렬로 나눈다. 구성원은 같은 worktree에서 겹치지 않는 파일을 고치고, 커밋과 수용 기준 실행, 완료 보고는 구현자가 한다. swarm의 `@verifier`는 같은 계열이라 교차 검토를 대신하지 않는다. `/swarm`을 시작하지 못하면 구현자가 혼자 구현하고 관리자가 그 사실을 알린다. swarm은 Antigravity 사용량을 훨씬 빨리 쓴다. 구성원이 도구 승인을 기다리며 멈추면 그 작업자 터미널에서 직접 승인한다(`Alt+S`로 게시판, `Alt+J`, `Ctrl+K`). 아직 돌려 보지 않은 길이다([swarm.md](../../skills/v-mode/swarm.md), [ADR 0020](../adr/0020-antigravity-implementer-swarm.md)).
- **계약 밖이다.** 증거 보관과 병합 관문이 없다. 결과를 계약에 올리려면 지휘로 다시 시작한다.
- **검증 수단이 없으면** 그것부터 따로 맡긴다(`create-verification-skill`). 프로젝트에 verify 스킬이 있으면 거기에 시나리오를 더한다.
- **함께 진행.** 서로 독립인 맡기기는 셋까지 함께 진행하고, 반영은 한 번에 하나다. 쓰는 곳(바꿀 파일과 모듈)과 검증 자원(포트, DB, 데이터 폴더)이 겹치면 앞의 것이 끝난 뒤에 맡긴다([delegate-concurrent.md](../../skills/v-mode/delegate-concurrent.md) "여러 맡기기").
- **지휘와 함께.** 진행 중인 지휘 작업과도 쓰는 곳과 검증 자원이 겹치지 않으면 함께 진행한다. 지휘의 기준 브랜치에는 로컬 병합으로 반영하지 않는다. 그 지휘의 병합 위치가 `로컬`이면 예외다([delegate-concurrent.md](../../skills/v-mode/delegate-concurrent.md) "지휘와 함께 진행", [ADR 0013](../adr/0013-delegation-alongside-orchestration.md), [ADR 0016](../adr/0016-local-merge-orchestration.md)).
- **검토 전 주석 정리.** 구현자는 완료 보고 전에 자기 변경이 더한 줄에 주석 정리 스킬을 늘 돌린다(pstack의 `/no-comments`와 같다). Comment Sicko 서브에이전트가 남길 까닭이 없는 주석을 지우고, 구현자가 그 보고를 따져 우회를 설명하는 주석이 변명하는 코드를 뿌리에서 고친다. 범위를 넘는 수정과 코드가 강제하지 않는 제약 주장은 완료 보고에 열어 둔 것으로 남는다([before-review.md](../../skills/no-comments/before-review.md)). 구현자의 도구가 그 서브에이전트를 띄우지 못하면 구현자가 직접 한다.
- **주석 점검.** 구현자의 정리 뒤에 검토자는 변경이 더한 주석과 검사 억제를 다시 본다. 우회를 정당화하는 주석과 정확성·안전을 지키는 규칙을 끄는 억제는 그 주석이 변명하는 코드를 지적으로 적고, 코드가 강제하지 않는 제약 주장("지우지 말 것" 등)은 사람이 확인할 항목으로 적는다([review-check.md](../../skills/no-comments/review-check.md)).
- **주석 정리.** 이미 있는 코드의 주석은 "주석 정리해 줘"나 `/vstack:no-comments`로 요청하면 레시피 없는 일로 맡긴다. 구현자가 같은 스킬로 남길 까닭이 없는 주석을 지우고, 우회를 설명하는 주석이 변명하는 코드를 뿌리에서 고치고, 주석이 주장하는 제약을 장치(타입, 검사, 테스트)로 옮길지 제안한다. 범위(파일이나 diff)와 제약을 장치로 옮길지는 맡기기 전에 정한다([delegate-special.md](../../skills/v-mode/delegate-special.md) "주석 정리").
- **산문 정리.** 에이전트가 읽는 문서(`AGENTS.md`, `CLAUDE.md`, 스킬, 규칙, 설계 문서)가 길면 "지침이 너무 길어"나 `/vstack:no-prose`로 요청한다(pstack의 `/no-prose`). 관리자가 먼저 문서마다 주장을 읽기 전용으로 분류해 보여 준다: 코드가 이미 말하는 것, 기계로 강제할 수 있는 것, 판단이 필요한 것. 문서에서 지우기만 하면 관리자가 바로 하고, 주장을 타입·lint·테스트로 옮겨야 하면 레시피 없는 일로 맡긴다. 구현자는 새 검사가 실제 위반에서 실패하는 것을 보이고 같은 뜻의 글을 지운다. 병합·승인·안전 같은 운영 규칙은 강제하는 코드가 생기기 전에는 지우지 않는다([delegate-special.md](../../skills/v-mode/delegate-special.md) "산문 정리"). 그래도 남은 글은 원하면 가린 채 견주는 소거 평가로 남길지 정한다. 조건 셋(지금 그대로, 도메인 지침만, 최소 지침만)에서 Orca 작업자에게 같은 실제 과제를 세 번씩 시키고, 다른 계열의 판정자가 저장소 밖 빈 폴더의 새 헤드리스 세션에서 가린 결과를 매기고, 미리 정한 기준에 못 미친 문서를 지운다. 운영·안전 규칙 같은 보호 주장은 세 조건에 모두 그대로 두고, 결과와 상관없이 남긴다. 과제·모델마다 시범 실행까지 작업자를 열 이상 띄우므로 시작 전에 수와 한도를 보이고 승인을 받는다([ablation.md](../../skills/no-prose/ablation.md)). 되풀이되는 실수에서 시작하면 [/vstack:correct](../../skills/correct/SKILL.md)로 요청한다. 이 길은 돌려 보지 않았다.
- **UI 다듬기**(`ui-polish`)는 맡기기에서만 한다. 지휘 크기로 오면 화면 묶음 하나씩 맡기기로 나누라고 권한다([delegate-special.md](../../skills/v-mode/delegate-special.md) "`ui-polish` 맡기기").
- **"여기서 해"**라고 말하면 관리자가 직접 하지만, 검토가 붙지 않는다고 먼저 알린다. 관리자가 이 길을 먼저 권하지 않는다.
- 기록은 메인 저장소의 `.local/vstack-delegate/`에 남는다. 관리자가 다시 시작하면 그 기록으로 이어 간다([delegate-recovery.md](../../skills/v-mode/delegate-recovery.md) "관리자가 다시 시작했을 때").
