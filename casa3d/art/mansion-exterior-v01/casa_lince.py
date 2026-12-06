"""Revisione Lince del master in laterizio. Eseguire apply() una volta."""
import math
import re

import bmesh
import bpy
from mathutils import Vector


BRICK = 'Fornace | Laterizio a mano'
OAK = 'CURVE_AgedOak_Trim'
TRIM = 'CURVE_Oak_Highlights'
SLATE = 'CURVE_Slate_BlueGrey'
BRONZE = 'CURVE_AgedBronze'
BRASS = 'House_SatinBrass'
GLASS = 'House_WindowAmber'


def ease(t):
    t = min(1., max(0., t))
    return t * t * (3 - 2*t)


def belly(p):
    x, y, z = p
    swell = ease((z-8.5)/8.45)
    weight = 1-ease((abs(x)-8.55)/2.65)
    # A slow, shallow undulation, shared by the wall and every fitted detail.
    swell *= weight * (1 + .055*math.sin(3*math.atan2(y, x)+.6))
    return Vector((x*(1+.075*swell), y*(1+.09*swell), z))


def crown(p):
    x, y, z = p
    # Both long elevations bow gently. The sides fold back towards the towers.
    # Keep bridge ends pinned and concentrate the curvature in the central house.
    weight = 1-ease((abs(x)-8.85)/2.55)
    cross = min(abs(x)/7.5, 1.18)
    tx = x * (1.165-.085*min(abs(y)/6.1, 1.18)**2)
    ty = y * (1.167-.495*cross**1.8)
    if y < -6.12:
        ty += (-6.12-y)*.34
    tz = z - .48*max(0., z-22.28)
    return Vector((x+(tx-x)*weight, y+(ty-y)*weight, z+(tz-z)*weight))


def cut_long_spans(mesh, world):
    """Insert sections along wide panels and rails before bending their mesh."""
    xs = [(world@v.co).x for v in mesh.vertices]
    ys = [(world@v.co).y for v in mesh.vertices]
    bm = None
    for axis, coords in enumerate((xs, ys)):
        if not any(abs(coords[e.vertices[0]]-coords[e.vertices[1]])>3.7 for e in mesh.edges):
            continue
        if bm is None:
            bm = bmesh.new()
            bm.from_mesh(mesh)
        normal = Vector(tuple(1. if i == axis else 0. for i in range(3)))
        sections = range(math.ceil(min(coords)/1.875), math.ceil(max(coords)/1.875)) if axis==0 else (0,)
        for n in sections:
            pos = n*1.875
            if pos <= min(coords)+.06 or pos >= max(coords)-.06:
                continue
            bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces],
                plane_co=world.inverted_safe()@(normal*pos),
                plane_no=(world.to_3x3().transposed()@normal).normalized(), dist=.00001)
    if bm:
        bm.to_mesh(mesh)
        bm.free()


def lay_bricks(obj, original, side):
    mesh = obj.data
    mat = bpy.data.materials[BRICK]
    mesh.materials.clear()
    mesh.materials.append(mat)
    uv = mesh.uv_layers.active or mesh.uv_layers.new()
    for poly in mesh.polygons:
        poly.material_index = 0
        for index in poly.loop_indices:
            x,y,z = original[mesh.loops[index].vertex_index]
            uv.data[index].uv = ((y if side else x)/3.76, (z-.006)/2.5488)


def west_landing_bricks():
    for role in ('ArchWall','Pier_L','Pier_R'):
        obj=bpy.data.objects['M04_WestPassage_Door_'+role]
        lay_bricks(obj, [obj.matrix_world@v.co for v in obj.data.vertices], True)


def shape_shell():
    for obj in list(bpy.context.scene.objects):
        if obj.type != 'MESH' or not obj.visible_get():
            continue
        name = obj.name
        if 'Turret' in name or '_Tower_' in name or 'Presentation' in name:
            continue
        if name.startswith('M01_Reuse_CURVE_Gable_TimberJoint_'):
            obj.hide_set(True)
            obj.hide_render=True
            continue
        world = obj.matrix_world.copy()
        bounds = [world@Vector(v) for v in obj.bound_box]
        xs, ys, zs = [[v[i] for v in bounds] for i in range(3)]
        if (min(xs)>11.4 or max(xs)<-11.4 or min(ys)>9 or max(ys)<-9 or
                max(zs)<=8.5 or max(zs)>44 or max(xs)-min(xs)>24):
            continue
        upper = min(zs)>16.85 and 'StringCourse' not in name
        balcony = 'M03_Balcony_' in name
        if obj.data.users>1:
            obj.data = obj.data.copy()
        mesh = obj.data
        if upper and min(zs)<24.4:
            cut_long_spans(mesh, world)
        original = [world@v.co for v in mesh.vertices]
        wall = (re.match(r'M03_(Front|Rear)Bay_\d+_(Apron|ArchWall|Pier_)',name)
            or re.match(r'M01_UpperFloor_Side_(Apron|ArchWall|[LR]\d*$)',name)
            or name in ('M01_Reuse_CURVE_ArchedGable_PaintedTimber','M01_Reuse_CURVE_ArchedGable_Rear',
                        'M01_GrandBalcony_StoneLip'))
        if wall:
            lay_bricks(obj, original, 'Side_' in name)
        if name == 'M01_Reuse_CURVE_Observatory_CylindricalDrum':
            for slot in mesh.materials:
                if slot and 'PaintedTimber' in slot.name:
                    mesh.materials[mesh.materials.find(slot.name)] = bpy.data.materials[BRONZE]
        inverse = world.inverted_safe()
        for vertex,p in zip(mesh.vertices,original):
            q = crown(p) if upper else belly(p)
            if balcony:
                q = belly(p).lerp(crown(p), ease((p.z-14.4)/2.55))
            vertex.co = inverse@q
        mesh.update()


