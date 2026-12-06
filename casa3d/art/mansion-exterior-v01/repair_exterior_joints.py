"""Repair the window and bridge joints in the blue veranda review scene."""
import bpy
import bmesh
import math
from collections import defaultdict
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def coordinates(obj):
    return [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]


def reshape(obj, transform):
    points = coordinates(obj)
    if obj.data.users > 1:
        obj.data = obj.data.copy()
    inverse = obj.matrix_world.inverted()
    for vertex, point in zip(obj.data.vertices, points):
        vertex.co = inverse @ transform(point)
    obj.data.update()


def surface(objects):
    points, faces = [], []
    for obj in objects:
        mesh = obj.data
        mesh.calc_loop_triangles()
        start = len(points)
        points.extend(coordinates(obj))
        faces.extend(tuple(start + i for i in tri.vertices) for tri in mesh.loop_triangles)
    return BVHTree.FromPolygons(points, faces, all_triangles=True)


def side_x(tree, y, z, east=True):
    sign = 1 if east else -1
    hit = tree.ray_cast((23 * sign, y, z), (-sign, 0, 0), 23)[0]
    if hit is None:
        raise ValueError(f'No support at y={y}, z={z}')
    return hit.x


def fit_sills():
    for label in ('UpperLeft', 'UpperRight', 'FrontLeft', 'FrontRight', 'EastLower', 'EastUpper'):
        prefix = 'M08_Window_' + label
        sill = bpy.data.objects[prefix + '_Sill']
        reveal = coordinates(bpy.data.objects[prefix + '_Reveal'])
        east = label.startswith('East')
        width_axis, depth_axis = (1, 0) if east else (0, 1)
        outward = 1 if east else -1
        bottom = min(p.z for p in reveal)
        foot = [p for p in reveal if p.z < bottom + .001]
        left, right = [fn(p[width_axis] for p in foot) for fn in (min, max)]
        def outside(u):
            return max(outward * p[depth_axis] for p in foot if abs(p[width_axis]-u)<.001)
        start, end = outside(left), outside(right)
        front = max(outward * p[depth_axis] for p in coordinates(sill))
        def align(p):
            u = (p[width_axis] - left) / (right - left)
            # Extend the front edge equally beyond both jambs; the back enters the wall.
            d = start + (end - start) * u + .14 - (front - outward * p[depth_axis])
            p[depth_axis] = outward * d
            return p
        reshape(sill, align)


def repair_bay(wall):
    data = bpy.data.objects
    slab = surface([data['M01_Reuse_EXT_Bay_SillSlab']])
    for i, y in enumerate((-1.46, -1.01, -.56)):
        corbel = data['M01_Reuse_EXT_Bay_Corbel_' + str(i)]
        points = coordinates(corbel)
        cy = (max(p.y for p in points) + min(p.y for p in points)) / 2
        xmin, xmax = [fn(p.x for p in points) for fn in (min, max)]
        def place(p):
            u = (p.x - xmin) / (xmax - xmin)
            p.y += y - cy
            p.z += .055
            back = side_x(wall, p.y, min(p.z, 2.44)) - .105
            front = side_x(slab, p.y, 2.58) - .085
            p.x = back + u * (front - back)
            return p
        reshape(corbel, place)
        bpy.data.objects.remove(data['M01_Reuse_EXT_Bay_CorbelBoss_' + str(i)], do_unlink=True)
    bpy.data.objects.remove(data['M01_Reuse_EXT_Bay_Apron'], do_unlink=True)
    # Take the panes into their joinery. The imported panes stopped short
    # of both slabs, leaving a black slot across the full width of the bay.
    for i in range(3):
        pane = data['M01_Reuse_EXT_Bay_Glass_' + str(i)]
        points = coordinates(pane)
        def fit_pane(p):
            level = [q for q in points if abs(q.z - p.z) < .01]
            center = sum(level, Vector()) / len(level)
            p.x = center.x + 1.13 * (p.x - center.x)
            p.y = center.y + 1.13 * (p.y - center.y)
            p.z = 2.70 if p.z < 4 else 6.20
            return p
        reshape(pane, fit_pane)
    for i in (0, 3):
        jamb = data['M01_Reuse_EXT_Bay_Post_' + str(i)]
        mid = sum(p.y for p in coordinates(jamb)) / len(jamb.data.vertices)
        def widen(p):
            p.y = mid + (p.y-mid)*2.6 + (-.028 if i == 0 else .028)
            p.z = 2.51 if p.z < 4 else 6.35
            return p
        reshape(jamb, widen)
    mullion = data['M01_Reuse_EXT_Bay_Mullion']
    def seat_mullion(p):
        p.z = 2.72 if p.z < 4 else 6.18
        return p
    reshape(mullion, seat_mullion)
    for rail in [o for o in bpy.context.visible_objects if o.name.startswith('M01_Reuse_EXT_Bay_Rail_')]:
        points = coordinates(rail)
        center = sum(points, Vector()) / len(points)
        reshape(rail, lambda p: center + Vector(((p.x-center.x)*1.11, (p.y-center.y)*1.11, p.z-center.z)))


