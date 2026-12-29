import torch

a = torch.tensor([1., 0., 0.], dtype=torch.float64)
b = torch.tensor([-.5, 3**.5 / 2, 0.], dtype=torch.float64)
theta = torch.acos((a @ b).clamp(-1, 1))
assert abs(theta.sin()) > 1e-8  # 排除重合点和对跖点
t = torch.linspace(0., 1., 101, dtype=a.dtype)[:, None]
arc = (((1-t) * theta).sin() * a + (t * theta).sin() * b) / theta.sin()
chord = (1-t) * a + t * b
assert (arc.norm(dim=1) - 1).abs().max() < 1e-10
print(arc[50].norm().item(), chord[50].norm().item())
