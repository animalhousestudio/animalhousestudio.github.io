"""Seconda revisione della Casa Lince, applicabile al master con quattro finestre."""
from math import cos, radians, sin, pi
from pathlib import Path
from runpy import run_path

import bpy
from mathutils import Matrix, Vector


base = run_path(str(Path(__file__).with_name('casa_lince.py')))
Joinery, crown = base['Joinery'], base['crown']
OAK, LIGHT, WALNUT = base['OAK'], base['TRIM'], 'M03_Antique_Walnut'
BRICK, GLASS, SLATE = base['BRICK'], base['GLASS'], base['SLATE']
BRASS, BRONZE = base['BRASS'], base['BRONZE']
LOW, HIGH = 18.55, 21.39
CENTER, HALF = 2.64, 1.26


def face(x, z, depth=0):
    p = crown((x, -6.11, z))
    p.y -= depth
    return p


def board(item, outline, front, back, mat):
    item.prism([face(x,z,front) for x,z in outline],
               [face(x,z,back) for x,z in outline], mat)


def strip(item, left, right, bottom, top, front, back, mat):
    board(item, [(left,bottom),(right,bottom),(right,top),(left,top)], front,back,mat)


def facade(collection, root):
    wall = Joinery()
    edges = sorted({-7.5, 7.5, 0, *[s*v for s in (-1,1) for v in
        (.69,CENTER-HALF,CENTER,CENTER+HALF,5.1,6.35)]})
    for a,b in zip(edges,edges[1:]):
        window = abs(abs((a+b)/2)-CENTER)<HALF
        spans = [(17.18,LOW),(HIGH,22.25)] if window else [(17.18,22.25)]
        for bottom,top in spans:
            strip(wall,a,b,bottom,top,0,-.31,BRICK)
    obj = wall.finish('Facciata a due aperture',collection,root)
    mesh=obj.data
    uv=mesh.uv_layers.new(name='Corsi')
    for poly in mesh.polygons:
        for loop in poly.loop_indices:
            p=mesh.vertices[mesh.loops[loop].vertex_index].co
            uv.data[loop].uv=(p.x/3.95,(p.z-.006)/2.5488)

    for side in (-1,1):
        x=side*CENTER
        l,r=x-HALF,x+HALF
        sash=Joinery()
        # A recessed casement and a substantial sill, with independent panes.
        strip(sash,l,r,LOW,HIGH,-.15,-.19,GLASS)
        for a,b in ((l,l+.115),(r-.115,r),(x-.048,x+.048)):
            strip(sash,a,b,LOW,HIGH,.025,-.18,WALNUT)
        for z,h in ((LOW,.10),(HIGH-.12,.12),(HIGH-.86,.055)):
            strip(sash,l,r,z,z+h,.028,-.16,OAK)
        for a,b in ((l-.10,l+.02),(r-.02,r+.10)):
            strip(sash,a,b,LOW-.02,HIGH+.095,.085,-.04,OAK)
        strip(sash,l-.14,r+.14,HIGH-.005,HIGH+.13,.105,-.04,WALNUT)
        strip(sash,l-.26,r+.26,LOW-.21,LOW,.78,-.19,OAK)
        strip(sash,l-.30,r+.30,LOW-.055,LOW+.02,.82,-.18,LIGHT)
        for px in (l+.25,r-.25):
            board(sash,[(px-.13,LOW-.55),(px+.13,LOW-.55),(px+.17,LOW-.19),(px-.17,LOW-.19)],
                  .37,-.06,WALNUT)
        obj=sash.finish('Finestra '+('ovest' if side<0 else 'est'),collection,root)
        mesh=obj.data
        uv=mesh.uv_layers.new(name='Vetro')
        xmin=face(l,LOW).x
        width=face(r,LOW).x-xmin
        for poly in mesh.polygons:
            if mesh.materials[poly.material_index].name==GLASS:
                for loop in poly.loop_indices:
                    p=mesh.vertices[mesh.loops[loop].vertex_index].co
                    uv.data[loop].uv=((p.x-xmin)/width,(p.z-LOW)/(HIGH-LOW))

    window_shutters(collection, root)