def close_cladding_gaps(wall):
    # Transplant only the missing pieces from an intact course. Cutting the
    # donor preserves the board's depth, bevel, UVs and existing wood material.
    def patch(side, donor_index, u0, u1, z0, z1, reference):
        prefix = 'M01_Reuse_CURVE_' + side + '_Clapboard_'
        donor = bpy.data.objects[prefix + str(donor_index).zfill(2)]
        dp = coordinates(donor)
        dz = min(p.z for p in dp)
        east = side == 'Right'
        for target in [o for o in bpy.context.visible_objects if o.name.startswith(prefix)]:
            tp = coordinates(target)
            low, high = min(p.z for p in tp), max(p.z for p in tp)
            if min(high,z1) - max(low,z0) < .002:
                continue
            shift = low - dz
            offsets = []
            for y in reference:
                offsets.append(side_x(wall,y,low+.20,east) - side_x(wall,y,dz+.20,east))
            piece = bmesh.new()
            piece.from_mesh(donor.data)
            piece.transform(donor.matrix_world)
            for v in piece.verts:
                t = (v.co.y-reference[0])/(reference[1]-reference[0])
                v.co.x += offsets[0]*(1-t) + offsets[1]*t + (-.012 if east else .012)
                v.co.z += shift
            for point, normal in [((0,u0,0),(0,1,0)), ((0,u1,0),(0,-1,0)),
                                  ((0,0,z0),(0,0,1)), ((0,0,z1),(0,0,-1))]:
                bmesh.ops.bisect_plane(piece, geom=list(piece.verts)+list(piece.edges)+list(piece.faces),
                                       plane_co=point, plane_no=normal, dist=.00001, clear_inner=True)
            piece.transform(target.matrix_world.inverted())
            part = bpy.data.meshes.new('Clapboard segment')
            piece.to_mesh(part)
            piece.free()
            bm = bmesh.new()
            bm.from_mesh(target.data)
            bm.from_mesh(part)
            if target.data.users > 1:
                target.data = target.data.copy()
            bm.to_mesh(target.data)
            bm.free()
            bpy.data.meshes.remove(part)
            target.data.update()
    patch('Left', 35, .50, 1.74, 15.295, 15.467, (.30,1.92))
    # Two obsolete rectangular cutouts were larger than their visible frames.
    for a,b,c,d in [(2.16,3.20,10.12,10.67), (2.16,3.20,13.72,14.14),
                    (2.16,2.34,10.67,13.72), (3.01,3.20,10.67,13.72)]:
        patch('Right', 20, a,b,c,d, (1.98,3.38))
    patch('Right', 20, -1.96,-.07,2.43,2.55, (-2.10,.08))


def east_bridge(wall):
    data = bpy.data.objects
    for suffix in ('', '001'):
        socket = data['M03_Bridge_WallSocket' + suffix]
        # The original socket was already cut to the old facade. Rebuild its depth
        # between a recessed rear face and a proud stone bearing at the new height.
        old = coordinates(socket)
        ymin, ymax = [fn(p.y for p in old) for fn in (min, max)]
        verts = []
        for z in (7.80, 8.64):
            for y in (ymin, ymax):
                for offset in (-.10, .17):
                    verts.append(socket.matrix_world.inverted() @ Vector((side_x(wall,y,z)+offset,y,z)))
        mesh = socket.data.copy()
        mesh.clear_geometry()
        mesh.from_pydata(verts, [], [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])
        mesh.update()
        socket.data = mesh
        def brace(p):
            if p.x < 9:
                p.z += 1.43
                p.x = side_x(wall,p.y,p.z) + .055
            elif p.x < 11:
                p.z += .44
            return p
        reshape(data['M03_Bridge_StructuralBrace' + suffix], brace)
        def tie(p):
            p.z = 9.44 if p.z > 8.4 else 8.48
            return p
        reshape(data['M03_Bridge_Tie' + suffix], tie)


