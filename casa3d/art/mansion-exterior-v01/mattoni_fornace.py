"""Exterior brick finish and four coordinated balcony openings in the Blender review."""
import math
import struct
import tempfile
import zlib
from pathlib import Path
from runpy import run_path

import bpy
import numpy as np
from mathutils import Matrix, Vector

BRICK = 'Fornace | Laterizio a mano'
FLOOR = 17.20
SPRING = 20.64
CROWN = 21.65


def brick_texture():
    """Bake one small, seamless running-bond swatch; no runtime procedural nodes."""
    rng = np.random.default_rng(318)
    h,w = 384,512
    y,x = np.mgrid[0:h,0:w] + .5
    cell_y, cell_x = 32,64
    # Periodic variation gives the fired edges a little waviness at close range.
    yy = y + .57*np.sin(x*math.tau/w*9 + .35*np.sin(y*math.tau/h*3))
    row = np.floor(yy/cell_y).astype(int)
    xx = x + (row % 2) * cell_x/2 + .66*np.sin(y*math.tau/h*11)
    col = np.floor(xx/cell_x).astype(int)
    xx %= cell_x
    yy %= cell_y
    distance = np.minimum(np.minimum(xx,cell_x-xx),np.minimum(yy,cell_y-yy))
    color_bank = np.array([(154,78,48),(164,85,53),(139,70,48),(177,94,58),
                           (158,77,49),(177,102,68),(150,82,58),(167,91,58)])
    base = color_bank[rng.integers(0,len(color_bank),(12,8))[row%12,col%8]].astype(float)
    kiln = 4*np.sin(x*math.tau/w*7+1.6*np.sin(y*math.tau/h*5)) + 2.5*np.cos((x/w*3+y/h*11)*math.tau)
    grain = rng.normal(0,3.4,(h,w))
    bevel = np.exp(-((yy-2.3)/1.22)**2)*6 - np.exp(-((yy-29.7)/1.3)**2)*11
    face = base + (kiln+grain+bevel)[:,:,None]
    mortar = np.array((153,130,106)) + (grain*.82)[:,:,None]
    mix = np.clip((distance-1.05)/1.05,0,1)[:,:,None]
    rgb = np.uint8(np.clip(mortar*(1-mix)+face*mix,0,255))
    def chunk(name,data):
        return struct.pack('>I',len(data))+name+data+struct.pack('>I',zlib.crc32(name+data))
    raw = b''.join(b'\0'+line.tobytes() for line in rgb)
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory)/'mattoni-fornace.png'
        path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))
                         +chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b''))
        image = bpy.data.images.load(str(path))
        image.pack()
        image.filepath='//mattoni-fornace.png'
    return image


def masonry_material():
    mat = bpy.data.materials.new(BRICK)
    mat.diffuse_color = (.37,.12,.057,1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = .9
    tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image = brick_texture()
    mat.node_tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
    return mat


def brick_uvs(obj,mat):
    mesh = obj.data
    if mesh.users>1:
        mesh = mesh.copy()
        obj.data=mesh
    index = len(mesh.materials)
    mesh.materials.append(mat)
    uv = mesh.uv_layers.active or mesh.uv_layers.new()
    uv.active_render=True
    world = obj.matrix_world
    normal_matrix = world.to_3x3().inverted().transposed()
    points = [world@v.co for v in mesh.vertices]
    # Twelve repeats around the perimeter. Using one continuous angular coordinate
    # keeps the courses aligned at the four facade boundaries and the wrap seam.
    angles = [math.atan2(p.y/6.35,p.x/8.4)/math.tau for p in points]
    for face in mesh.polygons:
        center=world@face.center
        normal=normal_matrix@face.normal
        if normal.x*center.x/8.4 + normal.y*center.y/6.35 < -.08:
            continue
        face.material_index=index
        anchor=angles[face.vertices[0]]
        for loop in face.loop_indices:
            i=mesh.loops[loop].vertex_index
            a=angles[i]
            a-=round(a-anchor)
            uv.data[loop].uv=(a*12,(points[i].z-.006)/(12*.2124))
    mesh.update()


def remap_bays():
    # Use one original arched sash as the template for both window types.
    # Matched pairs share mesh data, but every existing bay retains its scene IDs.
    prefix='M03_FrontBay_0_'
    parts=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.name.startswith(prefix)]
    old_x, width, opening, height, bottom = -4.85, 5.30, 2.05, 3.40, .95
    old_sill=FLOOR+bottom
    old_spring=old_sill+height-opening/2
    ratio=(CROWN-SPRING)/(opening/2)
    for source in parts:
        role=source.name[len(prefix):]
        matrix=source.matrix_world.copy()
        original=source.data
        world_points=[matrix@v.co for v in original.vertices]
        for pair,sill in (((0,3),18.13),((1,2),17.26)):
            mesh=original.copy()
            for vert,point in zip(mesh.vertices,world_points):
                p=point.copy()
                x=p.x-old_x
                if role.startswith('Pier_'):
                    p.x=old_x+float(np.interp(x,(-width/2,-opening/2,opening/2,width/2),
                                               (-1.875,-1.01,1.01,1.875)))
                else:
                    p.x=old_x+x*ratio
                if role.startswith('Pier_') or (role=='ArchWall' and p.z>22.24):
                    pass
                elif role=='Sill':
                    p.z+=sill-old_sill
                elif role=='LowerRail':
                    p.z+=19.33-(old_sill+height*.37)
                elif role=='Transom':
                    p.z+=SPRING-old_spring
                elif role=='Apron':
                    p.z=FLOOR+(p.z-FLOOR)*(sill-FLOOR)/bottom
                elif p.z>=old_spring:
                    p.z=SPRING+(p.z-old_spring)*ratio
                else:
                    p.z=sill+(p.z-old_sill)*(SPRING-sill)/(old_spring-old_sill)
                if role=='Mullion':
                    p.y-=.012
                vert.co=matrix.inverted()@p
            mesh.update()
            for i in pair:
                target=bpy.data.objects[f'M03_FrontBay_{i}_'+role]
                target.data=mesh
                center=-5.625+3.75*i
                target.matrix_world=Matrix.Translation((center-old_x,0,0))@matrix
    # Hang both planters against the outside balcony rail, leaving the door bays clear.
    def shift(name,offset):
        obj=bpy.data.objects[name]
        obj.matrix_world=Matrix.Translation(Vector(offset))@obj.matrix_world
    for suffix,delta in (('',(-.775,-1.32,.12)),('001',(2.4,-1.32,.07))):
        for root in ('M04_WindowFlowers','M04_WindowBox'):
            shift(root+suffix,delta)
    for name in ('M04_Cat_WindowSeat001','M04_WindowCat_Ginger'):
        shift(name,(-.12,0,.48))


