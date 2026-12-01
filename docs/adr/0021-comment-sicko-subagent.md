---
status: accepted
---

# 주석 정리는 pstack처럼 Comment Sicko 서브에이전트로, 검토 전에 늘 돌린다

pstack의 `/no-comments`를 가져오면서 동작을 pstack과 최대한 같게 둔다. 사용자 결정이다(2026-12-01, "pstack과 최대한 동일하게"). 코드를 쓰는 구현자가 완료 보고 전에 자기 변경에 주석 정리 스킬(`skills/no-comments/SKILL.md`)을 늘 돌리고, 그 스킬은 Comment Sicko 서브에이전트(`agents/comment-sicko.md`)를 띄워 주석을 찾아 지우게 한다. 구현자는 그 보고를 따지고, 지목된 코드를 뿌리에서 고친다.

**[ADR 0009](0009-cross-family-review-via-orca-codex.md)와 어긋난다.** 0009는 서브에이전트를 읽기 전용 조사에만 쓰고 코드를 쓰지 않게 했다. 까닭은 둘이었다. 같은 계열의 검토는 교차 검토가 아니고, 서브에이전트가 같은 worktree를 나눠 쓴다. Comment Sicko는 파일을 고치는(주석을 지우는) 둘째 서브에이전트다. 이렇게 맞춘다.

- Comment Sicko는 주석과 검사 억제만 지운다. 제품 코드를 쓰지 않고 커밋하지 않는다. 구현자가 그 diff에서 주석 밖의 변경을 거절한다(스킬 "Steps" 2).
- 띄우는 동안 구현자는 worktree를 고치지 않는다. 한 번에 하나만 쓴다.
- Comment Sicko의 판정은 교차 검토가 아니다. 다른 계열의 검토자가 하는 검토는 줄지 않고, 검토자는 주석 점검을 그대로 한다(`skills/no-comments/review-check.md`).
- 조사 서브에이전트(`vstack:explorer`)의 규칙과 "코드 검토를 서브에이전트에게 맡기지 않는다"는 그대로다.

**계약을 `vstack-contract@8`로 올린다.** 작업자 계약은 지휘의 작업자가 서브에이전트를 띄우지 못하게 했다. pstack은 검토 전에 늘 돌리므로 지휘의 구현자도 같아야 한다. 구현자가 명세의 "검토 전 주석 정리"를 따를 때 Comment Sicko 하나만 띄울 수 있게 했다. 검토자는 띄우지 않는다. 판정식(G1~G5)과 증거 규칙은 그대로다.

**pstack과 다르게 둔 것.**

- 스킬을 실행하는 쪽이 부모 대화가 아니라 구현자다. 관리자는 제품 코드를 쓰지 않는다([ADR 0010](0010-manager-writes-no-product-code.md)). 사용자가 `/vstack:no-comments`로 요청한 정리도 맡긴다.
- 구현자의 도구가 `comment-sicko`를 그 이름으로 띄우지 못하면 구현자가 정의를 읽고 직접 그 역할을 한다. Codex와 Antigravity가 이 저장소의 `agents/comment-sicko.md`를 서브에이전트로 읽는지 돌려 보지 않았기 때문이다. 이때는 구현자가 자기 주석을 스스로 판정하므로, 다른 계열 검토자의 주석 점검이 뒤를 받친다.
- 제약 인코딩의 승인은 명세가 싣는다. 작업자는 사용자와 직접 말하지 않는다. pstack도 사람이 없는 실행에서는 부른 쪽의 사전 승인을 요구한다.
- 모양이 필요한 수정은 pstack의 `/architect` 대신 구현자가 스케치한다. vstack에 그 스킬이 없다. 모듈 경계나 공용 인터페이스를 넘으면 만들지 않고 열어 둔다. **1.0.0에서 바뀜**: `architect`와 `why`를 원문 그대로 가져와서([ADR 0022](0022-verbatim-pstack-user-skills.md)) 구현자가 그 스킬을 경로로 읽고 따른다. 경계를 넘으면 열어 두는 것은 그대로다.
- Antigravity 구현자의 swarm([ADR 0020](0020-antigravity-implementer-swarm.md))에서는 조정자가 모든 구성원이 끝난 뒤에 돌린다. Comment Sicko는 swarm 구성원이 아니다.

**Considered Options**: (1) 서브에이전트 없이 구현자가 직접 판정하는 길. ADR과 계약을 바꾸지 않지만, 주석을 쓴 쪽이 자기 주석을 판정한다. pstack이 서브에이전트를 두는 까닭이 그 새 눈이다. (2) 검토자가 읽기 전용으로 셋만 지적하는 길(이 결정 전의 안). 지적마다 수정과 재검토가 한 번씩 더 들고, 설명 주석은 남는다. (3) 지휘에서는 서브에이전트 없이 하는 길. 계약을 올리지 않지만 맡기기와 지휘가 달라진다.

**되돌리려면** `agents/comment-sicko.md`와 명세 양식의 "검토 전 주석 정리" 줄을 지우고, 작업자 계약의 예외 문장을 지워 계약 번호를 다시 올린다.

**돌려 보지 않았다.** 이 결정의 어느 것도 시범으로 돌려 보지 않았다. Claude Code 작업자가 `vstack:comment-sicko`를 띄우는 것, Codex와 Antigravity 작업자의 대체 경로, Comment Sicko가 지우는 양과 그것이 검증과 재검토에 주는 영향을 재지 않았다.
