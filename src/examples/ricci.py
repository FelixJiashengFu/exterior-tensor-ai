"""Normalized Ricci flow on a symmetric sphere by finite volumes in latitude."""
from math import cos, exp, isclose, log, pi, sin

N = 81  # odd, so that one cell is centred on the equator
faces = [pi * i / N for i in range(N + 1)]
theta = [pi * (i + 0.5) / N for i in range(N)]
cell = [cos(a) - cos(b) for a, b in zip(faces, faces[1:])]  # round area / 2 pi


def excess(F):
    """K dA / 2 pi in every cell. Fluxes through shared parallels cancel."""
    u = [log(f) / 2 for f in F]
    flux = [sin(faces[i]) * (u[i] - u[i - 1]) * N / pi for i in range(1, N)]
    flux = [0.0, *flux, 0.0]
    return [c - (b - a) for c, a, b in zip(cell, flux, flux[1:])]


def rate(F):
    """F = exp(2u) is the area magnification. g_t = (r - 2K) g with r = 2 * (area average of K)."""
    mean = 2 / sum(f * c for f, c in zip(F, cell))
    return [2 * (mean * f - k / c) for f, k, c in zip(F, excess(F), cell)]


def flow(F, time):
    while time > 1e-12:
        h = min(time, 0.4 * min(F) * (pi / N) ** 2)
        k = rate(F)
        m = rate([f + h * v for f, v in zip(F, k)])
        F = [f + h * (a + b) / 2 for f, a, b in zip(F, k, m)]
        time -= h
    return F


def report(F):
    K = [k / (c * f) for k, c, f in zip(excess(F), cell, F)]
    assert isclose(sum(f * c for f, c in zip(F, cell)), 2, rel_tol=1e-10)
    assert isclose(sum(excess(F)), 2, rel_tol=1e-10)
    return K[N // 2], max(K) - min(K)


# Dumbbell u = 0.6 P2(cos theta), rescaled to area 4 pi.
F = [exp(0.6 * (3 * cos(t) ** 2 - 1)) for t in theta]
area = sum(f * c for f, c in zip(F, cell))
F = [2 * f / area for f in F]
history, now = [], 0.0
for t in (0.0, 0.4, 1.4, 1.6):
    F = flow(F, t - now)
    now = t
    waist, spread = report(F)
    history.append((t, spread))
    print(f"t = {t:.1f}, K at the equator = {waist:.2f}, max K - min K = {spread:.3f}")
(t0, s0), (t1, s1) = history[-2:]
decay = log(s0 / s1) / (t1 - t0)
assert abs(decay - 4) < 0.05  # l(l + 1) - 2 with l = 2
print(f"decay rate = {decay:.2f}, area and total curvature stay at 4 pi")
