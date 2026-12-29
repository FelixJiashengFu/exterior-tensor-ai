import torch
from e3nn import o3

# e3nn 的一阶奇宇称表示与三维极向量相同。
R = torch.tensor([[0., -1., 0.],
                  [1.,  0., 0.],
                  [0.,  0., 1.]])
D = o3.Irrep("1o").D_from_matrix(R)
x = torch.tensor([1., 2., 3.])
assert torch.allclose(D @ x, R @ x, atol=1e-5)

# 对称无迹二阶矩在旋转下作共轭变换。
def Q(v):
    return torch.outer(v, v) - v.square().sum() * torch.eye(3) / 3

assert torch.allclose(Q(R @ x), R @ Q(x) @ R.T, atol=1e-5)
print((R @ x).tolist())
