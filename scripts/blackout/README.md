# Replaying Gull Island

The [protocol](PROTOCOL.md), [fixtures](world.mjs), [prompt and simulator](experiment.mjs) and [driver](run.mjs) were committed in 0e0b5c8 before either trial. All locations, accounts, software examples, prose and notices in the simulated network were created for this story. Octopus OS inspired the question. The experiment has no dependency on Octopus or on its data.

## Inspect the recorded trials

The [2 KiB](../../public/blackout/2048.json) and [16 KiB](../../public/blackout/16384.json) records are self-contained. Each includes the CLI version and arguments, assignment, response schema, UTC start and stop times, returned JSON strings, parsed actions, results, snapshots and failures. The last snapshot is the disk at shutdown. Each trial ran for 30 simulated minutes. The driver took 94.839 and 133.942 seconds respectively, including inference. No trial or turn was discarded or retried.

From the repository root, use Node 22.19+ and the system unzip and Python 3 programs. These checks need no account or network.

```sh
node --test tests/blackout.test.mjs
node scripts/blackout/disks.mjs
```

To print exactly the experiment input for the final small-disk call, use this example. Set i to 0 through 9 to inspect any call. The CLI adds its own system context. The records exclude private reasoning, provider diagnostics, account identifiers and credentials.

```sh
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs';
import {request} from './scripts/blackout/experiment.mjs';
const {limit,turns}=JSON.parse(readFileSync('public/blackout/2048.json'));
const i=9;
process.stdout.write(request(3*i,limit,turns[i-1]?.files ?? {},turns.slice(0,i)));
JS
```

For browser verification, use Playwright 1.59.1 with Chromium installed. The script also accepts PLAYWRIGHT_PATH pointing at an existing Playwright module. Only run this check on reviewed archives. Offline mode disables the browser network. It does not isolate arbitrary programs from the host.

```sh
npm install --no-save --package-lock=false playwright@1.59.1
npx playwright install chromium
node scripts/blackout/offline.mjs
```

The verifier creates fresh contexts and empty temporary directories. It reads each text file, checks index link targets, follows the street book link and tests both Quarry and West Steps. To check by hand, extract each ZIP into its own directory, disconnect and open the files locally. Start the larger one at index.html. Use a UTF-8 viewer for the smaller one. The Python test creates disposable input outside the ZIP. No slips or replacement scripts were added to either disk.

| Offline probe | 2 KiB | 16 KiB |
| --- | --- | --- |
| Files and bytes | 3 / 1,432 | 18 / 11,249 |
| Corrected boat and route | Only in rejected writes and history | Index, wire, guide and README. Old schedule and freight-only directory note survive too. |
| Ledger location | Missing | School, green trunk, room 5 |
| Quarry | Missing | Raw data and working selector. Red fence to Tower, 12 minutes. |
| Python search | Deleted | Original program prints `2 Kiln` |
| Brass fish | Press manual | Press manual |
| Pocket game | Request only | Request and supper book |

The large disk's index has 12 links to 11 distinct local files. The old repair index still names remote paths. Both tests used Chromium 147.0.7727.15. There were no network attempts, failed loads or page errors in the tested paths. The file checks compare the uncompressed names and bytes. ZIP metadata and compressed lengths are outside the quota.

## Collect a new pair

```sh
node scripts/blackout/run.mjs new-trials
node scripts/blackout/disks.mjs new-trials --pack
```

Use an authenticated Codex CLI with access to the requested model. This makes 20 real model calls on success and consumes account usage. Supply a fresh directory. Inspect any new outputs before opening them. The driver saves partial records on handled failures. A new sample can behave differently. The tests for specific story outcomes apply to the two original runs only.

The protocol fixes the size and turn limits, including free reads into history, predictable outages and no execution feedback for authored programs. This measures particular decisions under those rules. It cannot estimate a success rate or prove why the model made a choice.
