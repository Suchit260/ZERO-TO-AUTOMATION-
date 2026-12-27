# Development log

## Public desktop downloads

The [web game](https://zero-to-automation.vercel.app/) offers **Download** in the header and **Download desktop game** in the main menu. The desktop app hides both controls. GitHub hosts the five [v1.0.1 builds and checksums](https://github.com/Suchit260/ZERO-TO-AUTOMATION-/releases/tag/v1.0.1). None of the installers are part of the web game's offline cache.

For the next release, publish and verify the assets before updating the version in `src/DesktopDownloads.tsx`, the download size, README links and expected filenames in `tests/game.spec.ts`. Check the live Windows download against the release checksum. The Chrome test covers responsive layout, keyboard focus and link destinations. The Electron test checks that the download control stays hidden.

## Windows 1.0.1

The 1.0.0 default per-user install inherited AppContainer entries that prevented Electron's sandbox from reading its own files. Setup now grants the Windows ALL APPLICATION PACKAGES group inheritable read/execute rights only on the default per-user game directory. A setup error stops the installer if the grant fails. The Windows workflow runs the actual installer, checks the directory, executable, ICU data and app archive permissions, then runs the installed binary in isolated profiles.

On the test laptop, three accelerated 1.0.0 launches reported four unexpected GPU exits in total. Three comparable launches with acceleration disabled reported zero. Windows now defaults to software rendering before Electron becomes ready. The View menu supports opting in to acceleration. An accelerated session consumes the preference at startup and restores it on clean exit only if the GPU stayed healthy. macOS and Linux keep their existing graphics settings.

Upgrading to the default location preserved the save hashes and parent directory permissions. Both shortcuts pointed to the upgraded executable. Seven offline 1.0.1 launches reported no GPU failures. The checks included three launches with a deliberate damaged test save, then a second recovery run and a playthrough of the mode selectors, editor, interruption, science imports, SQL, fullscreen and world movement. The three desktop tests exercise the recovery policy, native storage and development-mode controls. The 25 simulation tests passed. The development test checks the active script before exporting after a run where the wrong tab was saved.

The 1.0.1 portable executable launched directly from Games, ran the opening command offline, saved and closed with exit code 0. The development suite also toggled the native acceleration menu, simulated a GPU failure notification and verified the next session would use software. Two subsequent script export tests selected and saved the expected file.

### Earlier desktop distribution checks

Windows and Linux uploaded installers and checksums for 680ea34. Windows passed both offline launch suites. GitHub cancelled the macOS job before checkout because it could not allocate a hosted ARM runner. The workflow now requests an Intel Mac and builds a universal DMG for both architectures. Packaging checks are separate from gameplay tests on a physical Mac.

## Desktop integration

The repository supplied for the desktop conversion was empty. The existing web game was preserved on main at af5e58e before branching. Electron has its own locked dependencies and uses the Vite production assets with a packaged handbook. The application does not start a server. The sandboxed renderer receives a narrow preload bridge. Game code and the Python worker have no direct Node integration.

Development-mode checks passed for isolated offline science imports, native script and campaign file operations, Monaco editing, code execution, stepping, stopping, pause, fullscreen, capture, save on close, restart and backup recovery. The test chooses temporary file paths in place of interactive native file selection. The storage test also rejects unsupported future formats and invalid slots. See [DESKTOP.md](DESKTOP.md) for building and release procedures.

### Windows verification

- TypeScript and production builds passed. The shared browser regression ran 27 Chrome tests including the continuous campaign. All 25 simulation tests passed. The deployment project was not changed.
- On the first packaging run the Electron development driver sometimes timed out attaching to the packaged binary. The standalone test now waits for the local boot log before attaching to the renderer and uses no Node inspector. The Windows package ran the opening missions and scientific imports offline, captured the game, persisted across close, and recovered from deliberate corruption on a third launch. Recovery feedback stays in Terminal. Imports now force a snapshot even within the normal rotation interval.
- A development run sampled approximately 48 canvas draws per second after scientific packages loaded, with a 592 MiB renderer working set, a 235 MiB GPU process and 0.76% renderer CPU reported by Electron. This was one sample during packaging. Working sets can share pages. The instrumented packaged test took 43.2 seconds on its first launch and 11.6 and 8.3 seconds on relaunch. These timings include driver attachment. They are not guarantees of 60 FPS or of end-user startup time.
- The local x64 installer and portable executable are unsigned. Both were copied into the requested Games directory and their SHA-256 values checked. The installer payload was archive-tested, without performing a system installation. Automatic updates are disabled for these binaries. A live signed upgrade and native Linux/macOS gameplay remain unverified.
- The portable executable launched directly from Desktop/Games with a temporary profile, wrote a 25-tile starting save and exited with code 0. The app.asar extracted from setup matched the independently tested Windows app byte for byte. The development suite now lets Playwright find the nested Electron dependency so it synchronizes with the ready event on each of three launches. All three passed locally after this change.

## Engagement playtest

**Final verification** — The production build passed TypeScript and Vite. All 25 simulation tests passed. All 27 Chrome tests passed in two complementary groups on that same build. The continuous editor playthrough reached free play in 4.0 minutes with the first nine objectives at 1× and accelerated execution afterwards. This time measures scripted execution. A second run from the orbital transition verified all five supplied level-two settlements.

Browser coverage included 150 missions, all 38 project files, all eight side modes, all nine boss wins, and one reusable survey program across Quick play, Puzzle and Optimization. The suite also covered rewind after a failed run, edits and reloads, incomplete series, command errors, planet boundaries, field replays, saved lab checks, direct Python downloads, compact desktop layouts, debugger controls and offline play. Vite still reports a size advisory for the bundled Monaco editor. The build remains local.

### What the player sees

| Situation | What interrupted play | Change |
| --- | --- | --- |
| First movement and salvage | The avatar hid the pine. It was easy to repeat the first move by mistake. | A waypoint, offset tree and robot reaction show the result. The next goal mentions replacing the movement command. |
| Growing crops | A dry seed and a growing seed were hard to distinguish. | Seed height changes during growth. Stand on a plot for water status or remaining ticks. |
| Bad experiment | The first commands had already spent resources when a later command failed. | Rewind restores the world for another run and keeps edits, plans, errors and hint history. |
| Waiting on production | The terminal scrolled constantly. Cycle progress and individual output were unclear. | A six-tick meter, per-building effects, grouped waits and a quieter sound mix show what each batch did. |
| Upgrades and progression | Hardware and the next unlock were hard to see. | Different equipment, building effects, a short installation notice and live counts reveal the change. |
| Independent Python | Checking an algorithm returned “0 actions”. Passing versions were out of sight. | The lab shows checks, reports a failure in context, and offers the saved Python file immediately. Passing a lab no longer logs a robot action count. |
| Planetary fields | Re-entering similar commands made a reusable solution feel underused. | Players can test a single solver across a planet, compare move counts and revisit missed stars. |
| Trading network | Colony upgrades left the planets looking empty. | New settlements show buildings. Level badges, towers, lights and supply status change as the network grows. |
| Boss trials | A forbidden recharge left the attempt unwinnable. Two crops ripened out of sync. A fixed wait left the conveyor one gear short. | Retry keeps code. Live counters expose the current constraint. Tests use synchronized harvesting and a sensor-driven stopping condition. No target was reduced. |

These are design judgments from automated desktop Chrome runs, screenshots and observed game state. Real student retention, first-session learning time and enjoyment remain unmeasured. Endless mode was exercised through a production disruption and population growth. Generated layouts were sampled.

### Second pass

- Chrome reached free play through all 150 missions with the new pacing. The first nine ran at 1×. The next test used the same two-line program on three reservoirs. It passed two and missed the third. The terminal still said “Finished”, so the game now gives an explicit reason for stopping a series. The third field remained playable and rewind preserved both earned stars.
- The factory summary still cut off bread at 1366 × 768. Replaced the text with pixel resource icons, amounts and an accessible full label. Harvest effects use the actual plot indices from that batch. Production on later ticks cannot move those effects to a different plant.
- Completing a planet used to make missed move targets inaccessible. Free play now offers 60 seeded replays, retains each best result and returns to the network file. Existing saves can earn stars here. Replays do not grant XP again.
- Boss trials now retain cleared badges across fresh attempts in the same slot. Seven project files across three trials are accessible from the objective, with the existing starter and validation logic. There is no new player-code generation. The browser test programs live in the test directory.

### First pass

- Added short-range targets, personal call signs, reactive robot expressions, upgrade effects, field-specific goals, stars and the next unlock in the header. Consecutive waits after the first two animate faster without changing the simulation. A run checkpoint supports trying a different approach with the same code. Independent projects show individual check results and a direct export action. Run series reuses a player-authored program until the first miss, error or planet boundary.

- Started the first nine objectives at normal speed and replayed the full campaign using Chrome and Python programs in the editor. The baseline reached free play in 3.6 minutes with accelerated execution after the first upgrade. Mode switching, a boss, endless play and the additional workshops passed too. The timings measure automated execution, not human learning time.
- Main friction observed in the opening included the first tree vanishing behind Pip, accidentally rerunning the previous command, distant feedback in the terminal and an upgrade that barely changed the sprite. Later, automatic yields were truncated to the first item and repeated waits dominated the console. Sixty fields repeated five goal descriptions. These observations informed the changes below.

## Current local build

Play at [127.0.0.1:4173](http://127.0.0.1:4173/). There are 150 campaign missions, 38 Python project files, eight separate practice and challenge modes including the boss collection, and continued free play. The 60 planetary fields comprise twelve levels of each of five puzzle types. [README.md](README.md) contains controls, launch commands and a Python chart example.

### Earlier campaign release

TypeScript, the Vite production build, all 22 simulation tests and all 20 Chrome tests passed before the engagement changes. The production folder contained 36 files and occupied approximately 38 MB. No public deployment was made.

- The 18 focused Chrome tests completed in 2.1 minutes. These included the minimap, filtered project list, eight extra Python workshops, local audio playback with a silent WAV fixture, a boss trial, demand growth under a production disruption, separate autosaves, keyboard controls and offline scientific imports.
- The remaining two Chrome tests ran on the same build. The full 150-mission playthrough took 3.1 minutes at accelerated game speed. The independent replay from mission 67 took 1.8 minutes. Both reached the final supply objective and free play. The continuous run also checked repeat, pause, stop and persistence after refresh.
- Reproduce with `npm.cmd test`, `npm.cmd run build`, a running production preview on port 4173 and `npm.cmd run e2e`. The two longest tests can be selected with `-- --grep "entire island|orbital construction"`. The build prints a size advisory for Monaco. See the limitations below for audio and browser coverage.

## Skyworks and computing work log, newest first

- The second complete playthrough passed in 4.1 minutes, followed by a standalone test of missions 67–150 in 1.9 minutes. The release now includes a keyboard-accessible island minimap, a mission-log jump button and search across the 38 Python projects. All 22 simulation tests passed.

- Added a moving supply disruption to Endless automation, eight optional programming workshops and local soundtrack playback with independent volume. The music player accepts a local file for the current session. The previous generated track remains unavailable.
- The continuous Chrome playthrough finished all 150 objectives, returned to free play, ran a repeating program, paused and stopped it, and reloaded the save. The separate mode test originally used an ambiguous alert selector. Scoping it to the creative editor fixed the test. Mode switching, custom maps, separate saves, keyboard inspection, remapping, contrast and spaced recall passed in Chrome. Added optional workshops in algorithms, structured data and operating systems.

- Verified the 60 field puzzles across three seeds, including reset, import and recovery. A duplicate mission title was changed to Solar Surge. Chrome completed orbital construction, the five planetary expeditions, all ten trade lanes and 12 cycles of autonomy in two minutes. Game modes now have separate IndexedDB keys for each campaign slot. Sound history returned no saved clip to recover.

- Added the interplanetary economy. One hull and one engine make a ship, each ship serves two routes, and five colonies exchange five different goods. Sustainability checks require recurring deliveries and enough ongoing production for the total configured exports. Twelve launch objectives, 60 field puzzles and 12 network objectives bring the campaign to 150 entries.

- Implemented the planetary field engine. Rover paths use flood-fill reachability, ice requires valid stopping points, solar switches have reversible patterns, and cranes and tanks have distinct legal transitions. A breadth-first solver sets reference action counts except on the circuit boards, where the generation sequence supplies a beatable target. Custom maps reject impossible layouts.

- Chrome completed missions 47–66 with networking disabled. The tests exercised regression, feature engineering, forecast errors, recall and a scout policy as well as chart output. The final campaign phase will use a shared space economy, five planetary environments and a sustained autonomy test.

- Chrome played from the opening command through mission 46 and exported an actual Matplotlib figure from a separate program. Added ten science and ten AI assignments with five levels of hints and multiple input datasets each. The chart exercise checks the plotted coordinates and both axis labels.

- Chrome completed all five data center assignments, including an initial failed attempt, save restoration and verification that each passing solution could be exported. Missions 42–46 use ordinary Python, real SQLite and cooperative scheduling in the interpreter. The two workers alternate at yield points.
- Started the science chapter. Downloaded and verified NumPy, Pandas, Matplotlib and their transitive dependencies against Pyodide’s lockfile. The game starts with the smaller runtime and loads the science libraries when first requested. Added PNG display and export.

- **Milestone 3 complete.** Chrome played 41 missions in two minutes. The Python route planner matched the 14-energy optimum, compared with 30 for the shortest path. A separate 1024 × 768 run loaded a legacy save, rejected a blocked flight without consuming cargo, and restored an airborne drone. Chrome also executed SQL after a fully offline reload.
- **Milestone 4 started.** Added five data center assignments and behavioral checks. The worker now exercises two independent objects, a subclass, seeded SQLite tables, arrival-aware scheduling and two interleaved iterators. The main script can query a snapshot of actual flights using open_flights().

- Integrated missions 34–41, machine and flight inspection, the Skyworks map and the interactive Flight lab. Added a campaign playthrough that computes a least-energy route in the editor with Python’s heapq. Browser verification in progress.
- All 18 simulation checks passed. Added coverage for invalid orders, station relocation, limited power, weighted path costs, invalid flights and round trips resumed at every saved step.

- Reviewed the existing delivery queues, simulation clock, 33-mission campaign and save loader. The new factory will share island stock and receive foundry deliveries. The next programming chapter will use a local SQLite build. Downloaded the CPython 3.12 SQLite wheel for Pyodide 0.27.7 and verified its SHA-256 against the installed package lock.
- Chrome successfully ran an SQLite query using the locally bundled wheel. Implemented the Skyworks simulation with machine placement, four-tick batches, shared inventory, flight costs, weighted pathfinding and version 1 save migration. Artwork and campaign integration follow.

## Automation and industrialization work log

- Reviewed the existing 20 missions, save format, Python bridge, manufacturing and browser tests. Extended the campaign in place so completed saves can proceed. The foundry and the island share one simulation clock and Python worker.
- **Milestone 2 complete.** The interactive research tree uses the same dependencies as installation. Python can pause and restart machines and read 12 recent production batches. Missions 21–25 combine stock control, automatic replanting, the quarry, synchronized supply and shipping. Existing saves default to both lines running. All seven simulation tests passed. Played the 25 missions through the editor in Chrome, verified the production history and checked the research view. A test selector that matched both a mission and an upgrade was narrowed to the exact upgrade name.
- **Milestone 3 playable chapter.** Added the 9 × 7 foundry, a directed conveyor network, plate hopper, gear press, dispatchable couriers Moss and Ash, and missions 26–33. Twelve simulation tests passed, including collision handling and deterministic restore during a delivery. Chrome played two deliveries in 12 and 10 steps. A Python breadth-first search matched the 10-step optimum. The scheduling challenge, reload and free play passed after correcting the test driver’s targeting of a scrolled editor.
- Added a search replay for the foundry floor and two standalone exercises for stable sorting and grid search. Expanded the regression suite to load saves from before the manufacturing controls were added.
- **Release verification** — TypeScript and the production build passed. All 13 simulation tests and 9 Chrome tests passed against the local build. The browser suite ran for 1.9 minutes with no reported page or console errors. Verified migration from mission 20, line settings after reload, the 33-mission campaign, recovery from a jam, collision handling on a 1024 × 768 viewport, both portfolio additions, and offline execution. On the current floor, breadth-first search checked 45 cells and returned 10 moves. Depth-first search checked 22 cells and returned 18 moves. Those counts depend on layout and neighbor order.

## Playable release

**Milestone 1 is playable end to end.** The game opens directly on the island with the first command loaded. The logo and hamburger button both open the main menu. No introduction blocks a first run.

- The initial 5 × 5 map contains renewable timber, stone deposits, wheat and a buried relay. The player can farm, mine, build shelter, recharge, repair and upgrade Pip.
- Original pixel sprites, animated movement, impact particles, resource labels, day and night, rain, machine animation, Web Audio effects, volume, mute, reduced motion and shake controls are implemented.
- The 15 island missions evaluate world state. Optional hints progress from a simpler objective through a partial program. The mission log records ticks, hints and XP. There are three local save slots, JSON transfer, planning notes, script tabs, terminal input and Python export.
- The debugger supports line stepping, pause, resume, variable snapshots, call stack, robot location and recent execution history. World sensors read current state. The terminal explains common Python exceptions and action errors.

**Milestone 2 covers missions 16–25.** A repaired relay unlocks repeating scripts. A survey beacon expands the island to 7 × 7. Select nodes in Upgrades to inspect prerequisites, available stock and installation costs. A factory link, seed bank and quarry rig automate gathering and processing. The Inventory panel shows a rolling production history and highlights the effect of line controls. Missions teach functions, arguments, return values, periodic work, while loops, stock management and continuous production. An older completed campaign resumes at Grain Reserve.

**Milestone 3 covers missions 26–41.** Ship supplies to unlock the 9 × 7 foundry. Program conveyors, feed plates and dispatch Moss and Ash. The report shows delivery costs, wasted moves and blocked steps. The Route lab compares BFS and DFS. Skyworks adds four movable machines, two power budgets, a production queue and a freight drone. The Flight lab compares BFS, Dijkstra and A* on a weighted grid. The best delivery costs 14 energy, compared with 30 for the direct route.

**Milestone 4 covers missions 42–46.** Data center assignments check independent instances of a capacity-limited queue, a subclass with different flight costs, aggregation over an in-memory SQLite database, a nonpreemptive shortest-job scheduler and two cooperative Python generators sharing a live deque. The checks run the submitted code. Passing source is retained separately from subsequent edits. Regular scripts can query the most recent twelve flights using `open_flights()`.

**Milestone 5 covers missions 47–66.** Two labs cover cleaning, aggregation, sampling, probability, correlation, plotting, least-squares regression, classification, nearest-centroid assignment, a neuron, error measures, a Q-learning update and automatic mission choice. All data stays in the browser. A worker restart on the first science import loads the local libraries before script execution. Matplotlib uses Agg and exports a PNG. The plot assignment checks data and axis labels. Each run closes open figures.

**Milestone 6 covers missions 67–150 and free play.** Build a fleet and five settlements in missions 67–78. Solve 12 fields per planet in missions 79–138. Recover samples on foot or ice, switch off a circuit grid, rearrange rings and measure water. These are five families of related puzzles. Their hints teach reusable algorithms. Level layouts change with seed, size, terrain and constraints. Reservoir capacities are authored. Missions 139–150 connect the colonies and test sustainable production over 12 cycles.

**Optional play** includes the island survey and a total of 38 exportable Python assignments and workshops, including the 25 campaign lab files. The mode picker supports sandbox, endless automation, puzzle, optimization, debugging, creative, quick play and nine independent boss trials. Each mode has one autosave per campaign slot. Relaunching always opens the campaign. Local mastery records count attempts and hints. Review questions become due by completed missions, with longer intervals for correct answers. The practice recommendation follows the current chapter.

## Architecture

| File | Responsibility |
| --- | --- |
| `src/sim.ts` | Authoritative serializable state, actions, sensors, prerequisites, deterministic ticks, seeded expansion and manufacturing |
| `src/Research.tsx` | Interactive dependency tree and production history |
| `src/yard.ts` | Conveyor flow, simultaneous courier movement, search traces and save validation |
| `src/sky.ts`, `src/skyArt.ts`, `src/Skyworks.tsx`, `src/skyLessons.ts` | Power, assembly, flight physics, artwork, lab and lessons |
| `src/operations.ts`, `src/science.ts`, `src/workshops.ts`, `src/Center.tsx` | Python assignment metadata, cases and student workspace |
| `src/frontier.ts`, `src/space.ts`, `src/spaceLessons.ts`, `src/Orbit.tsx` | Expedition generation, field transitions, supply simulation and map |
| `src/modes.ts`, `src/ModePicker.tsx`, `src/Mastery.tsx` | Practice sessions, custom fields, optional bosses and recall |
| `vendor/` | Fifteen locally bundled packages, about 19.2 MB. The build verifies the complete dependency tree against the SHA-256 values in Pyodide 0.27.7’s lockfile. |
| `src/foundryArt.ts`, `src/Foundry.tsx` and `src/SearchLab.tsx` | Foundry graphics, inspection, delivery metrics and interactive route comparison |
| `src/campaign.ts` and `src/yardLessons.ts` | Outcome predicates, mission copy, hints, teaching notes and API reference |
| `src/projects.ts` | Plain Python project specifications and behavioral test cases |
| `src/engine.ts` and `public/runtime.js` | Worker lifecycle, Python execution, blocking RPC, debugger and execution limits |
| `src/World.tsx` and `src/pixels.ts` | Phaser canvas scene, pixel assets, animation, tile picking and HUD sprites |
| `src/Editor.tsx` | Locally bundled Monaco Python editor and completions |
| `src/store.ts` | IndexedDB, import validation, downloads and effect synthesis |
| `src/main.tsx` | Game session, mission and modal UI, execution controls and autosaves |
| `vite.config.ts` and `cache.mjs` | Local interpreter files, isolation headers, build and versioned offline cache |

An accepted command changes the simulation synchronously. The browser then notifies the worker over a shared buffer. Python waits on the worker thread while the UI renders. Values cross the boundary as serialized data, including inventory copies. Scripts never receive the live save object. Stop terminates the worker and starts a new interpreter. Already accepted actions remain committed. Pure loops are traced and time limited. Each program run allows 30,000 source characters, 5,000 traced lines, 500 attempted actions, 150 lines of stdout and a four-second watchdog between worker exchanges. The debugger keeps up to 100 recent snapshots and samples long runs. The optional repeat mode restarts successful scripts with fresh variables and ends on an empty action cycle.

The starting puzzle layout is fixed for teaching. Decorative terrain and the expansion use the save seed. The size of the world and the number of buildings are bounded. Animation time never affects simulation outcomes. Every action saves progress. Script and plan edits are debounced. Exports stay local.

### Industrial simulation

- Incoming plates are debited once. Conveyors move cargo at most one tile per tick. Previous occupancy and destination reservations prevent double moves and duplicate outputs. A disconnected network rejects new loads. Reclaim returns unprocessed plates.
- A dispatch replaces one queue after checking the entire route against bounds and static obstacles. Both couriers then propose one move. Stationary robots keep their tile, simultaneous claims use tick parity, and head-on swaps are blocked. A rejected move stays queued. A courier at the press picks up a gear and drops it on reaching the depot. 
- The reference route uses breadth-first search on an unweighted grid. The lab compares distinct tiles checked, the waiting frontier and final route length. It ignores moving couriers, whose delays are counted separately. The rush order checks simulation ticks between actual deliveries. There is no wall-clock deadline.
- The save format remains compatible with version 1. Missing plant or yard data gets fresh defaults on load and import. The last 12 batches and 10 deliveries are kept with the world.

## Verification

Run the test commands in [README.md](README.md). Unit tests cover mission rewards, rejected commands, sensors, resources, production, collisions, both routing labs, spacecraft, import validation and 180 generated fields. Chrome runs the campaign using editor input from mission 1 through mission 150. The suite also exercises offline startup, the scientific interpreter without networking, save migration, output, export, interruption and keyboard access. Desktop test widths are 1024, 1280, 1366, 1440 and 1920 pixels.

## Limitations and next milestones

- Sound effects are included. The generated ambient track and continuation file could not be saved locally. Music remains outstanding.
- The teaching assistant uses authored hints and local error rules. Mastery is measured from completed outcomes and reported attempts. The recall queue uses authored questions. Advanced labs use small datasets, and the concurrency lesson uses deterministic cooperative execution. They do not model unrestricted native threading or large-scale AI training.
- The Python worker caps work, hides browser capabilities and validates robot calls. It has no independently enforced per-script memory quota. Large allocations or native routines can exhaust browser resources. Treat this build as a local learning tool for trusted code. A hostile-code sandbox would need further isolation and auditing. Saves are user-controlled and editable.
- The offline cache requires an initial completed production load. Private browsing, storage eviction and clearing site data can remove saves or cached assets. The Monaco bundle triggers a build size advisory. Only desktop Chrome has been tested.
- The colony economy uses a five-planet network. Endless play grows demand and moves a production disruption each round. New expedition seeds vary field layouts. Creative supports up to 8 × 8 rover maps, six crystals and two drive types. It does not provide a general-purpose scripting language for custom game rules.
- Future work includes broader browser and screen-reader testing, learner playtests for the long expedition sequence and further accessibility tuning.
