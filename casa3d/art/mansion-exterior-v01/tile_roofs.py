"""Lay blue slate on the entry hood and east bridge, following their cutouts."""

import random
from collections import Counter

import bpy
from mathutils import Vector


ROOFS = ('M03_Portal_Hood', 'M03_Bridge_Roof')


def clip_axis(polygon, axis, boundary, sign):
    clipped = []
    for end, start in zip(polygon, polygon[-1:] + polygon[:-1]):
        a = sign * (start[axis] - boundary)
        b = sign * (end[axis] - boundary)
        if (a < 0) != (b < 0):
            clipped.append(start.lerp(end, a / (a - b)))
        if b >= 0:
            clipped.append(end)
    return clipped


def tile_roof(roof, palette):
    vertices, faces, shades = [], [], []
    rng = random.Random(roof.name)
    matrix = roof.matrix_world
    normal_matrix = matrix.to_3x3().inverted().transposed()
    inverse = matrix.inverted()
    roof.data.calc_loop_triangles()
    slopes = {-1: [], 1: []}
    for triangle in roof.data.loop_triangles:
        normal = (normal_matrix @ triangle.normal).normalized()
        if normal.z > .55 and abs(normal.y) > .35:
            slopes[-1 if normal.y < 0 else 1].append(
                [matrix @ roof.data.vertices[i].co for i in triangle.vertices])
    assert all(slopes.values()), roof.name

    count = 0
    for triangles in slopes.values():
        origin, b, c = triangles[0]
        normal = (b - origin).cross(c - origin).normalized()
        along = Vector((1, 0, 0))
        uphill = normal.cross(along).normalized()
        surface = [[Vector(((p - origin).dot(along), (p - origin).dot(uphill))) for p in triangle]
                   for triangle in triangles]
        x0, x1 = min(p.x for t in surface for p in t), max(p.x for t in surface for p in t)
        y0, y1 = min(p.y for t in surface for p in t), max(p.y for t in surface for p in t)
        x0, x1 = x0 + .035, x1 - .035
        y0, y1 = y0 + .035, y1 - .035
        columns, rows = round((x1 - x0) / .29), round((y1 - y0) / .245)
        width, height = (x1 - x0) / columns, (y1 - y0) / rows

        for row in range(rows):
            cuts = [x0] + [x0 + (column - .5 * (row % 2)) * width
                           for column in range(1, columns + row % 2)] + [x1]
            for left, right in zip(cuts, cuts[1:]):
                bottom = y0 + row * height + .009
                top = bottom + height - .018
                tile_faces, points = [], {}
                shade = rng.randrange(len(palette))

                def index(point):
                    key = tuple(round(value, 5) for value in point)
                    if key not in points:
                        points[key] = len(vertices)
                        position = origin + along * point.x + uphill * point.y
                        vertices.extend((inverse @ (position + normal * .041),
                                         inverse @ (position + normal * .003)))
                    return points[key]

                for triangle in surface:
                    polygon = triangle
                    for axis, boundary, side in ((0, left + .008, 1), (0, right - .008, -1),
                                                (1, bottom, 1), (1, top, -1)):
                        polygon = clip_axis(polygon, axis, boundary, side)
                    if len(polygon) < 3:
                        continue
                    area = sum(a.x * b.y - b.x * a.y for a, b in zip(polygon, polygon[1:] + polygon[:1]))
                    if abs(area) < 1e-6:
                        continue
                    face = tuple(dict.fromkeys(index(p) for p in polygon))
                    if len(face) >= 3:
                        tile_faces.append(face)
                if not tile_faces:
                    continue
                count += 1
                edges = Counter(tuple(sorted((a, b))) for face in tile_faces
                                for a, b in zip(face, face[1:] + face[:1]))
                faces.extend(tile_faces)
                shades.extend([shade] * len(tile_faces))
                for face in tile_faces:
                    for a, b in zip(face, face[1:] + face[:1]):
                        if edges[tuple(sorted((a, b)))] == 1:
                            faces.append((b, a, a + 1, b + 1))
                            shades.append(shade)

    name = roof.name + '_ArdesiaBlu'
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, (), faces)
    mesh.update()
    for mat in palette:
        mesh.materials.append(mat)
    for face, shade in zip(mesh.polygons, shades):
        face.material_index = shade
    covering = bpy.data.objects.new(name, mesh)
    roof.users_collection[0].objects.link(covering)
    covering.parent = roof
    return count, len(faces)


def apply_tiles():
    palette = [bpy.data.materials[f'Ardesia blu {index:02}'] for index in range(1, 6)]
    roofs = [bpy.context.scene.objects[name] for name in ROOFS]
    assert all(bpy.data.objects.get(roof.name + '_ArdesiaBlu') is None for roof in roofs)
    return {roof.name: tile_roof(roof, palette) for roof in roofs}