def window_shutters(collection, root):
    """Four planar leaves on vertical pintles, each sized to close half its sash."""
    up = Vector((0, 0, 1))
    iron = 'House_PatinatedIron'
    height = HIGH - LOW - .10
    for side in (-1,1):
        center = side * CENTER
        jambs = [face(center+d*(HALF+.045), LOW+.065, .14) for d in (-1,1)]
        width = (jambs[1]-jambs[0]).length/2 - .022
        window = 'est' if side>0 else 'ovest'
        for direction, hinge in zip((-1,1), jambs):
            leaf = Joinery()
            x = center+direction*(HALF+.045)
            tangent = (face(x+.03,LOW)-face(x-.03,LOW)).normalized()
            normal = tangent.cross(up)
            # The inner pair stands farther from the curved wall, clearing the centre pier.
            angle = radians(38 if direction != side else 19)
            along = direction*tangent*cos(angle) + normal*sin(angle)
            front = normal*cos(angle) - direction*tangent*sin(angle)

            def at(u,z,d):
                return hinge + along*u + up*z + front*d

            def rail(a,b,z0,z1,depth=.104,material=WALNUT):
                rect = ((a,z0),(b,z0),(b,z1),(a,z1))
                leaf.prism([at(u,z,depth) for u,z in rect],
                           [at(u,z,.014) for u,z in rect],material)

            start,end = .035,width
            stile = .098
            rail(start,start+stile,0,height)
            rail(end-stile,end,0,height)
            left,right = start+stile,end-stile
            rail(left,right,0,.165)
            rail(left,right,height-.142,height)
            mid = height*.48
            rail(left,right,mid-.043,mid+.043,.098)
            for lo,hi in ((.165,mid-.043),(mid+.043,height-.142)):
                pitch = (hi-lo)/6
                for i in range(6):
                    z = lo+i*pitch
                    # Louvres slope out at the bottom, leaving a narrow gap.
                    section = ((z+.012,.112),(z+.027,.14),
                               (z+pitch-.012,.048),(z+pitch-.026,.020))
                    leaf.prism([at(left-.009,h,d) for h,d in section],
                               [at(right+.009,h,d) for h,d in section],OAK)
            for z in (.39,height-.39):
                pintle = hinge+up*z
                leaf.beam(pintle-up*.093,pintle+up*.093,.037,.037,iron,8)
                leaf.beam(pintle-up*.062,face(x,LOW+.065+z-.062,.06),.030,.030,iron,6)
                leaf.beam(pintle+up*.022,at(start+.065,z+.022,.057),.029,.029,iron,6)
            label = 'destra' if direction>0 else 'sinistra'
            leaf.finish(f'Persiana {window} {label}',collection,root)


