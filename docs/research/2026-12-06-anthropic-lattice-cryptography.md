# Anthropic's lattice cryptography result

Research date: December 6, 2026. Supports a factual update to the post-quantum cryptography article.

## Primary paper

**Anthropic, _Galactic quasi-polynomial quantum algorithms for integral and module lattices_ (November 2026).** [Official PDF](https://github.com/anthropics/formal-math/blob/main/lattices/papers/01-quasi-polynomial-quantum-algorithms.pdf). Reviewed the abstract, overview (pp. 3–13), Part 2 limitations (§9.6, pp. 49–50), and the discussion of ML-KEM/ML-DSA parameter families (§12.5, pp. 77–79). This is a reading of the stated results and limitations, not an independent verification of its 283 pages of proofs.

The paper presents **quantum** algorithms for several lattice problems, including certain search Module-LWE instances over power-of-two cyclotomic rings. Its quasi-polynomial running-time claim has conditions on ring degree, module rank, modulus and noise. It is not an unrestricted efficient solver for every lattice problem. [Abstract and overview, pp. 1, 3–7](https://github.com/anthropics/formal-math/blob/main/lattices/papers/01-quasi-polynomial-quantum-algorithms.pdf).

The authors explicitly describe their algorithms as asymptotically fast but impractical at realistic sizes, including the parameter sets of ML-KEM and ML-DSA. The ML-KEM example involves enormous intermediate lattice dimensions; these dimensions must not be misreported as an estimate of runtime or qubit count. [Overview limitations, p. 13; §9.6; §12.5](https://github.com/anthropics/formal-math/blob/main/lattices/papers/01-quasi-polynomial-quantum-algorithms.pdf).

The asymptotic families used to connect the result to ML-KEM and ML-DSA grow the ring degree and modulus while preserving other features of each parameter set. These are hypothetical extensions, **not the standardized parameter sets**. The paper also does not treat the Module-SIS parameters of ML-DSA. Avoid claiming that all lattice cryptography is broken or that ordinary computers now have a practical ML-KEM attack. [§9.6, pp. 49–50; §12.5, pp. 77–78](https://github.com/anthropics/formal-math/blob/main/lattices/papers/01-quasi-polynomial-quantum-algorithms.pdf).

General-lattice decoding and sampling, general LWE and SIS, and general lattice isomorphism are outside the stated scope. Integral-lattice results do not automatically solve these problems, because scaling a lattice changes the bounds. [Overview limitations, p. 13](https://github.com/anthropics/formal-math/blob/main/lattices/papers/01-quasi-polynomial-quantum-algorithms.pdf).

## Release and formalization

The [official repository](https://github.com/anthropics/formal-math/tree/main/lattices) contains four papers and Lean 4 formalizations. Anthropic attributes discovery to an internal research Claude model and says AI models wrote the formalization. The README documents trust assumptions and differences between the printed papers and formal statements. This is not evidence of a practical attack or a reason to describe the mathematics as independently verified here.

## Independent expert assessment

The Cryptography Incident Review Group's [November 30 initial assessment](https://cirg.org/statements/1/) says the reported attack needs vastly more computation than previous attacks on deployed ML-KEM and ML-DSA. It reports no improved classical attack from this work and no improved quantum attack on mainstream unstructured-lattice systems. Other results in the release strengthen the latter's theoretical foundations.

The crucial distinction is in CIRG footnote 3: the asymptotic improvement grows ring degree `n`; standardized ML-KEM and ML-DSA keep `n = 256` and raise security levels through module rank. Simply saying that larger standardized keys become easy to break would misrepresent the result. CIRG recommends continuing migration, hybrid schemes with different mathematical foundations, and systems that allow algorithms to be replaced. These are the group's recommendations, not a proof that future attacks cannot improve.

## Editorial consequence

Replace unqualified claims that ML-KEM has “no known quantum shortcut” or “no known equivalent” to Shor's algorithm. Explain the new theoretical result and its limits in a short section before the hybrid discussion. A defensible distinction is that this result does not provide a practical attack on today's ML-KEM parameters. Keep the discussion focused on key exchange, distinguish quantum from classical computers, and describe post-quantum security as an assessment that research continues to test.
