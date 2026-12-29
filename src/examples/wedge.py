import torch

# 两行分别为余切分量，两列分别为切向量。
forms = torch.tensor([[1., 0.], [0., 1.]])
vectors = torch.tensor([[2., -1.], [1., 2.]])
value = torch.linalg.det(forms @ vectors)
flipped = torch.linalg.det(forms @ vectors.flip(1))
assert torch.allclose(flipped, -value)
assert torch.allclose(value, torch.tensor(5.))
print(value.item(), flipped.item())