def ear(side, collection, root):
    part=Joinery()
    # Coordinates on the gable. t rises to the tuft, u crosses the carved field.
    # The upper ends curve outwards, with a deeper pitched return into the roof.
    def pos(u,t,depth=0):
        a = Vector((3.11,-7.12,23.16))
        b = Vector((7.84,-4.80,22.27))
        tip = Vector((6.82,-5.76,27.45))
        p = a.lerp(b,u).lerp(tip,t)
        p.x -= (.34+.05*u)*sin(pi*t)
        return Vector((side*p.x,p.y-depth,p.z))

    back=Vector((0,3.54,-.54))
    levels=(0,.25,.5,.75,1)
    perimeter = [pos(0,t) for t in levels]+[pos(1,t) for t in reversed(levels[:-1])]
    part.prism(perimeter,[p+back for p in perimeter],WALNUT)
    for u in (0,1):
        for t0,t1 in zip(levels,levels[1:]):
            a,b=pos(u,t0,.15),pos(u,t1,.15)
            roof=[a,b,b+back,a+back]
            part.prism(roof,[p+Vector((0,0,.14)) for p in roof],SLATE)
            part.beam(a,b,.12,.12,OAK)
            part.beam(a+Vector((0,-.06,.035)),b+Vector((0,-.06,.035)),.037,.037,LIGHT,6)
    part.beam(pos(0,0,.13),pos(1,0,.13),.115,.115,OAK)
    # Vertical field of marquetry. Dark margins separate the five tapered staves.
    for j in range(5):
        l,r=.105+j*.158,.105+(j+1)*.158-.012
        for t0,t1 in ((.075,.44),(.44,.77)):
            field=[pos(l,t0,.048),pos(r,t0,.048),pos(r,t1,.048),pos(l,t1,.048)]
            part.prism(field,[p+Vector((0,.042,0)) for p in field],OAK if j%2==0 else 'House_OiledOak')

    # Paired lancet leaves. The raised keel and two wood tones make the carving
    # catch light from either side. Each stem grows from the same central vein.
    for t0,height,spread in ((.15,.22,.33),(.31,.22,.30),(.47,.20,.26)):
        for s in (-1,1):
            left,right,ridge=[],[],[]
            for k in range(7):
                f=k/6
                u=.5+s*spread*(sin(f*pi/2)**.88)
                t=t0+height*f**1.3
                width=.061*sin(pi*f)
                left.append(pos(u-width,t,.073))
                right.append(pos(u+width,t,.073))
                ridge.append(pos(u,t,.08+.058*sin(pi*f)))
            for k in range(6):
                for flank,mat in ((left,LIGHT),(right,'AVIARY_Left_Wood')):
                    points=[flank[k],flank[k+1],ridge[k+1],ridge[k]]
                    part.solid(points,[(0,1,2),(0,2,3)],mat)
    for t0,t1 in zip((.1,.3,.5,.69),(.3,.5,.69,.79)):
        part.beam(pos(.5,t0,.095),pos(.5,t1,.095),.043,.03,LIGHT,6)

    # A single small amber lozenge set into the lower rail.
    for width,height,depth,mat in ((.093,.072,.118,BRONZE),(.061,.047,.14,GLASS)):
        gem=[pos(.5-width,.15,depth),pos(.5,.15-height,depth),
             pos(.5+width,.15,depth),pos(.5,.15+height,depth)]
        part.prism(gem,[p+Vector((0,.03,0)) for p in gem],mat)
    tip=pos(.5,1)
    for j in range(3):
        points=[tip+Vector((side*dx,dy,dz)) for dx,dy,dz in (
            (0,-.06,.03),(.065+.025*j,-.07,.42),(.18+.15*j,-.04,.94),
            (.40+.22*j,.02,1.36),(.69+.26*j,.08,1.49-.04*j))]
        for i,(a,b) in enumerate(zip(points,points[1:])):
            radii=(.064,.060,.045,.025,.005)
            part.beam(a,b,radii[i],radii[i+1],BRASS,6)
    part.finish('Orecchio intarsiato '+('ovest' if side<0 else 'est'),collection,root)


def apply():
    root=bpy.data.objects['ExteriorHome']
    names=('M04_WindowBox','M04_WindowBox001','M04_WindowFlowers','M04_WindowFlowers001')
    assert 'Lince intarsiata' not in bpy.data.collections and 'Lince | Abbaino est' in bpy.data.objects
    for obj in bpy.context.scene.objects:
        if (obj.name.startswith(('M03_FrontBay_','M01_GrandBalcony_','M03_Balcony_','Lince | Abbaino '))
            or obj.name in ('Lince | Persiane a guancia','M04_Cat_WindowSeat001')
            or (obj.parent and obj.parent.name in names)):
            obj.hide_set(True)
            obj.hide_render=True
    collection=bpy.data.collections.new('Lince intarsiata')
    bpy.context.scene.collection.children.link(collection)
    facade(collection,root)
    for side in (-1,1):
        ear(side,collection,root)
    cat=bpy.data.objects['M04_WindowCat_Ginger']
    old_center=Vector((6.38,-5.29,18.26))
    perch=face(CENTER+.25,LOW+.022,.39)
    cat.matrix_world=Matrix.Translation(perch-old_center)@cat.matrix_world
    bpy.context.view_layer.update()
