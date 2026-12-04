# 한도와 모드

측정은 [check-limits](../check-limits/SKILL.md)로 한다. 판정(`ok`/`warning`/`exhausted`/`unknown`)과 보고 형식은 그 문서를 따른다. 이 파일은 판정에 따라 지휘 배치를 어떻게 바꾸는지 정한다.

## 재는 때

- 지휘를 시작할 때
- 새 작업을 맡기기 직전
- 모드를 바꾸거나 되돌리기 직전
- 메모리나 기록에 "한도 소진"이 있을 때
- Codex와 Claude는 사용량이 들지 않으므로 깨어날 때마다 봐도 된다. Antigravity는 `agy -p /usage`가 사용량을 쓰는지 모르므로 지휘를 시작할 때와 Antigravity에게 새 작업을 맡기기 직전에 잰다. 관리자 후보 비교와 소진 인계에서는 [manager-tools.md](../v-mode/manager-tools.md)의 측정 시점을 따른다. 일반 배치에서 Codex 측정이 `codex exec`로 넘어간 동안(`source`가 `exec`)은 직전 측정이 30분 넘게 지났을 때만 다시 잰다. 목록 관리자 재판정·인계 승인의 새 측정에는 이 30분 재사용 규칙을 적용하지 않는다.
- `agy_limit.py`는 5분 안의 보고를 보관했다가 다시 쓴다(`source`가 `cache`). 같은 깨어남에서 여러 번 불러도 `agy -p /usage`는 한 번 돈다.
- 맡기기의 Antigravity 구현자가 swarm을 쓴 완료 보고를 보내면 관리자가 `agy_limit.py --json --max-age 0`으로 한 번 다시 잰다([../v-mode/swarm.md](../v-mode/swarm.md)). swarm은 한 대화보다 사용량을 훨씬 빨리 쓰므로, 맡기기 직전의 측정이나 6시간 보관을 그대로 두면 다음 배치 판단이 실제보다 여유 있게 나온다.
- 배치 방식이 `여유 균형`이면([tiers.md](tiers.md) "배치 방식") Antigravity가 기준 후보가 아닌 비교 대상일 때는 `agy_limit.py --json --max-age 21600`으로 6시간 안의 보고를 다시 쓴다. 주간 창의 사용률은 Antigravity에 맡기지 않는 동안 거의 움직이지 않고, `elapsed_percent`는 스크립트가 지금 시각으로 다시 계산한다. 보관한 뒤 창이 초기화됐으면 스크립트가 새로 잰다. 비교 끝에 Antigravity를 고르면 위 "맡기기 직전" 측정(기본 5분 보관)을 그대로 하고, 그 결과가 `ok`가 아니거나 짧은 창이 상한 이상이면 다시 고른다. 그래서 `여유 균형`이 늘리는 `agy -p /usage` 호출은 6시간 넘게 재지 않았을 때의 한 번과 Antigravity에게 실제로 더 맡긴 만큼이다.

## 판정에 따른 처리

- `warning`: 사용률과 초기화 시각을 사용자에게 알린다. Claude면 아래 Claude 절약 모드로 간다.
- `exhausted`: 아래 해당 모드로 전환한다.
- `unknown`: 추측하지 말고 사용자에게 알린다. 그 에이전트에게는 새 작업을 맡기지 않는다.

## 대체 모드: Codex `exhausted`

Codex의 몫을 목록의 다음 항목(Claude, 목록에 있으면 Antigravity)이 맡는다. 관리자가 스스로 전환하고 사용자에게는 전환 사실만 알린다. 한도가 돌아오면 원래 배치로 복귀하고 알린다.

- 구현: 등급 목록에서 Codex를 건너뛴다([tiers.md](tiers.md) "고르기"). 목록이 다 막히면 위 등급으로 가고, 기본 목록이면 `hard`의 Claude가 받는다.
- 검토: 검토 목록에서 Codex를 건너뛴다([tiers.md](tiers.md) "검토자 고르기"). 다른 계열(Claude가 구현했으면 Antigravity)이 목록에 있고 `ok`면 그 계열이 검토한다. 그것도 남지 않으면 새 Claude 검토자가 맡고, 주 검토자와 다른 Claude 모델에게 2차 의견을 받는다(같은 규칙의 2, [tiers.md](tiers.md) "2차 의견").
- 해당 PR 본문에 "대체 모드(Codex 한도 소진)로 구현·검토"라고 적는다.

## Claude 절약 모드: Claude `warning` 또는 `exhausted`

Claude 구현의 몫을 Codex가 맡는다(목록에 Antigravity가 있으면 목록 순서대로 Antigravity도 맡는다). 관리자 계열이 `claude`면 관리자 자신의 일을 줄이는 것이 먼저다(아래 "관리자 계열의 한도"). 검토는 구현보다 짧으므로 `warning`에서는 Claude 검토를 계속한다. Codex 한도가 더 빠듯한 계정에서 검토까지 Codex로 몰면 Codex가 먼저 바닥난다. 전환 사실과 측정 숫자를 사용자에게 알린다. 한도가 `ok`로 돌아오면 원래 배치로 복귀하고 알린다.

