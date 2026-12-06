"""Redesign the exterior review veranda. Run apply() on the November 25 revision."""
import math
import random
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
from runpy import run_path

import bpy
from mathutils import Vector

V = Vector
UP = V((0, 0, 1))
SAGE = 'Veranda | Legno verde salvia'
OAK = 'Veranda | Rovere'
GLASS = 'Veranda | Vetro azzurro fumé'
CLAY = 'Veranda | Finiture opache'
MORTAR = 'M01_Rose_Limestone'
IRON = 'House_PatinatedIron'
LEAF = 'M04_Leaf_Sage'
X, FRONT, BACK = -12.62, -4.26, .59
SILL, SPRING, CROWN, EAVE = .90, 3.23, 4.16, 4.30


class Parts:
    """Keep one static mesh per finish. The glass stays separate from opaque parts."""
    def __init__(self):
        self.geometry = defaultdict(lambda: ([], [], []))

    def add(self, mat, points, faces, tone=None):
        verts, polygons, shades = self.geometry[mat]
        local = {}
        for face in faces:
            # Clipping tiles at the curved wall can collapse a quad to a triangle.
            corners = list(dict.fromkeys(tuple(points[i]) for i in face))
            if len(corners) < 3:
                continue
            for p in corners:
                if p not in local:
                    local[p] = len(verts)
                    verts.append(V(p))
            polygons.append(tuple(local[p] for p in corners))
            shades.append(tone)

    def beam(self, mat, a, b, width, depth):
        a, b = V(a), V(b)
        axis = (b-a).normalized()
        side = UP.cross(axis).normalized() if abs(axis.z) < .999 else V((1,0,0))
        across = axis.cross(side)
        points = [p+side*u*width/2+across*v*depth/2 for p in (a,b)
                  for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))]
        self.add(mat, points, [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])

    def lathe(self, mat, center, profile, sides, tone=None):
        x,y,z=center
        points=[(x+r*math.cos(math.tau*i/sides),y+r*math.sin(math.tau*i/sides),z+h)
                for h,r in profile for i in range(sides)]
        faces=[(j*sides+i,j*sides+(i+1)%sides,(j+1)*sides+(i+1)%sides,(j+1)*sides+i)
               for j in range(len(profile)-1) for i in range(sides)]
        faces.extend([tuple(reversed(range(sides))),tuple(range(len(points)-sides,len(points)))])
        self.add(mat,points,faces,tone)

    def build(self, collection, house):
        for mat, (points, faces, tones) in self.geometry.items():
            name='Provence | '+mat.split(' | ')[-1]
            mesh=bpy.data.meshes.new(name)
            mesh.from_pydata(points, [], faces)
            mesh.materials.append(bpy.data.materials[mat])
            if mat == CLAY:
                colors=mesh.color_attributes.new(name='Tinte',type='BYTE_COLOR',domain='CORNER')
                for face,tone in zip(mesh.polygons,tones):
                    for i in face.loop_indices:
                        colors.data[i].color=(*tone,1)
            mesh.update()
            obj=bpy.data.objects.new(name,mesh)
            collection.objects.link(obj)
            obj.parent=house
            obj.matrix_parent_inverse=house.matrix_world.inverted()


CLAYS=[(.31,.108,.052),(.37,.14,.067),(.39,.161,.078),(.29,.097,.048),(.345,.128,.059)]


def finishes():
    sage=bpy.data.materials[SAGE]
    sage.diffuse_color=(.27,.355,.263,1)
    sage.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=sage.diffuse_color
    glass=bpy.data.materials[GLASS]
    glass.diffuse_color=(.56,.67,.62,.16)
    shader=glass.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(.56,.67,.62,1)
    shader.inputs['Alpha'].default_value=.16
    clay=bpy.data.materials.new(CLAY)
    clay.diffuse_color=(*CLAYS[1],1)
    clay.use_nodes=True
    shader=clay.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.87
    color=clay.node_tree.nodes.new('ShaderNodeVertexColor')
    color.layer_name='Tinte'
    clay.node_tree.links.new(color.outputs['Color'],shader.inputs['Base Color'])


