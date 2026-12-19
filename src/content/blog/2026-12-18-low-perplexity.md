---
title: "What does low perplexity mean for a language model?"
description: "How to read a perplexity score, why it can improve before accuracy does, and what I'd check before comparing two models."
pubDate: 2026-12-18
category: tech
tags: [machine-learning, language-models, evaluation, fine-tuning]
draft: true
---

When I hear that a model has low perplexity, my first question is *on what text?*

Take a line from a recipe. After “Preheat the” I'd put most of my money on “oven.” A couple of words later, after “Preheat the oven to,” I'd spread my bets across 350, 375, 400, and a few other temperatures.

**Perplexity measures how surprised a language model is, on average, by the text we give it.** We score the model by looking at how much probability it gave each token that actually came next. A token can be a word, part of a word, or a punctuation mark. The more probability the model gave the text, the lower its perplexity.

## What a score of 4 means

Say a model gives the actual next token a 25% chance at every step. Its perplexity is 4, the same score you'd get from choosing among four equally likely options each time.

Real predictions vary. Suppose I score just two tokens. The model gives the first one a 50% chance. Then I show it that first token, whatever its own best guess was, and it gives the second one a 12.5% chance.

The two predictions together give the same probability as two 25% predictions.

```text
0.50 × 0.125 = 0.0625
0.25 × 0.25  = 0.0625
```

That 25% is the *geometric mean* of 50% and 12.5%. Flip it over and you get perplexity, `1 / 0.25 = 4`. The four equally likely options are a way to interpret the score. The model could have thousands of tokens to choose from at each step.

If you're looking at a training log, you may already have this number in another form. When the loss is the average next-token cross-entropy measured with natural logs, `exp(loss)` gives you perplexity.

## Why I care about a lower score

When I [fine-tuned a small model to label GitHub issues](/blog/2026-10-10-fine-tuning-with-trl/), one of the test issues asked for a glossary in the architecture guide. I wanted `docs`. The model picked `feature`.

Imagine I save two versions of the model during training. For simplicity, assume each label is one token. These probabilities are illustrative.

| Version | `feature` | `docs` | `bug` | `question` |
| --- | ---: | ---: | ---: | ---: |
| Earlier | 60% | 10% | 20% | 10% |
| Later | 45% | 40% | 10% | 5% |

Scoring just the correct label, perplexity drops from 10 to 2.5. The later model gives `docs` four times as much probability. If my code takes the most likely label, both versions still send the issue to the feature queue.

That's why I'd track perplexity on examples I set aside before training. It can pick up improvements that a count of correct answers misses. Where it gets tricky is deciding which tokens to score. If I score the entire response, `{"label":"docs"}`, the model also gets credit for learning where the quotes and braces go.

In the actual experiment, the model returned valid JSON for all 20 test issues. It got 12 labels right and missed all five documentation issues.

## Comparing two scores

In [Hugging Face's perplexity example](https://huggingface.co/docs/transformers/en/perplexity), GPT-2 Large scores 19.44 on WikiText-2. Then it scores 16.44 on the same text. All they changed was how they split up the input. Overlapping the chunks gave the model more of the preceding text to work with near each boundary.

So before I compare two numbers, I check that the evaluation used the same text, the same tokenizer to split it into tokens, and the same amount of context. Then I check what got scored. For my issue tracker, I'd want to know how often a documentation request actually makes it to the docs team.
