---
name: no-comments
description: "Hunt a scope's comments as Comment Sicko, fix accepted findings, and offer encodings for claimed constraints. Use for /vstack:no-comments or /no-comments. In vstack a delegated implementer follows this file by path."
disable-model-invocation: true
---

> vstack copy of pstack `no-comments` (0.15.46). Local edits are listed in UPSTREAM.md. In vstack this is delegated work, because it edits product files. The manager (the v-mode chat) does not run the steps: it routes the request through v-mode (`<vstack>/skills/v-mode/SKILL.md` "그 밖의 요청") and delegates it (`<vstack>/skills/v-mode/delegate.md` "주석 정리"). "You" below is the implementer. vstack spawns no Comment Sicko subagent. You start in a fresh session and did not write these comments, so you play Comment Sicko yourself, and a reviewer of another family audits the hunt ([review-check.md](review-check.md)).

# No comments

Hunt as Comment Sicko. Act on accepted findings.

Defer to Comment Sicko's fresh perspective. Judge each comment by [comment-sicko.md](comment-sicko.md), not by how reasonable it sounds.

## Scope

Use the files or the diff range the spec names. A diff range means the lines it added or changed. If the spec names neither, ask the manager before you touch anything. A comment the spec's project rules require stays, whatever the keep list says.

## Steps

1. Read [comment-sicko.md](comment-sicko.md) and hunt the scope as Comment Sicko. Do not restate its rules. Delete what it kills and commit the deletions alone, so that commit changes comments and nothing else. Two kinds of kill wait: a suppression marked `MUST KILL` leaves in the commit that fixes its symbol (step 4), and a constraint comment leaves in step 5. Keep the hunt's report (touched files, deletion count, `MUST KILL` flags, skips) for step 6.
2. Inspect the hunt's report and diff the way the reviewer will. Reject application-code edits, scope escapes, exception-protected deletions, misstated `MUST KILL` reasons, and flags that treat kept intentional code as guilty. Reshape flags on our-code surprises stay actionable. Do not restore those comments. A keep survives only with proof it is about something we cannot change. Audit missed scoped lint and TypeScript suppressions. Correctness or safety suppressions stay actionable `MUST KILL`s. Restore deletions only with exact exceptions and scoped proof. Before accepting thin `IMPORTANT` or `do not remove` kills or keeps, trace their symbol or read its history. If a kill is ambiguous, do not restore. If a keep is refuted or still ambiguous, delete it. Fold what this audit changes into the comment commit before you go on. After a review, fix a finding in a new commit instead.
3. Fix trivial accepted flags directly by deleting a dead path, dropping a parameter, or using the real API. If any fix needs a shape, sketch it once for the accepted set and surrounding code: the data shape first, then the functions that change. Stop at the sketch. If the shape crosses a module boundary, changes a public interface, or leaves the scope, do not build it. Ask the manager with the sketch, build it only if the answer says to, and otherwise report the flag open. A shape that stays inside those limits is implemented in step 4.
4. Implement the smallest root-cause fix in scope, one commit per flag. Remove every named workaround. If the root cause is out of scope, land the smallest in-scope fix and report the rest open. A flag left open keeps its suppression. [principle-fix-root-causes](../principle-fix-root-causes/SKILL.md) and [principle-redesign-from-first-principles](../principle-redesign-from-first-principles/SKILL.md) guide intent only. Neither authorizes widening the fence nor fixing instances outside it. Never bolt on symptom guards.
5. Constraint comments say `do not remove`, `do not change wording`, or `talk to X before changing`. Leave keeps about things we cannot change. Offer the cheapest in-scope type, runtime, test, or CI lint. Approval is the user's. If the spec pre-approves encodings, go on. If it says to ask, send every offer in one `ask` to the manager and end the turn. If it says not to encode, treat every offer as declined. If approved, encode then delete, one commit per constraint. Otherwise delete, report the constraint open, and sketch out-of-scope work.
6. Report, in the spec's completion report, the deletion count, the comments you kept and the keep clause each one stands on, restored comments, every `MUST KILL` flag with its symbol and whether it is fixed or open, sketches, fixes, encoding offers, encodings, unenforced constraints, and other open work.
