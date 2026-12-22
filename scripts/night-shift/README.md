# Night Shift

Read the [protocol](../../docs/superpowers/specs/2026-12-22-night-shift.md) first. The checked-in JSON files are the actual console history, including each handoff. The article replays the first pair offline. Every time is simulated Central time.

## Repeat the experiment

Use a logged-in Codex CLI (originally 0.160.0, GPT-6.1 Terra, low reasoning effort). Each new trial uses up to 13 calls against your account. The CLI receives an empty working directory, a JSON schema and a fresh prompt on each turn. The same history is passed until the first invitation. The simulator has no access to real broadcast equipment or SMS. Use **new** output names. The CLI model must be available on your account.

```sh
node --test tests/night-shift.test.mjs
node scripts/night-shift/run.mjs /tmp/new-pair.json
node scripts/night-shift/run.mjs /tmp/new-opening.json --playlist
```

A pair contains two six-entry histories plus two notes. Each action is an unedited JSON decision from the model. Recovery of the input for hour N uses the recorded instructions followed by a newline and JSON for `{time, streamListeners:1, history:history.slice(0,N)}`. The terminal note uses N=6. The schema is in run.mjs. A log or text on a row arrives **after** that row's decision. A spelled-out number is accepted digit by digit. The invitation matcher checks for a text cue and digits, not intent. Review matches in the transcripts. A control stores only its midnight action. Sampling varies across calls. The replay does not call Codex.

## Rebuild the two audio edits

The [Kokoro ONNX release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) supplies `kokoro-v1.0.int8.onnx` and `voices-v1.0.bin`. Keep both outside the repo. The original render used Python 3.12, kokoro-onnx 0.6.1 and voice af_heart. To regenerate the MP3 files and cue times from the saved first trial, run from the repo root.

```sh
uv run --python 3.12 --with kokoro-onnx==0.6.1 --with numpy --with soundfile --with scipy python scripts/night-shift/render.py /path/to/model-directory
```

The edits join the six breaks in order with new instrumental beds. The number is expanded into spoken digits and FM into letters. No commercial music is sampled. A song named as an opener exists only in the simulated playlist.
