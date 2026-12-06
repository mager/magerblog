---
title: "Understanding post-quantum cryptography with a really big clock"
description: "The NSA wants a faster switch to post-quantum cryptography. What puts elliptic curves at risk, and why does the new handshake use different math?"
pubDate: 2026-12-02
updatedDate: 2026-12-06
category: tech
heroImage: "https://sdld3v8bpzf3snqo.public.blob.vercel-storage.com/blog/2026-12-02-understanding-post-quantum-cryptography/abstract-clock-lattice-v3.jpg"
heroImageAlt: "Abstract painting in forest green, citron, and ivory: a broken circular arc surrounds small geometric fragments, while copper and mint lines meet inside a dense scratched lattice."
heroImageCaption: "A clock and a lattice. Created with ChatGPT image generation."
heroImageLayout: wide
tags: [cryptography, post-quantum, tls]
draft: false
---

I saw the [NSA’s warning about post-quantum cryptography](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) on Hacker News and wanted to know two things: What makes [256-bit elliptic-curve cryptography](https://csrc.nist.gov/pubs/sp/800/186/final) vulnerable, and why would [post-quantum key exchange](https://www.rfc-editor.org/rfc/rfc10024.html) hold up better? I started with what key exchange does: it lets two computers make the same secret key without sending the key itself.

## How the clock models key exchange

The older key exchange I wanted to understand is [elliptic-curve Diffie–Hellman (ECDH)](https://www.rfc-editor.org/rfc/rfc6090.html#section-4). Say [Alice and Bob](https://en.wikipedia.org/wiki/Alice_and_Bob) want to encrypt a Wi-Fi password, and Eve can hear every message they exchange. With ECDH, Alice and Bob each pick a private number and send the other person a public point on a curve. How does that leave them with a secret they both know?

I picture a clock because the curve has a move you can repeat, like advancing a hand one tick. Keep making that move and eventually you come back to where you started. Think of noon as the starting point. How many ticks you choose to move stands for your private number. Where the hand lands stands for the public point you send.

Try it on a kitchen clock. Alice picks 2, moves two ticks from noon, and tells Bob the hand landed on 2. Bob picks 3, moves three ticks from noon, and tells Alice the hand landed on 3. Now each starts again at noon, using the other person’s jump size and their own private count:

- **Alice counts by threes, twice:** noon → 3 → 6.
- **Bob counts by twos, three times:** noon → 2 → 4 → 6.

<figure class="curve-clock">
  <img src="/images/blog/post-quantum-kitchen-clock.svg" width="580" height="250" alt="Two clock faces show Alice going from noon to 3 to 6, and Bob going from noon to 2 to 4 to 6." />
  <figcaption>Two jumps of three ticks and three jumps of two ticks both land at 6.</figcaption>
</figure>

The 6 is the shared result. Alice and Bob get there independently because two jumps of three cover the same distance as three jumps of two. Eve can follow along on this clock, too. When Bob says his hand landed on 3, the dial tells her he moved three ticks.

Now do the same exchange on the curve. Call the point one tick from noon `G`. With the same choices, Alice’s public point is `2G` and Bob’s is `3G`. I’m writing `3G` because we know how Bob got there. What he actually sends is the point, which can be written as a pair of coordinates `(x, y)`. Neither coordinate is a tick count.

<figure class="curve-clock">
  <img src="/images/blog/post-quantum-curve-clock.svg" width="580" height="276" alt="A simple clock face marks noon and Alice and Bob's public points. A tiny slice of the rim is shown enlarged." />
  <figcaption>Eve can see where Alice and Bob landed. The public labels don’t tell her how far they jumped. Not to scale.</figcaption>
</figure>

Here’s the part that made ECDH click for me. **Alice can double Bob’s point without knowing his number.** The curve has a rule for adding points using their coordinates. Alice adds Bob’s point to itself and gets `3G + 3G = 6G`. Bob adds three copies of Alice’s point and gets `2G + 2G + 2G = 6G`. That point plays the role of 6 on the kitchen clock. They use its x-coordinate as a shared secret from which to derive an encryption key.

In a real exchange, Alice and Bob pick large random private numbers. The arithmetic still works in either order. Eve sees both public points and knows the addition rule. What she’s missing is how many copies of either point to add. Recovering a private count from its public point and the known one-tick point `G` is called the *elliptic-curve discrete logarithm problem*.

How many ticks are we talking about?

```text
115,792,089,237,316,195,423,570,985,008,687,907,853,269,984,665,640,564,039,457,584,007,913,129,639,936
```

That’s exactly 2²⁵⁶. P-256’s clock has slightly fewer points; I’m using the round number to show the scale.

A trillion ticks per second sounds fast. Start your counter at the Big Bang, keep it running for [13.8 billion years](https://science.nasa.gov/exoplanets/what-is-the-universe/), and you still haven’t made anything close to one lap.

<figure class="curve-clock">
  <img src="/images/blog/post-quantum-counting-scale.svg" width="580" height="170" alt="A logarithmic ruler puts counting since the Big Bang at 4.4 times ten to the twenty-ninth ticks, far short of the roughly ten to the seventy-seventh ticks in one lap." />
  <figcaption>This ruler uses powers of ten: each major mark means multiplying the tick count by a 1 with 20 zeros.</figcaption>
</figure>

The comparison that helps me more is to stop counting seconds and start handing out ticks. Imagine giving each tick its own proton, neutron, or electron. You’d need roughly **one out of every few thousand of those particles in the entire observable universe** to use up all the ticks on this one clock. That’s based on a [published estimate of ordinary matter particles](https://doi.org/10.1063/5.0064475), so treat it as a sense of scale, not an exact inventory. And it tells you how big the clock is, not how much work it takes to break the math.

## Why the giant clock isn’t enough

Imagine a lock with an 8-bit code. There are 256 possible codes. Add one bit and there are 512. When someone says “128 bits of security,” they’re estimating how much work the best known attack takes: about 2¹²⁸ operations, not how many bits are printed on the key. [NIST rates P-256 at about 128 bits of classical security](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-186.pdf#page=18). The clock has roughly 2²⁵⁶ ticks, but even without a quantum computer Eve can do better than counting every one.

<figure class="curve-clock">
  <img src="/images/blog/post-quantum-security-work.svg" width="580" height="166" alt="The clock has about two to the 256th ticks. A generic classical shortcut takes roughly two to the 128th operations." />
  <figcaption>The second line is half as long because the exponent is half as large. The work itself is roughly the square root of the tick count, not half.</figcaption>
</figure>

The quantum problem is more fundamental. On a sufficiently powerful quantum computer, [Shor’s algorithm](https://nvlpubs.nist.gov/nistpubs/ir/2025/NIST.IR.8545.pdf#page=23) gives Eve a way to work backward from a public point to its secret step count. She could record the handshake today and try to recover the key later. That’s a reason to switch before such a machine exists. The new advisory doesn’t show that someone has already broken P-256, and none of this says AES-256 was cracked.

## The radio that keeps a little static

[ML-KEM](https://csrc.nist.gov/pubs/fips/203/final) stands for **Module-Lattice-Based Key-Encapsulation Mechanism**. “Key encapsulation” describes the exchange: Bob makes a shared secret and sends Alice a sealed message that lets her recover it. “Module-lattice” names the math behind the seal.

A **lattice** is a repeating grid of points. Start at one dot, then pick two moves: one horizontal and one diagonal. Repeat either move as many times as you like, forwards or backwards. All the places you can land form a lattice:

<figure class="curve-clock">
  <img src="/images/blog/post-quantum-lattice.svg" width="440" height="180" style="max-width: 440px" alt="A slanted grid of dots. From one dot, two arrows show a horizontal move and a diagonal move to neighboring points." />
  <figcaption>Two moves, repeated in either direction, make the grid.</figcaption>
</figure>

This one is easy to draw because it has two dimensions. ML-KEM uses a much higher-dimensional version. The word “module” describes extra structure that helps the algorithm do the math efficiently.

Think of a radio signal with two tones, one low and one high. Bob scrambles the tone before sending it. Alice and Eve hear the same signal, but only Alice has the private key to undo the scramble. There’s still a little static left afterward, but Alice can tell which tone Bob meant.

Here's how I'd map it back to the handshake:

1. **Alice makes a public key.** She can share this key with anyone. Think of it as a worksheet of equations tied to a pattern only Alice knows. Alice adds small errors on purpose. If those were ordinary exact equations, the secret pattern would be much easier to solve for.
2. **Bob uses that public key to make a shared secret and a sealed reply.** He sends the sealed reply, called a ciphertext. He keeps his copy of the shared secret.
3. **Alice uses her private key to open it.** Her private information lets her remove most of the masking. The remaining error is small enough to round to the right answer. Think “I heard 493 Hz, so Bob meant 500 Hz.” The real construction does this with vectors of values and checks the ciphertext; it doesn't literally transmit tones.

Here’s what Eve can actually see on the wire:

```text
Alice  →  public key    →  Bob
Alice  ←  sealed reply  ←  Bob

Eve sees both messages.
Alice and Bob keep the same secret.
```

The math underneath is called *Module Learning with Errors*: the hard part is recovering a hidden pattern from lots of slightly wrong equations. Alice’s private key gives her enough information to decode the reply. Eve doesn’t have that information. ML-KEM’s security depends on how much work the best attacks need to recover it, including attacks using quantum computers. That estimate can change as researchers find new algorithms.

## What Anthropic’s lattice paper changes

What I liked about Friedberg’s explanation in the [All-In discussion of encryption](https://podcasts.happyscribe.com/all-in-with-chamath-jason-sacks-friedberg/jensen-grilled-nvidia-under-fire-encryption-panic-warren-buffett-s-legacy), starting around 57 minutes, was the question underneath it: what happens when a new algorithm reduces the work needed to solve a problem? A bigger clock only helps if the shortcuts stay expensive.

On November 30, Anthropic released [*Galactic quasi-polynomial quantum algorithms for integral and module lattices*](https://github.com/anthropics/formal-math/blob/main/lattices/papers/01-quasi-polynomial-quantum-algorithms.pdf). It describes quantum algorithms for certain structured lattice problems, including versions of the noisy-equation problem behind ML-KEM. In particular mathematical families, the attack’s cost grows more slowly as the problem gets larger than previously known attacks did.

The word *galactic* matters. The [Cryptography Incident Review Group’s assessment](https://cirg.org/statements/1/) says the new attack needs vastly more computation against today’s ML-KEM and ML-DSA parameters than existing attacks, which are already beyond practical reach. The improvement appears when researchers scale particular mathematical parameters; that is different from choosing a higher standardized ML-KEM security level. This is a theoretical advance, with an open question about how far future improvements could take it.

I’d keep the podcast’s broader concern about changing security assumptions, while being careful with the idea of a world without encryption. This paper doesn’t establish that outcome. The [NCSC still recommends migrating to post-quantum cryptography](https://www.ncsc.gov.uk/news/ncsc-statement-on-recent-post-quantum-cryptography-research), with systems designed so algorithms can be replaced as the evidence changes.

## Why keep the clock?

TLS is the protocol that protects HTTPS connections. In TLS 1.3, Alice and Bob can run both exchanges during the handshake, the opening round of messages. [SecP256r1MLKEM768](https://www.rfc-editor.org/rfc/rfc10024.html#section-2) pairs P-256, the same clock we just used, with ML-KEM-768. The standard also defines [X25519MLKEM768](https://www.rfc-editor.org/rfc/rfc10024.html#section-2), which pairs the same ML-KEM variant with X25519, the key exchange built on [Curve25519](https://www.rfc-editor.org/rfc/rfc7748.html#section-4.1). In either case, TLS uses both shared secrets to make the keys that protect its messages. The goal is for the resulting secret to stay protected if either exchange holds up, even if the other doesn't.

Once Alice and Bob have those keys, Alice can encrypt the Wi-Fi password with [AES-GCM](https://csrc.nist.gov/pubs/sp/800/38/d/final), which scrambles the message and lets Bob check that nobody changed it. They use the same key to encrypt and decrypt, which is what “symmetric” means here. The hybrid exchange changes how they get those keys. It doesn't automatically upgrade the signatures used to authenticate who they're talking to. That's a separate part of the handshake.

I wanted to see how much of this I could understand without being a cryptographer. Following Alice and Bob helped me separate two jobs I used to lump together: making a key and using it to encrypt a message. The Wi-Fi password hasn’t changed. What’s changed is the math they rely on to make the key.

That’s why I’d switch. Shor’s algorithm threatens the old key exchange on a powerful enough quantum computer. The published lattice attack requires far more quantum resources to attack today’s ML-KEM parameters, so the case for migrating remains. I’d also want a way to replace the algorithms if better attacks change that assessment.

I don’t need to implement either algorithm to make better decisions about it. If we say our service supports post-quantum key exchange, I want to know what our clients actually negotiate and how often they still fall back. That’s a much better question than whether the new algorithm has a bigger number in its name.
