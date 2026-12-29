import torch

# 均值参数的高斯模型，G 是已知精度矩阵。
G = torch.tensor([[3., 1.], [1., 2.]])
theta = torch.tensor([1., -2.], requires_grad=True)
loss = .5 * theta @ G @ theta
covector = torch.autograd.grad(loss, theta)[0]
# 直接求解 Gv = dL，避免显式求逆。
velocity = torch.linalg.solve(G, covector)
assert torch.allclose(velocity, theta)
print(covector.tolist(), velocity.tolist())
