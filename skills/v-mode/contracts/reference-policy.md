# 출처 참조 정책

> 이 파일은 `scripts/collect-references.mjs`가 만든다. 손으로 고치지 않는다.

`upstream.json`에서 `mode: verbatim`으로 가져온 원문 안의 다른 스킬 언급 목록이다. 원문은 고치지 않는다.

verbatim 원문 안의 참조는 가리키는 곳이 vstack 안이든 밖이든 모두 **출처 참조**다. 작업자는 따라가지 않는다([priority.md](priority.md) "출처 참조").

관리자가 사용자 명령으로 따르는 원문 스킬(`how`, `teach` 등)은 [pstack-skills.md](../pstack-skills.md)대로 읽는다. 그때 관리자는 vstack 안을 가리키는 참조를 따라간다. 작업자의 규칙은 그대로다. `upstream.json`에 `adapterLine`이 붙은 원문 스킬은 제목 아래에 그 파일을 읽으라는 한 줄이 더 있고, 아래 줄 번호는 그 한 줄이 들어간 vstack의 사본 기준이다.

## vstack에 없는 스킬을 가리키는 참조

원문이 "그 스킬을 실행하라"고 해도 실행하지 않는다. 같은 일이 필요하면 오른쪽 열을 따른다.

| 파일 | 줄 | 참조 | 형태 | vstack에서 대신 따르는 것 |
| --- | --- | --- | --- | --- |
| `skills/architect/SKILL.md` | 13 | `arena` | bold | 실행하지 않는다. 혼자 스케치한 것이라고 밝힌다. 작업자는 완료 보고에 그렇게 적고, 두 번째 의견을 받을지는 관리자가 정한다. 관리자는 다른 계열의 두 번째 의견이 필요한지 사용자에게 묻는다([pstack-skills.md](../pstack-skills.md)) |

## vstack 안을 가리키는 참조

vstack에 있는(또는 들어올) 파일을 가리키지만, 이것도 출처 참조다. 작업자는 이 링크를 따라가 다른 원칙을 읽거나 적용하지 않는다. 명세·레시피가 후보로 준 원칙만 읽고 적용한다.

| 파일 | 줄 | 참조 | 형태 |
| --- | --- | --- | --- |
| `skills/principle-explain-the-number/SKILL.md` | 14 | `benchmark-checklist` | link |
| `skills/principle-type-system-discipline/SKILL.md` | 15 | `typescript-best-practices` | bold |
| `skills/teach/SKILL.md` | 3 | `why` | code |
| `skills/teach/SKILL.md` | 21 | `unslop` | bold |
| `skills/technical-writing/SKILL.md` | 69 | `unslop` | bold |
| `skills/typescript-best-practices/references/patterns.md` | 3 | `principle-boundary-discipline` | bold |
| `skills/typescript-best-practices/references/patterns.md` | 276 | `principle-boundary-discipline` | bold |
| `skills/typescript-best-practices/SKILL.md` | 10 | `principle-type-system-discipline` | bold |
| `skills/typescript-best-practices/SKILL.md` | 25 | `principle-boundary-discipline` | bold |
