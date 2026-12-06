"""Blue fired-brick canopy finish and a higher cap on the existing observatory."""
import struct
import tempfile
import zlib
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import convex_hull_2d


BLUE = 'Fornace | Laterizio blu'
BRICK = 'Fornace | Laterizio a mano'


def fired_blue():
    # Preserve the brick faces, mortar, grain and baked edge relief of the original.
    mat = bpy.data.materials[BRICK].copy()
    mat.name = BLUE
    mat.diffuse_color = (.054,.128,.239,1)
    node = next(n for n in mat.node_tree.nodes if n.type=='TEX_IMAGE')
    source = node.image
    w,h = source.size
    buf = np.empty(w*h*4,dtype=np.float32)
    source.pixels.foreach_get(buf)
    rgb=buf.reshape(h,w,4)[:,:,:3]*255
    red,green,blue=rgb.transpose(2,0,1)
    joint=np.clip((.46-(red-green)/np.maximum(red,1))/.25,0,1)
    # Cobalt in the exposed centres, ink blue on the darker fired edges.
    clay=np.stack((37+.62*(red-156),76+.74*(red-156),122+.85*(red-156)),axis=-1)
    mortar=np.stack((106+.6*(green-128),115+.64*(green-128),124+.60*(blue-106)),axis=-1)
    pixels=np.uint8(np.clip(clay*(1-joint[:,:,None])+mortar*joint[:,:,None],0,255))
    def chunk(name,data):
        return struct.pack('>I',len(data))+name+data+struct.pack('>I',zlib.crc32(name+data))
    data=b''.join(b'\0'+row.tobytes() for row in pixels[::-1])
    with tempfile.TemporaryDirectory() as folder:
        path=Path(folder)/'laterizio-blu.png'
        path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+
                         chunk(b'IDAT',zlib.compress(data,9))+chunk(b'IEND',b''))
        image=bpy.data.images.load(str(path))
        image.pack()
        image.filepath='//laterizio-blu.png'
        node.image=image
    mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.71
    return mat


def finish_slopes(obj,mat,gable=False,bay=False,raised=False):
    """Lay the bond along the eaves; keep fascia, soffits and joinery in place."""
    if obj.data.users>1:
        obj.data=obj.data.copy()
    mesh=obj.data
    world=obj.matrix_world
    xyz=[world@v.co for v in mesh.vertices]
    index=len(mesh.materials)
    mesh.materials.append(mat)
    uv=mesh.uv_layers.active or mesh.uv_layers.new(name='Corsi')
    uv.active_render=True
    axis=world.to_3x3().inverted_safe().transposed()
    normals=[(axis@f.normal).normalized() for f in mesh.polygons]
    selected=[f for f,n in zip(mesh.polygons,normals) if n.z>.28]
    assert selected, obj.name
    if raised:
        # Clear the oak drip moulding with the same shallow build-up as the former slates.
        upper={i for f in selected for i in f.vertices}
        inv=world.inverted_safe()
        for i in upper:
            p=xyz[i].copy()
            p.z+=.082
            mesh.vertices[i].co=inv@p
    # Area-weighting in world coordinates also works with the imported nonuniform scales.
    slopes=Vector((0,0,0))
    for f in selected:
        a,*rest=[xyz[i] for i in f.vertices]
        for b,c in zip(rest,rest[1:]):
            n=(b-a).cross(c-a)
            if n.z<0: n.negate()
            slopes+=n
    normal=slopes.normalized()
    along=Vector((1,0,0)) if gable else Vector((-normal.y,normal.x,0)).normalized()
    if along.length<.05: along=Vector((1,0,0))
    if along.x<-.01: along.negate()
    uphill=normal.cross(along).normalized()
    for f in selected:
        n=normals[f.index]
        f.material_index=index
        if bay:
            along=Vector((-n.y,n.x,0)).normalized() if n.z<.98 else Vector((0,1,0))
            uphill=n.cross(along).normalized()
        for li in f.loop_indices:
            p=xyz[mesh.loops[li].vertex_index]
            v=p.z/.65 if gable else p.dot(uphill)
            uv.data[li].uv=(p.dot(along)/3.52,v/2.22)
    mesh.update()


def bay_cap(tiles,root):
    # This hipped canopy was made solely of individual shingles. Recover its
    # four corners at the eaves and at the head, keeping the sloping facets.
    pts=[o.matrix_world@v.co for o in tiles for v in o.data.vertices]
    z0=min(p.z for p in pts)
    z1=max(p.z for p in pts)
    def corners(z):
        plan=[p.xy for p in pts if abs(p.z-z)<.052]
        hull=[plan[i] for i in convex_hull_2d(plan)]
        while len(hull)>4:
            smallest=min(range(len(hull)),key=lambda i:
                abs((hull[i]-hull[i-1]).cross(hull[(i+1)%len(hull)]-hull[i-1])))
            hull.pop(smallest)
        first=min(range(4),key=lambda i:hull[i].y)
        return [Vector((*hull[(first+i)%4],z)) for i in range(4)]
    lower,upper=corners(z0),corners(z1)
    pts=lower+upper
    faces=[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
    mesh=bpy.data.meshes.new('Falde del bovindo')
    mesh.from_pydata(pts,[],faces)
    mesh.materials.append(bpy.data.materials['CURVE_Slate_BlueGrey'])
    mesh.update()
    obj=bpy.data.objects.new('Fornace | Tettoia del bovindo',mesh)
    root.users_collection[0].objects.link(obj)
    obj.parent=root
    obj.matrix_parent_inverse=root.matrix_world.inverted()
    bpy.context.view_layer.update()
    return obj


def apply():
    assert BLUE not in bpy.data.materials and bpy.data.collections.get('Aggetto del primo piano')
    roofs=[bpy.data.objects['M01_Reuse_EXT_Canopy_'+place] for place in (
        'FrontLeft','FrontRight','RightLower','RightUpper','BackLow','BackHigh')]
    gables=[bpy.data.objects[name] for name in ('M03_Portal_Hood','M03_Bridge_Roof',
        'M03_Rear_WindowHood','M04_WestPassage_Assembly001_2')]
    coverings=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.visible_get() and
               (o.name.startswith(('EXT_Canopy_','EXT_Bay_CapShingles')) or o.name.endswith('_ArdesiaBlu'))
               and any(s.name.startswith('Ardesia blu ') for s in o.material_slots)]
    bay=[o for o in coverings if o.name.startswith('EXT_Bay_CapShingles')]
    assert len(bay)==3 and len(coverings)==23
    cap=bay_cap(bay,bpy.data.objects['ExteriorHome'])
    mat=fired_blue()
    for o in roofs+gables+[cap]:
        finish_slopes(o,mat,gable=o in gables,bay=o==cap,raised=o in roofs)
    for o in coverings:
        o.hide_set(True)
        o.hide_render=True

    dome=bpy.data.objects['M01_Reuse_ObsDome_Curved']
    spring=min((dome.matrix_world@v.co).z for v in dome.data.vertices)
    ribs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.visible_get()
          and o.name.startswith(('M01_Reuse_CURVE_Dome_Meridian_','M03_Dome_ApertureLip'))]
    assert len(ribs)==25
    for o in [dome,*ribs]:
        if o.data.users>1:
            o.data=o.data.copy()
        world=o.matrix_world.copy()
        inv=world.inverted_safe()
        for v in o.data.vertices:
            p=world@v.co
            p.z=spring+1.45*(p.z-spring)
            v.co=inv@p
        o.data.update()
    bpy.context.view_layer.update()
