"""Pendulum integrators. Check areas, energies and periods by independent routes."""
from fractions import Fraction
from math import cos, isclose, pi, sin, sqrt


def euler(q, p, h, force):
    return q + h * p, p + h * force(q)


def symplectic(q, p, h, force):
    p = p + h * force(q)
    return q + h * p, p


def leapfrog(q, p, h, force):
    half = p + h / 2 * force(q)
    q = q + h * half
    return q, half + h / 2 * force(q)


def pendulum(q):
    return -sin(q)


def area_factor(step, q, p, h, d=1e-5):
    """Determinant of one step from central differences."""
    a, b = step(q + d, p, h, pendulum), step(q - d, p, h, pendulum)
    c, e = step(q, p + d, h, pendulum), step(q, p - d, h, pendulum)
    return ((a[0] - b[0]) * (c[1] - e[1]) - (c[0] - e[0]) * (a[1] - b[1])) / (4 * d * d)


for step, target in ((euler, 1.01), (symplectic, 1.0), (leapfrog, 1.0)):
    assert isclose(area_factor(step, 0.0, 0.7, 0.1), target, abs_tol=1e-9)

# On the oscillator H = (p² + q²)/2 the modified energies hold exactly in rational arithmetic.
h, spring = Fraction(1, 10), lambda q: -q
x = y = (Fraction(1), Fraction(0))
for _ in range(60):
    x, y = symplectic(*x, h, spring), leapfrog(*y, h, spring)
    assert x[0] ** 2 + x[1] ** 2 - h * x[0] * x[1] == 1
    assert y[1] ** 2 + (1 - h**2 / 4) * y[0] ** 2 == 1 - h**2 / 4

# Release the pendulum at 60 degrees. Compare the period with a quadrature of the elliptic integral.
start, n = pi / 3, 2000
nodes = ((i + 0.5) * pi / (2 * n) for i in range(n))
period = 2 * pi / n * sum(1 / sqrt(1 - (sin(start / 2) * sin(a)) ** 2) for a in nodes)
worst = {}
for step in (euler, symplectic, leapfrog):
    for h in (0.1, 0.05):
        q, p, zeros = start, 0.0, []
        for i in range(round(60 / h)):
            old = q
            q, p = step(q, p, h, pendulum)
            if (old > 0) != (q > 0):
                zeros.append(h * (i + old / (old - q)))
            error = abs(p * p / 2 - cos(q) + cos(start))
            worst[step, h] = max(worst.get((step, h), 0), error)
        if step is leapfrog:
            assert isclose((zeros[-1] - zeros[0]) / (len(zeros) - 1) * 2, period, rel_tol=h * h / 12)
assert worst[euler, 0.1] > 2  # 1.5 is already enough to cross the separatrix
assert 1.9 < worst[symplectic, 0.1] / worst[symplectic, 0.05] < 2.1
assert 3.9 < worst[leapfrog, 0.1] / worst[leapfrog, 0.05] < 4.1
print(f"period = {period:.6f}")
for (step, h), error in worst.items():
    print(f"{step.__name__}, h = {h}: max energy error = {error:.6f}")
