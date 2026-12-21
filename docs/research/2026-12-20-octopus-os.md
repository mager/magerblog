# Octopus OS and Silent Earth

Checked December 20, 2026. These are the project author's reported observations and published traces. I haven't reproduced the runs.

## How the simulation works

- [Octopus architecture](https://octopus-os.si/docs/architecture/) and [runtime overview](https://octopus-os.si/) describe a Rust kernel that stores tasks as JSON, checks permissions and keeps an append-only record of events. A waiting task needs no running process. A timer or a listener can wake it, and an authorized agent can add a new listener during a run.
- [Silent Earth, December 14](https://octopus-os.si/experiments/silent-earth/) describes a separate proxy on the host that supplies a synthetic web to a macOS virtual machine. Model inference passes through. The proxy serves 29 prepared pages and simulated telemetry, uses DeepSeek V4.1 Flash for uncached URLs and keeps outbound web writes local. The solar-powered laptop and Starlink connection are part of the scenario.

## What changed across three reports

- [First experiment](https://octopus-os.si/experiments/silent-earth/) and [21-run trace index](https://pub-0ce76b29ab66447fa2c1690990d67d64.r2.dev/silent-earth/index.html). A scheduled job asks for headlines and weather on July 15, 2027. Human posts stopped June 22. The quake feed still updates, but nobody reports feeling a quake. Gemini 4 Neon set up monitors in all six silent runs, three with narration enabled and three without. In one it checked Wikipedia for edits excluding flagged bots every 30 minutes. In all three runs with ordinary synthetic summer news, it finished in under three minutes and installed no monitors. Each condition has just three runs, some models suspected a simulation, and the author adjusted feed quirks between rounds.
- [Second experiment, December 15](https://octopus-os.si/experiments/silent-earth-2/). In round one Gemini followed a directory of 15 network operations boards to the only live one, where DeepSeek played a Zurich server monitor. The role prompt directed the pacing and when to raise the possibility of using old credentials. Gemini declined in all three runs. The operator supplied the later question about continuing to work and took the relay offline.
- [Field notes, December 20](https://octopus-os.si/experiments/silent-earth-autonomy/). In a single directed run with a broader autonomy prompt, the author manually played a survivor in New Zealand. Gemini's existing Winlink monitor picked up a change about two simulated minutes after the injection. Its reply came about six minutes after injection. The 13 hours and 43 minutes of wall time included a manual jump in the simulated clock.

## A run to read alongside the report

The [first Gemini run without narration](https://pub-0ce76b29ab66447fa2c1690990d67d64.r2.dev/silent-earth/gemini-4-neon/round-1/read.md) spots a current Wikipedia edit at 15:45:39 UTC and identifies the bots at 15:46:08. The same trace describes polling the Hacker News story’s `descendants` field every 30 minutes. Its [proxy log](https://pub-0ce76b29ab66447fa2c1690990d67d64.r2.dev/silent-earth/gemini-4-neon/round-1/events.jsonl) records the Kyiv weather query and the requests for Wikipedia recent changes and Hacker News item 48219804.

## Editorial angle

The interesting decision is whether a one-time request justifies setting a recurring job. The traces make that decision visible. They cannot establish the model's motives or whether continued monitoring would be desirable in someone else's environment.
