"""Chern number of the lower QWZ band: Kubo sum versus phase-scrambled links."""
from cmath import exp, phase
from math import cos, hypot, isclose, pi, sin
from random import Random


def field(m, x, y):
    return sin(x), sin(y), m + cos(x) + cos(y)


def matrix(a, b, c):
    return (c, a - 1j * b), (a + 1j * b, -c)


def states(d):
    """Lower and upper eigenvectors of d·sigma. Their overall phase is arbitrary."""
    r = hypot(*d)
    pairs = [(d[2] + s * r, d[0] + 1j * d[1]) for s in (-1, 1)]
    return [tuple(z / hypot(abs(a), abs(b)) for z in (a, b)) for a, b in pairs]


def element(u, h, v):
    return sum(u[i].conjugate() * h[i][j] * v[j] for i in (0, 1) for j in (0, 1))


def kubo(m, x, y):
    """Berry curvature from velocity matrix elements, without differentiating a state."""
    d = field(m, x, y)
    low, high = states(d)
    vx, vy = matrix(cos(x), 0, -sin(x)), matrix(0, cos(y), -sin(y))
    return -2 * (element(low, vx, high) * element(high, vy, low)).imag / (2 * hypot(*d)) ** 2


def dot(u, v):
    return sum(a.conjugate() * b for a, b in zip(u, v))


def link_chern(m, n, rng):
    grid = {}
    for i in range(n):
        for j in range(n):
            twist = exp(2j * pi * rng.random())
            low = states(field(m, 2 * pi * (i + 0.5) / n, 2 * pi * (j + 0.5) / n))[0]
            grid[i, j] = tuple(twist * z for z in low)
    total = 0.0
    for i, j in grid:
        a, b = grid[i, j], grid[(i + 1) % n, j]
        c, d = grid[(i + 1) % n, (j + 1) % n], grid[i, (j + 1) % n]
        total -= phase(dot(a, b) * dot(b, c) * dot(c, d) * dot(d, a))
    return total / (2 * pi)


n, step = 80, 2 * pi / 80
for m, expected in ((-2.5, 0), (-1.5, 1), (1.5, -1), (2.5, 0)):
    flux = sum(kubo(m, step * (i + 0.5), step * (j + 0.5)) for i in range(n) for j in range(n))
    c = flux * step**2 / (2 * pi)
    linked = link_chern(m, 12, Random(1))
    assert isclose(c, expected, abs_tol=1e-6) and isclose(linked, expected, abs_tol=1e-9)
    print(f"m = {m:+.1f}, Kubo C = {round(c, 6) + 0.0:.6f}, links C = {round(linked, 6) + 0.0:.6f}")

# Three directions span one octant of the sphere, whose solid angle is pi / 2.
corners = [states(d) for d in ((1, 0, 1e-12), (0, 1, 1e-12), (1e-12, 0, 1))]
for band, sign in ((0, 1), (1, -1)):
    a, b, c = (pair[band] for pair in corners)
    berry = -phase(dot(a, b) * dot(b, c) * dot(c, a))
    assert isclose(berry, sign * pi / 4, abs_tol=1e-9)
    print(f"{('lower', 'upper')[band]} level, octant phase = {berry:+.6f}")
