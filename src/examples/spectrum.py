"""Isospectral drums. Exact integer polynomials on lattice graphs, then the pitch by finite differences."""
from math import isclose, pi, sqrt

# Gordon-Webb-Wolpert drums: seven right triangles with legs of length 2.
A = [(-1, -1), (1, -1), (1, -3), (3, -1), (3, 1), (-1, 1), (-1, 3), (-3, 1)]
B = [(-3, 1), (1, -3), (1, -1), (3, -1), (1, 1), (-1, 1), (-1, 3), (-3, 3)]


def inside(poly, x, y):
    """Strictly inside, for corners given in the same integer units."""
    odd = False
    for (a, b), (c, d) in zip(poly, poly[1:] + poly[:1]):
        cross = (c - a) * (y - b) - (d - b) * (x - a)
        if cross == 0 and min(a, c) <= x <= max(a, c) and min(b, d) <= y <= max(b, d):
            return False
        if (b > y) != (d > y):
            odd ^= (cross > 0) == (d > b)
    return odd


def graph(poly, n):
    """Neighbour lists of the lattice points inside the drum, n steps per leg."""
    big = [(n * x, n * y) for x, y in poly]  # Lattice points have coordinates 2i + n.
    pts = [(x, y) for y in range(-3 * n, 3 * n, 2) for x in range(-3 * n, 3 * n, 2) if inside(big, x, y)]
    at = {p: i for i, p in enumerate(pts)}
    steps = ((2, 0), (-2, 0), (0, 2), (0, -2))
    return [[at[x + a, y + b] for a, b in steps if (x + a, y + b) in at] for x, y in pts]


def polynomial(near):
    """Coefficients of det(x - adjacency) by the Faddeev-LeVerrier recursion, in exact integers."""
    size, out = len(near), [1]
    M = [[int(i == j) for j in range(size)] for i in range(size)]
    for k in range(1, size + 1):
        M = [[sum(col) for col in zip(*(M[j] for j in row))] if row else [0] * size for row in near]
        out.append(-sum(M[i][i] for i in range(size)) // k)
        for i in range(size):
            M[i][i] += out[-1]
    return out


def lowest(near, h, rounds=32):
    """Smallest eigenvalue of (4 - adjacency) / h^2 by inverse iteration with conjugate gradients."""
    dot = lambda u, v: sum(a * b for a, b in zip(u, v))
    apply = lambda v: [4 * v[i] - sum(v[j] for j in row) for i, row in enumerate(near)]
    b, value = [1.0] * len(near), 0.0
    for _ in range(rounds):
        x, r, p = [0.0] * len(b), b[:], b[:]
        s = dot(r, r)
        while s > 1e-22:
            q = apply(p)
            a = s / dot(p, q)
            x, r = [u + a * v for u, v in zip(x, p)], [u - a * v for u, v in zip(r, q)]
            s, old = dot(r, r), s
            p = [u + s / old * v for u, v in zip(r, p)]
        value, norm = dot(b, b) / dot(b, x), sqrt(dot(x, x))
        b = [v / norm for v in x]
    return value / h**2


for n in (3, 4, 5):
    a, b = graph(A, n), graph(B, n)
    assert len(a) == len(b) and polynomial(a) == polynomial(b)
    hubs = [sum(len(row) == 4 for row in g) for g in (a, b)]
    assert n > 3 or hubs[0] != hubs[1]  # Different degrees, so the graphs are not isomorphic.
    print(f"n = {n}: {len(a)} points each, equal polynomials, degree-4 points {hubs[0]} and {hubs[1]}")
low = [lowest(graph(drum, 16), 2 / 16) for drum in (A, B)]
assert isclose(low[0], low[1], rel_tol=1e-9) and isclose(low[0], 2.53794, rel_tol=0.004)
print(f"lowest eigenvalue: {low[0]:.6f} and {low[1]:.6f}, square {2 * pi**2 / 14:.6f}")
