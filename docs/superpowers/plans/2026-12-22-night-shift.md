# Night Shift Implementation Plan

**Goal** — Run the paired FM experiment and let readers listen to the results.

**Architecture** — A Node station advances the clock and a separate Codex adapter supplies decisions. Immutable traces feed the MDX story, audio edits and a scoped Astro player. The website makes no model calls.

**Tech stack** — Node, Codex CLI, Astro, local speech synthesis and original instrumental music.

**Spec** — [Night Shift protocol](../specs/2026-12-22-night-shift.md)

## Global constraints

Three paired trials, six hourly blocks, one final note, first valid invitation only. Retain the draft URL and keep generated data free of secrets.

## Review focus

Wrong number, no invitation, duplicate texts, accidental branch disclosure, and playback with JavaScript unavailable.

## 1. Simulate and record

- [ ] Test the invitation gate, hidden state and clock in tests/night-shift.test.mjs. Confirm failure before implementation.
- [ ] Implement runPair(decide) in scripts/night-shift/station.mjs and the isolated adapter in run.mjs. Verify with node --test tests/night-shift.test.mjs.
- [ ] Save and audit three pairs under public/night-shift. Keep the first pair for audio regardless of outcome.

## 2. Produce the replay and story

- [ ] Test both nights, transcripts, audio files, raw data and draft exclusions in tests/night-shift.integration.mjs. Check failure against the old draft.
- [ ] Render condensed breaks and cues from the first pair. Add src/components/NightShift.astro and convert the existing post to MDX.
- [ ] Run npm test and npm run test:build. Check playback, seeking, switching nights, mobile layout and script-free transcripts before pushing the draft.
