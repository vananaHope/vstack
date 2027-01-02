---
name: no-prose
description: "Audit unstructured agent-facing prose, replace enforceable rules with code, types, lints, and tests, and prune remaining text by blinded ablation. Use for /vstack:no-prose or /no-prose. In vstack the manager routes each step through v-mode."
disable-model-invocation: true
---

> vstack copy of pstack `no-prose` (0.15.51). Local edits are listed in UPSTREAM.md. The manager (the v-mode chat) writes no product code, no checks, and no verification means, so the steps split by who may write what:
>
> - Step 1 is read-only. The manager runs it on the 바로 path and shows the inventory to the user.
> - Step 2 edits files. When it only deletes or shortens prose in documents that the product does not run or show and no verification reads (vstack's own skills and docs, a project's `AGENTS.md` or `CLAUDE.md`), the manager may run it on the 바로 path: a work branch, push only on request. Any new type, lint, test, or check, any file the product or verification reads (a `verify-*` skill, a script inside a skill folder), or any doubt: the manager delegates Step 2 as 산문 정리 ([../v-mode/delegate-special.md](../v-mode/delegate-special.md) "산문 정리"), and "you" below is the implementer, a worker that writes the code.
> - Step 3 is an experiment the manager designs and runs as [ablation.md](ablation.md) says. The candidates are Orca workers; their code is never merged. The judge is an independent headless session in a neutral folder outside the repo.
> - Step 4 prunes with the same split as Step 2. Encoding a recurring failure follows the delegation path in [/vstack:correct](../correct/SKILL.md).
>
> This skill starts from the docs, top-down. Work that starts from a mistake agents keep repeating follows that same delegation path. Code comments are the no-comments skill ([../no-comments/SKILL.md](../no-comments/SKILL.md)).

# No prose

Audit unstructured agent-facing text in scope, replace enforceable rules with executable code, types, lints, or tests, and keep only prose that proves its value under blinded ablation.

Scope is the directories and files the user names, else the repository root. A delegated run uses the scope its spec names. If the spec names none, ask the manager before you touch anything.

## 1. Inventory and classify

List every unstructured agent-facing file in scope, including the agent instruction files (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, at any depth), each agent tool's project rule, skill, agent, and command folders (for example `.claude/`, `.agents/`, `.cursor/rules/**`, `.cursor/skills/**`), the vstack project settings (`docs/agents/orchestration.md`, `common-findings.md`), and architecture or spec docs. Record whether each file loads every turn (root instruction files) or only on demand (skills, path-scoped rules, linked docs). For multi-file audits, record each file's byte size and total bytes before and after edits. Classify each individual claim, not just whole files, into restates code or types, mechanically enforceable, or irreducible judgment call. Pages written for humans (a user guide, a README section people read) are out of scope unless the user names them.

## 2. Enforce first and delete dead prose

Apply [principle-encode-lessons-in-structure](../principle-encode-lessons-in-structure/SKILL.md) before ablating any prose.

1. Delete claims that restate code, types, package scripts, or rules an existing linter or compiler check already enforces.
2. Convert remaining mechanically enforceable claims in scope into types, typed APIs, lints whose error messages name the replacement, or tests. Wire each check into the project's check command. Verify each new check fails on a real violation: commit it, unpack that commit into a new folder in the OS temp directory with `git archive`, put the violation back in that copy, run the check command there, and see it fail with an error that names the fix. Delete the folder after. Then delete the replaced prose completely. Never leave duplicate prose beside the check.
3. Never delete an operational, runtime, or security rule based on a speculative sketch for code you did not inspect or edit. Keep operational, risk, and policy guardrails until real enforcing code exists and passes verification. In a vstack project this covers the merge, approval, and safety rules in the project settings and the files they name.
4. Shrink always-on root files such as `AGENTS.md` and `CLAUDE.md` to concise survivors that checks cannot catch. Keep task-specific judgment calls in on-demand skills or path-scoped rules instead of moving them into always-on root files. Keep every section heading the vstack project settings name. vstack reads those sections by name. Prune inside them.

If zero prose survives Step 2, or if you are reviewing a single short file whose only survivors are concise unencodable operational or policy guardrails, stop here and reply concisely without adding an ablation section or byte-count ceremony. When the caller only asked for an audit and pruned files across multiple docs, close with a brief next-step pointer to Step 3 for the surviving prose instead of padding the reply with an unrun plan. A delegated implementer puts this in the spec's completion report and stops. Step 3 is the manager's.

## 3. Run a blinded ablation eval on surviving prose

Follow the [Eval playbook](references/eval.md) for blinding and grading hygiene whenever surviving prose remains to justify. [ablation.md](ablation.md) says how each step runs in vstack.

1. Pick 1 or 2 representative real tasks from the repository, each with an objective rubric and automated stress or probe tests.
2. Pre-register the prune rule before running any arm. For example, drop the larger text set unless its median beats the smaller set by at least 2 points with no probe regressions.
3. Run 3 fresh isolated replicates per condition on clean commits that differ only in the text under test:
   - Condition A has the full current instructions and skills.
   - Condition B has domain-only instructions.
   - Condition C has minimal root instructions only, with zero skills and zero extra docs.
   - In every condition, keep the unencoded operational, runtime, security, and policy guardrails that Step 2 kept, identical across A, B, and C, unless a verified enforcing mechanism already blocks the same violation.
4. Audit every run's raw transcript for actual file opens and leaks. Distinguish files the agent actually opened from files merely sitting in the system prompt, and flag any cross-condition read of git history, sibling branches, or other runs.
5. Grade blinded diffs and built artifacts only. Strip branch names, commit SHAs, and agent notes before grading. Score with automated probe tests plus a separate judge model from another vendor (in vstack an independent headless session of another family than the candidates, run in a neutral folder outside the repo), counterbalancing order for pairwise comparisons.

## 4. Report, prune by the rule, and encode failures

1. Report the scorecard across Conditions A, B, and C with medians, replicate spreads, probe pass rates, and byte sizes before and after.
2. List every doc and skill that was never opened, every leak or blinding defect found in transcripts or artifacts, and every case where extra text helped or hurt.
3. Delete every doc, rule, or skill that fails the pre-registered prune rule. Never rationalize keeping prose that missed the bar.
4. Convert every recurring failure mode seen across replicates into a test, type, or lint instead of adding new prose.
