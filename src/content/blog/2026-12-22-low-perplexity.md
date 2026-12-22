---
title: "What does low perplexity mean for a language model?"
description: "Calculate perplexity from two predictions, see why it can improve while accuracy stays flat, and learn when two scores are worth comparing."
pubDate: 2026-12-22
category: tech
tags: [machine-learning, language-models, evaluation, fine-tuning]
---

When I hear that a model has low perplexity, my first question is *on what text?*

Take a line from a recipe. After “Preheat the” I'd put most of my money on “oven.” A couple of words later, after “Preheat the oven to” I'd spread my bets across 350, 375, 400, and a few other temperatures.

**Perplexity measures how surprised a language model is, on average, by the text we give it.** A lower score means the model assigned higher probabilities, on average, to the tokens that actually came next. A token can be a word, part of a word, or a punctuation mark.

The recipe is already written. If it says 375°F and the model's favorite was 350, I still want to know how much probability it gave 375. There's a big difference between a close second and a temperature the model practically ruled out. Whether 375°F is actually the right temperature for the dish is a question for the cook.

## What a score of 4 means

Say a model gives the actual next token a 25% chance at every step. Its perplexity is 4, the same score you'd get from choosing among four equally likely options each time.

Suppose I start with “Preheat the oven” and score the next two tokens. I'll assume the program that splits text into tokens, the *tokenizer*, gives me one token for `to` and one for `375`.

| Text the model sees | Next token in the recipe | Probability |
| --- | --- | ---: |
| Preheat the oven | `to` | 50% |
| Preheat the oven to | `375` | 12.5% |

For the second prediction, I give the model the actual word `to`, whatever its first guess was. That way, even if two models disagree on the first word, they get the same question on the second one.

The two predictions together give the same probability as two 25% predictions.

```text
0.50 × 0.125 = 0.0625
0.25 × 0.25  = 0.0625
```

That 25% is the *geometric mean* of 50% and 12.5%. Take its reciprocal and you get perplexity, `1 / 0.25 = 4`. The model could have thousands of tokens to choose from at each step. Four describes the average difficulty of predicting this text.

That gives me a way to read a change in the score. If perplexity falls from 8 to 4 on the same test, the geometric mean probability of the observed tokens has doubled, from 12.5% to 25%. I still don't know how often the model's first choice was right.

## Calculating perplexity in Python

Multiplying probabilities works fine for two tokens. Over a whole book the product gets so small that a computer can round it to zero. We can add logarithms instead. Here's the same calculation using Python's standard library.

```python
from math import exp, log
from statistics import mean

def perplexity(probabilities):
    loss = mean(-log(p) for p in probabilities)
    return exp(loss)

print(round(perplexity([0.50, 0.125]), 2))  # 4.0
print(round(perplexity([0.50, 0.50]), 2))   # 2.0
print(round(perplexity([0.99, 0.01]), 2))   # 10.05
```

Look at the last two lines. Both pairs have an arithmetic average of 50%. In the last pair, the model was almost certain about the first token and gave the second one a 1% chance. That one big surprise pushes perplexity from 2 to about 10. A model can be very confident and score poorly.

The `loss` line is the average negative log probability of the observed tokens. If a training log reports this quantity as next-token cross-entropy using natural logs, `exp(loss)` gives you perplexity. If the log reports bits per token, use `2 ** loss` instead.

## Why I care about a lower score

When I [fine-tuned a small model to label GitHub issues](/blog/2026-10-10-fine-tuning-with-trl/), one of the test issues asked for a glossary in the architecture guide. I wanted `docs`. The model picked `feature`.

Imagine I save two versions of the model during training. For simplicity, assume each label is one token and the model can choose only among these four labels. I made up the probabilities to show how the score works.

| Version | `feature` | `docs` | `bug` | `question` |
| --- | ---: | ---: | ---: | ---: |
| Earlier | 60% | 10% | 20% | 10% |
| Later | 45% | 40% | 10% | 5% |

Scoring just the correct label, perplexity drops from 10 to 2.5. The later model gives `docs` four times as much probability. If my code takes the most likely label, both versions still send the issue to the feature queue.

That's why I'd track perplexity on examples I set aside before training. It can pick up improvements that a count of correct answers misses. Where it gets tricky is deciding which tokens to score. If I score the entire response, `{"label":"docs"}`, the model also gets credit for learning where the quotes and braces go.

In the actual experiment, the model returned valid JSON for all 20 test issues. It got 12 labels right and missed all five documentation issues.

## What's a good perplexity score?

The lowest possible score is 1. That would mean the model gave every observed token a probability of 100%. Beyond that, I need a baseline. A score of 4 is exactly what I'd get by guessing uniformly among the four issue labels. I'd be impressed to see the same score on the free-form text of the bug reports.

For a fine-tuning run, I'd compare the original model and the tuned version on the same examples, held out of training. If perplexity keeps falling on the training set but starts rising on those held-out examples, I'd check for overfitting.

I also check how the tokenizer splits the text. Suppose one model assigns a probability of 1/16 to a word it represents as one token. Another gives the same word the same overall probability in two tokens, each with a probability of 1/4 given what came before. Scored over just that word, the first model gets a perplexity of 16 and the second gets 4. They agree on the probability of the word.

In [Hugging Face's perplexity example](https://huggingface.co/docs/transformers/en/perplexity), GPT-2 Large scores 19.44 on WikiText-2. Then it scores 16.44 on the same text. All they changed was how they split up the input. Overlapping the chunks gave the model more of the preceding text to work with near each boundary.

So when someone tells me perplexity dropped, I want to know which text they used, how they split it into tokens, how much context they gave the model, and which tokens counted toward the score.

For my issue tracker, I'd start by running those five documentation requests through the new model. How many would reach the docs team now? Then I'd try a fresh batch of issues to see whether the improvement holds up.