def west_bridge(wall):
    obj = bpy.data.objects['M04_WestPassage_Assembly001']
    points = coordinates(obj)
    # The imported mesh splits normals at edges. Recover the two bottom end
    # rings by height and lateral position, leaving deck, rails and roof intact.
    caps = defaultdict(list)
    for p in points:
        if p.z < 16.04:
            caps[p.y < -3].append(p)
    assert len(caps) == 2
    def extend(p):
        if p.z < 16.04:
            p.x = side_x(wall, p.y, p.z, east=False) + .065
        return p
    reshape(obj, extend)


def open_dome():
    objects = bpy.data.objects
    bpy.data.objects.remove(objects['ObservatoryShutter'], do_unlink=True)
    glass = objects['M01_Reuse_ObsDome_Curved']
    center_x, center_y, base = -1.04, 1.045, 29.05
    half_width = .82
    sides = (center_y - half_width, center_y + half_width)
    # Cut the real glass and ribs at the same planes as the two bronze rims.
    # Work in world space because the imported dome has nonuniform scale.
    ribs = [o for o in bpy.context.visible_objects if 'Dome_Meridian_' in o.name
            and max(p.x for p in coordinates(o)) > center_x + .10]
    for obj in [glass, *ribs]:
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bm.transform(obj.matrix_world)
        for origin, normal in [((center_x,0,0),(1,0,0)), *(( (0,y,0),(0,1,0)) for y in sides)]:
            bmesh.ops.bisect_plane(bm, geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
                                   plane_co=origin, plane_no=normal, dist=.00001)
        faces = [f for f in bm.faces if f.calc_center_median().x >= center_x - .00001
                 and sides[0] < f.calc_center_median().y < sides[1]]
        bmesh.ops.delete(bm, geom=faces, context='FACES')
        bm.transform(obj.matrix_world.inverted())
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        bm.to_mesh(obj.data)
        bm.free()
        obj.data.update()
    # Same bronze material and elliptical section as the glass.
    factor = math.sqrt(1 - (half_width / 4.18)**2)
    for y, name in zip(sides, ('M03_Dome_ApertureLip', 'M03_Dome_ApertureLip001')):
        rim = objects[name]
        inverse = rim.matrix_world.inverted()
        verts, faces = [], []
        for step in range(33):
            t = math.pi * step / 64
            normal = Vector((math.cos(t)/4.94, 0, math.sin(t)/4.55)).normalized()
            point = Vector((center_x + 4.94*factor*math.cos(t), y, base + 4.55*factor*math.sin(t)))
            for j in range(8):
                angle = math.tau*j/8
                verts.append(inverse @ (point + .054 * (normal*math.cos(angle) + Vector((0,math.sin(angle),0)))))
            if step:
                for j in range(8):
                    a=(step-1)*8+j
                    b=(step-1)*8+(j+1)%8
                    faces.append((a,b,b+8,a+8))
        faces.extend([tuple(reversed(range(8))),tuple(range(256,264))])
        mesh = rim.data.copy()
        mesh.clear_geometry()
        mesh.from_pydata(verts, [], faces)
        for poly in mesh.polygons:
            poly.use_smooth = len(poly.vertices) == 4
        mesh.update()
        rim.data = mesh


def apply():
    data = bpy.data.objects
    if 'ObservatoryShutter' not in data or 'M01_Reuse_EXT_Bay_Apron' not in data:
        raise ValueError('Expected the unrepaired blue veranda scene')
    wall = surface([o for o in bpy.context.visible_objects if 'Clapboard_' in o.name and o.type == 'MESH'])
    fit_sills()
    repair_bay(wall)
    close_cladding_gaps(wall)
    east_bridge(wall)
    west_bridge(wall)
    open_dome()
    # Seat the threshold just above the landing, retaining its visible stone edge.
    reshape(data['M03_Portal_Threshold'], lambda p: p + Vector((0, 0, .014)))
    for name in ('M01_GrandBalcony_Left_Baluster', 'M01_GrandBalcony_Right_Baluster', 'M01_GrandBalcony_Left_Post'):
        bpy.data.objects.remove(data[name], do_unlink=True)
    bpy.context.view_layer.update()

