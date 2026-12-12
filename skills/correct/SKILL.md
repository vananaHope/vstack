---
name: correct
description: 같은 실수가 되풀이될 때 /vstack:correct로 요청한다. 관리자가 근거를 모으고 실수를 막는 변경은 v-mode 맡기기로 보낸다.
disable-model-invocation: true
---

# 반복 실수 막기

제품 코드와 검사 파일을 고치는 일이므로 관리자는 직접 구현하지 않는다. [v-mode](../v-mode/SKILL.md)의 고르기 0에서 진행 중인 작업을 확인하고, [correct 레시피](../v-mode/recipes/correct.md)의 입력에 따라 실수의 근거를 읽기 전용으로 모은다. 사용자가 막을 유형을 고르면 [맡기기](../v-mode/delegate.md)로 진행한다. 구현자가 레시피를 따르고 구현자와 다른 계열의 검토자가 결과를 검토한다.
