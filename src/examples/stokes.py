import torch

# 两个正向三角形共用边 2 → 0，在第二个面上符号相反。
p = torch.tensor([[0., 0.], [1., 0.], [1., 1.], [0., 1.]])
edges = torch.tensor([[0, 1], [1, 2], [2, 0], [2, 3], [3, 0]])
B2 = torch.tensor([[1., 0.], [1., 0.], [1., -1.],
                   [0., 1.], [0., 1.]])
a, b = p[edges[:, 0]], p[edges[:, 1]]
# ω = −y dx + x dy 在有向线段上的精确积分
omega = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]
face_flux = B2.T @ omega
boundary = B2 @ torch.ones(2)
assert boundary[2] == 0
assert torch.allclose(face_flux.sum(), boundary @ omega)
print(face_flux.tolist(), (boundary @ omega).item())