def window_arches(wall, collection, root):
    # Radial brick lintels follow the facade in depth, outside the oak casings.
    # One mesh reuses the veranda's matte vertex-color material for bricks and joints.
    rng=np.random.default_rng(841)
    points,faces,colors=[],[],[]
    tones=[(.34,.115,.056),(.42,.158,.079),(.38,.123,.058),(.46,.18,.09)]
    def add(v,f,color):
        k=len(points)
        points.extend(v)
        faces.extend(tuple(k+i for i in row) for row in f)
        colors.extend([color]*len(f))
    for label in ('UpperLeft','UpperRight','FrontRight'):
        obj=bpy.data.objects['M08_Window_'+label+'_Glass']
        pane=[obj.matrix_world@v.co for v in obj.data.vertices]
        left,right=min(p.x for p in pane),max(p.x for p in pane)
        mid=(left+right)/2
        spring=max(p.z for p in pane if abs(p.x-left)<.001)
        h=max(p.z for p in pane)-spring
        radius=(right-left)/2
        def point(t,band,out):
            x=mid+(radius+band)*math.cos(t)
            z=spring+(h+band)*math.sin(t)
            hit=wall.ray_cast((x,-12,z),(0,1,0),9)[0]
            if hit is None:
                raise ValueError(f'Missing facade behind {label} at {x}, {z}')
            return (x,hit.y-out,z)
        count=15 if radius>.8 else 11
        for j in range(count):
            t0,t1=math.pi*j/count,math.pi*(j+1)/count
            corners=[(t0,.095),(t1,.095),(t1,.33),(t0,.33)]
            add([point(t,r,.042) for t,r in corners],[(3,2,1,0)],(.32,.24,.17))
            inset=.008
            corners=[(t0+inset,.10),(t1-inset,.10),(t1-inset,.325),(t0+inset,.325)]
            verts=[point(t,r,d) for d in (.04,.075) for t,r in corners]
            add(verts,[(7,6,5,4),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],tones[rng.integers(len(tones))])
    mesh=bpy.data.meshes.new('Archi di fornace')
    mesh.from_pydata(points,[],faces)
    mesh.materials.append(bpy.data.materials['Veranda | Finiture opache'])
    attr=mesh.color_attributes.new(name='Tinte',type='BYTE_COLOR',domain='CORNER')
    for f,tone in zip(mesh.polygons,colors):
        for li in f.loop_indices:
            attr.data[li].color=(*tone,1)
    mesh.update()
    obj=bpy.data.objects.new('Fornace | Archi delle finestre',mesh)
    collection.objects.link(obj)
    obj.parent=root
    obj.matrix_parent_inverse=root.matrix_world.inverted()


def apply():
    assert BRICK not in bpy.data.materials and 'Veranda provenzale' in bpy.data.collections
    helpers=run_path(str(Path(__file__).with_name('repair_exterior_joints.py')))
    walls=[o for o in bpy.context.visible_objects if o.type=='MESH' and o.name.startswith('M01_Reuse_CURVE_') and '_Clapboard_' in o.name]
    assert len(walls)==160
    wall=helpers['surface'](walls)
    mat=masonry_material()
    for obj in walls:
        brick_uvs(obj,mat)
    remap_bays()
    sage=bpy.data.materials['M01_Sage_Timber']
    sage.diffuse_color=(.226,.228,.155,1)
    sage.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=sage.diffuse_color
    root=bpy.data.objects['ExteriorHome']
    window_arches(wall,root.users_collection[0],root)
    bpy.context.view_layer.update()
