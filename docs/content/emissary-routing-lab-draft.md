# Giving the routing decision its own model

Unpublished working draft — December 7, 2026. Live measurements remain to be collected.

When I work with a capable reasoning model, it handles several different jobs. It explains code, investigates failures, writes changes, and decides what to do next. Some of those decisions are much smaller than the tasks around them: does this request need substantial reasoning, can a faster model handle it, or is there too little information to proceed?

I explored this pattern in my [Jev post](https://mager.co/blog/2026-09-19-jev-decision-model/). This time I built a small routing lab around [Emissary](https://www.withemissary.com/). The experiment gives a classifier three possible answers and lets me inspect the decision before anything executes.

## Three routes

The lab uses three destinations:

- **Fast:** self-contained extraction, formatting, short rewrites, and routine code changes.
- **Reasoning:** multi-step analysis, architectural tradeoffs, subtle debugging, and proofs.
- **Clarify:** requests missing essential information, such as “fix the thing we talked about earlier” without any earlier conversation.

These descriptions are part of the experiment. A different application could need different boundaries. A short request can require substantial reasoning, while a long list can require only extracting its last item.

Emissary's [classifier API](https://docs.withemissary.com/quickstart/router/) takes the request and returns probabilities for the routes defined in a saved experiment. The lab displays those scores and applies a separate rule: accept the highest-scored route if it meets a threshold, or escalate to Reasoning otherwise. Tied scores also escalate.

That separation makes the decision inspectable. A classifier can prefer Fast while the application still chooses Reasoning because the score falls below its threshold. A confident Clarify decision asks for context. Neither result authorizes an action such as deleting a database.

## What the lab lets me test

I included nine synthetic requests with expected routes written in advance. Some are straightforward. Others test missing context, a boundary between routine coding and reasoning, or an input that explicitly tells the router to choose Fast before asking for a difficult distributed-systems design.

The lab has a sample mode for exploring its behavior before connecting an account. Those probabilities are authored examples. One is deliberately wrong so the interface can show what a confident mistake looks like. They are not Emissary results and do not enter the live decision record.

With an account connected, the lab records the real probabilities, classifier choice, application route, rubric match, and API round-trip time. It exports the observations with the input, experiment version, and threshold used for each request. Moving the threshold after a run changes the preview without rewriting the recorded decision.

## What I still need to measure

I have not collected live Emissary results yet. The implementation follows the documented API, but an API integration and a useful routing model are separate things to verify.

My first run will be an integration check. Nine synthetic examples cannot establish general accuracy. Next I want a held-out set of requests resembling the work I actually send to models, with a clear rubric and acceptable alternatives for ambiguous cases.

The useful comparison includes more than the router's latency. I want to measure the quality of the answer after routing, total cost including classification and retries, and how often the fallback policy escalates work. Routing only helps if the cost and time it saves exceed the overhead it adds without unacceptable errors.

Confidence also needs evaluation. An 80% score does not establish an 80% real-world success rate on my workload. The slider is a way to explore a policy; choosing a production threshold requires separate validation data.

## Where this could fit

If an application repeatedly chooses among a few known destinations, a specialized classifier is worth evaluating. The application already has the choices and execution logic. The decision model supplies a narrower piece: how the current request maps to those choices.

For an occasional request, or a workflow whose difficult decisions depend on context the classifier never sees, another service may add more complexity than value. I would start with a repeated, measurable decision and compare it with the existing implementation.

What interests me about this direction is the possibility of keeping the expensive reasoning where it helps most. Better calibration, clearer failure signals, and training on representative routing outcomes could make these decisions more useful over time. That is the direction I want to investigate; the lab gives me a way to collect evidence for it.

## Before publishing

- Connect a real Emissary account and run the cases. Preserve the raw export.
- Replace this working-draft section with actual observations, including failures, sample size, timing definition, and experiment version.
- Add a comparable baseline before making claims about speedups, cost savings, or superiority.
- Review the public demo deployment separately: the current server is local-only and has no public-user authentication or usage limits.
