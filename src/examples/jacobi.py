"""Normal Jacobi fields. Compare analytic solutions with an independent ODE solver."""
from math import cos, cosh, isclose, pi, sin, sinh, sqrt


def deviation(k, s):
    if k == 0:
        return s, 1.0
    a = sqrt(abs(k))
    if k > 0:
        return sin(a * s) / a, cos(a * s)
    return sinh(a * s) / a, cosh(a * s)


def integrate(k, s, steps=20000):
    j, v = 0.0, 1.0
    h = s / steps
    for _ in range(steps):
        v -= h * k * j / 2
        j += h * v
        v -= h * k * j / 2
    return j


for k in (1, 0, -1):
    j, v = deviation(k, pi)
    assert isclose(integrate(k, pi), j, abs_tol=1e-7)
    assert isclose(v**2 + k * j**2, 1.0, abs_tol=1e-12)
    print(f"K = {k:+d}, j(pi) = {j:.6f}")
