"""Model the lower corbel table on the two-window Lynx exterior."""
import math
from pathlib import Path
from runpy import run_path

import bmesh
import bpy
from mathutils import Vector


PACKAGE = Path(__file__).parent
helpers = run_path(str(PACKAGE/'casa_lince.py'))
Joinery, ease = helpers['Joinery'], helpers['ease']
BRICK = helpers['BRICK']
COUNT = 96


def clearance(x,y,z):
    # Leave existing landings and canopy joints seated in their original walls.
    flank = ease((abs(y+.4)-1.9)/1.8) if abs(x)>5.5 else 1.
    hood = .56+.44*ease((abs(x+1.0)-1.40)/1.55) if y < -4 else 1.
    return flank * (hood+(1-hood)*ease((z-9.08)/3.2))


def offset(p):
    x,y,z = p
    r = math.hypot(x,y)
    if not (6.75<z<15.58 and r>1):
        return Vector((0,0,0))
    if z<7.88:
        amount = -.12*ease((z-6.75)/1.13)
    elif z<8.57:
        amount = -.12+.49*ease((z-7.88)/.69)
    else:
        amount = .37*(15.58-z)/7.01
    a = math.atan2(y,x)
    amount *= clearance(x,y,z)*(1+.045*math.sin(3*a+.6))
    return Vector((amount*x/r,amount*y/r,0))


def cut_stile(obj):
    # The long corner posts originally had no intermediate vertices at the belt.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    world = obj.matrix_world
    normal = (world.to_3x3().transposed()@Vector((0,0,1))).normalized()
    for z in (6.75,7.88,8.2,8.57,15.58):
        bmesh.ops.bisect_plane(bm,geom=[*bm.verts,*bm.edges,*bm.faces],
            plane_co=world.inverted_safe()@Vector((0,0,z)),plane_no=normal,dist=.00001)
    bm.to_mesh(obj.data)
    bm.free()


def sculpt():
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH' or not obj.visible_get():
            continue
        name=obj.name
        if '_StringCourse_72_' in name:
            obj.hide_set(True)
            obj.hide_render=True
            continue
        if ('Turret' in name or '_Tower_' in name or 'HouseTree_' in name or
                not name.startswith(('M01_Reuse_CURVE_','M01_Reuse_EXT_','M08_Window_',
                    'M03_RearSash_','EXT_Canopy_','EXT_MagicLanterns','M04_Ivy_',
                    'M04_WindowBox','M04_Flowering_','M04_Cat_','M08_Cat_','Fornace |'))):
            continue
        world=obj.matrix_world.copy()
        bounds=[world@Vector(v) for v in obj.bound_box]
        if min(p.z for p in bounds)>=15.58 or max(p.z for p in bounds)<=6.75:
            continue
        if obj.data.users>1:
            obj.data=obj.data.copy()
        if 'CornerStile' in name:
            cut_stile(obj)
        inverse=world.inverted_safe()
        for vert in obj.data.vertices:
            p=world@vert.co
            vert.co=inverse@(p+offset(p))
        obj.data.update()


def apply():
    assert bpy.data.objects.get('Lince | Finestra est') and 'Aggetto del primo piano' not in bpy.data.collections
    walls=[o for o in bpy.context.scene.objects if o.visible_get() and 'Clapboard_' in o.name]
    surface=run_path(str(PACKAGE/'repair_exterior_joints.py'))['surface'](walls)
    def point(i,z,lip):
        a=i*math.tau/COUNT
        n=Vector((math.cos(a),math.sin(a),0))
        dz=.023*math.sin(3*a+.4)+.011*math.cos(5*a)
        hit=surface.ray_cast(20*n+Vector((0,0,z+dz)),-n,17)[0]
        if hit is None:
            raise ValueError(f'No wall at {i}, {z}')
        gain=.20+.80*clearance(*hit)
        return hit+offset(hit)+lip*gain*n

    sculpt()
    collection=bpy.data.collections.new('Aggetto del primo piano')
    bpy.context.scene.collection.children.link(collection)
    root=bpy.data.objects['ExteriorHome']
    # Short returns under each step create readable shadows at player height.
    profile=[(7.84,-.09),(7.88,.036),(8.025,.082),(8.032,.137),
             (8.18,.108),(8.20,.161),(8.365,.143),(8.377,.246),
             (8.55,.238),(8.586,.194),(8.612,-.058)]
    belt=Joinery()
    points=[point(i,z,lip) for z,lip in profile for i in range(COUNT)]
    faces=[]
    for j in range(len(profile)-1):
        for i in range(COUNT):
            k=(i+1)%COUNT
            faces.append((j*COUNT+i,j*COUNT+k,(j+1)*COUNT+k,(j+1)*COUNT+i))
    belt.solid(points,faces,BRICK)
    band=belt.finish('Corsi in aggetto al primo piano',collection,root)
    uv=band.data.uv_layers.new(name='Corsi di fornace')
    for poly in band.data.polygons:
        first=poly.index%COUNT
        for li in poly.loop_indices:
            vi=band.data.loops[li].vertex_index
            p=points[vi]
            angle=math.atan2(p.y/6.35,p.x/8.4)/math.tau
            angle+=round(first/COUNT-angle)
            # Give the horizontal returns brick depth in UV as well.
            z,lip=profile[vi//COUNT]
            uv.data[li].uv=(angle*12,(p.z-.006+lip*.25)/2.5488)

    brackets=Joinery()
    for i in range(0,COUNT,4):
        p=point(i,8.12,0)
        if clearance(*p)<.82:
            continue
        levels=[]
        for z,half,reach in [(7.75,.34,.02),(7.83,.40,.122),(8.04,.48,.186),(8.36,.51,.223)]:
            levels.extend(point(i+d,z,r) for d,r in
                          ((-half,-.05),(half,-.05),(half,reach),(-half,reach)))
        sides=[(0,3,2,1),(12,13,14,15)]
        for j in range(3):
            for k in range(4):
                q=(k+1)%4
                sides.append((4*j+k,4*j+q,4*j+4+q,4*j+4+k))
        brackets.solid(levels,sides,'Veranda | Finiture opache')
    blocks=brackets.finish('Mensoline di cotto al primo piano',collection,root)
    colors=blocks.data.color_attributes.new(name='Tinte',type='BYTE_COLOR',domain='CORNER')
    for poly in blocks.data.polygons:
        tone=.96+.075*math.sin((poly.index//14)*2.1)
        for li in poly.loop_indices:
            colors.data[li].color=(.305*tone,.102*tone,.051*tone,1)
    bpy.context.view_layer.update()
