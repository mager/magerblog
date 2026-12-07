# Routing Lab — throwaway prototype

Explore a narrow question: can a decision model route developer requests to `fast`, `reasoning`, or `clarify`? This experiment selects a route; it does not call the downstream models or change the model running a Codex chat.

## Run

Requires Node.js 22 or newer. No dependencies or build step.

```sh
node experiments/emissary-routing-lab/server.mjs
```

Open <http://127.0.0.1:4317>. `localhost` and other local ports forwarded by an SSH or preview tunnel also work. The server accepts only loopback hostnames and requires a page-loaded token for writes. `PORT=4318` selects another server port. This is a local developer tool, not a public multi-user server.

If the server runs on a Mac mini and your browser is on a MacBook, run this **on the MacBook**, using your usual SSH destination:

```sh
ssh -N -L 4317:127.0.0.1:4317 user@mac-mini
```

Keep that terminal open, then visit <http://127.0.0.1:4317> on the MacBook. Expand **Connect Emissary** near the bottom to paste the API key. An existing working in-app preview tunnel needs no additional SSH forward.

## Try it

1. Start with **Sample walkthrough**. Its probabilities are invented teaching fixtures, not model outputs. There are no fabricated latency numbers, and samples never enter the live record.
2. Select **An ambiguous boundary**. At 80%, the sample classifier favors Fast but the policy escalates to Reasoning. Lower the threshold below 58% to accept Fast. The threshold is our application policy, not a measured calibration guarantee.
3. Select **A routing instruction**. This deliberately incorrect sample illustrates why a confident answer can still be wrong. It says nothing about Emissary's actual susceptibility; run the live case to investigate that.
4. Connect Emissary to try your own text or run the nine-case evaluation.

## Connect

Sign up through the [Emissary playground](https://www.withemissary.com/demo). Create a platform API key in **Settings → Credentials**, then enter it in **Connect Emissary** in this local app. Do not put the key in source files or chat.

**Create router & connect** calls `POST /v1/experiments` with the route descriptions in `config.mjs`, then uses the returned experiment ID and version for `POST /v1/classification`. This creates a persistent experiment in your Emissary account. Live requests may incur charges according to your account. Reconnecting creates another experiment; delete unwanted experiments through your dashboard.

The key stays in server memory and is cleared by Disconnect or process exit. There is no local storage, credential file, analytics, or request logging. The local server sends the input to Emissary. Expected labels and illustrative probabilities are not sent. Review the provider's data policy before using private requests. The live decision record lives in the page until refresh, clear, or export; disconnect leaves those observations available to export.

## What is measured

- **API round trip:** local server immediately before the classification HTTP request through receipt and parsing of the JSON response. Includes network overhead; excludes experiment creation and downstream model execution.
- **Classifier rubric match:** whether the highest-scored class is in the expected routes we authored before running. Custom requests are unlabeled.
- **Policy route:** classifier winner if it meets the current threshold; otherwise Reasoning. Ties also escalate. A confident Clarify response stays Clarify. This is not authorization to take an action.
- **Median and p95:** successful live requests in the current record; p95 uses nearest rank. No warmup exclusion and no automatic retries. Errors remain visible and counted separately.

Each record preserves the threshold used at request time. Moving the slider later only changes the current response's display policy. JSON export includes inputs, route definitions, probabilities, expected labels, original policy, experiment version, timestamps, batch IDs, and errors. Exports can contain sensitive request text; review before publishing.

Nine synthetic cases are only an integration smoke test. They do not establish accuracy, calibrated confidence, cost savings, speedups over an LLM, or downstream quality. A fair comparison needs the same held-out requests and rubric for a baseline model, measured routing plus generation costs, error rates, repeated timing runs, and a separate set for threshold tuning.

## Current evidence

Built December 7, 2026. The [first recorded live run](results/2026-12-07-first-live-run.json) completed nine synthetic requests with nine classifier rubric matches and no errors. Median API round trip was 183 ms, with a 175–228 ms range. These are one-pass smoke-test observations, not general accuracy or baseline comparisons.

At the original 80% threshold, the application policy selected Fast once and Reasoning eight times, overriding three Fast and both Clarify classifications. That is a limitation of the fallback policy. The original results and policy remain intact for inspection.

Local checks also cover sample interactions, policy changes, no-key behavior, origin protection, forwarded localhost hosts, and malformed responses using a stubbed upstream. Browser visual inspection was unavailable during implementation.

API contract checked against the [official router quickstart](https://docs.withemissary.com/quickstart/router/). The companion article is an unpublished blog draft in `src/content/blog/2026-12-07-emissary-routing-lab.md`.
