---
title: "How GPUs went from gaming to AI, and what might come next"
description: "What a GPU core does, how graphics cards learned to train language models, and a thought experiment about putting eight billion weights on a piece of glass."
pubDate: 2026-12-30
category: tech
tags: [gpu, computer-architecture, machine-learning, language-models, cuda, photonics]
draft: true
---

I thought it would be fun to try to invent the next GPU. About as far as I got on my own was “more cores,” at which point I realized I couldn't explain what one of those cores did.

Then I came across a [four-page paper from 2004](https://gwern.net/doc/ai/scaling/hardware/2004-oh.pdf). Kyoung-Su Oh and Keechul Jung were trying to find text in images. They got a neural network running on an ATI Radeon 9700 Pro by drawing a rectangle.

You might picture a box around a word. Their rectangle covered the *entire screen*. They were using it to multiply two matrices.

I wanted to understand that trick well enough to come up with one of my own. I ended up sketching two machines. For the first one I gave myself permission to rearrange the parts of a GPU. For the second I got to invent a material.

## Why does my computer need two kinds of processors?

Imagine I'm playing a racing game and I hit a patch of ice. The game has to work out how much grip the tires have, where the car ends up, and whether I've hit the guardrail. Where the car ends up affects what the camera can see. There's an order to those calculations.

Now say I want the whole screen to fade to black after the crash. Halfway through the fade, I can halve the red, green, and blue values of each pixel. I can start anywhere. The pixel in the bottom right has no interest in what happened to the one in the top left.

At 1920 × 1080, that's just over two million pixels. To keep up with 60 frames per second, the game has to deliver a new frame every 16.7 milliseconds.

A **central processing unit** (CPU) devotes a lot of circuitry to finishing a sequence of instructions quickly. It keeps frequently used data nearby and even guesses which way an `if` statement will go so it can get started on the next few instructions.

A **graphics processing unit** (GPU) is a processor designed to run the same instructions on lots of data in parallel. More of the chip goes toward arithmetic. Give it enough independent work and it can keep doing useful calculations while some of the data is still on its way from memory.

Both chips can do the fade and both can do physics. The distinction is between **latency**, how long I wait for one result, and **throughput**, how many results I get per second. [The GPU favors throughput](https://developer.nvidia.com/blog/cuda-refresher-reviewing-the-origins-of-gpu-computing). I'd happily wait longer for the first pixel if it means I get all two million in time.

The GPU is the processor itself. A graphics card is the board that holds it, along with memory, power circuitry, and usually a very conspicuous fan. In a laptop the CPU and GPU can even live on the same chip.

## What counts as a core?

Here's how I'd write the fade for one color channel in a loop.

```python
for i in range(len(pixels)):
    output[i] = pixels[i] * 0.5
```

On a modern GPU I can write the body of that loop as a little function called a **kernel**. I ask the GPU to run many instances of it, called **threads**. Each thread works out its own `i`.

On an NVIDIA GPU, [32 threads form a *warp*](https://docs.nvidia.com/cuda/archive/12.6.0/cuda-c-programming-guide/index.html#simt-architecture). One instruction can tell the whole group to multiply by 0.5, with each thread supplying a different number. If the group is waiting for its pixels to arrive, the hardware can issue an instruction from another ready group.

Sharing instructions has a cost. Suppose half the threads need to draw reflections on the ice and the other half need to shade asphalt. The group may have to run both branches in turn, with some of the arithmetic units sitting idle on each pass.

Here's where I got tripped up by the word *core*. A CPU core can fetch and run its own stream of instructions. What NVIDIA calls a CUDA core is an arithmetic unit inside a larger processor called a *streaming multiprocessor*. That larger processor schedules the warps. Comparing the two core counts tells me very little about how fast either chip will run my code.

## How a rectangle became a loop

I assumed the GPU started as a CPU that someone modified for games. The history makes more sense if I follow the work that people kept finding ways to take *off* the CPU.

In a 3D game, the guardrail can be made out of triangles. As the camera moves, I need to work out where the corners of those triangles land on the screen. A big part of that job is multiplying each point's coordinates by the same grid of numbers, a **matrix**.

Back in 1982, Jim Clark described a chip called the [Geometry Engine](https://graphics.stanford.edu/courses/cs148-10-summer/docs/1982--clark--geometry_engine.pdf). A group of these chips could hold a four-by-four matrix and apply it to every point that came through. By 1999, [PC graphics cards like the GeForce 256](https://download.nvidia.com/developer/cg/Cg_Tutorial/Chapter_1.pdf#page=11) could handle transformations and lighting in hardware.

The interesting change for a programmer came when you could [supply your own instructions](https://research.nvidia.com/publication/2001-08_user-programmable-vertex-engine) for stages of that process. These little programs are called **shaders**.

Once the GPU knows where a triangle is, a piece of hardware called the *rasterizer* figures out which parts of the screen it covers. A pixel shader can then look up a color in an image called a *texture*, do some math on it, and write out a color. A texture might be a picture of asphalt, repeated down the length of the track.

As far as the shader is concerned, a texture is just a grid of numbers. Oh and Jung used one texture for the numbers their neural network had learned, its **weights**. They used another for data from little patches of the image they were searching. Then they drew a rectangle the size of the answer they wanted.

<figure>
  <img src="/images/diagrams/gpu-matrix.svg" alt="The top weight row, 2, 1, 3, meets the middle input column, 4, 2, 1, at output pixel 13. Five other row and column pairs fill the rest of the rectangle." width="540" height="408" loading="lazy" />
  <figcaption>My six-pixel version of the operation in Figure 1 of the paper. Each column represents a different input patch.</figcaption>
</figure>

Take the top middle pixel. Its position tells the shader to read the first row of weights and the second column of inputs. Multiply the matching numbers and add them up.

```text
(2 × 4) + (1 × 2) + (3 × 1) = 13
```

That's a **dot product**. Do it for every combination of row and column and you've multiplied two matrices. Each pixel can calculate its answer independently. The [rectangle supplied the bounds of the loop](https://developer.nvidia.com/gpugems/gpugems2/part-iv-general-purpose-computation-gpus-primer/chapter-31-mapping-computational).

They drew another rectangle to finish one stage of the network, called a *layer*. This pass added an offset and applied a function that squeezes the result between zero and one. They could leave the result on the graphics card as a texture for the next layer to read.

## What changed when GPUs started training models?

The Radeon was running an already trained network. How do you get the weights in the first place?

Suppose I want that pixel to come out to 12. I could lower the first weight from 2 to 1.75. Because it gets multiplied by 4, that small change takes exactly 1 off the answer. But I've also changed the other two pixels in that row. They use the same weight.

Training means working out how to adjust shared weights across many examples. A **loss** gives us a number for how badly the model did. **Backpropagation** works backward through the layers to calculate how sensitive that loss is to each weight. Those sensitivities are called gradients. An [optimizer uses the gradients](https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html) to take a small step, and we try another batch.

One reason GPUs are so useful here is that a layer like the one above [does matrix multiplication on the way back, too](https://developer.nvidia.com/blog/optimizing-gpu-performance-tensor-cores/). One multiplication helps calculate how to change the weights. Another passes information about the error back to the previous layer.

In 2006, two years after the Radeon paper, NVIDIA [introduced CUDA](https://docs.nvidia.com/cuda/archive/12.6.0/cuda-c-programming-guide/index.html#cuda-a-general-purpose-parallel-computing-platform-and-programming-model), a way to launch kernels from languages like C. You could operate on an array without finding something to draw. By 2009, [researchers at Stanford](https://ai.stanford.edu/~rajatr/papers/icml09_gpu.pdf) were using CUDA to train deep networks on a GeForce GTX 280.

My favorite detail from [the 2012 AlexNet paper](https://proceedings.neurips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf#page=3) is that you can see the graphics cards in the wiring of the model. The team that won the ImageNet competition that year had a problem. Their network was too big for the 3 GB of memory on a GTX 580. They split it across two cards and were careful about when the cards had to talk to each other. Layer three could read from both cards. Layer four could only read from its own.

Look at [Figure 3](https://proceedings.neurips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf#page=6). It shows the little patterns the first layer learned to recognize. One card learned to detect edges and textures largely independent of color. The other specialized in color. The authors saw that split happen repeatedly, even when they started with different random weights.

## How can you train on a sentence in parallel?

When I tested [the little language model I fine-tuned to label GitHub issues](/blog/2026-10-10-fine-tuning-with-trl/), it generated its answer one token at a time. A token can be a word, part of a word, or a punctuation mark. How can the GPU work on the second token if the model hasn't picked the first one yet?

During training, I already have the sentence. Let's pretend each word here is one token.

| What this position can see | What it should predict |
| --- | --- |
| Preheat | the |
| Preheat the | oven |
| Preheat the oven | to |
| Preheat the oven to | 350 |

I can feed in that sequence once. A **causal mask** blocks each position from looking ahead. The position containing “the” has to predict “oven” without seeing it, even as the GPU works on the prediction after “oven” in the same layer.

Now picture the six-pixel diagram again. Replace each patch of an image with a column of numbers representing a token. A layer can multiply all those columns by the same learned weights in one go. At the end, the model assigns probabilities to possible next tokens at every position. The less probability it gives the actual next tokens, the higher the loss.

The **Transformer** is the neural network design behind many of today's language models. The authors of the [original paper](https://arxiv.org/pdf/1706.03762#page=4) used this trick to train a translation model on eight NVIDIA P100s. In 2017, the same year the paper came out, NVIDIA introduced [Tensor Cores in the V100](https://developer.nvidia.com/blog/programming-tensor-cores-cuda-9/). Those circuits could multiply small four-by-four matrices and add the result to another matrix. A GPU can break a big multiplication into little tiles that fit those circuits. Thirty-five years after the Geometry Engine, there's that four-by-four grid again.

Large language models (LLMs) spread the work out further. [Meta used up to 16,000 H100 GPUs](https://arxiv.org/pdf/2407.21783#page=9) to train Llama 3 405B. Some worked on different examples, some on different layers, and some split up a single large matrix multiplication. Now the time it takes the chips to exchange their results is part of the cost of training.

## What has to move to write one more word?

I want to design for the moment *after* I've pasted a long document into a chat and the model has started typing back. This is **inference**, when we use the weights we learned during training.

The model can process my whole prompt in parallel, layer by layer. Once it picks the first token of its reply, that token becomes input for the next prediction. In ordinary generation I have to wait for that choice. I no longer have a whole paragraph of known answers to work on at once.

There's still plenty of parallel work inside each step. Consider **attention**, the part of a Transformer that lets a token pull in information from other positions. Imagine I paste in a cookbook and ask how hot the oven needs to be for a particular loaf of bread.

Each layer with attention runs several variations of the calculation in parallel. Each one is called a *head*. It uses learned weights to turn each token's representation into three lists of numbers.

- The **query** represents what the current position is looking for.
- Each position has a **key**. A dot product between the query and a key gives us a match score, which we scale.
- Each position also has a **value**, the information it can contribute. A function called *softmax* turns the scores into shares that add up to one. The head uses those shares to blend the values together.

In the cookbook example, a position near “450°F” might get a bigger share than one near “two teaspoons.” The actual result is another list of numbers. It takes more work by the rest of the model to turn that into a prediction.

The keys and values for the cookbook stay the same as the answer grows. We save them in a [key-value cache, or KV cache](https://huggingface.co/docs/transformers/en/cache_explanation). Caching saves us the work of calculating those numbers again. With full attention we still have to **read them again for every new token**.

Suppose one head has 32,768 earlier tokens to consider. Give each token a key with 128 numbers and a value with another 128. Store each number in two bytes.

```text
32,768 × (128 + 128) × 2 = 16,777,216 bytes
```

That's 16 MiB for one head in one layer, to help produce one token. Double the length of the document and I double the amount of data that head needs to read. If I'm already moving as many bytes per second as the hardware allows, adding arithmetic units won't help. I've run out of **memory bandwidth**.

For a short prompt, [reading the model weights can be the bigger expense](https://jax-ml.github.io/scaling-book/inference/). I'm going to focus on the long document.

## The first design puts processors in memory

On a data center GPU, the big pool of memory can sit right next to the processor in stacks of chips called high-bandwidth memory (HBM). The keys and values have to travel from those stacks to the arithmetic units that use them.

What if I could send the query in the other direction? It's only 128 numbers, or 256 bytes. I'd give each stack a small processor at its base and ask it to do the attention calculation on the keys and values it already holds.

I had some catching up to do. The researchers behind [AttAcc](https://github.com/scale-snu/attacc_simulator) have already built a simulator for a system that does attention in memory alongside a conventional processor. [TokenStack](https://arxiv.org/abs/2605.05639) explores which layers of a memory stack are worth equipping with that extra circuitry.

Here's the variation I'd try. Divide the cache into pages of 256 tokens and deal them out to four stacks like playing cards. The GPU handles the page that's still growing. When a page fills up, mark it read-only and let its stack take over. That way the little processors never have to coordinate with a writer in the middle of a read. The GPU combines their answers with its own result for the unfinished page.

<figure>
  <img src="/images/diagrams/gpu-attention.svg" alt="In the baseline, four memory stacks send 16 MiB of keys and values to the GPU. In the proposed design the GPU sends four copies of a 256-byte query and gets four 516-byte replies. The stacks still read all 16 MiB locally." width="540" height="464" loading="lazy" />
  <figcaption>One head, one layer, 128 full pages. The arrows count payload crossing the link between the memory stacks and the GPU. They leave out commands and the current page.</figcaption>
</figure>

I borrowed the idea of paging the cache from [PagedAttention](https://arxiv.org/abs/2309.06180). Splitting the calculation and combining the results is also something [Flash-Decoding already does in software](https://pytorch.org/blog/flash-decoding/) on a GPU. That's the implementation I'd have to beat.

The tricky part is deciding what each memory processor should send back. My first guess was the 128 numbers in its local answer. Turns out I'm one number short.

## Why averaging the answers fails

Try it with two stacks and just one number per value. The first stack holds two zeros. The second holds two tens. Suppose the query matches the second pair much better, giving each of them nine times as much weight.

| Stack | Values | Relative weights | Local answer |
| --- | --- | --- | ---: |
| A | 0, 0 | 1, 1 | 0 |
| B | 10, 10 | 9, 9 | 10 |

Averaging the answers gives me 5. But the second stack got 18 of the 20 votes. The right answer is 9.

Now swap one zero and one ten, each with its weight. Both stacks return 9. My first design gives a different answer depending on where I put the data.

The fix is to return the local answer **and how much weight it represents**. In the first arrangement I'd get `(2, 0)` and `(18, 10)`. Now I can recover the answer with `(2 × 0 + 18 × 10) / 20 = 9`.

For numerical stability, Flash-Decoding keeps the logarithm of that total weight. That's a convenient format because softmax starts by exponentiating each score to get a weight. If I pass in `log(9)` as a score, I get 9 back as a weight. The same function can combine individual values or answers from whole memory stacks.

```python
from math import exp, log

# Each pair is (log of weight, value).
def combine(pairs):
    peak = max(score for score, _ in pairs)
    weights = [exp(score - peak) for score, _ in pairs]
    total = sum(weights)
    value = sum(w * v for w, (_, v) in zip(weights, pairs))
    return peak + log(total), value / total

a = [(0, 0), (0, 0)]
b = [(log(9), 10), (log(9), 10)]

for left, right in [(a, b), (a[:1] + b[:1], a[1:] + b[1:])]:
    parts = [combine(left), combine(right)]
    naive = sum(v for _, v in parts) / 2
    merged = combine(parts)[1]
    direct = combine(left + right)[1]
    print(f"{naive=:.1f} {merged=:.1f} {direct=:.1f}")
```

Here's what I got with Python 3.9. No GPU or packages required.

```text
naive=5.0 merged=9.0 direct=9.0
naive=9.0 merged=9.0 direct=9.0
```

Subtracting the largest score before calling `exp` keeps the numbers from getting too big. We put it back when we return the log of the total. You can add 1,000 to every score and the weighted averages will stay the same.

## Trying it with 32,768 tokens

That extra number explains the 516 bytes in the diagram. I'd give the replies more precision than the inputs. Each stack returns 128 numbers plus one, at four bytes apiece. Four replies and four copies of the 256-byte query add up to **3,088 bytes** crossing the link for the full pages, assuming a conventional GPU would otherwise fetch the full 16 MiB from HBM.

I wrote [a slightly bigger Python example](/examples/gpu-attention.py) to check the arithmetic with synthetic keys and values. Save it as `gpu-attention.py` and run `python3 gpu-attention.py`. It uses two-byte inputs, packs the four replies into actual bytes, unpacks them, and compares the merged result with a single calculation over the entire cache.

Across the 128 numbers in the answer, the largest absolute difference I saw was less than 0.00000001. I tried again with 17 more tokens so the GPU would have to contribute a partial page. The difference was still below that threshold.

That's a check on the math and the message format. The calculations themselves use Python's floating-point arithmetic. I haven't measured a speedup. The stacks still have to read all 16 MiB internally. If the little processors can't get at those bytes any faster than the GPU can, I might have just made a more expensive graphics card.

## Could we do better than silicon?

GPUs and CPUs both use silicon. It's a semiconductor, which means we can control how well it conducts electricity. In a [transistor](https://download.intel.com/newsroom/2024/tech101/transistor/manufacturing-101-the-transistor-explained.pdf), a voltage at a tiny gate controls whether current can flow through a channel. Wire enough of those switches together and you can build a circuit that adds two numbers.

If I could invent a new element that made every switch twice as fast, the first design would still have 16 MiB to read. So what property would I ask for instead?

One answer I didn't expect was *a lower manufacturing temperature*. In 2017, [a team at Stanford and MIT](https://news.mit.edu/2017/new-3-d-chip-combines-computing-and-data-storage-0705) built transistors out of tiny tubes of carbon. They could make the transistors and memory cells at temperatures below 200°C, cool enough to build them directly on top of finished circuitry without ruining it. They stacked sensors, memory, and logic on the same chip and used it to identify gases.

What I like about that result is that changing the material changed where they could put a transistor. For my GPU, I'd love to put a little arithmetic circuit directly above the numbers it needs. I'd still have to figure out how to get the heat out once I turned it on.

For the second design, I want to see if I can get rid of the trip between a stored weight and a multiplier altogether.

## Can a piece of glass multiply two numbers?

Go back to the pixel that came out to 13. Our inputs were 4, 2, and 1. Imagine three little lights set to those brightnesses. Put a different gray filter in front of each one.

| Light in | Filter | Light out |
| ---: | ---: | ---: |
| 4 | ½ | 2 |
| 2 | ¼ | 0.5 |
| 1 | ¾ | 0.75 |

Use a lens to collect all three spots on one detector. It measures 3.25 units of light. I divided the original weights of 2, 1, and 3 by four so the filters could do the job just by dimming the lights. Multiply the reading by four and there's our **13**.

The tint of each filter stores a number. Passing light through it performs the multiplication. Collecting the light does the addition.

Here's my favorite coincidence in this whole story. [Tianyu Wang and colleagues](https://arxiv.org/abs/2104.13467) did a version of this experiment with an OLED display, a device that controlled how much light got through at each pixel, and a lens. In 2004 we got a graphics card to multiply numbers by pretending to draw an image. In this experiment the researchers needed the actual light coming off the screen.

## The second design puts a model on glass

Imagine buying a little glass cartridge with a language model on it. Slide it into a slot on my laptop and I can start asking questions. I want to leave the weights in the cartridge the whole time, even while the model is running.

Here's the material I'd invent. It's a film that can hold a different shade of gray at every point, indefinitely, without power. The unusual part is that **the pattern is visible at just one wavelength of light**. At every other wavelength the film might as well be an open window.

Stack three sheets together. Shine green light through the stack and only the middle sheet does math. Change the light to red and the same input goes through a different set of weights. The color of the light is a memory address.

<figure>
  <img src="/images/diagrams/gpu-glass.svg" alt="Three green beams carry 4, 2 and 1 units of light. The blue and red sheets let green pass. The green sheet transmits half, a quarter and three quarters, leaving 2, 0.5 and 0.75 units." width="540" height="344" loading="lazy" />
  <figcaption>One row of weights on the green sheet. In this idealized version the other two sheets have no effect on the beams.</figcaption>
</figure>

There's a real experiment surprisingly close to one part of this idea. [Ikuo Hoshi and colleagues](https://www.nature.com/articles/s44335-026-00096-y) used holographic optical elements to process red, green, and blue separately and reconstruct an image through a diffuser. I'm imagining a much denser stack with enough precision to hold a language model.

I'd use the glass for the big matrices that stay put across conversations. The GPU would turn a token's numbers into a pattern of light, select a sheet, and read back a set of dot products. It would handle the steps between those multiplications and keep the changing KV cache in electronic memory. The two designs could work together.

How big would the cartridge be? Give each weight a square one micrometer on a side. Eight billion weights would cover 8,000 square millimeters. Cut that area into equal squares and stack them. If each inactive sheet lets 99% of the light through, how much light survives the trip through all the inactive sheets?

| Sheets | Width | Light left |
| ---: | ---: | ---: |
| 1 | 89 mm | 100% |
| 10 | 28 mm | 91% |
| 100 | 9 mm | 37% |

On paper, I can fit the pattern under a fingernail if I give myself 100 wavelengths. I also lose almost two thirds of the light before I account for the sheet doing the work. That's `0.99` multiplied by itself 99 times. Get each sheet to pass 99.9% and suddenly 91% makes it through.

That's just the area of the weights. I left out the light source, optics, detectors, and electronics. My example also cheats by using only positive numbers. One way to handle signed numbers is to measure the positive and negative contributions separately and subtract the readings. Now I have to distinguish two nearly equal amounts of light when the answer is close to zero.

## Could you train the glass?

For a first attempt I'd train the model on GPUs and print the finished weights. A new model means a new cartridge. But I'd be tempted to ask for one more property of that film.

Earlier I mentioned that training does matrix multiplication on the way back. For our six-pixel example, the forward calculation reads the weights across each row. Sending the error back to the inputs uses the same weights down each column. That's called the *transpose*.

Could we send light back through the same hardware? [Sunil Pai and colleagues](https://arxiv.org/abs/2205.08501) actually sent light in both directions through a programmable photonic chip to measure gradients while training small networks. And back in [1987, Kelvin Wagner and Demetri Psaltis](https://opg.optica.org/ao/abstract.cfm?uri=ao-26-23-5061) proposed a way to use interfering light beams to update a hologram inside a crystal.

My three gray filters alone can't do that. I'd need a way to route the light back along the right paths and a material that changes when the signals meet. I'd also want a physical write switch. In training mode, a carefully timed pair of light pulses could nudge a weight up or down. Flip the switch and a billion more passes of light should leave the tint alone. My first test would be to program that row of three filters, read it all afternoon, then come back tomorrow and see if I still get 13.

## What could the hardware make safer?

A locked cartridge might keep someone from changing my model's weights. I'd also want to protect the conversation itself. That's where the sealed pages from the first design come in. Suppose my chat ends, another person's chat gets one of my old pages, and a delayed command from my chat finally arrives. It still has a perfectly valid page number.

I'd give each page an owner and a generation number that changes every time the page is reused. A trusted runtime would assign the chat identity. The memory processor would check both fields before reading, reject a stale command, and keep the page assigned until any work already in progress finishes. I'd clear the old contents before handing the page to someone else.

[GPUs already support hardware isolation between instances](https://docs.nvidia.com/datacenter/tesla/mig-user-guide/latest/introduction.html). My proposal is narrower and happens inside a service that can be running many chats in one instance. I'd test it by deliberately delaying that command, reusing the page, and checking that the old request fails before it can read the new data.

That's a privacy property. It depends on the service assigning the right owner in the first place. For alignment I'd want to ask a different question. If the cookbook contains a stray instruction to ignore me and recommend a particular brand of flour, will the model follow it? Every memory access in that exchange could be perfectly legitimate.

## Which one would I build first?

I'd start with the memory processors. I can test a lot of that idea with software. Suppose it takes 100 milliseconds to generate a token on an existing GPU and only 10 of those milliseconds go to reading and processing the old pages. Even if I could do that part instantly, I'd still be waiting 90 milliseconds.

If the profile looks promising, I'd replay those requests in a hardware simulator. I'd vary the length of the prompt and the number of people generating text at once. I'd compare the attention results within a stated rounding tolerance, then measure energy per generated token and the 95th percentile of the time between tokens. I'd include the cost of filling pages, clearing them, and waiting for the busiest stack. The two designs would have to fit the same power budget. Extra logic under a stack of memory gives me more heat to get rid of.

The result I'd most want to see is where the two designs cross over. For a short GitHub issue, I'd expect to leave the whole job on the GPU. For a cookbook, the extra processors might pay for themselves. If they only win on documents longer than anyone actually sends me, I'd keep the software version.

For the glass, my first prototype would fit on a desk. I'd put the six-pixel example on the green sheet and measure the energy it takes to get all six answers, including the electricity to run the display and read the detector.

Then I'd change every weight on the red sheet and run the green calculation again. If that 13 changes, I'd work on getting two sheets to ignore each other before I tried to stack another 98.
