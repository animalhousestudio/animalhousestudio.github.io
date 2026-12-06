"""Build the veranda and blue shingles in a separate Blender review file."""

import argparse
import math
import random
import sys
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils import Vector


def material(name, color, roughness, alpha=1.0):
    def linear(channel):
        channel /= 255
        return channel / 12.92 if channel < 0.04045 else ((channel + 0.055) / 1.055) ** 2.4

    rgb = tuple(linear(int(color[i:i + 2], 16)) for i in (0, 2, 4))
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, alpha)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Alpha'].default_value = alpha
    if alpha < 1:
        mat.surface_render_method = 'BLENDED'
    return mat


def recolor_shingles(scene):
    tones = [material(f'Ardesia blu {index:02}', color, .66) for index, color in enumerate(
        ('31495e', '39556c', '405d75', '496680', '506e86'), 1)]
    count = 0
    for obj in scene.objects:
        if obj.type != 'MESH' or 'Shingles' not in obj.name:
            continue
        mesh = obj.data.copy()
        obj.data = mesh
        mesh.materials.clear()
        for tone in tones:
            mesh.materials.append(tone)

        # glTF splits vertices at hard edges. Rejoin by position for color
        # assignment so every face of one tile receives the same shade.
        parent = list(range(len(mesh.vertices)))

        def root(index):
            while parent[index] != index:
                parent[index] = parent[parent[index]]
                index = parent[index]
            return index

        positions = {}
        for vertex in mesh.vertices:
            point = tuple(round(value, 5) for value in vertex.co)
            previous = positions.setdefault(point, vertex.index)
            parent[root(vertex.index)] = root(previous)
        for face in mesh.polygons:
            for index in face.vertices[1:]:
                parent[root(index)] = root(face.vertices[0])
        components = defaultdict(list)
        for face in mesh.polygons:
            components[root(face.vertices[0])].append(face)
        rng = random.Random(obj.name)
        for faces in components.values():
            shade = rng.randrange(len(tones))
            for face in faces:
                face.material_index = shade
        count += len(components)
    return count


