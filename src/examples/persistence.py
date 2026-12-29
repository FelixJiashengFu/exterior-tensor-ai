"""Betti numbers from boundary ranks over a prime field, and the H1 bar of a regular polygon."""
from itertools import combinations
from math import ceil, cos, dist, isclose, pi, sin, sqrt


def boundary(simplex):
    # Drop one vertex at a time with alternating signs.
    return {simplex[:i] + simplex[i + 1 :]: (-1) ** i for i in range(len(simplex))}


def rank(chains, p):
    pivots = {}
    for chain in chains:
        row = {s: c % p for s, c in chain.items() if c % p}
        while row and max(row) in pivots:
            top = max(row)
            factor = row[top]
            for s, c in pivots[top].items():
                value = (row.get(s, 0) - factor * c) % p
                row.pop(s, None)
                if value:
                    row[s] = value
        if row:
            top = max(row)
            inverse = pow(row[top], -1, p)
            pivots[top] = {s: c * inverse % p for s, c in row.items()}
    return len(pivots)


def betti(cells, p=2):
    r = [0] + [rank(map(boundary, level), p) for level in cells[1:]] + [0]
    return tuple(len(level) - r[k] - r[k + 1] for k, level in enumerate(cells))


def rips(points, eps):
    # Vertices, edges and triangles whose pairwise distances are at most eps.
    ids = range(len(points))
    near = {(a, b) for a, b in combinations(ids, 2) if dist(points[a], points[b]) <= eps + 1e-9}
    faces = [t for t in combinations(ids, 3) if near.issuperset(combinations(t, 2))]
    return [[(i,) for i in ids], sorted(near), faces]


for n in (6, 24):
    points = [(cos(2 * pi * i / n), sin(2 * pi * i / n)) for i in range(n)]
    chords = [2 * sin(pi * k / n) for k in range(1, n // 2 + 1)]
    open_at = [eps for eps in chords if betti(rips(points, eps))[1] == 1]
    birth, death = open_at[0], chords[len(open_at)]
    assert isclose(birth, 2 * sin(pi / n)) and isclose(death, 2 * sin(pi * ceil(n / 3) / n))
    print(f"n = {n}: H1 bar [{birth:.6f}, {death:.6f})")

# At sqrt(3) the hexagon spans an octahedral surface, a hollow sphere.
cells = rips([(cos(pi * i / 3), sin(pi * i / 3)) for i in range(6)], sqrt(3))
assert [len(level) for level in cells] == [6, 12, 8] and betti(cells) == (1, 0, 1)

# The six-vertex projective plane shows how the coefficient field matters.
plane = "012 023 034 045 051 124 235 341 452 513".split()
faces = [tuple(sorted(map(int, f))) for f in plane]
edges = sorted({e for f in faces for e in combinations(f, 2)})
cells = [[(i,) for i in range(6)], edges, faces]
print("Projective plane mod 2 and mod 3:", betti(cells, 2), betti(cells, 3))
assert betti(cells, 2) == (1, 1, 1) and betti(cells, 3) == (1, 0, 0)
