import torch

# 单个填充三角形：边 0→1、1→2、2→0。
B1 = torch.tensor([[-1., 0., 1.],
                   [1., -1., 0.],
                   [0., 1., -1.]])
B2 = torch.ones(3, 1)
assert torch.count_nonzero(B1 @ B2) == 0
omega = torch.tensor([1., 2., 3.])
grad = B1.T @ (torch.linalg.pinv(B1.T) @ omega)
curl = B2 @ (torch.linalg.pinv(B2) @ omega)
harmonic = omega - grad - curl
assert harmonic.norm() < 1e-5
L1 = B1.T @ B1 + B2 @ B2.T
print((L1 @ omega).tolist())