def revise_veranda(scene):
    old = bpy.data.collections.new('Veranda precedente')
    scene.collection.children.link(old)
    new = bpy.data.collections.new('Veranda rifinita')
    scene.collection.children.link(new)
    retired = ('Front_', 'End_', 'Back', 'RoofGlass', 'RoofRafter', 'Ridge')
    for obj in list(scene.objects):
        if obj.type != 'MESH' or not obj.name.startswith('M01_Conservatory_'):
            continue
        if obj.name.removeprefix('M01_Conservatory_').startswith(retired):
            old.objects.link(obj)
            for collection in list(obj.users_collection):
                if collection != old:
                    collection.objects.unlink(obj)
    old.hide_viewport = True
    old.hide_render = True

    timber = material('Veranda | Legno verde salvia', '566b60', .61)
    oak = material('Veranda | Rovere', 'a37a50', .56)
    glass = material('Veranda | Vetro azzurro fumé', '9fbec2', .23, .23)
    house = scene.objects['ExteriorHome']

    def mesh(name, vertices, faces, mat):
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, (), faces)
        data.update()
        data.materials.append(mat)
        obj = bpy.data.objects.new(name, data)
        new.objects.link(obj)
        obj.parent = house
        obj.matrix_parent_inverse = house.matrix_world.inverted()
        return obj

    def beam(name, start, end, width, depth, mat):
        start, end = Vector(start), Vector(end)
        axis = (end - start).normalized()
        side = (Vector((0, 0, 1)).cross(axis) if abs(axis.z) < .99 else Vector((1, 0, 0))).normalized()
        normal = axis.cross(side)
        points = [point + side * (u * width / 2) + normal * (v * depth / 2)
                  for point in (start, end) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        return mesh(name, points, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                                   (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat)

    def trim(name, points, width, depth, inward, mat):
        # One continuous profile, with mitred corners in the glazing plane.
        points = list(map(Vector, points))
        inward = Vector(inward)
        tangents = [(points[(i + 1) % len(points)] - point).normalized()
                    for i, point in enumerate(points)]
        offsets = []
        for i, tangent in enumerate(tangents):
            before = inward.cross(tangents[i - 1])
            after = inward.cross(tangent)
            offsets.append((before + after) * (width / (2 * (1 + before.dot(after)))))
        vertices = [point + offset * u + inward * (v * depth / 2)
                    for point, offset in zip(points, offsets)
                    for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        faces = [(i * 4 + j, i * 4 + (j + 1) % 4,
                  ((i + 1) % len(points)) * 4 + (j + 1) % 4, ((i + 1) % len(points)) * 4 + j)
                 for i in range(len(points)) for j in range(4)]
        obj = mesh(name, vertices, faces, mat)
        # Profile winding depends on the window plane.
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(obj.data)
        bm.free()

    corner_x, front_y, back_y = -12.68, -4.26, .56
    front_end, back_end = -5.95, -8.13
    sill, eave = .68, 4.39

    def windows(label, start, end, inward, corner_post=True):
        start, end = Vector(start), Vector(end)

        def point(t, z, inset=0):
            return start.lerp(end, t) + Vector(inward) * inset + Vector((0, 0, z))

        span = (end - start).length
        beam(f'{label} | Traverso inferiore', point(0, sill), point(1, sill), .17, .18, timber)
        beam(f'{label} | Trave di gronda', point(0, eave), point(1, eave), .23, .20, timber)
        for i in range(4):
            if i == 0 and not corner_post:
                continue
            beam(f'{label} | Montante {i + 1}', point(i / 3, .43), point(i / 3, eave), .21, .21, timber)
        for i in range(3):
            left = i / 3 + .13 / span
            right = (i + 1) / 3 - .13 / span
            middle = (left + right) / 2
            outline = [point(left, sill + .09), point(right, sill + .09)]
            for step in range(21):
                angle = step * math.pi / 20
                outline.append(point(middle + math.cos(angle) * (right - left) / 2,
                                     3.42 + math.sin(angle) * .77))
            name = f'{label} | Arco {i + 1}'
            # Single plane per bay prevents intersecting sheets of glass.
            mesh(f'{name} | Vetro', [p + Vector(inward) * .018 for p in outline],
                 [tuple(range(len(outline)))], glass)
            head = [*outline[2:], point(left, eave), point(right, eave)]
            mesh(f'{name} | Pannello superiore', [p + Vector(inward) * .012 for p in head],
                 [tuple(range(len(head)))], timber)
            trim(f'{name} | Cornice', outline, .096, .092, inward, oak)
            beam(f'{name} | Montante vetrata', point(middle, sill + .09), point(middle, 4.19), .046, .056, oak)
            beam(f'{name} | Traversa vetrata', point(left, 3.42), point(right, 3.42), .052, .056, oak)

    windows('Veranda fronte', (corner_x, front_y, 0), (front_end, front_y, 0), (0, 1, 0))
    windows('Veranda fianco', (corner_x, front_y, 0), (corner_x, back_y, 0), (1, 0, 0), False)

    # Return wall, roof and gable share the same eave and corner posts.
    beam('Veranda | Parete posteriore', (corner_x, back_y, 2.45), (back_end, back_y, 2.45),
         .15, 3.86, timber)
    roof_left, ridge_y, ridge_z = corner_x - .065, (front_y + back_y) / 2, 5.68

    def roof_points(t):
        return [Vector((roof_left + (end - roof_left) * t, y, z)) for end, y, z in (
            (front_end + .05, front_y - .08, eave),
            (-7.76, ridge_y, ridge_z),
            (back_end + .045, back_y + .08, eave))]

    ends = [roof_points(i / 6) for i in range(7)]
    beam('Veranda | Colmo', ends[0][1], ends[-1][1], .14, .14, oak)
    for i, points in enumerate(ends, 1):
        for side in range(2):
            beam(f'Veranda | Puntone {i}.{side + 1}', points[side], points[side + 1], .095, .102, oak)
    for i, (a, b) in enumerate(zip(ends, ends[1:]), 1):
        for side in range(2):
            pane = [a[side], b[side], b[side + 1], a[side + 1]]
            mesh(f'Veranda | Vetro falda {i}.{side + 1}', pane, [(0, 1, 2, 3)], glass)

    gable = [(corner_x, front_y, eave), (corner_x, back_y, eave), (corner_x, ridge_y, ridge_z)]
    mesh('Veranda | Vetro del timpano', gable, [(0, 2, 1)], glass)
    beam('Veranda | Montante del timpano', (corner_x, ridge_y, eave), gable[-1], .075, .10, oak)
    return new


def set_review_view():
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.overlay.show_overlays = False
                space.shading.type = 'MATERIAL'
                space.region_3d.view_perspective = 'PERSP'
                space.region_3d.view_location = (-9.4, -3.15, 3.45)
                space.region_3d.view_rotation = Vector((-7, -17, 5)).to_track_quat('Z', 'Y')
                space.region_3d.view_distance = 15


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    output = args.output.resolve()
    assert output != Path(bpy.data.filepath).resolve(), 'Save to a separate review file'
    scene = bpy.context.scene
    tiles = recolor_shingles(scene)
    veranda = revise_veranda(scene)
    set_review_view()
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    print(f'Revisione: {tiles} gruppi di tegole, {len(veranda.objects)} elementi della veranda.')


if __name__ == '__main__':
    main()