class Joinery:
    """Accumulate closed timber, tile and metal pieces by architectural element."""
    def __init__(self):
        self.verts, self.faces, self.materials = [], [], []

    def solid(self, verts, faces, mat):
        start = len(self.verts)
        self.verts.extend(verts)
        self.faces.extend(tuple(start+i for i in face) for face in faces)
        self.materials.extend([mat]*len(faces))

    def prism(self, face, back, mat):
        n = len(face)
        faces = [tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
        faces.extend((i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n))
        self.solid([*face,*back], faces, mat)

    def beam(self, a, b, r1, r2, material, sides=8):
        a,b = Vector(a),Vector(b)
        line = (b-a).normalized()
        u = line.cross(Vector((0,1,0)))
        if u.length < .02:
            u = line.cross(Vector((1,0,0)))
        u.normalize()
        v = line.cross(u)
        circle = [u*math.cos(i*math.tau/sides)+v*math.sin(i*math.tau/sides) for i in range(sides)]
        self.prism([a+r1*d for d in circle], [b+r2*d for d in circle], material)

    def finish(self, name, collection, root):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.faces)
        for mat in dict.fromkeys(self.materials):
            mesh.materials.append(bpy.data.materials[mat])
        for face, mat in zip(mesh.polygons, self.materials):
            face.material_index = mesh.materials.find(mat)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        obj = bpy.data.objects.new('Lince | '+name, mesh)
        collection.objects.link(obj)
        obj.parent = root
        obj.matrix_parent_inverse = root.matrix_world.inverted()
        return obj


def dormer(side, collection, root):
    item = Joinery()
    def xyz(x,y,z):
        return Vector((side*x, y, z))
    # Stance and pitch are deliberately feline. A deep ridge returns into the
    # existing roof behind each glazed gable, so the profile also holds in orbit.
    a,b,c = xyz(2.72,-7.12,23.28),xyz(7.98,-4.76,22.26),xyz(6.76,-5.70,27.56)
    back = Vector((0,3.55,-.58))
    item.prism([a,b,c],[p+back for p in (a,b,c)],OAK)
    for foot in (a,b):
        tip = c+Vector((0,-.17,.08))
        toe = foot + (foot-c).normalized()*.25 + Vector((0,-.19,0))
        board=[toe,tip,tip+back,toe+back]
        item.prism(board,[p+Vector((0,0,.115)) for p in board],SLATE)
        item.beam(toe,tip,.145,.115,TRIM)
        item.beam(toe+Vector((0,-.05,-.13)),tip+Vector((0,-.05,-.13)),.065,.055,BRONZE)
        for j in range(1,7):
            t=j/7
            front=toe.lerp(tip,t)+Vector((0,0,.125))
            item.beam(front,front+back,.048,.045,SLATE,5)
    ctr=(a+b+c)/3
    outer=[p+Vector((0,-.12,0)) for p in (a,b,c)]
    inner=[ctr+(p-ctr)*.76+Vector((0,-.23,0)) for p in (a,b,c)]
    for j in range(3):
        k=(j+1)%3
        rim=[outer[j],outer[k],inner[k],inner[j]]
        item.prism(rim,[p+Vector((0,.12,0)) for p in rim],SLATE)
        item.beam(inner[j],inner[k],.075,.075,BRONZE)
    panel=[ctr+(p-ctr)*.61+Vector((0,-.095,0)) for p in (a,b,c)]
    item.prism(panel,[p+Vector((0,.042,0)) for p in panel],GLASS)
    for j in range(3):
        item.beam(panel[j],panel[(j+1)%3],.09,.09,TRIM)
    u,v,w=panel
    item.beam((u+v)/2,w,.065,.044,OAK)
    item.beam(u.lerp(w,.4),v.lerp(w,.4),.065,.065,OAK)
    for j in range(3):
        chain=[c+xyz(0,-.08,.12), c+xyz(.06+j*.075,-.09,.53),
               c+xyz(.17+j*.18,-.045,1.05+j*.10), c+xyz(.37+j*.265,.02,1.43+j*.085),
               c+xyz(.72+j*.30,.14,1.61-j*.06)]
        radii=(.08,.076,.059,.038,.009)
        for i in range(4):
            item.beam(chain[i],chain[i+1],radii[i],radii[i+1],BRASS,6)
    item.finish('Abbaino '+('ovest' if side<0 else 'est'),collection,root)


