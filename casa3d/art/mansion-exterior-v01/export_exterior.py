"""Export the visible geometry of the approved exterior Blender scene."""
import hashlib
import json
from pathlib import Path

import bpy

package = Path(__file__).resolve().parent
source = package / 'casa-esterno-veranda-blu.blend'
destination = package.parents[1] / 'src/assets/models/mansion-exterior-v01.glb'
assert Path(bpy.data.filepath).resolve() == source

items = [
    obj for obj in bpy.context.scene.objects
    if obj.type in {'MESH', 'EMPTY'} and obj.visible_get() and not obj.hide_render
    and not any('Presentation' in c.name or 'Review_Views' in c.name for c in obj.users_collection)
]

def interior_only(name):
    return (
        name.startswith(('M10_Elevator_', 'M10_Lift_', 'M05_Elevator_', 'M08_Entry_InnerCasing'))
        or name.startswith(('M03_Portal_RecessedPanel_Inside', 'M03_Portal_PanelField_Inside'))
    )

def runtime_owned(obj):
    while obj is not None:
        if obj.name == 'EntryVideoIntercom':
            return True
        obj = obj.parent
    return False

def triangles(objects):
    graph = bpy.context.evaluated_depsgraph_get()
    count = 0
    for obj in objects:
        if obj.type == 'MESH':
            mesh = obj.evaluated_get(graph).data
            mesh.calc_loop_triangles()
            count += len(mesh.loop_triangles)
    return count

removed = [obj for obj in items if interior_only(obj.name)]
interactive = [obj for obj in items if runtime_owned(obj)]
kept = [obj for obj in items if obj not in removed and obj not in interactive]
names = {obj.name for obj in kept}
assert 'VerandaClosure' in names and 'EntryRailPost' in names
assert {'AuthoredEntrySteps', 'EntryDoorPivot_Left', 'EntryDoorPivot_Right'} <= names
assert any(name.startswith('Provence |') for name in names)
assert any(name.startswith('Fornace |') for name in names)
assert 'ObservatoryShutter' not in names
source_triangles = triangles(items)
removed_triangles = triangles(removed)

# The dome meridians are thin eight-sided tubes with dense runs of nearly
# coplanar faces. Dissolve only within these tubes, with material/UV boundaries
# protected. Their intersections and the glass dome itself are untouched.
bpy.ops.object.select_all(action='DESELECT')
for obj in kept:
    if obj.name.startswith('M01_Reuse_CURVE_Dome_Meridian'):
        modifier = obj.modifiers.new('Reduce redundant faces on dome ribs', 'DECIMATE')
        modifier.decimate_type = 'DISSOLVE'
        modifier.angle_limit = .07
        modifier.delimit = {'MATERIAL', 'UV', 'SHARP'}
    obj.hide_set(False)
    obj.select_set(True)
bpy.context.view_layer.update()
export_triangles = triangles(kept)

# Bake evaluated geometry as in the v10 export, including the authored weathering.
graph = bpy.context.evaluated_depsgraph_get()
for obj in kept:
    if obj.type == 'MESH' and obj.modifiers:
        obj.data = bpy.data.meshes.new_from_object(obj.evaluated_get(graph),
            preserve_all_data_layers=True, depsgraph=graph)
        obj.modifiers.clear()
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=str(destination), export_format='GLB',
    use_selection=True, export_apply=False, export_extras=False,
    export_cameras=False, export_lights=False)

report = {
    'source': source.name,
    'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(),
    'asset': destination.name,
    'sha256': hashlib.sha256(destination.read_bytes()).hexdigest(),
    'bytes': destination.stat().st_size,
    'sourceTriangles': source_triangles,
    'exportTriangles': export_triangles,
    'removedInteriorTriangles': removed_triangles,
    'dissolvedDomeTriangles': source_triangles - removed_triangles - triangles(interactive) - export_triangles,
    'omittedInteractiveNodes': sorted(obj.name for obj in interactive),
    'omittedNodes': sorted(obj.name for obj in removed),
    'hiddenMeshNodes': sum(obj.type == 'MESH' and not obj.visible_get() for obj in bpy.context.scene.objects),
    'meshNodes': sum(obj.type == 'MESH' for obj in kept),
}
(package / 'manifest.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