def facade(parts, a, b, bays, outward, rng, corner_posts):
    a,b=V(a),V(b)
    direction=(b-a).normalized()
    length=(b-a).length
    normal=V(outward)
    def pt(u,z,offset=0):
        return a+u*direction+z*UP+normal*offset
    def rail(z,depth,height):
        start,end=0,length
        if corner_posts:
            start,end=depth/2,length-depth/2
        elif direction.x > 0:
            start=-depth/2
        else:
            end+=depth/2
        parts.beam(SAGE,pt(start,z),pt(end,z),depth,height)
    # Render only the visible brick faces against a continuous mortar plinth.
    base_start,base_end=0,length
    if corner_posts:
        base_start,base_end=.115,length-.115
    elif direction.x>0:
        base_start=-.118
    else:
        base_end+=.118
    parts.beam(MORTAR,pt(base_start,.455),pt(base_end,.455),.24,.85)
    for row in range(6):
        first=-.122 if direction.x>=0 else 0
        last=length+.122 if direction.x<=0 else length
        u=first-.24*(row%2)
        while u<last:
            l,r=max(first,u)+.009,min(last,u+.48)-.009
            if r>l:
                z=.039+row*.14
                parts.add(CLAY,[pt(l,z,.122),pt(r,z,.122),pt(r,z+.125,.122),pt(l,z+.125,.122)],
                          [(0,1,2,3)],rng.choice(CLAYS))
            u+=.48
    rail(SILL,.25,.095)
    rail(EAVE,.20,.125)
    for i in range(bays+1):
        if i in corner_posts:
            continue
        u=length*i/bays
        parts.beam(SAGE,pt(u,SILL+.02),pt(u,EAVE),.097,.097)
    for i in range(bays):
        left,right=length*i/bays+.045,length*(i+1)/bays-.045
        mid=(left+right)/2
        radius=(right-left)/2
        parts.add(GLASS,[pt(left,SILL+.042,-.018),pt(right,SILL+.042,-.018),
                         pt(right,EAVE-.04,-.018),pt(left,EAVE-.04,-.018)],[(0,1,2,3)])
        for z in (1.70,2.46,SPRING):
            parts.beam(SAGE,pt(left,z),pt(right,z),.058,.053)
        parts.beam(SAGE,pt(mid,SILL),pt(mid,SPRING),.052,.064)
        # One continuous elliptical arch, with flush joints to the two fan spokes.
        arch=[]
        for j in range(13):
            t=math.pi*j/12
            u=mid+radius*math.cos(t)
            z=SPRING+(CROWN-SPRING)*math.sin(t)
            du,dz=math.cos(t)/radius,math.sin(t)/(CROWN-SPRING)
            size=.036/math.hypot(du,dz)
            arch.extend(pt(u+sign*du*size,z+sign*dz*size,off) for sign,off in
                        ((-1,-.042),(1,-.042),(1,.042),(-1,.042)))
        faces=[(4*j+k,4*j+(k+1)%4,4*(j+1)+(k+1)%4,4*(j+1)+k)
               for j in range(12) for k in range(4)]
        parts.add(SAGE,arch,faces)
        for t in (math.pi/4,3*math.pi/4):
            parts.beam(SAGE,pt(mid,SPRING),pt(mid+radius*math.cos(t),SPRING+(CROWN-SPRING)*math.sin(t)),.052,.057)


