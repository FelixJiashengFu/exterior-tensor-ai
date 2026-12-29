import torch

# 沿单位球的三条四分之一大圆弧走一圈。
def move(a, b, v):
    # 最小旋转，对非对跖的单位法向有效
    k = torch.linalg.cross(a, b)
    w = torch.linalg.cross(k, v)
    return v + w + torch.linalg.cross(k, w) / (1 + a @ b)

x, y, z = torch.eye(3, dtype=torch.float64)
v = x.clone()
loop = [y, z, x, y]
for p, q in zip(loop, loop[1:]):
    v = move(p, q, v)
    assert abs(v @ q) < 1e-10
theta = torch.atan2(y @ torch.linalg.cross(x, v), x @ v)
assert torch.allclose(v, -z)
print(torch.rad2deg(theta).item())
