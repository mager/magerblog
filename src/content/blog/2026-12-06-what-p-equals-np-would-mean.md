---
title: "What would P = NP actually mean?"
description: "Finding an answer can be much harder than checking it. What if that gap disappeared? P versus NP, encryption, blockchains, and our responsibility to keep systems trustworthy."
pubDate: 2026-12-06
category: tech
tags: [computer-science, cryptography, ai, blockchain]
draft: true
---

David Friedberg's framing in the [All-In discussion of encryption and P versus NP](https://podcasts.happyscribe.com/all-in-with-chamath-jason-sacks-friedberg/jensen-grilled-nvidia-under-fire-encryption-panic-warren-buffett-s-legacy) stayed with me. The conversation moves from advances in mathematics to a much larger question: what happens to privacy, ownership, and trust if the computations protecting them become cheap?

That connection is what I appreciated. I can follow a story about a faster algorithm and miss how much of ordinary life depends on the old algorithm being slow. A bank transfer. A private conversation. The software update my laptop agrees to install. Each relies on someone being able to do something that an impostor cannot feasibly do.

I wanted to understand the letters before accepting the forecast. What are P and NP? Would an answer really break encryption? And what would we owe each other if it did?

## Finding an answer versus checking one

Imagine making a weekly shift schedule. Everyone has availability, each shift needs particular skills, and nobody can be in two places at once. Finding a schedule that satisfies every rule can take a lot of trial and error. Once someone hands you a completed schedule, checking those rules is relatively straightforward.

