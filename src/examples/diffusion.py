"""Solve the heat equation on the sphere forwards, then backwards with the score."""
from math import exp, isclose, pi

CELLS, STEP, STOP = 400, 0.001, 0.02
du = 2 / CELLS  # equal-area bands in u = cos(theta), south to north
centre = [-1 + (j + 0.5) * du for j in range(CELLS)]
face = [(1 - (-1 + j * du) ** 2) / (2 * du * du) for j in range(CELLS + 1)]


def solve(low, diag, up, rhs):
    """Thomas algorithm for a tridiagonal system."""
    c, x = [0.0] * CELLS, [0.0] * CELLS
    for j in range(CELLS):
        pivot = diag[j] - (low[j] * c[j - 1] if j else 0)
        c[j] = up[j] / pivot
        x[j] = (rhs[j] - (low[j] * x[j - 1] if j else 0)) / pivot
    for j in reversed(range(CELLS - 1)):
        x[j] -= c[j] * x[j + 1]
    return x


def advance(q, density=None):
    """One implicit step. A density adds its score as drift and reverses time."""
    ratio = [density[j + 1] / density[j] if density else 1.0 for j in range(CELLS - 1)]
    out = [STEP * face[j + 1] * ratio[j] for j in range(CELLS - 1)] + [0.0]
    back = [0.0] + [STEP * face[j + 1] / ratio[j] for j in range(CELLS - 1)]
    low = [0.0] + [-v for v in out[:-1]]
    up = [-v for v in back[1:]] + [0.0]
    return solve(low, [1 + a + b for a, b in zip(out, back)], up, q)


def kernel(u, t):
    """Legendre series of the heat kernel."""
    total, a, b = 1.0, 1.0, u
    for n in range(1, 80):
        total += (2 * n + 1) * exp(-n * (n + 1) * t / 2) * b
        a, b = b, ((2 * n + 1) * u * b - n * a) / (n + 1)
    return total / (4 * pi)


def distance(p, q):
    return pi * du * sum(abs(a - b) for a, b in zip(p, q))


history = [[0.0] * (CELLS - 1) + [1 / (2 * pi * du)]]
for _ in range(round(2 / STEP)):
    history.append(advance(history[-1]))
last, uniform = history[-1], [1 / (4 * pi)] * CELLS
mean = 2 * pi * du * sum(u * p for u, p in zip(centre, last))
assert isclose(2 * pi * du * sum(last), 1, abs_tol=1e-10)
assert isclose(mean, exp(-2), abs_tol=1e-3)
assert max(abs(p - kernel(u, 2)) for u, p in zip(centre, last)) < 3e-4
print(f"t = 2: mean cos = {mean:.3f}, density at the poles = {last[-1]:.3f} and {last[0]:.3f}")

exact, rough, noise = last, uniform, last
for n in reversed(range(round(STOP / STEP), len(history) - 1)):
    exact, rough, noise = advance(exact, history[n]), advance(rough, history[n]), advance(noise)
target = history[round(STOP / STEP)]
assert distance(exact, target) < 0.01 and distance(noise, target) > 0.9
assert distance(rough, exact) < 0.001 < 0.1 < distance(uniform, last)
print(f"uniform start: off by {distance(uniform, last):.3f} at t = 2, by {distance(rough, exact):.4f} at t = 0.02")
print(f"without the score: off by {distance(noise, target):.3f} at t = 0.02")
