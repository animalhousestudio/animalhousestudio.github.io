"""Export one rest rig with four baked vertex palettes and record its cost."""

import hashlib
import json
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Matrix

PACKAGE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(PACKAGE))
from build_colony import PALETTES, linear_color


def bake_palette(mesh, colors, index):
    mantle, shine, belly, breast, patch, accent = map(linear_color, colors)
    graphite, reflection = map(linear_color, ("151120", "F6E8FF"))
    plumage = mesh.color_attributes["Piumaggio"].data
    details = mesh.color_attributes["Dettagli"].data
    attribute = mesh.attributes.new(f"_livrea{index}", "FLOAT_VECTOR", "POINT")

    def blend(a, b, weight):
        return tuple(x + (y - x) * weight for x, y in zip(a, b))

    for i, vertex in enumerate(attribute.data):
        bib, heat, ear, _ = plumage[i].color
        bare, stripe, sheen, _ = details[i].color
        shaded = blend(mantle, shine, sheen)
        gradient = blend(belly, blend(breast, patch, ear), heat)
        bill = blend(blend(graphite, reflection, sheen), accent, stripe)
        vertex.vector = blend(blend(shaded, gradient, bib), bill, bare)[:3]


def main():
    source = PACKAGE / "Pinguini_psichedelici.blend"
    assert Path(bpy.data.filepath).resolve() == source
    bpy.context.window.scene = bpy.data.scenes["01 • Livree"]
    rig = bpy.context.scene.objects["Ultravioletto"]
    model = rig.children[0]
    model.data = model.data.copy()
    # Keep authored weights and material roughness, but discard the Blender
    # shader graph after baking its per-vertex inputs.
    rig.matrix_world = Matrix.Identity(4)
    for bone in rig.pose.bones:
        bone.matrix_basis = Matrix.Identity(4)
    for i, (_, colors) in enumerate(PALETTES):
        bake_palette(model.data, colors, i)
    for attribute in list(model.data.color_attributes):
        model.data.color_attributes.remove(attribute)
    neutral = bpy.data.materials.new("Penguin")
    neutral.use_nodes = True
    neutral.node_tree.nodes.get("Principled BSDF").inputs["Roughness"].default_value = .55
    model.material_slots[0].material = neutral

    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    model.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.context.view_layer.update()
    dest = PACKAGE.parents[1] / "src/assets/models/props/penguin.glb"
    bpy.ops.export_scene.gltf(filepath=str(dest), export_format="GLB", use_selection=True,
                              export_animations=False, export_attributes=True,
                              export_cameras=False, export_lights=False)

    data = dest.read_bytes()
    size = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20:20 + size])
    [primitive] = [primitive for mesh in gltf["meshes"] for primitive in mesh["primitives"]]
    assert all(f"_LIVREA{i}" in primitive["attributes"] for i in range(len(PALETTES)))
    assert len(gltf["skins"]) == 1
    report = {
        "source": source.name,
        "sourceSha256": hashlib.sha256(source.read_bytes()).hexdigest(),
        "asset": dest.name,
        "sha256": hashlib.sha256(data).hexdigest(),
        "bytes": len(data),
        "triangles": gltf["accessors"][primitive["indices"]]["count"] // 3,
        "vertices": gltf["accessors"][primitive["attributes"]["POSITION"]]["count"],
        "bones": len(gltf["skins"][0]["joints"]),
        "vertexPalettes": [name for name, _ in PALETTES],
        "imageTextures": len(gltf.get("images", [])),
    }
    (PACKAGE / "runtime-export.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report))


if __name__ == "__main__":
    main()
