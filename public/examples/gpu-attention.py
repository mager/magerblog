"""Run with Python 3.9+ and no packages: python3 gpu-attention.py

One synthetic attention head, one query. Compare a direct calculation with
four memory stacks and a GPU handling the unfinished page. Only the input
and reply formats model hardware precision. Arithmetic uses Python floats.
This checks the math and message sizes, not latency, power or bandwidth.
"""

from math import exp, fsum, log, sqrt
from random import Random
from struct import Struct

WIDTH = 128
PAGE = 256
STACKS = 4
vector = Struct(f"<{WIDTH}e")  # 16-bit keys, values and query
reply = Struct(f"<{WIDTH + 1}f")  # 32-bit log of total weight and output


def combine(rows):
    """Each row is (score, vector). Softmax weights sum to one."""
    peak = max(score for score, _ in rows)
    weights = [exp(score - peak) for score, _ in rows]
    total = fsum(weights)
    sums = [0.0] * WIDTH
    for weight, (_, values) in zip(weights, rows):
        for i, value in enumerate(values):
            sums[i] += weight * value
    return peak + log(total), [x / total for x in sums]


def attend(query, pages):
    scale = 1 / sqrt(WIDTH)
    rows = []
    for page in pages:
        for key, value in page:
            score = fsum(q * k for q, k in zip(query, vector.unpack(key))) * scale
            rows.append((score, vector.unpack(value)))
    return combine(rows)


def check(query_bytes, pages):
    query = vector.unpack(query_bytes)
    _, direct = attend(query, pages)
    full = [page for page in pages if len(page) == PAGE]
    tail = [page for page in pages if len(page) < PAGE]
    parts = []
    traffic = 0
    for stack in range(STACKS):
        local = full[stack::STACKS]
        if not local:
            continue
        log_total, result = attend(query, local)
        message = reply.pack(log_total, *result)
        traffic += len(query_bytes) + len(message)
        received = reply.unpack(message)
        parts.append((received[0], received[1:]))
    if tail:
        parts.append(attend(query, tail))
    _, merged = combine(parts)
    error = max(abs(a - b) for a, b in zip(direct, merged))
    old_bytes = len(full) * PAGE * 2 * vector.size
    print(f"{sum(map(len, pages)):,} positions, {old_bytes:,} bytes in full pages,"
          f" {traffic:,} query/reply bytes, max absolute error {error:.3g}")
    assert error < 1e-6


def main():
    rng = Random(42)

    def sample():
        return vector.pack(*(rng.uniform(-2, 2) for _ in range(WIDTH)))

    query = sample()
    pages = [[(sample(), sample()) for _ in range(PAGE)] for _ in range(128)]
    tail = [(sample(), sample()) for _ in range(17)]
    check(query, [tail])
    check(query, pages)
    check(query, pages + [tail])


if __name__ == "__main__":
    main()
