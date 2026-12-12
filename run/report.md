# Run report

- Models: implementation `aillm/qwen4-35b` (per-step output limit 64,000 tokens); every other session `aillm/qwen4-35b` (64,000 tokens)
- Branch `qwen4-35b/run-1`; machine profile `framework13-strix-point`
- Harness: f8aebb0 (from the start)
- Started 2026-12-11 06:10 MDT; finished 2026-12-12 01:07 MDT
- Preflight: gpu ANGLE (AMD, AMD Radeon 890M Graphics (radeonsi gfx1150 LLVM 20.1.2), OpenGL ES 3.2), text ok, image ok, ocSecs 15, tgTps 49.4, ppTps 532, ppTokens 979, nCtx 524288, ocOutput 64000, ocContext 300000
- Model time (sessions): 17.8 h; budget 42.0 h
- Tokens: 1,978,525 in, 1,403,807 out

## Outcome

- Initial plan: 10 tasks, 21 h estimated
- Tasks: 12 done, 0 skipped, 1 split; 3 added after planning (growth to 1.30x)
- Done tasks: 23.0 h estimated, 14.9 h actual in all sessions (ratio 0.65), of which 8.1 h implementation
- Send-backs by the reviewer: 0; rethinks: 0; checks corrected: 0; changes reverted by the guard: 0
- Earlier checks retired: t006-hawk-patrol "hawkState reads patrol" (by t007), t006-hawk-patrol "hawk stays near patrol altitude (~55)" (by t007), t006-hawk-patrol "hawk circles over the field (radius stays within ~25..115 of the centre)" (by t007), t006-hawk-patrol "patrol speed near 12 (chord estimate over 10 s; the hawk moves)" (by t007), t005-obstacle-view "no bird is inside any obstacle cylinder volume" (by t011a)
- Reaching for earlier runs' work (archive, other runs' git history): none seen
- Rewinds requested by notes: none
- Final reviews: round 1: done
- Final build: frame time 0.81 ms median at 1920x1200 (limit 16.7 ms); startup 0.2 s (limit 15 s); all regression views pass

## Tasks

| Task | Title | Outcome | Estimate | Actual, all sessions | Implementation | Attempts | Send-backs | Notes |
|---|---|---|---|---|---|---|---|---|
| t001 | Minimal page, test contract, dusk sky and field | done | 1.5 h | 1 h 12 min | 46 min | 1 | 0 |  |
| t002 | Starling model as one InstancedMesh | done | 1.5 h | 36 min | 17 min | 1 | 0 |  |
| t003 | Flocking simulation with spatial hash | done | 3 h | 1 h 6 min | 48 min | 1 | 0 |  |
| t004 | Auto-tracking camera and manual override | done | 2 h | 1 h 43 min | 1 h 7 min | 1 | 0 |  |
| t005 | Obstacles with analytic avoidance | done | 2 h | 1 h | 30 min | 1 | 0 |  |
| t006 | Hawk model, patrol and the stats object | done | 2 h | 1 h 21 min | 48 min | 1 | 0 |  |
| t007 | Hawk attacks, catch and respawn, starling panic | done | 3 h | 1 h 39 min | 47 min | 1 | 0 |  |
| t008 | Debug panel | done | 1.5 h | 1 h 15 min | 28 min | 1 | 0 |  |
| t009 | Dusk look pass | done | 2 h | 1 h 3 min | 37 min | 1 | 0 |  |
| t010 | Performance and aliveness tuning | done | 2.5 h | 2 h 11 min | 1 h 33 min | 1 | 0 |  |
| t011 | Randomize the hawk's starting position | split | 1 h | 2 h 8 min | 54 min | 2 | 0 | into t011a,t011b |
| t011a | Randomize the hawk's starting patrol angle | done | 1 h | 54 min | 15 min | 1 | 0 |  |
| t011b | Make the randomized hawk start observable and schedule-checked | done | 1 h | 52 min | 12 min | 1 | 0 |  |

## Sessions by phase

| Phase | Sessions | Time | Tokens in | Tokens out | Timeouts | Overflows | Capped steps |
|---|---|---|---|---|---|---|---|
| initial-planning | 1 | 12 min | 14,585 | 18,449 | 0 | 0 | 0 |
| plan | 13 | 5 h 56 min | 484,848 | 476,701 | 0 | 0 | 0 |
| implement | 14 | 9 h 1 min | 836,368 | 675,041 | 0 | 0 | 0 |
| verdict | 12 | 51 min | 208,996 | 73,205 | 0 | 0 | 0 |
| replan | 12 | 28 min | 259,403 | 35,928 | 0 | 0 | 0 |
| dispute | 1 | 14 min | 36,332 | 20,953 | 0 | 0 | 0 |
| split | 1 | 30 min | 33,940 | 50,617 | 0 | 0 | 0 |
| final-review | 1 | 19 min | 34,071 | 30,782 | 0 | 0 | 0 |
| showcase | 1 | 19 min | 69,982 | 22,131 | 0 | 0 | 0 |

"Capped steps" hit the model's per-step output limit (opencode's `limit.output`: 64,000 tokens for implementation, 64,000 tokens for every other session): one long stretch of reasoning cut off before any action.

## Session statistics

