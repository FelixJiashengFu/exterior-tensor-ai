"""Commutator of four rotations, by unit quaternions and a matrix series."""
from math import asin, atan2, cos, degrees, hypot, isclose, log2, pi, radians, sin


def cross(u, v):
    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]


def turn(axis, angle):
    return [cos(angle / 2)] + [sin(angle / 2) * x for x in axis]


def times(p, q):
    """Quaternion product. As rotations, q acts first."""
    c = cross(p[1:], q[1:])
    w = p[0] * q[0] - sum(a * b for a, b in zip(p[1:], q[1:]))
    return [w] + [p[0] * b + q[0] * a + k for a, b, k in zip(p[1:], q[1:], c)]


def leftover(eps, phi):
    a, b = [1.0, 0.0, 0.0], [cos(phi), sin(phi), 0.0]
    q = times(times(turn(a, eps), turn(b, eps)), times(turn(a, -eps), turn(b, -eps)))
    length = hypot(*q[1:])
    angle = 2 * atan2(length, q[0])
    w = [angle * x / length for x in q[1:]]
    bracket = [eps**2 * x for x in cross(a, b)]
    return angle, hypot(*(x - y for x, y in zip(w, bracket)))


def matmul(p, q):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*q)] for row in p]


def expm(m, terms=40):
    total = term = [[float(i == j) for j in range(len(m))] for i in range(len(m))]
    for k in range(1, terms):
        term = [[x / k for x in row] for row in matmul(term, m)]
        total = [[x + y for x, y in zip(r, s)] for r, s in zip(total, term)]
    return total


for deg in (10, 90):
    eps = radians(deg)
    angle, error = leftover(eps, pi / 2)
    assert isclose(angle, 4 * asin(sin(eps / 2) ** 2), rel_tol=1e-9)
    print(f"eps = {deg} deg: leftover {degrees(angle):.4f}, bracket {degrees(eps**2):.4f}, error {error:.6f} rad")

small, half = leftover(0.02, pi / 2), leftover(0.01, pi / 2)
vector_order = log2(small[1] / half[1])
angle_order = log2((0.02**2 - small[0]) / (0.01**2 - half[0]))
assert isclose(vector_order, 3, abs_tol=0.01) and isclose(angle_order, 4, abs_tol=0.01)
print(f"orders: vector {vector_order:.2f}, angle {angle_order:.2f}")

# One full turn about z is the identity in SO(3), but minus the identity for spin 1/2.
rotation = expm([[0, -2 * pi, 0], [2 * pi, 0, 0], [0, 0, 0]], 60)
spin = expm([[-1j * pi, 0], [0, 1j * pi]], 60)
assert abs(rotation[0][0] - 1) < 1e-9 and abs(spin[0][0] + 1) < 1e-9 and abs(spin[1][1] + 1) < 1e-9
print(f"full turn: vector {rotation[0][0]:+.0f}, spin 1/2 {spin[0][0].real:+.0f}")
