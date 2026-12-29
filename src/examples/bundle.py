import torch

# 单位球的法向量恰好就是位置 x。
x = torch.tensor([0., 0., 1.])
v = torch.tensor([1., 2., 3.])
tangent = v - torch.dot(x, v) * x
assert torch.dot(x, tangent).abs() < 1e-6

# 在切平面的正交基中配对。
alpha = torch.tensor([2., -1.])
reading = torch.dot(alpha, tangent[:2])
assert reading == 0
print(tangent.tolist(), reading.item())
