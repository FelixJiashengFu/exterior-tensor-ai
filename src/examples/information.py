"""Three routes between two Gaussians, checked without the closed distance formulas."""
from math import exp, pi, sqrt
from statistics import NormalDist


def fisher(mu, sigma, h=0.01):
    """Average score * score^T under N(mu, sigma^2)."""
    g = [[0.0, 0.0], [0.0, 0.0]]
    for i in range(-900, 901):
        z = i * h
        score = (z / sigma, (z * z - 1) / sigma)
        mass = h * exp(-z * z / 2) / sqrt(2 * pi)
        for a in range(2):
            for b in range(2):
                g[a][b] += mass * score[a] * score[b]
    return g


def geodesic(state):
    """mu'' = 2 mu' s'/s and s'' = s'^2/s - mu'^2/(2 s) for ds^2 = (dmu^2 + 2 ds^2)/s^2."""
    _, s, u, v = state
    return u, v, 2 * u * v / s, v * v / s - u * u / (2 * s)


def shoot(top, floor, h=1e-4):
    """Leave (0, top) horizontally at unit Fisher speed. Return mu and length when sigma falls to floor."""
    x, length = (0.0, top, top, 0.0), 0.0
    while True:
        k1 = geodesic(x)
        k2 = geodesic([a + h / 2 * b for a, b in zip(x, k1)])
        k3 = geodesic([a + h / 2 * b for a, b in zip(x, k2)])
        k4 = geodesic([a + h * b for a, b in zip(x, k3)])
        new = [a + h / 6 * (p + 2 * q + 2 * r + w) for a, p, q, r, w in zip(x, k1, k2, k3, k4)]
        if new[1] < floor:
            part = (x[1] - floor) / (x[1] - new[1])
            return x[0] + part * (new[0] - x[0]), length + part * h
        x, length = new, length + h


g = fisher(0.3, 0.7)
assert abs(g[0][0] - 1 / 0.49) < 1e-9 and abs(g[1][1] - 2 / 0.49) < 1e-9 and abs(g[0][1]) < 1e-9
mu, half = shoot(top=1.5, floor=0.5)
assert abs(mu - 2) < 1e-6  # By symmetry (0, 1.5) is the midpoint of the geodesic.
print(f"Fisher-Rao: distance {2 * half:.4f}, midpoint sigma 1.5000")

# Optimal transport on a line pairs equal parcels of mass from left to right.
p, q = NormalDist(-2, 0.5), NormalDist(2, 0.5)
n = 20000
pairs = [(p.inv_cdf((i + 0.5) / n), q.inv_cdf((i + 0.5) / n)) for i in range(n)]
w2 = sqrt(sum((x - y) ** 2 for x, y in pairs) / n)
middle = sqrt(sum(((x + y) / 2) ** 2 for x, y in pairs) / n)
assert abs(w2 - 4) < 1e-9 and abs(middle - 0.5) < 1e-4
print(f"Wasserstein: distance {w2:.4f}, midpoint sigma {middle:.4f}")

grid = [i / 1000 for i in range(-8000, 8001)]
mix = [(p.pdf(x) + q.pdf(x)) / 2 for x in grid]
spread = sqrt(sum(x * x * m for x, m in zip(grid, mix)) / 1000)
peaks = sum(a < b >= c for a, b, c in zip(mix, mix[1:], mix[2:]))
assert abs(spread - sqrt(4.25)) < 1e-9 and peaks == 2
print(f"Mixture: {peaks} peaks, midpoint sigma {spread:.4f}")

# JKO steps for F = integral of rho log rho reproduce the heat equation, sigma^2 = sigma0^2 + 2 t.
sigma, tau = 1.0, 1e-4
for _ in range(15000):
    sigma = (sigma + sqrt(sigma * sigma + 4 * tau)) / 2  # Minimises (s - sigma)^2/(2 tau) - log(s).
assert abs(sigma - 2) < 1e-4
print(f"JKO: sigma grows from 1 to {sigma:.4f} at t = 1.5, heat equation {sqrt(1 + 2 * 1.5):.4f}")