def shutters(collection,root):
    item=Joinery()
    for side in (-1,1):
        for left,right in ((3.14,4.38),(6.78,7.44)):
            for j in range(12):
                z=18.27+j*.29
                drift=.13*(j/11-.5)
                polygon=[(left+drift,z+.20),(right,z-.08),(right,z+.085),(left+drift,z+.365)]
                front=[crown((side*x,-6.27,zz)) for x,zz in polygon]
                rear=[crown((side*x,-6.14,zz+.035)) for x,zz in polygon]
                item.prism(front,rear,OAK if j%4 else TRIM)
            for x in (left,right):
                item.beam(crown((side*x,-6.17,18.18)),crown((side*x,-6.17,21.88)),.066,.066,BRONZE,6)
    item.finish('Persiane a guancia',collection,root)


def corbel(collection,root):
    # Interpolate from the real elliptical drum into the faceted plan above.
    item=Joinery()
    steps=64
    def point(i,z,t,lip):
        angle=math.tau*i/steps
        x,y=math.cos(angle),math.sin(angle)
        lower=belly((8.13*x,6.31*y,z))
        divisor=max(abs(x),abs(y))
        upper=crown((7.62*x/divisor,6.15*y/divisor,z))
        pt=lower.lerp(upper,t)
        return Vector((pt.x+lip*x,pt.y+lip*y,z))
    profile=[(15.60,0,-.06),(15.70,.03,.065),(15.81,.10,.08),
             (15.83,.12,.02),(16.02,.27,.11),(16.12,.39,.17),
             (16.15,.42,.09),(16.39,.62,.18),(16.46,.65,.25),
             (16.51,.71,.18),(16.78,.91,.23),(16.84,.94,.33),(17.12,1,.34),(17.17,1,.08)]
    verts=[point(i,*row) for row in profile for i in range(steps)]
    faces=[(j*steps+i,j*steps+(i+1)%steps,(j+1)*steps+(i+1)%steps,(j+1)*steps+i)
           for j in range(len(profile)-1) for i in range(steps)]
    item.solid(verts,faces,BRICK)
    belt=item.finish('Cornicione in laterizio',collection,root)
    mesh=belt.data
    uv=mesh.uv_layers.new(name='Corsi')
    for poly in mesh.polygons:
        ring=poly.index%steps
        for idx in poly.loop_indices:
            vi=mesh.loops[idx].vertex_index
            around=vi%steps
            if ring==steps-1 and around==0:
                around=steps
            uv.data[idx].uv=(12*around/steps,(mesh.vertices[vi].co.z-.006)/2.5488)
    # Individual brick corbels break the continuous shadow underneath the lip.
    blocks=Joinery()
    for i in range(0,steps,2):
        bottom=[point(i+d,16.22,.47,r) for d,r in ((-.28,-.04),(.28,-.04),(.28,.26),(-.28,.26))]
        top=[point(i+d,16.83,.94,r) for d,r in ((-.37,-.04),(.37,-.04),(.37,.32),(-.37,.32))]
        blocks.prism(bottom,top,TRIM)
    obj=blocks.finish('Modiglioni sagomati',collection,root)
    mesh=obj.data
    mesh.materials[0]=bpy.data.materials['Veranda | Finiture opache']
    colors=mesh.color_attributes.new(name='Tinte',type='BYTE_COLOR',domain='CORNER')
    for f in mesh.polygons:
        tone=.91+.09*math.sin(f.index//6*2.7)
        for li in f.loop_indices:
            colors.data[li].color=(.31*tone,.105*tone,.052*tone,1)


def apply():
    scene=bpy.context.scene
    assert bpy.data.materials.get(BRICK) and 'Lince' not in bpy.data.collections
    root=bpy.data.objects['ExteriorHome']
    shape_shell()
    west_landing_bricks()
    collection=bpy.data.collections.new('Lince')
    scene.collection.children.link(collection)
    corbel(collection,root)
    for side in (-1,1):
        dormer(side,collection,root)
    shutters(collection,root)
    bpy.context.view_layer.update()
