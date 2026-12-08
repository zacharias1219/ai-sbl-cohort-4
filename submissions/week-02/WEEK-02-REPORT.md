# Week 2 — GitCore: report, learnings and findings

**Completed:** 2026-12-08 · **Lessons:** GIT-L01, GIT-L02 (read, check-your-understanding answered below) · **Labs:** GIT-LAB01 and GIT-LAB02 (both executed end to end)

**Where it ran:** Linux, Git 2.43.0, Bash 5.2.21. The course records 2.47.3 for Linux. Every `bash` block in each lab was run in order by `../tools/runlab.py`, and each block's command and output were logged. Steps that only apply when resuming after a break were skipped.

## What I did

| Task | Result | Evidence |
|---|---|---|
| GIT-LAB01 attempt 1 | **STOP, correctly.** The inherited-Git-context guard fired because the container injects `GIT_CONFIG_COUNT`/`GIT_CONFIG_KEY_*` for its proxy. | `evidence/GIT-LAB01-attempt1-guard-stop.txt` |
| GIT-LAB01 attempt 2 (clean env, `../tools/cleanenv.sh`) | PASS on all blocks | `evidence/GIT-LAB01-evidence.txt` |
| Calculate without storing | `hash-object` gave `456b53e…`, and `cat-file -e` said the object was **missing** | block 8–9 |
| Store and inspect | `blob`, 13 bytes, `same payload` | block 10–11 |
| Same bytes, different filename | Same blob ID (PASS) | block 14 |
| One `!` added | New ID `4843b67…` (PASS) | block 16 |
| Hand recompute | `printf 'blob 13\0same payload\n' \| sha1sum` gave `456b53e…`, which matches Git | end of file |
| GIT-LAB02 | PASS on all blocks | `evidence/GIT-LAB02-evidence.txt` |
| Baseline commit | `dbe784e`, root tree `e4b408c`, 10 files | block 15–18 |
| Path → blob | `HEAD:frontend/src/App.jsx` resolved to blob `677f1fc…` | block 19 |
| HEAD → ref → commit | `HEAD` points to `refs/heads/main`, which points to `dbe784e…` | block 20 |
| Edit without commit | HEAD and main **unchanged** (PASS) | block 24 |
| Second commit | `d9f57c3`, parent `dbe784e` (PASS) | block 27 |
| Structural sharing | Between the two commits only the `README.md` blob changed. The `backend` and `frontend` tree IDs are identical. | end of file |

## Check-your-understanding answers

**GIT-L01**
1. The **tree** records filenames. The blob IDs are identical because a blob is only the bytes; I proved this in block 14.
2. `hash-object` without `-w` only calculates the ID. Block 9 showed the object was not in the database. Retrieval has to be checked in the database the consumer actually uses.
3. Compare the bytes (`cmp`, `xxd`) and re-hash. A changed ID proves the bytes changed. It says nothing about whether the change matters.
4. `cat-file -p` shows that this database holds the object with that content. It does not show that the object was built, reviewed, deployed or is running.
5. SHA-256 repositories use 64-character IDs, so `rev-parse --show-object-format` is the reliable check. Mine reported `sha1`.

**GIT-L02**
1. The **tree** connects a path to a blob. A blob has no name.
2. Commit IDs also hash the parents, author, committer, timestamps and message. Same tree plus different metadata gives a different ID. Week 3 shows this directly: the rebase and merge results had the same tree but different commits.
3. HEAD, `refs/heads/main` and the commit ID stay the same until you commit. I verified this in block 24.
4. In branch-attached state, `HEAD` is a symbolic ref to `refs/heads/main`, and that ref holds the commit ID.
5. `main` is a name that can move. A release needs the resolved full commit ID plus the artifact digest, or the evidence can mix two snapshots.
6. Open questions for Week 3: what happens when two branches move independently, what a commit with two parents means, and what rewriting does to IDs.

## Learnings

1. **An object ID names content.** It does not prove the content is stored anywhere you can reach. "Calculated" and "stored" are different states, and you have to test the second one.
2. **A blob ID is just `sha1("blob <size>\0" + bytes)`.** I reproduced it with `sha1sum`, so there's nothing magic in it.
3. **Git stores snapshots, and unchanged parts are reused.** A one-line README change created one new blob, one new root tree and one new commit. Everything else is shared.
4. **The layers are distinct:** working tree, then index, then commit, then ref, then HEAD. Editing a file moves nothing until you commit.
5. **Guard clauses work.** The lab's environment check caught a real inherited Git setting on its first run.

## Findings about the course material

- **The environment guard is strict and fires on common setups.** `GIT_CONFIG_COUNT` is set by many CI runners, dev containers and corporate proxy setups. The lab's only route is "get setup support". It would help to add a documented, lab-local escape such as `env -u GIT_CONFIG_COUNT …` or `env -i`, with a note on what it changes.
- **Version drift is harmless here:** everything behaved identically on Git 2.43.0, which is older than the recorded 2.47.3.
- The folder name `week-02-gitcore-gitgraph` suggests it covers GitGraph too, but GitGraph is Week 3 in the course map. This is a minor naming inconsistency.
- The lab says to record full IDs, but the evidence template doesn't prompt you to record `--show-object-format` alongside them. Adding that would make the record complete.
