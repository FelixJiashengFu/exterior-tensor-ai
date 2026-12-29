# 极坐标推前与一阶近似，只需 Python 标准库。角度单位为弧度。
from math import cos, sin, pi, hypot, isclose

r, theta = 1.5, pi / 6
c, s = cos(theta), sin(theta)
p = (r*c, r*s)
J = ((c, -r*s), (s, r*c))
det = J[0][0]*J[1][1] - J[0][1]*J[1][0]
assert isclose(det, r)

def error(h):
    dr, dt = h, h*pi/6
    dx, dy = (a*dr + b*dt for a, b in J)
    assert isclose(hypot(dx, dy), hypot(dr, r*dt))
    x = (r + dr) * cos(theta + dt)
    y = (r + dr) * sin(theta + dt)
    return hypot(x - (p[0] + dx), y - (p[1] + dy))

whole, half = error(1), error(0.5)
assert isclose(whole / half, 4, rel_tol=0.01)
print(f"det J = {det:.1f}, E(1) = {whole:.6f}, E(1/2) = {half:.6f}")
