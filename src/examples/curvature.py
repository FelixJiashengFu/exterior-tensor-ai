from math import cos, sin, radians, isclose

# 在 z = (x² - y²) / 2 的原点，法向取 +z。
k1, k2 = 1, -1
K, H = k1 * k2, (k1 + k2) / 2
assert (K, H) == (-1, 0)
print("K =", K, "H =", H)


def height(s, theta):
    x, y = s * cos(theta), s * sin(theta)
    return (k1 * x**2 + k2 * y**2) / 2


# 原点处截线的速度为单位向量，用高度的二阶差分核对欧拉公式。
for angle, expected in [(0, 1), (30, 0.5), (45, 0), (90, -1), (135, 0)]:
    t = radians(angle)
    k = k1 * cos(t)**2 + k2 * sin(t)**2
    h = 1e-4
    numeric = (height(h, t) + height(-h, t) - 2 * height(0, t)) / h**2
    assert isclose(numeric, k, abs_tol=1e-12)
    assert isclose(k, expected, abs_tol=1e-12)
    print(angle, round(k, 6) or 0.0)