That gap between finding and checking is the intuition behind [P versus NP](https://www.claymath.org/millennium/p-vs-np/).

**P stands for polynomial time.** It describes yes-or-no problems an ordinary computer can solve with a number of steps bounded by a fixed power of the input size. For example, asking whether a road network contains any route from one town to another is in P.

**NP stands for nondeterministic polynomial time.** The useful translation is: when the answer is yes, there is a reasonably sized piece of evidence that a computer can check in polynomial time. For the scheduling question, that evidence would be a valid schedule.

NP does **not** mean “non-polynomial.” It also doesn't mean “definitely hard.” Every problem in P is already in NP. The question is whether NP contains anything outside P. These are the [formal definitions in Stephen Cook's problem description](https://www.claymath.org/wp-content/uploads/2022/06/pvsnp.pdf).

Put plainly: **if we can efficiently check a proposed answer, can we always efficiently find an answer too?**

“Efficiently” needs an asterisk. Polynomial time describes how the work grows, not whether a program finishes before lunch. A method needing roughly *n*² steps takes four times as much work when the input doubles. One needing 2ⁿ steps doubles its work whenever the input grows by one. But *n*¹⁰⁰ is polynomial too, and could still be hopelessly expensive.

## Why the answer is so hard to prove

Testing a million schedules doesn't settle a statement about every possible input size. Neither does an AI system solving examples that defeated previous software.

One way to prove P = NP would be to give a polynomial-time algorithm for an **NP-complete** problem, together with a proof that it always works within that bound. These problems have a special property: every problem in NP can be translated into them with polynomial overhead. Boolean satisfiability, which asks whether a set of logical constraints can all be satisfied, is one example. Cook's [description of NP-completeness](https://www.claymath.org/wp-content/uploads/2022/06/pvsnp.pdf) explains why one such breakthrough would reach so widely.

Proving P ≠ NP requires showing that some problem in NP has no polynomial-time algorithm at all. That includes algorithms nobody has thought of yet. Showing that today's approaches fail is a much weaker claim. [Scott Aaronson's survey](https://www.scottaaronson.com/papers/pnp.pdf) describes both the evidence for P ≠ NP and the barriers that have frustrated attempts to prove it.

There's a useful distinction here between checking a proposed schedule and checking a proposed theorem about all schedules. The first is the simple verification task in our example. The second requires examining an argument about an unlimited family of cases. “Easy to verify” doesn't mean any purported P-versus-NP proof will be easy for a reader to assess.

Friedberg makes another point around 57 minutes that helps explain the excitement: mathematical work can have a feedback loop entirely inside a computer. An AI can propose an argument and, when it's expressed in a formal system, a separate checker can assess it without waiting for a physical experiment. That gives us a way to test more than whether the answer sounds convincing.

Tools such as [Lean](https://lean-lang.org/doc/reference/latest/Introduction/) make that separation concrete: the system finding a proof can be complicated, while a much smaller trusted core checks it. People still need to [inspect the exact statement and assumptions](https://lean-lang.org/doc/reference/latest/ValidatingProofs/). A checked proof of a restricted case isn't a proof of the broader claim in a headline. Understanding why the result works can take longer than checking its formal steps.

The definitions are precise, but the public conversation often combines three different claims: a theorem has been proved, a useful algorithm has been discovered, and a deployed security system can be broken. Each needs its own evidence.

## People are betting on when we'll know

There is a [Kalshi market on when P versus NP will be resolved](https://kalshi.com/markets/kxpnp/p-vs-np-resolution/kxpnp-32). Seeing this question on a trading chart is strange enough that I saved it:

<figure>
  <a href="https://kalshi.com/markets/kxpnp/p-vs-np-resolution/kxpnp-32">
    <img src="https://sdld3v8bpzf3snqo.public.blob.vercel-storage.com/blog/2026-12-06-what-p-equals-np-would-mean/kalshi-p-vs-np.jpg" width="1600" height="725" loading="lazy" alt="Kalshi chart captured December 6, 2026, showing P-versus-NP resolution probabilities of 41 percent before 2029, 62.1 percent before 2030, and 65 percent before 2035." />
  </a>
  <figcaption>Kalshi snapshot from December 6, 2026, around 9 a.m. Chicago time. These are the displayed values in my screenshot, not live odds or a scientific consensus. Click the chart for the market.</figcaption>
</figure>

The word **resolved** matters. Proving P ≠ NP would resolve the question too. This is not a chart of the probability that encryption breaks by 2030.

As of December 6, 2026, [Clay still lists the problem as unsolved](https://www.claymath.org/millennium/p-vs-np/). There is no reliable date to put on an answer. A market gives people a way to price their expectations under its settlement rules; it cannot supply a proof.

The [Aaronson post referenced in the episode](https://scottaaronson.blog/?p=10379) makes an especially useful distinction. Amid his excitement about AI-assisted mathematical advances, the result he says feels closer is **P ≠ NP**. That's the opposite direction from the equality people associate with universal codebreaking. I can take the acceleration seriously without turning it into a prediction that P must equal NP.

## What would change if P equaled NP?

If the result led to algorithms that were practical for the problems we care about, the benefits could be enormous. Think about finding a factory schedule that meets every constraint, routing deliveries within a budget, or finding inputs that expose a software bug. Much of engineering involves searching through possibilities and checking whether a candidate works.

I find that possibility exciting for a very concrete reason: a small team could spend less time settling for the first workable arrangement and more time exploring better ones. It wouldn't eliminate the need to decide what “better” means. A beautifully optimized schedule can still be miserable for the people working it.

Nor would P = NP make every question answerable. It concerns a specific class of computational problems. Some problems, such as deciding whether an arbitrary program will eventually stop, are provably undecidable in general. Equality wouldn't change that. A model can also optimize the wrong objective, omit an important constraint, or start with bad measurements. Faster search doesn't repair any of those mistakes.

So should we assume P = NP and plan for every hard problem to fall? I wouldn't. The pace of discovery makes that tempting, and I find the possible consequences hard to fathom. But progress isn't evidence that every computational limit disappears. I'd prepare for particular security assumptions to fail without treating unlimited computation as inevitable.

The security consequence follows from the same gap. Modern computational cryptography depends on tasks that are easy in one direction and hard to reverse without a secret. P = NP would rule out the standard theoretical notion of a one-way function. But an actual compromise still needs an attack that is practical at real key sizes, including the cost of translating the cryptographic problem into something the solver handles. Conversely, P ≠ NP alone wouldn't prove a particular cipher secure. [Aaronson's survey covers that connection](https://www.scottaaronson.com/papers/pnp.pdf).

That's why I wouldn't read a headline announcing a proof as an instruction to assume every encrypted message is immediately readable.

## Encryption can be threatened without settling P versus NP

I recently wrote about [post-quantum cryptography using a very large clock and a noisy radio](/blog/2026-12-02-understanding-post-quantum-cryptography/). That post follows how two computers establish a secret and why changing the underlying math matters.

The quantum threat is a separate route. Shor's algorithm, running on a sufficiently capable quantum computer, can attack factoring and discrete logarithms, which underpin widely used public-key systems. That doesn't require a proof of P = NP. Post-quantum algorithms are designed to resist quantum attacks as well as classical ones; the name isn't a promise against every future discovery. [NIST's overview explains the migration](https://www.nist.gov/cybersecurity-and-privacy/what-post-quantum-cryptography).

The recent lattice research illustrates why details matter. The [Cryptography Incident Review Group's November 30 assessment](https://cirg.org/statements/1/) says Anthropic's new quantum attack improves how the cost scales in certain mathematical families, while requiring vastly more computation against current ML-KEM and ML-DSA parameters than existing attacks. It is a theoretical advance, not a practical break of those deployed standards. The [UK's NCSC still recommends the post-quantum transition](https://www.ncsc.gov.uk/news/ncsc-statement-on-recent-post-quantum-cryptography-research).

A broad practical failure would nevertheless be serious. Encryption protects confidentiality. Digital signatures help establish who authorized a payment or supplied a software update. Losing those protections could mean both private records becoming readable and forged instructions appearing authentic. Which failures occur would depend on which mathematical assumptions and implementations actually fail.

There is also an uncomfortable mismatch in timing. An organization can upgrade a service tomorrow, but it cannot recall encrypted traffic someone copied yesterday. [NIST calls this “harvest now, decrypt later”](https://www.nist.gov/cybersecurity-and-privacy/what-post-quantum-cryptography). A medical record may need to stay private far longer than the software version that protected it.

## What happens to blockchains?

For public chains such as Bitcoin, much of the ledger is already readable. The more consequential question is whether someone can authorize spending that isn't theirs.

The [Bitcoin whitepaper](https://bitcoin.org/bitcoin.pdf) separates digital signatures, which authorize transfers, from the proof-of-work mechanism that establishes transaction history. If an attacker could recover a spending key or forge a valid signature, the network could accept an unauthorized transaction under its existing rules. That wouldn't automatically let the attacker rewrite every historical block; signatures, hashing, and consensus have different jobs.

So yes, Bitcoin could suffer a serious cryptographic break. For example, an attack that recovered a private key from an exposed public key could let someone spend the affected coins. The chain could keep operating while its ownership checks stopped distinguishing an owner from a thief. That's different from a wallet or exchange being compromised, and the lattice research discussed above does not demonstrate this Bitcoin attack.

My concern is the recovery process. Suppose a chain needs a new signature scheme. Wallets, hardware devices, exchanges, node operators, and users would need to support it. Owners would need a way to move assets before the old authorization method became unsafe.

What happens to coins whose owners are offline? What about lost keys? If the old signature can be forged, how does the network distinguish the original owner from an attacker presenting the same kind of evidence?

Those are governance questions as well as engineering questions. Freezing vulnerable funds, allowing late migrations, or changing transaction rules could protect some people while harming others. Decentralization leaves a community with the responsibility to reach an agreement. It doesn't supply the agreement in advance.

Switching schemes is also conditional on having a defensible replacement. Migrating away from one broken algorithm is a different situation from facing broadly practical attacks on the computational assumptions behind many schemes at once.

## If Bitcoin went to zero

I also want to follow the uncomfortable hypothetical: suppose confidence in Bitcoin's ownership rules collapsed, no repair won sufficient support, and its market value approached zero. This is a scenario, not a forecast. A cryptographic discovery wouldn't automatically produce that outcome; its scope, the warning time, and the response would matter.

I'd expect the first losses to fall on holders and businesses directly exposed to Bitcoin. A fund holding the coins would lose asset value. A company that borrowed against its holdings could lose both its cushion and its ability to refinance. Mining businesses could lose their source of revenue. Those are different exposures, even if they all respond to the same falling price.

The next question is who owes whom. Falling collateral can trigger liquidations; a lender may discover that selling the collateral no longer covers the loan. Customers may rush to withdraw from platforms they fear are exposed. The [Financial Stability Board has identified leverage, interconnectedness, and liquidity mismatches](https://www.fsb.org/2022/02/assessment-of-risks-to-financial-stability-from-crypto-assets/) as ways crypto stress can spread. Applying those mechanisms to a collapse this extreme is my extrapolation.

Stablecoins wouldn't all have the same problem. A coin backed by crypto collateral could face an immediate shortfall. A reserve-backed dollar token would depend on the quality and accessibility of its reserves and the functioning of redemptions. If holders rushed to cash out, reserve sales could transmit pressure into short-term funding markets. That is a conditional channel the FSB flags, not a reason to assume every stablecoin would fail alongside Bitcoin.

Stocks could be affected through losses at crypto-related companies, reduced spending by holders, and investors selling other assets to meet obligations. [IMF researchers have found spillovers between crypto and traditional markets, particularly during periods of stress](https://www.imf.org/en/publications/wp/issues/2023/09/30/new-evidence-on-spillovers-between-crypto-assets-and-financial-markets-539476). That evidence doesn't tell us how large an unprecedented Bitcoin collapse would be, or guarantee that bonds, gold, or any other asset would rise. A fall in market capitalization also isn't a matching pile of cash that must flow somewhere else.

The cause would matter as much as the price. A Bitcoin-specific failure might leave room for migration to other networks. A practical attack on cryptography shared across systems would raise doubts about exchanges, custody, and ordinary financial infrastructure too. In that second scenario, the challenge would extend beyond investment losses to whether institutions could safely authenticate transactions while making repairs.

I wouldn't jump from that to “the whole financial system collapses.” A [2024 New York Fed research article](https://www.newyorkfed.org/research/epr/2024/epr_2024_digital-assets_azar) found that crypto's vulnerabilities had contributed limited systemic risk under the connections then in place. That's historical evidence, not a guarantee about today's exposures. The questions I'd want answered during a crisis are concrete: where is the leverage, who holds the losses, and can essential payments keep working?

## Do we have to keep rebuilding everything?

I expect maintenance to become more continuous. I don't think rewriting an entire service whenever a model finds a new attack is a workable security policy. Every rewrite introduces changes that need to be understood and checked.

The engineering direction I find useful is **cryptographic agility**: knowing where the algorithms live and being able to replace them without reconstructing the whole product. The [NCSC's guidance](https://www.ncsc.gov.uk/news/ncsc-statement-on-recent-post-quantum-cryptography-research) explicitly calls for that ability alongside visibility into data, assets, and suppliers.

For a service I build, I'd want to know which library handles key exchange, where signing keys are stored, which clients cannot upgrade, and how to verify that a migration actually happened. I'd also want an update path that still works during an incident. “We can ship a patch” is incomplete if the mechanism used to authenticate the patch is itself compromised.

AI could help find vulnerable dependencies and prepare changes. I'd still want staged rollouts, independent checks, and a person accountable for the result. Generating the replacement code is only one part of maintaining a system other people rely on.

## The responsibility beyond the math

The part of this discussion I keep returning to is who absorbs the cost of a broken assumption.

A person doesn't need anything unusual to hide to deserve privacy. Medical information, family conversations, financial records, and unfinished thoughts are ordinary parts of a life. An employer, stalker, insurer, or government may have very different interests in that information than the person it describes. Making it readable would not distribute power evenly.

For people building software, I think that creates obligations now: collect less sensitive data, keep it for less time, fund maintenance, and explain honestly what a security claim covers. If we advertise post-quantum key exchange, we should be able to say what still relies on older signatures. If a discovery changes our assessment, people deserve a clear account of what changed and what they can do.

For researchers and AI labs, I'd want reproducible evidence and disclosure coordinated with the people responsible for affected systems. For institutions, I'd want recovery plans that include people who cannot replace a device immediately or follow a complicated wallet migration.

I like Friedberg's willingness to follow a technical question into its social consequences. My own conclusion is that we should prepare to revise our assumptions while being exact about the evidence. I don't know when P versus NP will be resolved. I do know that the systems we're building today will hold information and make decisions about people who never agreed to follow complexity theory. Keeping those systems understandable, maintainable, and worthy of their trust is already our work.
