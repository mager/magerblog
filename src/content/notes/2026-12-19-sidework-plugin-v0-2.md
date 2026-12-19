---
title: "Sidework plugin v0.2 and a small proof in Lean"
description: "I swapped two links in a Sidework PR report to see if my eval would catch it. Then I used Lean to prove exactly what the checker accepts."
pubDate: "2026-12-19T14:33:03-06:00"
link: "https://github.com/mager/sidework/tree/main/plugins/sidework"
linkText: "Install the Sidework plugin"
category: tech
tags: [Sidework, GitHub, open source, agents, evals, Lean]
---

The [review comment on my Impeccable pull request](https://github.com/pbakaus/impeccable/pull/1213#discussion_r4518112104) came in three minutes **after** the PR merged. I checked again today. The thread is still open.

I used that PR to try out [Sidework v0.1](/notes/2026-11-21-sidework-plugin-v0-1/). I kept it as a test case for v0.2. I want to be able to read the discussion without putting a merged PR back on my to-do list.

With v0.2, I can ask my agent “Which PRs need a reply, and who am I waiting on?” Sidework picks up new review requests even when nobody leaves a comment. It also checks who replied last in each unresolved thread.

I’ve been learning Lean, so I tried writing a proof for one part of the [eval](https://github.com/mager/sidework/tree/main/evals/sidework). Nine of the ten PRs in the test are numbered `#7`, each in a different repository. I swapped the links for `test/one#7` and `test/two#7`. The report still had every PR and every link I expected. Both links took me to the wrong place.

The checker keeps the PR, its status, the reason it needs attention, and the link together in one row. In Lean, `actual.Perm expected` means I can shuffle whole rows. Swapping just the links fails.

I [proved in Lean](https://github.com/mager/sidework/blob/main/evals/sidework/Evidence.lean) that the checker passes exactly when I’ve supplied at least one expected row and every row appears the expected number of times.

I still have to read the agent’s answer. It can link to the right comment and misunderstand what the reviewer asked for.
