# Week 1 — GroundOps: report, learnings and findings

**Completed:** 2026-12-08 · **Lessons:** GRO-L01, GRO-L02, GRO-L03 (read, exit checks answered below) · **Labs:** GRO-LAB01 and GRO-LAB02 (both executed end to end)

**Where it ran:** a cloud Linux container, Ubuntu 24.04.5 x86_64. I used the course's exact pinned toolchain: uv 0.13.1, CPython 3.14.8, FastAPI 0.143.2, Uvicorn 0.54.0, Node 24.22.0, npm 11.19.1, React 19.3.1, Vite 8.3.4 and @vitejs/plugin-react 6.1.2. The browser was headless Chromium driven by Playwright (`../tools/browser_check.js`). It clicked **Check API** once per step and saved what DevTools would show: the request URL, status, `Origin`, `access-control-allow-origin`, the response body, Console messages and a screenshot of the page.

## What I did

| Task | Result | Evidence |
|---|---|---|
| Install pinned API env (`uv python install 3.14.8`, `uv sync`) | PASS. `uv.lock` was generated and the versions matched the matrix exactly. | `evidence/GRO-LAB01-evidence.txt` |
| Install the frontend (`npm i`, `npm ls --depth=0`) and build it for production (`npm run build`) | PASS. `package-lock.json` was generated, the 4 direct pins matched, the build produced 222 kB of JS (69.6 kB gzip) and npm reported 0 vulnerabilities. | `lockfiles/` |
| Direct API checks (`/health`, `/api/status`, with and without Origin) | PASS. All returned 200, and only the Origin request got `access-control-allow-origin: http://127.0.0.1:5173`. | LAB01 evidence |
| Browser trace of one click | PASS. `GET http://127.0.0.1:8000/api/status` returned 200 with the allow-origin header and the JSON body, and the UI showed **Response received**. The matching API log line was there and the Console had no errors. | `GRO-LAB01-browser.json`, `GRO-LAB01-ui.png` |
| LAB02 Scenario A (frontend points at :8001) | The fault reproduced, was diagnosed and fixed, and passed the check afterwards. | `A-before-*`, `A-after-*` |
| LAB02 Scenario B (API stopped) | The fault reproduced, was diagnosed and fixed, and passed the check afterwards. | `B-before-*`, `B-after-*` |
| LAB02 Scenario C (API allows `localhost` origin only) | The fault reproduced, was diagnosed and fixed, and passed the check afterwards. | `C-before-*`, `C-after-*` |
| Cleanup | Both ports were free afterwards (`lsof` showed no listener). | end of each evidence file |

## LAB02 comparison table (built from my own observations)

| Row | A: wrong target | B: API stopped | C: origin mismatch |
|---|---|---|---|
| Frontend renders | yes | yes | yes |
| Direct :8000 request | 200 OK | `curl: (7) Failed to connect` | 200 OK |
| Actual browser target | `127.0.0.1:8001` | `127.0.0.1:8000` | `127.0.0.1:8000` |
| HTTP status available to browser | none (`ERR_CONNECTION_REFUSED`) | none (`ERR_CONNECTION_REFUSED`) | none to JS (`ERR_FAILED`) |
| allow-origin header | not shown | not shown | **missing** (server allowed `localhost` only) |
| Server log | no line (nothing on 8001) | no line (no process) | **`GET /api/status 200 OK` logged** |
| UI text | "Failed to fetch" | "Failed to fetch" | "Failed to fetch" |
| Minimal correction | delete `frontend/.env.local` and restart Vite | restart Uvicorn | restart with `ALLOWED_ORIGINS=http://127.0.0.1:5173` |

## Lesson exit checks (my answers)

- **GRO-L01:** "I will not treat a page rendering as proof the API path works unless I also verify the browser's own request: its URL, status and allow-origin header, the response body, and the matching server log line, from the real origin `http://127.0.0.1:5173`."
- **GRO-L02:** "curl got 200" only proves that a non-browser caller with no CORS enforcement reached the route on this host. It does not prove the browser targets that URL, that the response carries an allow-origin header for the page's origin, or that React rendered it. Scenario C shows the gap: curl got 200 while the browser was blocked.
- **GRO-L03 Q1:** No. Exit 0 means the command finished. Health has to be checked at the listener, route, contract and end-to-end levels.
- **Q2:** No. In Scenario C the API was up and logged 200. The browser refused to let JS read the response.
- **Q3:** No. "Resolved by restart" is the fix, not the cause. Why the process died is still unknown, and a recurrence control is needed.
- **Q4:** No. Valid YAML that passes lint says nothing about whether the permissions are justified. Broad write access needs a least-privilege review first.

## Learnings

1. **The same symptom can come from different causes.** All three faults showed the same UI text, "Failed to fetch". Only the request URL, the direct curl result and the server log separated them.
2. **A and B look identical in the browser.** Both give `ERR_CONNECTION_REFUSED` with no status. What tells them apart is the target port, which is visible in the page facts and the Network URL.
3. **CORS is enforced in the browser, not by the server.** In C the server received the request and returned 200. The browser blocked the read because the allow-origin header was missing. If you only look at server logs, you'd wrongly conclude the API is fine.
4. **`localhost` and `127.0.0.1` are different origins**, even though both reach the same machine.
5. **Vite reads env files only at startup.** Changing `.env.local` did nothing until Vite was restarted. `VITE_*` values end up in the public bundle, so they must never hold secrets.
6. **Evidence follows a ladder**: process up, then listener, then route, then contract, then end to end. Each rung proves only its own claim.

## Findings about the course material

- **New validation evidence:** the course's own records only cover macOS arm64. This run shows the exact pins installing, building and passing every LAB01/LAB02 check on **Linux x86_64 (Ubuntu 24.04)**. The generated `uv.lock` and `package-lock.json` are in `lockfiles/` if the maintainer wants a starting point. They should still regenerate their own before release.
- **Tooling gotcha:** Playwright's `request.headers()` leaves out the browser-added `Origin` header; you need `allHeaders()`. My first LAB01 capture shows `origin: null` for this reason. The later LAB02 captures are correct.
- `Track_II_Course_State.md` and `README.md` still say only Week 1 exists ("last updated 2026-10-16"), but Weeks 2–3 are published. The state file is stale.
- **Not tested:** a manual DevTools/screenshot routine by a human, Windows/WSL, novice timing, and anything involving TLS, auth, proxies or the cloud.
