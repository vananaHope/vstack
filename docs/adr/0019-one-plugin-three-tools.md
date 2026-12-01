---
status: accepted
---

# 한 저장소를 세 도구의 플러그인으로 설치한다

vstack 저장소 하나를 Claude Code, Codex CLI, Antigravity CLI에 각자의 플러그인으로 설치한다. 어느 도구에 설치해도 같은 스킬, 계약, 스크립트, 문서가 같은 자리에 있고 같게 동작한다. 사용자 결정이다(2026-11-30). 사용자는 예전에 이 Claude Code 플러그인에서 Codex에 맞지 않는 문서 설명만 고쳐 Codex에 설치해 쓴 적이 있다.

**[ADR 0018](0018-manager-tool-choice.md)과 어긋난다.** 0018은 Codex와 Antigravity에 플러그인 형식을 쓰지 않고, 저장소를 받아 `scripts/link-skills.mjs`로 사용자가 실행하는 스킬 여덟 개를 각 도구의 스킬 폴더에 링크하게 했다. 까닭은 두 도구의 매니페스트 형식을 문서로 다 확인하지 못했고, 매니페스트를 세 벌 두면 버전을 맞춰야 한다는 것이었다. 이번에 두 도구의 플러그인 문서를 확인했고, 버전은 검사 스크립트로 한곳에서 나오게 했다. 관리자 도구를 설정으로 고르는 0018의 나머지 결정은 그대로다.

- **매니페스트 둘.** Claude Code는 `.claude-plugin/plugin.json`(버전의 정본)을 읽는다. Codex는 뿌리의 `plugin.json`을 이식 가능한 매니페스트로 읽고, Antigravity도 뿌리의 `plugin.json`을 읽는다(`.antigravity-plugin/plugin.json`이 없으면). 그래서 뿌리 `plugin.json` 하나를 두 도구가 함께 쓴다. 두 도구가 모두 받는 필드(`name`, `version`, `description`, `homepage`, `repository`, `license`, `keywords`)만 둔다. 스킬은 세 도구 모두 기본 위치인 `skills/`에서 찾는다.
- **마켓플레이스.** Codex는 `.claude-plugin/marketplace.json`을 예전 형식과 호환되는 마켓플레이스로 읽는다(`codex plugin marketplace add vananaHope/vstack`). Antigravity는 GitHub 저장소 주소로 바로 설치한다(`agy plugin install https://github.com/vananaHope/vstack`).
- **버전은 한곳에서.** `scripts/check-manifests.mjs`가 뿌리 `plugin.json`이 `.claude-plugin/plugin.json`과 같은 이름·버전·설명인지 보고, `--write`로 다시 쓴다. 버전을 올릴 때 이 명령을 같이 돌린다.
- **스스로 부르기.** 리뷰가 링크 방식에서 지적한 문제(원칙 스킬을 도구가 스스로 부름)는 플러그인 방식에서는 이렇게 막는다. Claude Code와 Antigravity는 SKILL.md의 `disable-model-invocation: true`를 그대로 따른다(Antigravity 문서에 같은 필드가 있다). Codex는 그 필드를 모르므로 같은 뜻의 `agents/openai.yaml`(`policy.allow_implicit_invocation: false`)을 그 필드가 있는 스킬 34개 모두에 둔다. 원문 그대로 가져온 원칙 스킬 폴더에도 이 파일을 더한다. SKILL.md는 고치지 않는다. `check-manifests.mjs`가 두 설정이 어긋나지 않는지 본다.
- **이름 겹침.** 링크 방식에서는 `tdd`, `diagnosing-bugs`가 mattpocock-skills와 같은 스킬 폴더에서 부딪혔다. 플러그인 방식에서는 두 도구 모두 플러그인 이름을 스킬의 이름공간으로 쓴다고 문서에 적혀 있어 부딪히지 않는다(문서로 본 것, 돌려 보지 않음). Antigravity 문서는 플러그인 스킬을 `/<스킬>`이라고도, `<플러그인>:<스킬>`이라고도 적어 표기가 갈린다.
- **경로.** 세 도구 모두 플러그인 폴더에 저장소 전체가 있으므로, 실행 문서의 상대 경로와 `<vstack>`을 링크 방식처럼 실제 경로로 바꿔 읽을 필요가 없다.

**`link-skills.mjs`는 지운다.** 설치 길이 둘이면 문서와 검사가 두 벌이 되고, 플러그인 방식이 링크 방식의 문제(스스로 부르기, 이름 겹침, 저장소를 옮기면 깨지는 링크)를 모두 풀었다. 보조 수단으로 남길 까닭이 없다. 0.31.0에서 링크를 만든 사람은 그 도구의 스킬 폴더에서 링크 여덟 개를 지우고 플러그인으로 설치한다.

**잃는 것.** Codex와 Antigravity의 플러그인은 다른 플러그인을 의존성으로 받지 않는다. mattpocock-skills는 Claude Code에서만 함께 설치되고, 두 도구에서는 따로 설치한다. Antigravity에는 갱신 명령이 문서에 없어 같은 설치 명령을 다시 돌린다.

**Considered Options**: 링크 방식을 보조로 남기는 길(위 까닭으로 버림). `.antigravity-plugin/plugin.json`과 `.codex-plugin/plugin.json`을 따로 두는 길. 매니페스트가 넷이 되고, 두 도구가 받는 필드가 같아서 뿌리 하나로 충분하다. Codex용 마켓플레이스(`.agents/plugins/marketplace.json`)를 따로 두는 길. Codex가 Claude Code 마켓플레이스를 읽고 사용자가 그렇게 설치해 썼으므로 더하지 않았다.

**돌려 보지 않았다.** Codex와 Antigravity에 이 저장소를 플러그인으로 설치하는 것 자체, Codex가 `.claude-plugin/marketplace.json`의 `source: "./"`를 받는지, 플러그인 스킬에서 `agents/openai.yaml`이 효과가 있는지, Antigravity가 Claude Code 형식의 `agents/explorer.md`(`tools: Read, Grep, Glob`, `model: sonnet`)를 자기 서브에이전트로 읽으려다 경고나 오류를 내는지(`agy plugin validate`로 본다), 두 도구의 이름공간 표기.

**확인한 사실(2026-12-01, 0.32.1).** 사용자 컴퓨터의 격리 환경에서 0.32.0을 설치해 봤다. Codex CLI 0.172.0은 `codex plugin marketplace add vananaHope/vstack` 뒤 `codex plugin add vstack@vstack`으로 설치됐고, `source: "./"`와 뿌리 `plugin.json`을 받아 스킬 35개를 `vstack:<스킬>` 이름으로 로드했다. 같은 이름의 사용자 스킬(`tdd`, `diagnosing-bugs`)과 부딪히지 않았다. Antigravity CLI 1.5.20은 설치와 다시 설치가 됐지만 두 가지가 어긋났다. SKILL.md를 24,000바이트까지만 읽어 긴 SKILL.md가 잘렸고, `agents/explorer.md`의 `tools` 줄을 목록으로 읽지 못해 `agy plugin validate`가 실패했다. 0.32.1에서 SKILL.md를 20,000바이트 아래로 나누고 `tools`를 YAML 목록으로 바꿨다([design.md](../design.md) 30절). `agents/openai.yaml`의 효과는 아직 돌려 보지 않았다.
