---
title: "Understanding post-quantum cryptography with a really big clock"
description: "The NSA wants a faster switch to post-quantum cryptography. What puts elliptic curves at risk, and why does the new handshake use different math?"
pubDate: 2026-12-02
category: tech
tags: [cryptography, post-quantum, tls]
draft: false
---

I saw the [NSA’s warning about post-quantum cryptography](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) on Hacker News and wanted to know two things: What makes [256-bit elliptic-curve cryptography](https://csrc.nist.gov/pubs/sp/800/186/final) vulnerable, and why would [post-quantum key exchange](https://www.rfc-editor.org/rfc/rfc10024.html) hold up better? I started with what key exchange does: it lets two computers make the same secret key without sending the key itself.

## Imagine a clock

[Alice and Bob](https://en.wikipedia.org/wiki/Alice_and_Bob) are the two people in a classic cryptography example. Eve is the eavesdropper. Here, Alice wants to send Bob the Wi-Fi password. Think of putting it in a locked box. If she sends the box and its key together, Eve can open it too. Encryption is the box; the clock is how Alice and Bob make the same key without sending it.

Start with an ordinary clock. Alice starts at noon, moves two ticks, and tells Bob where she landed: 2. Bob starts at noon, moves three ticks, and tells Alice where he landed: 3.

Now they both go back to noon. Each uses the other person’s number as the size of a jump.

- **Alice counts by threes, twice:** noon → 3 → 6.
- **Bob counts by twos, three times:** noon → 2 → 4 → 6.

They land on the same tick even though they took different routes. On a kitchen clock, Eve can read both numbers and do the same thing. The real curve works like a clock whose labels tell Eve where each person landed, but not how many ticks they moved to get there.

Now imagine a clock with this many points on it:

```text
115,792,089,237,316,195,423,570,985,
008,687,907,853,269,984,665,640,564,
039,457,584,007,913,129,639,936
```

That’s exactly 2²⁵⁶. P-256’s clock has slightly fewer points; I’m using the round number to show the scale.

A trillion ticks per second sounds fast. Start your counter at the Big Bang, keep it running for [13.8 billion years](https://science.nasa.gov/exoplanets/what-is-the-universe/), and you still haven’t made anything close to one lap.

The comparison that helps me more is to stop counting seconds and start handing out ticks. Imagine giving each tick its own proton, neutron, or electron. You’d need roughly **one out of every few thousand of those particles in the entire observable universe** to use up all the ticks on this one clock. That’s based on a [published estimate of ordinary matter particles](https://doi.org/10.1063/5.0064475), so treat it as a sense of scale, not an exact inventory. And it tells you how big the clock is, not how much work it takes to break the math.

Now erase the useful labels. Instead of **12:01**, each tick shows a pair of numbers, `(x, y)`. You can recognize the point, but its label doesn't tell you how far it is from noon.

<figure class="curve-clock">
  <img src="/images/blog/post-quantum-curve-clock.svg" width="580" height="276" alt="A simple clock face marks noon and Alice and Bob's public points. A tiny slice of the rim is shown enlarged." />
  <figcaption>Eve can see where Alice and Bob landed. The public labels don’t tell her how far they jumped. Not to scale.</figcaption>
</figure>

That clock represents the points you get by repeatedly adding a fixed starting point `G` on an elliptic curve, with the wraparound behaving like a clock. The circle is the order you visit the points in, not what the curve looks like when you plot it. Curve arithmetic lets you jump to a point without visiting every tick along the way.

- Alice picks a secret number `a` and sends Bob the point `aG`.
- Bob picks a secret number `b` and sends Alice the point `bG`.
- Alice computes `a(bG)`. Bob computes `b(aG)`. They land at the same point because `a × b = b × a`.

Eve sees the two public points. One way to recover the shared point is to work backward from one of those public labels to its secret step count. That's the *elliptic-curve discrete logarithm problem*. The difficulty is in reversing the math, not in keeping the clock face hidden.

## Why the giant clock isn’t enough

Imagine a lock with an 8-bit code. There are 256 possible codes. Add one bit and there are 512. When someone says “128 bits of security,” they’re estimating how much work the best known attack takes: about 2¹²⁸ operations, not how many bits are printed on the key. [NIST rates P-256 at about 128 bits of classical security](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-186.pdf#page=18). The clock has roughly 2²⁵⁶ ticks, but even without a quantum computer Eve can do better than counting every one.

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

The math underneath is called *Module Learning with Errors*: the hard part is recovering a hidden pattern from lots of slightly wrong equations. Alice’s private key gives her enough information to decode the reply. Eve doesn’t have that information, and there’s no known quantum shortcut for this problem comparable to Shor’s shortcut for elliptic curves. That’s what makes ML-KEM a better bet against quantum computers.

## Why keep the clock?

TLS is the protocol that protects HTTPS connections. In TLS 1.3, Alice and Bob can run both exchanges during the handshake, the opening round of messages. [SecP256r1MLKEM768](https://www.rfc-editor.org/rfc/rfc10024.html#section-2) pairs P-256, the same clock we just used, with ML-KEM-768. The standard also defines [X25519MLKEM768](https://www.rfc-editor.org/rfc/rfc10024.html#section-2), which pairs the same ML-KEM variant with X25519, the key exchange built on [Curve25519](https://www.rfc-editor.org/rfc/rfc7748.html#section-4.1). In either case, TLS uses both shared secrets to make the keys that protect its messages. The goal is for the resulting secret to stay protected if either exchange holds up, even if the other doesn't.

Once Alice and Bob have those keys, Alice can encrypt the Wi-Fi password with [AES-GCM](https://csrc.nist.gov/pubs/sp/800/38/d/final), which scrambles the message and lets Bob check that nobody changed it. They use the same key to encrypt and decrypt, which is what “symmetric” means here. The hybrid exchange changes how they get those keys. It doesn't automatically upgrade the signatures used to authenticate who they're talking to. That's a separate part of the handshake.

If I were looking at this from the other side of a load balancer, my first question would be: **what did our clients actually negotiate?** A checkbox that says “post-quantum supported” doesn't tell you how often older clients fall back. That's a useful number to have before you change anything.
