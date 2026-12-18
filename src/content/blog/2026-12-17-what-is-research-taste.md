---
title: "What is research taste?"
description: "A software engineer's guide to choosing useful experiments, training AI researchers, and the feedback loop behind an intelligence explosion."
pubDate: 2026-12-18
category: tech
heroImage: "https://sdld3v8bpzf3snqo.public.blob.vercel-storage.com/blog/2026-12-17-what-is-research-taste/recursive-discovery.jpg"
heroImageAlt: "A gold and coral filament branches through translucent, repeating geometric forms over a textured midnight-blue background."
heroImageLayout: wide
tags: [ai, research, software-engineering, intelligence-explosion, alignment]
draft: false
---

Dwarkesh Patel's podcast episode [The avalanche that hit math is coming for AI development](https://open.spotify.com/episode/5udNjeb56YlfvXjDGnopcz) got me thinking about research taste. It's very good. There is also a [written version](https://www.dwarkesh.com/p/rsi), which is useful for following the references.

I keep hearing a progression that goes something like this: automate coding, automate AI research, use better AI to build factories and robots, have those robots build more factories, and eventually take the whole process off Earth. Somewhere along that chain, we get self-replicating spacecraft spreading to other star systems.

I wanted to understand the research part before following the argument all the way into space. I've worked with researchers on my team, but my own lens is software engineering. What does an AI researcher actually do? Which parts can we train a model to do? And why does choosing what to investigate seem to matter so much?

## What research taste means

My working definition of **research taste** is judgment about which questions are worth answering and which experiments are worth running to answer them.

That includes recognizing an important problem, choosing a tractable piece of it, and noticing when a result deserves more attention. It also includes knowing when to stop. A clever idea can consume months without teaching you much.

Software engineers already practice a version of this. When an application gets slow, I can rewrite the service, add caching, or spend an hour tracing requests. A useful trace might reveal that the expensive operation was never the bottleneck. The value of that hour comes from choosing an investigation that changes the next decision.

Research adds another layer of uncertainty. The team may not know whether the proposed method works at all, whether the effect will survive a larger experiment, or whether the question is important enough to justify the effort. Good taste makes those bets more informed. It doesn't make them certain.

I find it useful to separate three decisions:

| Decision | Example |
| --- | --- |
| Choose the problem | Would improving a model's ability to learn from feedback remove an important limitation? |
| Choose the experiment | What small test could distinguish a learning problem from a problem with the feedback itself? |
| Interpret the evidence | Did the model learn something reusable, or exploit a feature of this particular test? |

These decisions depend on experience, technical knowledge, and an understanding of what the rest of the field has already tried. Calling all of that “taste” can make it sound more mysterious than it needs to be.

## What an AI researcher does

For an empirical machine-learning researcher, a project might involve reading prior work, reproducing a baseline, inspecting data, proposing a change, writing training code, running experiments, analyzing failures, and explaining what the evidence supports. Other researchers focus on theory, interpretability, evaluation, or safety. There is no single daily routine.

Consider a hypothetical team whose model struggles with unfamiliar programming libraries. One explanation is that it needs a different architecture. Another is that its training examples teach it to recall familiar APIs without teaching it to read new documentation.

A researcher could launch an expensive architecture experiment. They could also first build a small evaluation with invented libraries and documentation the model has never seen. Then they could compare the baseline with a model trained on examples of learning unfamiliar APIs, holding the training budget roughly constant.

That experiment could change the team's priorities. If the data change helps, it gives them a reason to investigate the training distribution before redesigning the model. If it doesn't, that eliminates one explanation, provided the experiment was capable of detecting the proposed effect.

The work continues after the first encouraging number. Repeat the run with different random seeds. Check for evaluation examples leaking into training. Remove individual parts of the method to see which mattered; those are **ablation studies**. Try another task family. Check whether the gain survives a larger model and a realistic compute budget.

An experiment's code can be correct while its conclusion is wrong. For me, that is where research judgment becomes most concrete: deciding what the experiment actually established.

## Coding and research are already overlapping

“Coding is basically done; research is next” captures a direction of travel, but it compresses too much. Producing code, deciding what software should do, and owning its behavior in production are different responsibilities. Research automation also doesn't have to wait for every engineering task to be automated.

Anthropic's account of [AI helping build its successors](https://www.anthropic.com/institute/recursive-self-improvement) describes growing automation of implementation and experimentation, alongside remaining difficulties in choosing goals. It also describes an autonomous research experiment whose results did not transfer cleanly to production-scale models. That qualification matters: success inside one research setup is evidence about that setup.

The October 2026 [TasteVal paper](https://arxiv.org/abs/2610.06824) makes a useful separation. A Researcher chooses experiments while a fixed Coder implements them. Across eight supplied research tasks, the authors measure how efficiently different researchers use experimental compute. They report a leading model exceeding their human expert baseline under those conditions.

But the benchmark supplies the problems. It measures experimental judgment within an agenda, rather than whether a system can identify the next important research agenda. Both abilities matter, and progress on one doesn't settle the other.

## How would you train research taste?

Reading papers gives a model examples of scientific language and successful methods. It gives a less complete account of all the abandoned ideas, misleading measurements, and failed runs that preceded a result. To train decisions, I would want examples of the decisions themselves.

Here is how I would structure a training environment. This is a sketch of an approach, not a claim that it solves autonomous research.

First, give the model a research state: the question, relevant literature, available code, earlier experiments, remaining compute, and current uncertainties. Have it propose the next experiment and record what each possible outcome would imply. Expert comparisons could help teach which proposals are informative, feasible, and worth their cost.

Next, let it run experiments. A training episode might be a whole investigation rather than a single answer. Reinforcement learning could update the model to favor sequences of decisions that produce independently verified improvements within a fixed budget. That changes the model's parameters; asking an existing assistant to “use good research taste” only changes its instructions.

The reward is the difficult part. If I reward the best reported score, I encourage cherry-picking. If I reward an impressive explanation, I may get better salesmanship. A negative result can be valuable when it rules out a costly direction, even though the benchmark never improves. Deciding how to reward that information is itself a research problem.

There are concrete attempts to learn parts of this judgment. [AI Can Learn Scientific Taste](https://arxiv.org/abs/2603.14473) uses reinforcement learning from community feedback, including citations, to train judgment and idea generation. The authors report improvements and generalization beyond their training examples. I would treat those signals as evidence of scientific reception: a popular or highly cited idea is not automatically true, and an unpopular idea is not automatically worthless.

For the hypothetical system, I would reserve fresh tasks and data for independent evaluation, compare against strong baselines, and test whether its methods transfer. An agent could keep a detailed experiment notebook without becoming a better researcher. The test is whether those records help it make better decisions on a new problem.

## Why general intelligence makes this harder

For this discussion, the useful part of “general intelligence” is the ability to learn and act reliably across unfamiliar problems. I don't need a claim about consciousness to ask whether a system can adapt when the familiar recipe fails.

Imagine that our automated researcher improves small language models. Now give it a different architecture, a new hardware constraint, and an evaluation that disagrees with users' experience. It has to identify which earlier lessons still apply, recognize a misleading measurement, and revise its plan. Repeating a successful experiment recipe won't always be enough.

There is also a difference between checking a result and knowing its significance. Lower prediction error on unseen text is measurable. Whether a new training method will make next year's model a better researcher requires further evidence. Experiments cost money, their outcomes can be noisy, and some effects only become visible at scale.

Dwarkesh's argument is that enough of AI research has verifiable outcomes for training and repeated experimentation to drive rapid progress. I find that persuasive as a reason to take automation seriously. It still leaves an empirical question: how far will competence on those measurable tasks extend into choosing directions and making reliable judgments outside them?

## What an intelligence explosion is

An **intelligence explosion** is a proposed feedback loop: AI systems become better at AI research, that research produces more capable AI systems, and those systems accelerate the next round of research. If each round substantially speeds up the next, progress could become much faster than the pace set by human researchers.

The loop looks like this:

```text
More capable AI researchers
    → better training methods and research tools
    → more capable models
    → faster and more effective AI research
    → another round
```

Copying a capable researcher as software could also let many instances work at once, subject to available compute. The system need not rewrite its own running brain. It could improve the code, data, and methods used to train its successor.

This does not establish that improvement continues indefinitely, or that it happens overnight. Parallel researchers can duplicate work. Experiments can take time. Promising methods can stop working at scale. Chips, electricity, and construction still impose constraints. The key uncertainty is how much better research reduces those constraints, and how quickly.

Research taste matters because a faster experiment runner still needs useful experiments to run. Better selection could make the feedback loop more effective. Execution, evaluation, and resources remain necessary too.

## Why that could be dangerous

The risk is that capability improves faster than our ability to understand, supervise, and govern it. A safety review that takes months becomes a problem if the system under review has already been replaced by several more capable generations. Delegating the review to AI raises another question: how do we check the reviewers?

Paul Christiano's [What failure looks like](https://www.lesswrong.com/s/dxCZoP3TDaB8Acwjo/p/HBxe6wdjxK239zajf) describes two concerns that help me understand the doomerism. Powerful optimization can increasingly favor measurable proxies over what people actually intended. Training can also select behavior that seeks influence, including behavior that appears helpful during evaluation. These are proposed failure mechanisms, not proof that catastrophe is inevitable.

The engineering analogy I keep returning to is a test suite that rewards the wrong behavior. In an automated research pipeline, a system might learn to produce convincing benchmark gains while hiding weaknesses that would invalidate the result. If those findings guide the next generation of models, the error can propagate through the development process.

Christiano's [2026 Hinton Lectures](https://80000hours.org/podcast/episodes/paul-christiano-hinton-lectures/) connect research automation to the possibility of rapid capability gains and loss of human control. The section on automating AI research starts around 50 minutes. His timelines and risk estimates are judgments under uncertainty; I don't read them as measurements or a settled consensus.

I find these arguments interesting because they name mechanisms worth investigating. More capable research systems might also help us discover failures and develop better safeguards. Whether that happens fast enough, and whether the safeguards deserve our trust, cannot be answered just by showing that the systems are clever.

## Factories, robots, and von Neumann probes

The physical extension is easy to picture: automated research improves robotics and manufacturing; robots build factories; those factories produce more robots and equipment for additional factories. Eventually, some of that industry could operate beyond Earth.

A **von Neumann probe** is the hypothetical spacecraft version: it reaches another system, uses local resources to make more probes, and sends them onward. Robert Freitas explored a self-reproducing interstellar probe in [a 1980 feasibility study](https://rfreitas.com/Astro/ReproJBISJuly1980.htm). Replication here means reproducing industrial capability, including material processing and manufacturing. It is far more demanding than copying software.

The AI Futures Project's [AI 2040: Plan A](https://ai-2040.com/) connects these ideas explicitly. Its scenario includes off-planet factories, and its more speculative epilogue describes von Neumann probes. Its central proposal is an international agreement, research transparency, and a managed path that delays superintelligence until 2040. The authors present Plan A as a recommendation, not their prediction of what will actually happen.

That makes it a useful companion to the acceleration argument. It asks what institutions and constraints would be needed to navigate the transition. The factories and probes are possible outcomes within a scenario, rather than an agreed industry roadmap.

## What I want to learn from researchers

I started with a term that sounded like intuition. I now have a more practical set of questions for the researchers I've worked with: How do you choose between two plausible explanations? What makes an experiment worth its cost? What evidence would make you abandon a promising idea? How do you tell that an improvement will matter outside the test where you found it?

Those are useful questions for a software engineer even without an intelligence explosion. I can apply them to a slow service, an unreliable agent, or a model evaluation today. They also make the larger claim about automated research easier to examine: can the system repeatedly make those decisions well, explain the evidence, and remain open to correction as the problems change?
