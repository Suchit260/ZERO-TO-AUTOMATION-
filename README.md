# ZERO TO AUTOMATION

Program Pip, a small salvage robot, to rebuild a settlement after a crash. The 150-mission campaign starts with one line of Python and ends with five colonies that must sustain one another. The game runs locally and keeps working offline after the first complete cache.

[Play in your browser](https://zero-to-automation.vercel.app/) or [download the Windows x64 installer](https://github.com/Suchit260/ZERO-TO-AUTOMATION-/releases/download/v1.0.1/Zero-To-Automation-Setup-1.0.1-x64.exe) (140 MiB). The [v1.0.1 release](https://github.com/Suchit260/ZERO-TO-AUTOMATION-/releases/tag/v1.0.1) also includes portable Windows, macOS and Linux builds and checksums. The builds are unsigned, so your system may show a warning.

## Play locally

For the standalone game see [Desktop installation, controls, development and releases](DESKTOP.md). Windows users can choose the x64 setup or portable executable. Both include the offline game and Python runtime. Desktop builds run from the same source as this web version. The web build needs only the root dependencies.

Use a modern desktop browser. The production URL is [http://127.0.0.1:4173/](http://127.0.0.1:4173/). To restart an existing build from this directory, run `npm.cmd run preview -- --port 4173 --strictPort`. Leave that terminal open.

For a clean install, use Node 22.12 or newer and run these commands in PowerShell.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview -- --port 4173 --strictPort
```

The first visit loads local assets, including a full Pyodide interpreter. Give the service worker time to finish installing before going offline. No API keys, accounts, CDNs or public deployment are required. Use the same browser profile, hostname and port when returning. Opening index.html directly will omit required isolation headers.

## First flight

1. Wait for **Python ready**. Press **Run Code** to move Pip east.
2. Click **Next** or press **Alt+Enter**. Replace the previous program with your own command. Pip stays on the tile reached by the last run. Click any tile to see what you can do there.
3. Open **Guide** for Python examples and the robot API. **Hint** reveals help in stages. **Plan** stores your own steps.
4. Open the mission card for your mission log. Check **Inventory** for totals and **Upgrades** for new machinery.
5. Repair the relay to unlock repeatable scripts. The Repeat toggle runs a file in successive cycles until an error, a cycle without actions, or Stop. Only enable it for programs designed to restart.

The square in the top left is (0, 0). East increases x and south increases y. Stand directly on a resource to gather it. A tree regrows five ticks after collection. Plant on grass or tilled soil. Water once and allow two more ticks for ripening. Use `charge()` anywhere, even on an empty battery.

Every accepted action advances one tick. Reading sensors, printing and taking a break consume no time. The factory link processes ingredients every six ticks. The seed bank and quarry rig can supply it automatically. Production continues while code advances time. Closing the game suspends the world.

## Experiments and records

- Give Pip a call sign in **Settings**. The header shows the next unlock. The island displays each upgrade, recent machine output and the time to the next batch. Long runs of waits animate faster after two ticks.
- Try an idea, edit it and use **Rewind** next to the terminal to restore the pre-run world. Your code, plan and learning history stay. This one-run checkpoint lasts until you change file, install an upgrade, advance, reload or replace it with another run. Earning mission XP commits that run.
- Each project checks your own program. Export a passing version from the terminal or recover it later from **Python Projects**.
- On a planet, **Run series** runs your current file against consecutive fields. A miss, error or planet boundary ends the series. **End series** cancels upcoming runs. **Stop** interrupts execution. Each new field still starts unsolved.
- Match a field’s move target to earn a star. After the campaign, open the mission card and pick any of the 60 fields to improve a record. **Leave field** returns to the network. Replays keep your best score and award no extra mission XP.
- **Game modes → Boss trials** tracks nine wins per slot. The project bosses have an **Open task** shortcut for unfinished work. Starting another trial replaces the current attempt, so export any programs you want to keep first.

## Automation and the foundry

The **Upgrades** tree shows eight technologies. Select a node to see which resources and other installations you need. After installing the factory link, open **Inventory** for production history. Use `pause_line("mill")` to keep grain, `start_line("mill")` to resume, and `get_production()` to inspect every batch. The same controls work with `"furnace"`.

If you finished the previous 20 missions, your save continues at **Grain Reserve**. Mission 25 unlocks the foundry when you send three plates and three bread with `ship()`. Use the button above the mission card to switch sites. The editor keeps running against the same world.

| Python call | Effect |
| --- | --- |
| `get_yard()` | Inspect the industrial grid, machinery, plate locations, gear stock and courier states |
| `belt(0, 1, "east")` | Set the outgoing direction on a floor tile. Use `"clear"` to remove it. Start at IN and end at PRESS. |
| `feed()` | Send a plate onto a connected conveyor. Each plate makes one gear. |
| `reclaim()` | Recover unprocessed plates, including those stranded on a rerouted belt |
| `dispatch("moss", ["north"])` | Replace Moss’s route. Ash accepts the same commands. An empty list stops a courier. |
| `wait()` | Advance conveyors, couriers and the island by one tick |

Couriers take one step per action, including the dispatch itself. A queued move stays pending if another courier is in the way. Redirect one courier to clear a jam. Step onto PRESS for a gear, then carry it to OUT. The **Foundry** button opens a delivery report. Its **Route lab** replays breadth-first and depth-first search without consuming ticks.

## Beyond the foundry

| Missions | Where to start |
| --- | --- |
| 34–41 · Skyworks | Install machines on rows 0–1. Open **Skyworks** for recipes and the flight log. Compare BFS, Dijkstra and A* in **Flight lab**. A direct flight can cost more than a longer route. |
| 42–46 · Data center | Each assignment opens its own Python file. Try the example, then use **Run Code** to check independent inputs. See **Menu → Python Projects** for passing versions. |
| 47–56 · Science lab | Clean readings, summarize a CSV and plot a power series. The first scientific import loads NumPy, Pandas and Matplotlib from local files. |
| 57–66 · AI lab | Fit a regression model, classify sensor readings, evaluate errors and update a scout policy. |
| 67–78 · Shipyard | Use **Manual** to inspect the five colonies. Build ships, settle planets and upgrade production using island bread and plates. |
| 79–138 · Expeditions | Visit five environments with twelve fields each. Call `get_field()` to inspect the puzzle. Use `reset_field()` to try a new approach. The gold exit requires every crystal. On ice, only a stop counts. |
| 139–150 · Network | Program automatic trade routes. Each ship handles two lanes. Every four ticks each city needs one unit of each required import per resident. The last challenge requires 12 uninterrupted stable cycles at population two or greater. |

In a regular script, try this after making some flights. The database is a private in-memory snapshot. Closing it leaves the world unchanged.

```python
import matplotlib.pyplot as plt

db = open_flights()
rows = db.execute("SELECT tick, energy FROM flights ORDER BY tick").fetchall()
db.close()
if rows:
    ticks, energy = zip(*rows)
    plt.plot(ticks, energy, marker="o")
    plt.xlabel("Delivery tick")
    plt.ylabel("Flight energy")
    plt.show()
```

## Other ways to play

**Menu → Game modes** opens Sandbox, Endless automation, Puzzle, Optimization, Debugging, Creative, Quick play and nine optional boss trials. Each mode has one separate autosave per campaign slot. Starting a fresh attempt replaces that mode’s autosave. Refreshing opens the campaign. Use **Resume** in the mode picker to continue a saved challenge.

Creative accepts square maps of 3–8 cells per side. Mark one start with S and one exit with X. Add walls with # and up to six crystals with *. Use a period for clear terrain. Choose a normal or sliding drive. The editor checks whether the rover can finish before it starts the challenge.

**Menu → Mastery** shows achievements and brief questions unlocked by progress. Answers schedule the next review by completed missions. **Settings** includes custom run and step keys, editor size, contrast, motion, Pip’s colors and volume. You can loop your own local audio file for the current session.

## Controls

| Control | Effect |
| --- | --- |
| Ctrl + Enter in the editor or F5 | Run or resume |
| F8 | Step to the next Python line |
| Esc | Close a panel, leave an expanded view, stop a program, or open the menu |
| Drag the center divider | Resize the world and editor |
| Double-click the divider | Restore the original split |
| + beside a script | Create a separate Python file |
| Download icon beside Guide | Export the active script |
| Menu → Save Files | Switch slots, start over, import or export JSON |
| Menu → Island Survey | Track a route through every tile in one run |
| Menu → Python Projects | Practice ordinary Python and export passing work |
| Tab to the world, then arrows and Enter | Inspect an island, foundry or Skyworks tile with the keyboard |
| Click the island coordinates | Open the interactive minimap and inspect any cell |
| Menu → Mastery | Review concepts, earned titles and frequently encountered errors |
| Settings → Local soundtrack | Select a music file, adjust its volume or pause playback |

Script tabs contain separate programs. Running a file starts with fresh Python variables. The world and inventory persist. Robot calls require the in-game runtime. Project exports are ordinary Python files. Scientific projects may need NumPy, Pandas or Matplotlib installed when run outside the game. Export your campaign before clearing site data.

## Development

Run `npm.cmd run dev` for Vite development. The offline cache runs in production only. Development and production use separate saves when served from different ports.

- `npm.cmd test` runs deterministic simulation tests.
- `npm.cmd run build` type-checks, bundles and creates the offline manifest.
- `npm.cmd run e2e` runs Playwright against a running production preview on port 4173. It uses installed Chrome and disposable browser profiles. Set BASE to override the URL.
- `npm.cmd run format` formats the source.

See [DEVELOPMENT.md](DEVELOPMENT.md) for architecture, limits and remaining milestones.
