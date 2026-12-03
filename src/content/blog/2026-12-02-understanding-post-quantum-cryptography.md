---
title: "Understanding post-quantum cryptography with a really big clock"
description: "Sue and Bob need a secret key, and Eve can see every message they send. How do they agree on one without giving it away?"
pubDate: 2026-12-02
category: tech
tags: [cryptography, post-quantum, tls]
draft: true
---

I wanted to understand what changes when a connection moves from [256-bit elliptic-curve cryptography](https://csrc.nist.gov/pubs/sp/800/186/final) to the post-quantum key exchange the NSA recommends. I started with the handshake, the part where two computers agree on a secret key before sending encrypted messages.

The short version of the news: the NSA wants national security systems to move faster on post-quantum cryptography. In a [separate joint statement](https://www.whitehouse.gov/briefings-statements/2026/12/joint-statement-on-recent-advances-in-cryptographic-and-cybersecurity-capabilities/), U.S. agencies said AI companies privately disclosed findings affecting some cryptography in use, but said they did not assess the threat as immediate and widespread. The statement doesn't name the affected algorithms or show a practical break. [Filippo Valsorda reads the advisory](https://words.filippo.io/nsa-advisory/) as a signal to take the risk to P-256 and Curve25519 seriously. That's an interpretation, not a public demonstration that either one is broken.

## Imagine a clock

Sue wants to tell Bob, “Meet at the swings.” Eve can record everything they send. Before Sue encrypts the message, she and Bob need to agree on a secret key without sending that key over the wire.

Imagine a clock with this many points on it:

```text
115,792,089,237,316,195,423,570,985,
008,687,907,853,269,984,665,640,564,
039,457,584,007,913,129,639,936
```

That’s exactly 2²⁵⁶. P-256’s clock has slightly fewer points; I’m using the round number to show the scale.

Start counting a trillion ticks per second at the Big Bang. By now, after about [13.8 billion years](https://science.nasa.gov/exoplanets/what-is-the-universe/), you’d have counted about **4.4 × 10²⁹** ticks. To do one lap, you’d have to repeat that entire run about **2.7 × 10⁴⁷ times**. That’s a sense of the size of the clock, not a stopwatch for breaking the crypto.

Now erase the useful labels. Instead of **12:01**, each tick shows a pair of numbers, `(x, y)`. You can recognize the point, but its label doesn't tell you how far it is from noon.

<figure class="curve-clock">
  <img src="/images/blog/post-quantum-curve-clock.svg" width="580" height="276" alt="A simple clock face marks noon and Sue and Bob's public points. A tiny slice of the rim is shown enlarged." />
  <figcaption>Eve can see where Sue and Bob landed. The public labels don’t tell her how far they jumped. Not to scale.</figcaption>
</figure>

That clock represents the points you get by repeatedly adding a fixed starting point `G` on an elliptic curve, with the wraparound behaving like a clock. The circle is the order you visit the points in, not what the curve looks like when you plot it. Curve arithmetic lets you jump to a point without visiting every tick along the way.

- Sue picks a secret number `s` and sends Bob the point `sG`.
- Bob picks a secret number `b` and sends Sue the point `bG`.
- Sue computes `s(bG)`. Bob computes `b(sG)`. They land at the same point because `s × b = b × s`.

Eve sees the two public points. One way to recover the shared point is to work backward from one of those public labels to its secret step count. That's the *elliptic-curve discrete logarithm problem*. The difficulty is in reversing the math, not in keeping the clock face hidden.

One important distinction: **256-bit curve does not mean 256 bits of security.** [NIST puts P-256 at about 128 bits of classical security](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-186.pdf#page=18). There are already much better strategies than walking the whole circle. A new shortcut could make that estimate worse without changing a single tick. And this is about how the two sides establish the key. It isn't a claim that AES-256 has been cracked.

## The radio that keeps a little static

The new method, [ML-KEM](https://csrc.nist.gov/pubs/fips/203/final), uses a different problem. Think of a radio signal with two tones, one low and one high. Bob scrambles the tone before sending it. Sue and Eve hear the same signal, but only Sue has the private key to undo the scramble. There’s still a little static left afterward, but Sue can tell which tone Bob meant.

Here's how I'd map it back to the handshake:

1. **Sue makes a public key.** Think of it as a worksheet of equations tied to a secret pattern. Sue adds small errors on purpose. If those were ordinary exact equations, the secret pattern would be much easier to solve for.
2. **Bob uses that public key to make a shared secret and a sealed reply.** He sends the sealed reply, called a ciphertext. He keeps his copy of the shared secret.
3. **Sue uses her private key to open it.** Her private information lets her remove most of the masking. The remaining error is small enough to round to the right answer. Think “I heard 493 Hz, so Bob meant 500 Hz.” The real construction does this with vectors of values and checks the ciphertext; it doesn't literally transmit tones.

The math underneath is called *Module Learning with Errors*: the hard part is recovering a hidden pattern from lots of slightly wrong equations. The private key gives Sue a way to decode the reply without asking her to solve that hard problem every time.

## Why keep the clock?

TLS 1.3 can run both exchanges in one handshake. [SecP256r1MLKEM768](https://www.rfc-editor.org/rfc/rfc10024.html#section-2) pairs P-256, the same clock we just used, with ML-KEM-768. The standard also defines X25519MLKEM768, which uses a different curve for the first half. In either case, TLS feeds both shared secrets into its key schedule. The goal is for the resulting secret to stay protected if either exchange holds up, even if the other doesn't.

Once Sue and Bob have the traffic keys, a symmetric cipher such as AES-GCM can encrypt “Meet at the swings.” The hybrid exchange changes how they get those keys. It doesn't automatically upgrade the signatures used to authenticate who they're talking to. That's a separate part of the handshake.

If I were looking at this from the other side of a load balancer, my first question would be: **what did our clients actually negotiate?** A checkbox that says “post-quantum supported” doesn't tell you how often older clients fall back. That's a useful number to have before you change anything.
