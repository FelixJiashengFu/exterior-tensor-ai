from math import acos, dist, fsum, isclose, pi

# 正八面体的赤道、北极和南极
vertices = [(1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0),
            (0, 0, 1), (0, 0, -1)]
faces = [(i, (i + 1) % 4, p) for i in range(4) for p in (4, 5)]
edges = set()
angles = [[] for _ in vertices]
for face in faces:
    for k, i in enumerate(face):
        j, l = face[(k + 1) % 3], face[(k + 2) % 3]
        edges.add(tuple(sorted((i, j))))
        a, b, c = (vertices[t] for t in (i, j, l))
        x, y, z = dist(b, c), dist(c, a), dist(a, b)
        angles[i].append(acos((y*y + z*z - x*x) / (2*y*z)))

defects = [2 * pi - fsum(row) for row in angles]
chi = len(vertices) - len(edges) + len(faces)
assert chi == 2
assert all(isclose(d, 2 * pi / 3) for d in defects)
assert isclose(fsum(defects), 2 * pi * chi)
print("χ =", chi, "  Σδ / π =", round(fsum(defects) / pi, 8))
