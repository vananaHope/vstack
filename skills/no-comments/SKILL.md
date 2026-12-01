---
name: no-comments
description: "Spawn Comment Sicko, fix accepted findings, and offer encodings for claimed constraints. Use for /vstack:no-comments or /no-comments. In vstack an implementer follows this file by path before every review."
disable-model-invocation: true
---

> vstack copy of pstack `no-comments` (0.15.46). Local edits are listed in UPSTREAM.md. This skill edits product files, so the manager (the v-mode chat) does not run the steps. "You" below is the implementer, a worker that writes the code. You run it in two places. Before every review, on your own change: [before-review.md](before-review.md) says when and on what scope. On request, as a delegated cleanup: the manager routes it through v-mode (`<vstack>/skills/v-mode/SKILL.md` "그 밖의 요청") and delegates it (`<vstack>/skills/v-mode/delegate.md` "주석 정리"). A reviewer of another family audits the result ([review-check.md](review-check.md)).

# No comments

Spawn Comment Sicko. Act on accepted findings.

Defer to Comment Sicko's fresh perspective.

## Scope

Use the files or the diff range the spec names. A diff range means the lines it added or changed. If the spec names neither, ask the manager before you touch anything. A comment or suppression that the spec's project rules or its recipe require stays, whatever the keep list says.

## Steps

1. Spawn the `comment-sicko` subagent (`vstack:comment-sicko` in Claude Code). Pass the scope. Do not restate its rules. Tell it to leave every change uncommitted and to touch nothing outside the scope. Note `HEAD` before you spawn it, and treat a report that moved `HEAD` as rejected. If your tool cannot spawn it by name, read [its definition](../../agents/comment-sicko.md), hunt the scope as Comment Sicko yourself, and say so in the report. Do not spawn another kind of subagent in its place.
2. Inspect its report and diff. Reject application-code edits, scope escapes, exception-protected deletions, misstated `MUST KILL` reasons, and flags that treat kept intentional code as guilty. Reshape flags on our-code surprises stay actionable. Do not restore those comments. A keep survives only with proof it is about something we cannot change. Audit missed scoped lint and TypeScript suppressions. Correctness or safety suppressions stay actionable `MUST KILL`s. Restore deletions only with exact exceptions and scoped proof. Before accepting thin `IMPORTANT` or `do not remove` kills or keeps, trace their symbol or read its history (`git log -S`, `git blame`). If a kill is ambiguous, do not restore. If a keep is refuted or still ambiguous, delete it. Revert and rerun one rejected report with the failure named. Reject a second, revert it, and report the hunt failed and open. Commit the accepted deletions alone, so that commit changes comments and nothing else. A suppression marked `MUST KILL` leaves in the commit that fixes its symbol (step 4).
3. Fix trivial accepted flags directly by deleting a dead path, dropping a parameter, or using the real API. If any fix needs a shape, sketch it once for the accepted set and surrounding code: the data shape first, then the functions that change. Stop at the sketch. If the shape crosses a module boundary, changes a public interface, or leaves the scope, do not build it. Report the flag open with the sketch. A shape that stays inside those limits is implemented in step 4.
4. Implement the smallest root-cause fix in scope, one commit per flag. Remove every named workaround. If the root cause is out of scope, land the smallest in-scope fix and report the rest open. A flag left open keeps its suppression. [principle-fix-root-causes](../principle-fix-root-causes/SKILL.md) and [principle-redesign-from-first-principles](../principle-redesign-from-first-principles/SKILL.md) guide intent only. Neither authorizes widening the fence nor fixing instances outside it. Never bolt on symptom guards.
5. Constraint comments say `do not remove`, `do not change wording`, or `talk to X before changing`. Leave keeps about things we cannot change. Offer the cheapest in-scope type, runtime, test, or CI lint. Approval is the user's, and you run unattended, so the spec carries it. If the spec pre-approves encodings, encode then delete, one commit per constraint. If it says to ask, send every offer in one `ask` to the manager and end the turn. If it says nothing or says not to encode, delete, report the constraint open, and sketch out-of-scope work.
6. Report, in the spec's completion report, the deletion count, the comments kept and the keep clause each one stands on, restored comments, reruns, every `MUST KILL` flag with its symbol and whether it is fixed or open, sketches, fixes, encoding offers, encodings, unenforced constraints, and other open work.
