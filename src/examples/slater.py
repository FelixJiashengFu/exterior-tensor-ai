import torch

x = torch.tensor([-.7, .7], dtype=torch.float64)
phi0 = torch.exp(-.5 * x.square()) / torch.pi**.25
phi1 = 2**.5 * x * phi0
orbitals = torch.stack([phi0, phi1])
sign, logabsdet = torch.linalg.slogdet(orbitals)
psi = sign * logabsdet.exp() / 2**.5
swapped = torch.linalg.det(orbitals.flip(1)) / 2**.5
assert torch.allclose(swapped, -psi)
assert torch.allclose(psi.square(), swapped.square())
print(psi.item(), swapped.item(), psi.square().item())
