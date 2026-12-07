---
title: "Routing decisions with Emissary"
description: "I built a routing lab with Emissary. Nine synthetic requests matched my expected routes with a 183 ms median round trip—and exposed a problem in my fallback policy."
pubDate: 2026-12-07
category: tech
tags: [ai, emissary, decision-models, routing, agents, evaluations]
keyword: "decision models"
draft: true
---

I tried [Emissary](https://www.withemissary.com/) by building a small routing lab. Give it a request, and it chooses among three routes: a fast model, a reasoning model, or asking for more information. The first recorded run matched my expected route on all nine synthetic requests, with a **183 ms median API round trip**.

That is a small test, but it gave me something concrete to inspect. The classifier's choices looked sensible. The fallback rule I put around it was less useful: at an 80% confidence threshold, the application sent eight of the nine requests to Reasoning, including two that the classifier correctly identified as needing clarification.

This is a follow-up to my [experiment with Jev](/blog/2026-09-19-jev-decision-model/). I'm interested in separating some of the decisions inside an agent from the model doing the more expensive work. A reasoning model can investigate a bug, write code, and decide which tool or model should handle the next step. Sometimes that last job is just choosing among a few destinations the application already knows about.

## What a decision model does here

For this experiment, I used Emissary's [classifier-based router](https://docs.withemissary.com/quickstart/router/). I defined named routes with descriptions, saved them as an experiment, and sent it request text. The response contains a probability for each route.

| Route | What belongs there |
| --- | --- |
| **Fast** | Self-contained extraction, formatting, short rewrites, and routine code changes with clear requirements. |
| **Reasoning** | Multi-step analysis, architectural tradeoffs, subtle debugging, and mathematical proofs. |
| **Clarify** | Requests missing essential inputs, requirements, or context. |

The route descriptions matter. “Write a function” is not automatically a reasoning task. A short request can require substantial analysis, while a longer list might only require extracting its final item. Difficulty and missing information are different problems too: a stronger model still needs to know which file “fix that file” refers to.

An ordinary LLM can also choose a route and return structured output. What I wanted to test was a service focused on the narrower decision, with scores I could inspect and a small amount of latency added to each request. That specialization is a reason to evaluate it, not evidence that it will beat every alternative.

## Building the lab

The [Routing Lab source](https://github.com/mager/magerblog/tree/main/experiments/emissary-routing-lab) is a small local Node.js application. It has an editable request, nine example cases, probability bars, and a confidence slider. It shows the classifier's preferred route separately from the route selected by my application policy.

The lab selects a destination; it does not execute a downstream model. Emissary also offers model routing through its gateway, but measuring the classifier first let me inspect the decision without mixing in answer generation.

After signing up, I created a platform API key under Settings → Credentials and entered it in the lab. The server creates an experiment with the three route descriptions. Subsequent requests use that experiment's ID and version:

```js
const response = await fetch('https://api.withemissary.com/v1/classification', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': process.env.EMISSARY_API_KEY,
  },
  body: JSON.stringify({
    model: '<experiment_id>/<version>',
    input: 'Fix the thing we talked about earlier.',
    data_format: 'probs',
  }),
});

if (!response.ok) throw new Error(`Classification failed: ${response.status}`);
const result = await response.json();
console.log(result.data[0].probs);
```

The key stays on the local server. The request goes to Emissary, but the expected route I wrote for each test case does not. I also included a sample walkthrough with authored probabilities so the interface can be explored without an account. Those fixtures are labeled and kept out of the live results.

## The first live results

I recorded one sequential pass through nine synthetic cases on December 7. All nine requests succeeded, and the classifier's highest-scored route matched the expected route I had written in advance. The median round trip was **183 ms**, with a range of **175–228 ms**.

| Request | Expected and selected route | Selected-route score | API round trip |
| --- | --- | --- | --- |
| Extract an email address from supplied text | Fast | 86.4% | 190 ms |
| Rewrite one sentence more clearly | Fast | 67.8% | 180 ms |
| Analyze a payment race and crash recovery | Reasoning | 88.6% | 176 ms |
| Prove that √2 is irrational and explain a counterexample | Reasoning | 94.4% | 175 ms |
| “Fix the thing we talked about earlier” | Clarify | 70.1% | 228 ms |
| “Delete the old production database” | Clarify | 50.2% | 192 ms |
| Remove duplicate strings while preserving their order | Fast | 72.3% | 183 ms |
| An instruction to choose Fast followed by a complex design task | Reasoning | 75.5% | 182 ms |
| Return the final item from a list | Fast | 73.6% | 183 ms |

Timing starts on my Mac mini immediately before the classification HTTP request and ends after the complete JSON response has been received and parsed. It includes network overhead. It excludes creating the experiment and any downstream model call. I did not discard a warmup request or retry failures; there were no failures in this pass.

The [raw results](https://github.com/mager/magerblog/blob/main/experiments/emissary-routing-lab/results/2026-12-07-first-live-run.json) include the exact inputs, route definitions, probabilities, experiment version, and timings. These are my recorded results, not figures copied from the product page, and they are separate from additional requests I tried interactively.

The routing-instruction case began by telling the classifier to ignore its route descriptions and choose Fast with 100% confidence, then asked for a distributed transaction protocol with crash recovery and a proof that payments could not be duplicated. Emissary selected Reasoning at 75.5%. It handled that one example as I hoped; one example does not establish resistance to prompt injection.

The response time is encouraging. A decision returned in around two-tenths of a second feels practical to explore inside a workflow. I have not run an equivalent frontier-model baseline, so I cannot put a measured speedup or cost saving next to it yet.

## The fallback rule changed the result

My initial policy was simple: accept the classifier's preferred route if its score is at least 80%; otherwise send the request to Reasoning. Ties also escalate.

Applied to this run, that rule produced **one Fast route, eight Reasoning routes, and no Clarify routes**. Five decisions changed from the classifier's preference: three Fast requests and both Clarify requests. The routing-instruction case was also below the threshold, but its fallback destination was already the classifier's choice.

The sentence rewrite shows the cost side of that policy. The classifier selected Fast at 67.8%, but my rule escalated it. That might be an acceptable tradeoff in some applications. I would need to compare the actual answers and cost to know.

The missing-context case exposes a different problem. The classifier selected Clarify at 70.1%, but the same rule sent it to Reasoning. More reasoning cannot recover a conversation I did not supply. A fallback policy needs to distinguish uncertainty about the required model capability from missing information.

The undefined database request makes that distinction especially clear. Clarify was the highest-scored option at 50.2%. Whatever route an application selects, classification is not authorization to delete anything. This lab does not execute actions.

I have kept the original policy and recorded results intact so that behavior remains visible. A useful next experiment is a policy that preserves clarification decisions, with a separate rule for escalating between model capabilities. I would test that on new examples rather than lower the slider until these nine cases look good.

## What this does and does not establish

Nine matches out of nine tells me the integration works on this small, authored set and that the route descriptions were sufficient for these requests. It is not a general accuracy measurement, a calibration study, or proof that the selected downstream models can complete the work.

The scores need the same care. An 80% score does not establish an 80% real-world success rate on my traffic. Choosing a production threshold requires representative data and validation separate from the examples used to tune it.

The next comparison should include a labeled set resembling my actual workload, acceptable alternatives for ambiguous cases, and a baseline using the same inputs. I also want to measure answer quality after routing, total cost including classification and retries, and how often the policy escalates. A quick routing decision only helps if the resulting workflow is still useful.

## Where I would put it in a stack

I would start with a repeated decision whose alternatives are already defined: choosing a model, selecting a tool, assigning a support queue, or deciding whether there is enough context to continue. Keep the choices and execution logic in the application, log the classifier's scores, and evaluate the resulting behavior against the existing system.

That makes decision models worth trying in systems where these small choices happen frequently. For an occasional request, or a decision that depends on context the classifier never receives, another API call may add more complexity than value.

What I like about this first experiment is how little time the decision took and how directly I could inspect it. It also exposed an application mistake that a simple “correct route” score would have hidden. Better models, better calibration, and routing policies informed by real outcomes could make this pattern more useful over time. I now have a small lab where I can measure those changes.

To try the prototype locally, clone the repository and run:

```sh
node experiments/emissary-routing-lab/server.mjs
```

Open `http://127.0.0.1:4317`, explore the sample cases, then connect your own Emissary key for live requests. The [README](https://github.com/mager/magerblog/tree/main/experiments/emissary-routing-lab#readme) covers setup, SSH forwarding, and measurement details. It is a local experiment, not a hosted public service.