def roof(parts, wall_x, rng):
    ridge=(FRONT+BACK)/2
    left=X-.19
    half=(BACK-FRONT)/2+.18
    def roof_z(y):
        return 5.04-.67*abs(y-ridge)/half
    def xyz(x,y,zoff=0):
        return (min(x,wall_x(y)+.09),y,roof_z(y)+zoff)
    for sign in (-1,1):
        # Narrow panels follow the curved wall, so the roof never ends in midair.
        for row in range(5):
            y0=ridge+sign*half*row/5
            y1=ridge+sign*half*(row+1)/5
            end=max(wall_x(y0),wall_x(y1))+.10
            parts.add(OAK,[xyz(left,y0,-.03),xyz(end,y0,-.03),xyz(end,y1,-.03),xyz(left,y1,-.03)],[(0,1,2,3)])
            x=left
            while x<end:
                # A shallow roll and a visible front lip give the pantiles a silhouette.
                offsets=(0,.07,.20,.32)
                rise=(.045,.096,.012,.045)
                lap=.022 if row==4 else .005
                verts=[xyz(x+u,y,h+d) for y,d in ((y0,0),(y1,lap),(y1,-.016))
                       for u,h in zip(offsets,rise)]
                faces=[]
                for j in range(3):
                    if max(verts[j+1][0]-verts[j][0],verts[j+5][0]-verts[j+4][0])>.0001:
                        faces.append((j,j+1,j+5,j+4))
                        if row==4 and verts[j+5][0]-verts[j+4][0]>.0001:
                            faces.append((j+4,j+5,j+9,j+8))
                if faces:
                    if sign<0:
                        faces=[f[::-1] for f in faces]
                    parts.add(CLAY,verts,faces,rng.choice(CLAYS))
                x+=.32
        y=ridge+sign*half
        parts.beam(OAK,xyz(left,y,-.025),xyz(wall_x(y)+.08,y,-.025),.11,.17)
        parts.beam(OAK,xyz(left,ridge,.005),xyz(left,y,.005),.105,.135)
    ridge_end=wall_x(ridge)+.10
    # Half-round ridge caps carry the same clay finish as the field of tiles.
    x=left-.025
    while x<ridge_end:
        end=min(x+.56,ridge_end)
        pts=[(xx,ridge+.11*math.cos(t*math.pi/6),5.10+.11*math.sin(t*math.pi/6))
             for xx in (x,end) for t in range(7)]
        parts.add(CLAY,pts,[(i,i+1,i+8,i+7) for i in range(6)],rng.choice(CLAYS))
        x=end
    for y in (FRONT,BACK):
        parts.beam(SAGE,(X,y,roof_z(y)-.05),(X,ridge,4.99),.088,.09)
    parts.add(GLASS,[(X+.014,FRONT,EAVE),(X+.014,BACK,EAVE),(X+.014,BACK,roof_z(BACK)-.03),
                     (X+.014,ridge,5.01),(X+.014,FRONT,roof_z(FRONT)-.03)],[(4,3,2,1,0)])
    parts.beam(SAGE,(X,ridge,EAVE),(X,ridge,4.99),.056,.064)


def jambs(parts,wall_x,rng):
    for y,sign in ((FRONT,-1),(BACK,1)):
        end=wall_x(y)+.11
        start=wall_x(y)-.38
        parts.beam(MORTAR,(start,y,2.20),(end,y,2.20),.245,4.34)
        for row in range(28):
            cuts=(start,start+.26,end) if row%2 else (start,end)
            for a,b in zip(cuts,cuts[1:]):
                a+=.008
                b-=.008
                z=.035+.153*row
                v=y+sign*.13
                pts=[(a,v,z),(b,v,z),(b,v,z+.139),(a,v,z+.139)]
                parts.add(CLAY,pts,[(0,1,2,3) if sign<0 else (3,2,1,0)],rng.choice(CLAYS))
        parts.beam(MORTAR,(start-.035,y,4.285),(end,y,4.285),.32,.13)


def curtains(parts):
    # Two tied panels behind one western bay. Pleats share the matte vertex-color finish.
    width=(BACK-FRONT)/2
    for y,sign in ((BACK-.07,-1),(BACK-width+.07,1)):
        pts=[]
        for z,span,drift in ((3.26,.82,0),(2.73,.70,0),(1.80,.145,.08),(1.54,.22,.06),(.99,.40,.025)):
            for j in range(13):
                u=j/12
                pts.append((X+.17+.043*math.cos(math.pi*j/2),y+sign*(drift+u*span),z+.02*u))
        faces=[(i,i+1,i+14,i+13) for row in range(4) for i in range(row*13,row*13+12)]
        parts.add(CLAY,pts,faces,(.73,.65,.49))