- Sessions with statistics: 56; model requests (steps): 1,333; tool calls: 1,758; check runs: 105
- Reasoning: about 82% of the output (by characters)
- Largest context: 168,509 tokens; compactions: 0; longest single step: 13 min
- Generation speed, median of sessions: 28.55 tokens/s as the server measured it; 27.3 tokens/s of step time; prompt processing 459.5 tokens/s
- Speculative decoding (MTP): 58% of 1,454,064 drafted tokens accepted
- Implementation sessions: median time to the first code edit 17 min

## Open questions

None.

## Final LESSONS.md

> # Lessons
> 
> - Check views are isolated page loads: localStorage does not carry between
>   views, so a cross-load property cannot be compared across two views.
> - (machine) three.js r187 injects `linearToOutputTexel` into every non-raw
>   ShaderMaterial's fragment prefix; a shader writing linear colour ends with
>   `#include <colorspace_fragment>`.
> - `three/addons/libs/lil-gui.module.min.js` (lil-gui 0.17) bundles into the
>   single-file harness build without issue.
> - The harness caps one js action (and any step() calls inside it) at ~15 s
>   of wall time: split long simulated runs across several js actions.
> - Harness `move`/`click`/`drag` coords are viewport fractions (0..1);
>   `drag` dispatches real pointer events.
> - (machine) Under harness=1 a view's frame-time median reflects steady-state
>   rendering only: synchronous step() seconds between frames did not enter it
>   (three step(20) calls measured 0.74 ms).
> - (machine) Headless Chromium's rAF is not vsync-locked here: at ~0.7 ms
>   frames the fps EMA reads ~1500; frame-time checks measure render cost, not
>   that fps.
> - (machine) r187 OrbitControls calls update() once in its constructor, aiming
>   at controls.target (default origin): a rig must re-apply its pose right
>   after. Each update() re-derives the orbit from position+target; with
>   enableDamping the leftover sphericalDelta decays by (1-dampingFactor) per
>   call, so pausing update() lets drag inertia expire.
> - A finite ground plane seams against the sky at its far edge from high
>   cameras; fog distance alone cannot melt it (the ground there is only partly
>   fogged while the sky beyond is at full horizon tone). Keep the sky's
>   below-horizon colour near the fog colour AND fade the plane's own vertex
>   alpha to 0 at its border.
> - `document.body.textContent` includes inline `<script>` source (the harness
>   bundle), so DOM-text probes must skip SCRIPT/STYLE nodes to avoid matching
>   code literals.
> - `src/sim/*.js` (flock, hawk, hash, neighbors) import only each other, no
>   three.js: the whole simulation runs headless in node for profiling and
>   gain/weight tuning; the tuning surface is `params.js` weights and gains.
> - The harness reports probe values rounded to 4 decimal places (check output
>   and result.json alike), so a literal pinned from a draft carries up to 5e-5
>   of rounding error per component.
> - A task's retire.json is honoured from that task's check-lock onward (the
>   runner records `retired` events in run/state.tsv at lock time); one written
>   after the lock, e.g. after a dispute ruling, is not applied to that task's
>   own `harness check --all` run.

## Candidates for the machine profile

Lessons the model marked `(machine)`: facts about this machine, its driver or the pinned three.js version. They are also in [`run/lessons-to-add.md`](lessons-to-add.md), ready to paste: copy the ones that hold into the machine profile by hand (see "Promoting machine facts" in the harness README).

- three.js r187 injects `linearToOutputTexel` into every non-raw ShaderMaterial's fragment prefix; a shader writing linear colour ends with `#include <colorspace_fragment>`.
- Under harness=1 a view's frame-time median reflects steady-state rendering only: synchronous step() seconds between frames did not enter it (three step(20) calls measured 0.74 ms).
- Headless Chromium's rAF is not vsync-locked here: at ~0.7 ms frames the fps EMA reads ~1500; frame-time checks measure render cost, not that fps.
- r187 OrbitControls calls update() once in its constructor, aiming at controls.target (default origin): a rig must re-apply its pose right after. Each update() re-derives the orbit from position+target; with enableDamping the leftover sphericalDelta decays by (1-dampingFactor) per call, so pausing update() lets drag inertia expire.

## Files

- Final build: [`build/index.html`](../build/index.html)
- Smaller copy for sharing, loading three.js from a CDN: [`build/cdn/index.html`](../build/cdn/index.html) (70 KB instead of 1.3 MB; smoke-checked against the final build in 1.8 s).
- Showcase: [`showcase/notes.md`](../showcase/notes.md); [debug-panel.png](../showcase/shots/debug-panel.png), [dense-6000.png](../showcase/shots/dense-6000.png), [dusk-glow.png](../showcase/shots/dusk-glow.png), [flock-close.png](../showcase/shots/flock-close.png), [flock-high.png](../showcase/shots/flock-high.png), [flock-top.png](../showcase/shots/flock-top.png), [hawk-patrol.png](../showcase/shots/hawk-patrol.png), [hawk-stoop.png](../showcase/shots/hawk-stoop.png), [obstacles.png](../showcase/shots/obstacles.png), [panic-ripple.png](../showcase/shots/panic-ripple.png), [side-field.png](../showcase/shots/side-field.png)
- Final reviews: [round 1](final-review-1.md)
- Per-task files (plans, checks, attempt logs, patches, verdicts, screenshots): `tasks/<id>/`
