# Week 3 — GitGraph: report, learnings and findings

**Completed:** 2026-12-08 · **Lessons:** GRA-L01, GRA-L02 (read, exit checks answered below) · **Labs:** GRA-LAB01 and GRA-LAB02 (both executed end to end)

**Where it ran:** Linux, Git 2.43.0, in a clean environment (`../tools/cleanenv.sh`). Both labs used the **inherited route**: the source was my Week 2 repository (`dbe784e` then `d9f57c3`), so its history was carried forward, not re-created. The lab's interactive `read -p` prompts were filled in by the script. `RECOVER_ID` was taken from the reflog line `commit: recovery lab: add temporary note`, exactly as a learner would copy it.

## What I did

### GRA-LAB01 — divergent history, merge compared with rebase

| Step | Observation |
|---|---|
| Diverge | `feature/health-contract` got `18fe5c6` and `main` got `e919a4b`. The merge-base is `d9f57c3`, and the ahead/behind count is `1 1`. |
| Merge clone | `6adcc5d` is a merge commit with **two parents** (`e919a4b`, `18fe5c6`). The original feature commit ID is preserved. |
| Rebase clone | The feature commit was **rewritten** from `18fe5c6` to `fb27edd` (one parent `e919a4b`). `main` then moved forward with `--ff-only`. |
| Compare | The merge tree and the rebase tree are both `c3759636…`: **PASS, identical snapshots, different histories.** |

### GRA-LAB02 — rejected push, conflict and recovery

| Step | Observation |
|---|---|
| Setup | A bare `remote.git` with two clones, Alice and Bob |
| Alice pushes | remote `main` moves from `825c7a7` to `74ea8aa` |
| Bob pushes his own edit | `! [rejected] main -> main (fetch first)`, exit 1. Nothing on the remote was lost. |
| Fetch | `ahead 1, behind 1` |
| `rebase origin/main` | CONFLICT in `ops/release-status.txt`. Stages `:1` base, `:2` Alice's (the new base) and `:3` Bob's were all inspected. |
| Resolve | Merged both facts into one file instead of picking a side: `integration-pending-verification` plus both evidence lines. |
| Continue and push | `f74fcef` (parent `74ea8aa`). The push succeeded and the remote tip equals the local HEAD. |
| Recovery drill | A temp commit `dc03f4a` was made, then `reset --hard HEAD~1` "lost" it. It was found in the reflog, saved as the branch `rescue/recovered-note` and restored. The file content was verified. |

Evidence: `evidence/GRA-LAB01-evidence.txt`, `evidence/GRA-LAB02-evidence.txt` (every block, command and output, all with exit 0 except the two failures the lab expects: the rejected push and the conflicting rebase).

## Exit-check answers

**GRA-L01**
1. Only the checked-out branch's ref moves, because HEAD points to it. `main` isn't checked out, so it stays where it is.
2. A fast-forward is possible when the current tip is an ancestor of the target, so no divergence exists. That's why `--ff-only` worked after the rebase.
3. A merge adds a new commit on top and leaves existing commits untouched. A rebase re-creates commits on a new parent. Commit IDs hash their parent, so the IDs must change: `18fe5c6` became `fb27edd`.
4. A rebase that builds proves the combined code compiles. It doesn't prove the behaviour is correct, that the tests pass, or that nobody else depended on the old IDs.
5. The right question is "Who may already rely on these IDs?" Git will always let you rewrite. Whether you should depends on who else has the old commits.

**GRA-L02**
1. `git status` shows whether a rebase or merge is in progress. `git diff --name-only --diff-filter=U` lists the unresolved paths.
2. "Take ours everywhere" silently discards the other person's change. Here it would have lost Alice's API evidence. A resolution has to reflect what both sides meant.
3. A non-fast-forward rejection protects commits on the remote that you don't have yet. To check, fetch and compare the graph (`rev-list --left-right --count`), then after the push confirm that the remote tip descends from both.
4. The reflog can recover commits your **local** refs pointed to recently. It can't recover edits that were never committed, entries past their expiry, or anything from another clone.
5. Once a bad commit is shared, `git revert` adds an undo commit and keeps everyone's history valid. A reset rewrites the branch out from under collaborators. Use reset only on private, unpublished history, like the lab's disposable demo.

## Learnings

1. **A branch is a 41-byte pointer, and history is a DAG** (a directed graph of commits). Most Git "magic" is just pointers moving.
2. **Merge and rebase can produce the same files with different histories.** The equal tree IDs prove it. Pick based on the audience: merge keeps the record, rebase keeps a linear history but rewrites IDs.
3. **A rejected push is a safety feature, not an error to force past.** The fix is fetch, integrate, verify, push. Never reach for `--force` here.
4. **Conflict stages `:1`, `:2` and `:3` turn a scary conflict into three readable files.** During a rebase, "ours" (`:2`) is the upstream base, which is the reverse of what people expect.
5. **`reset --hard` is less destructive than it looks when the work was committed.** The reflog plus a rescue branch brought it back. Uncommitted work has no such safety net.

## Findings about the course material

- Both labs worked cleanly on the inherited Week 2 route with Git 2.43.0. The rebase-conflict flow (`GIT_EDITOR=true git rebase --continue`) worked without opening an editor.
- **The ours/theirs inversion during a rebase** is the most likely place for learners to get confused. The lab shows stages `:2` and `:3`, but a one-line callout ("during rebase, `:2` is the branch you're rebasing onto") would prevent mistakes.
- **The recovery step relies on a human copying an ID from the reflog.** That works, but a helper such as `git reflog --format='%H %gs' | grep 'recovery lab'` would make it less error-prone. That's what my script used.
- **Same-second timestamps:** with scripted runs every reflog entry shares one timestamp, which makes `--date=local` ordering useless. Learners typing by hand won't notice, but automated checks should rely on entry order, not time.
- **Weeks 4–18 are not in the repo yet**, so Week 3 is the furthest anyone can complete today.
