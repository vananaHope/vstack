# vstack 절 채우기

[SKILL.md](SKILL.md) "지휘" 2가 이 파일로 보낸다. 맡길 티켓마다 "vstack" 절이 있어야 하고, 티켓에는 바뀌지 않는 입력만 적는다: 레시피 ID와 버전, 수용 기준(`AC-<n>@<버전>`, 필수 여부, 관찰 가능한 결과, 검증 명령), seam, 실행 조건, 준비·정리(verify 스킬 경로), 건드리지 말 영역, 그리고 레시피별 입력(`bug-fix`: 재현 경로·간헐 반복, `feature`: 데이터 모양(정했으면)·범위 밖, `refactoring`: 고정 명령·목표 구조·전환 방식과 단계·영향 범위). 리팩토링의 원래 동작 기준 SHA는 배정할 때 명세에 넣는다.

- 역할, 시도별 증거 폴더·scratch·보고서 경로, 보관 준비처럼 [contracts/intake.md](contracts/intake.md)의 나머지 항목은 orchestrate-issues가 배정 전에 명세에 채운다. 티켓에 적지 않는다.
- 절이 없으면 티켓 본문과 코드로 초안을 쓰고, 사용자에게 보여 승인을 받은 뒤 티켓에 더한다(티켓 수정은 외부로 나가는 동작이다). 사용자만 정할 수 있는 항목(필수 여부, 제품 동작)은 묻는다.
- 검증 명령이 없으면 [SKILL.md](SKILL.md) 고정 규칙 7을 먼저 한다. 수용 기준의 검증 명령은 배정 전에 정해져야 한다([contracts/intake.md](contracts/intake.md)). 둘을 나눈다.
  - **실행 기반**(테스트 러너, verify 스킬과 그 스크립트의 시나리오, 환경 준비): 명령이 쓰는 것이 아직 없으면 지휘를 시작하기 전에 그 지휘의 기준 브랜치([../orchestrate-issues/base-branch.md](../orchestrate-issues/base-branch.md))에 들어가야 한다.
  - **레시피가 작업 브랜치에서 만드는 테스트**(버그의 회귀 테스트, 기능의 동작 테스트, 리팩토링의 특성화 테스트): 미리 넣지 않는다. 명세에 그 테스트를 어디에 두고 어떤 명령으로 돌리는지(예: `node --test test/`, 그 테스트가 실행 목록에 있다)만 적으면 맡길 수 있다. 필수 수용 기준을 빼는 이유가 되지 않는다.
  - 실행 기반을 넣는 준비 변경은 지휘 중 작업의 원격 반영([../orchestrate-issues/vstack.md](../orchestrate-issues/vstack.md) "원격 반영", 기준 브랜치에 push하지 않음)과 별개다. 그 변경은 이 대화가 쓰지 않고 맡기기로 만든다([delegate-special.md](delegate-special.md) "검증 수단이 없을 때"). 반영 방법(별도 PR, 기준 브랜치에 로컬 병합 등)을 사용자에게 확인받고, 그 방법으로 반영된 뒤에 지휘를 맡긴다.
- 프로젝트 설정 "이슈 저장소" 절과 [../orchestrate-issues/trackers.md](../orchestrate-issues/trackers.md)의 그 종류 절이 요구하는 것도 함께 본다: 맡길 이슈 표시(GitHub 라벨·마일스톤, 로컬 md·아티팩트의 상태 값 등 프로젝트가 정한 것)와 완료 기준의 위치(예: 본문 체크리스트). 빠졌으면 vstack 절 초안과 함께 보이고, 승인을 받아 그 종류의 방법으로 표시하고 완료 기준을 이슈에 남긴다(trackers.md 공통).
