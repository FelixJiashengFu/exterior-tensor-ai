import torch

# 旋转梯度构造无散的二维速度场。
xy = torch.tensor([.4, .7], dtype=torch.float64, requires_grad=True)
x, y = xy.unbind()
psi = (x * y).sin() + x**2 * y
dx, dy = torch.autograd.grad(psi, xy, create_graph=True)[0]
vx, vy = -dy, dx
dvx = torch.autograd.grad(vx, xy, retain_graph=True)[0][0]
dvy = torch.autograd.grad(vy, xy)[0][1]
div = dvx + dvy
assert abs(div) < 1e-10
print(div.item())