- 관리자: 관리자 계열이 `claude`면 아래 "관리자 계열의 한도"를 따른다.
- 검토: `warning`이면 Claude 검토자는 `claude:sonnet`으로 띄운다(목록이 다른 Claude 모델을 적었어도). 그 검토에 2차 의견이 필요하고 다른 계열(Codex, Antigravity)을 쓸 수 없으면 `claude:haiku`에게 묻는다([tiers.md](tiers.md) "2차 의견"). `exhausted`면 Claude도 건너뛴다([tiers.md](tiers.md) "검토자 고르기"). Codex가 구현한 일처럼 다른 계열이 남지 않으면(목록에 Antigravity가 있고 `ok`면 Antigravity가 검토한다) **새 Codex 검토자**가 맡고, 주 검토자와 다른 Codex 모델에게 2차 의견을 받는다(같은 규칙의 2, [tiers.md](tiers.md) "2차 의견").
- UI 구현: 새 UI 이슈는 시작하지 않고 Claude 한도가 돌아올 때까지 미룬다. 이미 진행 중인 Claude 작업은 멈추지 않는다.
- 코어 구현: 등급 목록에서 Claude를 건너뛴다.
- 해당 PR 본문에 "Claude 절약 모드(Claude 한도 경고)로 검토"라고 적는다.

## Antigravity

Antigravity도 [check-limits](../check-limits/SKILL.md)의 `agy_limit.py`로 재고, 판정에 따른 처리는 위 "판정에 따른 처리"와 같다. 다른 점만 적는다.

- `agy`가 없는 컴퓨터에서는 재지 않고, 목록의 `antigravity` 항목을 건너뛴다([tiers.md](tiers.md) "고르기" 1). 알림은 지휘를 시작할 때 한 번만 한다.
- `warning`이면 사용률과 초기화 시각을 알리고 그대로 쓴다. 절약 모드는 따로 없다.
- `exhausted`면 목록에서 건너뛴다. Antigravity의 몫은 목록의 다음 항목이 맡는다. 검토에서 다른 계열이 남지 않으면 위 "대체 모드"의 같은 계열 규칙(새 작업자, 2차 의견 필수)을 따른다.
- `unknown`인데 `agy`는 있다(보고 형식이 바뀜 등): 사용자에게 알리고 `antigravity` 항목을 건너뛴다.
- 재지 못한 동안이나 잰 뒤에도 작업자나 `agy -p`가 한도·할당량 오류로 끝나면 `state.md`에 `Antigravity exhausted(<시각>, <오류 한 줄>)`를 적고 사용자에게 알린다. 다음 측정이 `ok`나 `warning`이면 그 기록을 지운다.
- 로그인 오류(`authentication required`)는 한도가 아니다. 그 작업자를 `실패`로 넘기고([tiers.md](tiers.md) "맡김 기록"), 사용자에게 `agy`를 한 번 대화형으로 실행해 로그인하라고 알린다. 로그인했다는 답을 받기 전에는 건너뛴다.

## 관리자 계열의 한도

관리자 자신도 관리자 계열(단일 설정은 설정값, 목록 설정은 그 건의 기록 도구, [manager-tools.md](../v-mode/manager-tools.md) "관리자 계열")의 한도를 쓴다. 관리자 계열이 `warning`이나 `exhausted`면 그 계열의 모드(대체 모드, Claude 절약 모드, 위 "Antigravity")와 함께 다음을 따른다. 0.31.0 전에는 관리자가 늘 Claude여서 이 내용이 Claude 절약 모드 안에 있었다.

- 관리자: 직접 diff를 읽는 확인(`light` 확인, 사소 수정 확인, UI 다듬기)을 하지 않는다. 그 확인도 다른 계열 검토에 맡긴다. 깨어나면 메시지 처리·판정·병합만 한다.
- 검토: 검토 목록에서 `관리자`를 건너뛴다.
- 목록 설정에서는 새 건의 추천과 시작 여부를 [manager-tools.md](../v-mode/manager-tools.md) "새 맡기기·지휘"로 정한다. 진행 중인 건에서 기록의 도구가 `exhausted`면 "이어 가기와 인계"에 따라 다른 도구로 넘길 수 있다. 진행 중인 같은 지휘에 후속 이슈를 넣는 것은 이어 가기다. 이 경우에도 작업자 배정 직전의 한도 검사는 그대로 한다. 인계하지 않고 같은 도구에서 이어 가면 다음 창별 규칙을 따른다.
- **5시간 창이 `exhausted`가 되면 관리자도 멈춘다.** 그 전에(`warning`에서) 진행 중인 작업과 다음 순서를 사용자에게 보고하고, 초기화 시각 뒤에 이어 가겠다고 알린다. 7일 창이 `exhausted`면 사용자에게 계속할지 묻는다.
- 단일 설정에서는 어느 계열이든 `unknown`의 원인을 알린다. 관리자에게는 이 판정만으로 시작·재개를 막거나 도구를 다시 고르는 절차가 없다. 해당 계열의 작업자에게 새 일을 맡길지는 위 ‘판정에 따른 처리’를 따른다. 목록 설정에서 새 건은 현재 도구가 `unknown`이면 보류한다. 이미 시작한 관리자는 계열에 관계없이 `unknown`을 알리고 이어 간다.

## 둘 다 `exhausted`

Codex와 Claude가 둘 다 `exhausted`인 경우다. 관리자 계열이 그 둘 가운데 하나이므로(관리자 도구가 Claude Code나 Codex) Antigravity가 `ok`여도 새 작업을 시작하지 않는다. 관리자 도구가 Antigravity면 Antigravity가 `ok`인 동안 Antigravity로만 이어 간다(검토는 같은 계열 규칙, [tiers.md](tiers.md) "검토자 고르기" 2). 그 밖에는 진행 중인 작업 목록과 각 한도의 초기화 시각을 사용자에게 보고하고, 먼저 돌아오는 한도를 기다린다.