def furniture(parts,rng):
    # A small bistro set sits on the front side of the existing stair.
    cx,cy=-10.07,-3.16
    floor=.44
    parts.lathe(OAK,(cx,cy,floor),[(.72,.45),(.775,.45)],16)
    parts.lathe(IRON,(cx,cy,floor),[(0,.25),(.055,.25),(.13,.09),(.23,.047),(.72,.047)],10)
    for x,facing in ((cx-.83,1),(cx+.83,-1)):
        def seat(u,v,z):
            return (x+facing*u,cy+v,floor+z)
        for v in (-.19,.19):
            parts.beam(IRON,seat(-.22,v,0),seat(-.19,v,.85),.032,.036)
            parts.beam(IRON,seat(.23,v,0),seat(.16,v,.43),.032,.036)
        for u in (-.14,0,.14):
            parts.beam(SAGE,seat(u,-.23,.44),seat(u,.23,.44),.122,.036)
        for z in (.64,.80):
            parts.beam(SAGE,seat(-.19,-.22,z),seat(-.19,.22,z),.045,.105)
    # One large terracotta urn and a few lavender stems beside the front corner.
    x,y=X+.67,FRONT-.49
    parts.lathe(CLAY,(x,y,.025),[(0,.20),(.06,.22),(.26,.36),(.49,.39),(.63,.28),
                               (.68,.26),(.70,.30),(.756,.30),(.756,.255),(.66,.24)],16,CLAYS[1])
    for i in range(13):
        angle=i*2.40
        spread=rng.uniform(.12,.36)
        top=V((x+spread*math.cos(angle),y+spread*math.sin(angle),rng.uniform(1.03,1.38)))
        root=V((x+.07*math.cos(angle),y+.07*math.sin(angle),.71))
        parts.beam(LEAF,root,top,.015,.012)
        parts.lathe(CLAY,top,[(0,.010),(.035,.028),(.106,.025),(.16,.006)],4,
                    rng.choice(((.23,.13,.31),(.29,.18,.37),(.19,.11,.27))))
        for sign in (-1,1):
            p=root.lerp(top,.42)
            tip=p+V((sign*.09*math.cos(angle),sign*.09*math.sin(angle),.12))
            side=V((-.022*math.sin(angle),.022*math.cos(angle),0))
            parts.add(LEAF,[p,p.lerp(tip,.42)+side,tip,p.lerp(tip,.42)-side],[(0,1,2,3)])


def apply():
    scene=bpy.context.scene
    old=bpy.data.collections['Veranda rifinita']
    hood=[o for o in scene.objects if o.type=='MESH' and o.name.startswith(('M03_Front_WindowHood','M03_Front_HoodBracket'))]
    assert len(hood)==8 and CLAY not in bpy.data.materials
    helpers=run_path(str(Path(__file__).with_name('repair_exterior_joints.py')))
    wall=helpers['surface']([o for o in bpy.context.visible_objects if o.type=='MESH' and 'Clapboard_' in o.name])
    @lru_cache(None)
    def wall_x(y):
        return helpers['side_x'](wall,y,5.3,east=False)
    finishes()
    parts=Parts()
    rng=random.Random(2711)
    facade(parts,(X,FRONT,0),(wall_x(FRONT)-.365,FRONT,0),3,(0,-1,0),rng,())
    facade(parts,(X,BACK,0),(X,FRONT,0),2,(-1,0,0),rng,(0,2))
    facade(parts,(wall_x(BACK)-.365,BACK,0),(X,BACK,0),2,(0,1,0),rng,())
    jambs(parts,wall_x,rng)
    roof(parts,wall_x,rng)
    curtains(parts)
    furniture(parts,rng)
    for obj in list(old.objects)+hood:
        bpy.data.objects.remove(obj,do_unlink=True)
    old.name='Veranda provenzale'
    parts.build(old,scene.objects['ExteriorHome'])
    bpy.context.view_layer.update()
