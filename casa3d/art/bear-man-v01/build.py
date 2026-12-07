"""Blender 5.2: -b --factory-startup --python-exit-code 1 --python build.py [-- --stills [--extra DIR]]."""

import hashlib
import json
import struct
import sys
from math import cos, exp, sin, sqrt, tau
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
CASA = HERE.parents[1]
REPO = CASA.parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
import model  # noqa: E402

FPS, FRAMES = 30, 96
SOURCE = HERE / "BearMan_v01.blend"
ATLAS = HERE / "atlante.jpg"
TARGET = CASA / "src/assets/models/props/bear-man.glb"
MAX_TRIANGLES = 12000


def args():
    return sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def collection(name, scene):
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


def hierarchy(J):
    order, pending = [], dict(J)
    while pending:
        for name, (_, _, parent) in list(pending.items()):
            if parent is None or parent in order:
                order.append(name)
                del pending[name]
    return order


def create_rig(group, J):
    armature = bpy.data.armatures.new("BearMan_Rig")
    rig = bpy.data.objects.new("BearMan", armature)
    group.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for name in hierarchy(J):
        head, tail, parent = J[name]
        bone = armature.edit_bones.new(name)
        bone.head, bone.tail = head, tail
        if parent:
            bone.parent = armature.edit_bones[parent]
        bone.use_deform = name != "root"
    bpy.ops.object.mode_set(mode="OBJECT")
    rig.show_in_front = True
    armature.display_type = "STICK"
    return rig


# ------------------------------------------------------------------ motion

def bump(t, centre, width):
    """Periodic Gaussian pulse on the unit loop."""
    return sum(exp(-((t - centre + k) / width) ** 2) for k in (-1, 0, 1))


def rot(pitch=0.0, roll=0.0, yaw=0.0):
    """Rotation in armature axes: pitch about X, roll about Y, yaw about Z."""
    return Matrix.Rotation(yaw, 3, "Z") @ Matrix.Rotation(pitch, 3, "X") @ Matrix.Rotation(roll, 3, "Y")


def idle(t):
    """Every term has period 1, so the last frame repeats the first."""
    w = tau * t
    breath = .5 - .5 * cos(w)
    sway = sin(w)
    look = .20 * sin(w - .5) + .05 * sin(2 * w + 1.0)
    nod = .075 * bump(t, .62, .055) - .02 * sin(w) + .015 * breath
    hips = (rot(pitch=.01 * sin(2 * w), roll=-.040 * sway, yaw=.025 * sin(w + .4)),
            Vector((.012 * sway, .003 * sin(2 * w), -.007 - .002 * sin(w) ** 2)))
    d = {
        "spine": rot(pitch=-.012 * breath, roll=.022 * sway),
        "chest": rot(pitch=-.016 * breath, roll=.014 * sway, yaw=-.012 * sin(w + .4)),
        "neck": rot(pitch=.3 * nod, roll=.01 * sway, yaw=.35 * look),
        "head": rot(pitch=.7 * nod, roll=.025 * sin(w + 1.1), yaw=.65 * look),
    }
    for sign, side, at, amp in ((1, "L", .30, .50), (-1, "R", .80, .38)):
        flick = amp * (bump(t, at, .022) - .35 * bump(t, at + .05, .03))
        d[f"ear.{side}"] = rot(roll=-sign * (flick + .03 * breath), yaw=sign * .35 * flick)
        d[f"shoulder.{side}"] = rot(roll=-sign * .022 * breath)
        d[f"upper_arm.{side}"] = rot(pitch=.03 * sin(w + .9 + sign * .3), roll=.025 * sin(w - .7))
        d[f"forearm.{side}"] = rot(pitch=-.035 * (.5 + .5 * sin(w + 1.3 + sign * .4)))
        d[f"hand.{side}"] = rot(pitch=-.03 * sin(w + 1.8), roll=sign * .03 * sin(w + 2.2))
    return hips, d


def two_bone(root, goal, hint, upper, lower):
    ray = goal - root
    distance = min(ray.length, upper + lower - 1e-5)
    direction = ray.normalized()
    pole = (hint - direction * direction.dot(hint)).normalized()
    along = (distance ** 2 + upper ** 2 - lower ** 2) / (2 * distance)
    return root + direction * along + pole * sqrt(max(0.0, upper ** 2 - along ** 2))


def aim(rest, head, tip, rest_direction):
    m = (rest_direction.rotation_difference(tip - head).to_matrix() @ rest.to_3x3()).to_4x4()
    m.translation = head
    return m


def solve(rig, rest, order, t):
    (hips_rot, hips_offset), deltas = idle(t)
    basis = {}
    for name in order:
        r3 = rest[name].to_3x3()
        m = hips_rot if name == "hips" else deltas.get(name, Matrix.Identity(3))
        b = (r3.inverted() @ m @ r3).to_quaternion().to_matrix().to_4x4()
        if name == "hips":
            b.translation = r3.inverted() @ hips_offset
        basis[name] = b
    pose = {}

    def chain(name):
        bone = rig.data.bones[name]
        if bone.parent is None:
            return rest[name].copy()
        return pose[bone.parent.name] @ rest[bone.parent.name].inverted() @ rest[name]

    for name in order:
        if not name.startswith(("thigh.", "shin.", "foot.")):
            pose[name] = chain(name) @ basis[name]
    for side in "LR":
        thigh, shin, foot = f"thigh.{side}", f"shin.{side}", f"foot.{side}"
        hip_rest, knee_rest, ankle = (rest[n].translation for n in (thigh, shin, foot))
        hip = chain(thigh).translation
        knee = two_bone(hip, ankle, knee_rest - (hip_rest + ankle) / 2,
                        (knee_rest - hip_rest).length, (ankle - knee_rest).length)
        pose[thigh] = aim(rest[thigh], hip, knee, knee_rest - hip_rest)
        basis[thigh] = chain(thigh).inverted() @ pose[thigh]
        pose[shin] = aim(rest[shin], knee, ankle, ankle - knee_rest)
        basis[shin] = chain(shin).inverted() @ pose[shin]
        pose[foot] = rest[foot].copy()
        basis[foot] = chain(foot).inverted() @ pose[foot]
    return basis, pose


def animate(rig, scene):
    rest = {b.name: b.matrix_local.copy() for b in rig.data.bones}
    order = hierarchy({b.name: (0, 0, b.parent.name if b.parent else None) for b in rig.data.bones})
    data = rig.animation_data_create()
    previous, drift = {}, 0.0
    for frame in range(1, FRAMES + 2):
        basis, pose = solve(rig, rest, order, (frame - 1) / FRAMES)
        for side in "LR":
            tip = pose[f"shin.{side}"] @ Vector((0, rig.data.bones[f"shin.{side}"].length, 0))
            drift = max(drift, (tip - rest[f"foot.{side}"].translation).length)
        for name in order:
            if name == "root":
                continue
            pb = rig.pose.bones[name]
            pb.rotation_mode = "QUATERNION"
            q = basis[name].to_quaternion()
            if name in previous and q.dot(previous[name]) < 0:
                q.negate()
            previous[name] = q
            pb.rotation_quaternion = q
            pb.keyframe_insert("rotation_quaternion", frame=frame, group=name)
            if name == "hips":
                pb.location = basis[name].translation
                pb.keyframe_insert("location", frame=frame, group=name)
    action, slot = data.action, data.action_slot
    action.name = "Idle"
    for fc in action.layers[0].strips[0].channelbag(slot).fcurves:
        for key in fc.keyframe_points:
            key.interpolation = "LINEAR"
    scene.frame_start, scene.frame_end = 1, FRAMES + 1
    assert drift < 1e-4, f"ankle drift {drift}"
    return drift


# ------------------------------------------------------------------ studio

def place(obj, position, target):
    obj.location = position
    obj.rotation_euler = (Vector(target) - Vector(position)).to_track_quat("-Z", "Y").to_euler()


def studio(scene):
    group = collection("Studio", scene)
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (.135, .150, .165, 1)
    bg.inputs[1].default_value = .5
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
    floor = bpy.context.object
    floor.name = "Pavimento"
    for c in floor.users_collection:
        c.objects.unlink(floor)
    group.objects.link(floor)
    mat = bpy.data.materials.new("Pavimento")
    mat.use_nodes = True
    mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.08, .075, .07, 1)
    mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .9
    floor.data.materials.append(mat)

    def area(name, position, target, watts, size, color):
        light = bpy.data.lights.new(name, "AREA")
        light.energy, light.size, light.color = watts, size, color
        obj = bpy.data.objects.new(name, light)
        group.objects.link(obj)
        place(obj, position, target)

    area("Chiave", (-2.2, -3.0, 3.6), (0, 0, 1.2), 560, 2.2, (1, .90, .78))
    area("Riempimento", (3.2, -2.4, 1.8), (0, 0, 1.1), 160, 3.0, (.78, .86, 1))
    area("Controluce", (1.2, 3.2, 3.0), (0, 0, 1.4), 450, 2.0, (.85, .92, 1))

    def camera(name, lens, position, target):
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name))
        cam.data.lens = lens
        group.objects.link(cam)
        k = model.HEIGHT_SCALE
        place(cam, (position[0] * k, position[1] * k, position[2] * k), (target[0], target[1] * k, target[2] * k))
        return cam

    return {
        "ritratto": camera("Ritratto", 85, (.95, -1.45, 1.74), (0, -.07, 1.60)),
        "figura": camera("Figura", 75, (2.0, -3.75, 1.15), (0, -.02, .93)),
        "profilo": camera("Profilo", 75, (4.2, -.05, .98), (0, -.03, .93)),
        "testa-fianco": camera("Testa fianco", 95, (1.35, -.15, 1.68), (0, -.08, 1.63)),
        "testa-fronte": camera("Testa fronte", 95, (.05, -1.65, 1.68), (0, -.08, 1.62)),
        "schiena": camera("Schiena", 75, (-1.9, 3.8, 1.15), (0, .02, .93)),
        "mani": camera("Mani", 80, (1.1, -1.2, .95), (.2, 0, .85)),
    }


def render(scene, camera, path, frame=1, size=(768, 1024)):
    scene.frame_set(frame)
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


# ------------------------------------------------------------------ export

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def read_glb(path):
    payload = Path(path).read_bytes()
    length = struct.unpack_from("<I", payload, 12)[0]
    return payload, json.loads(payload[20:20 + length])


def manifest(obj, image, budget):
    payload, doc = read_glb(TARGET)
    primitives = [p for m in doc["meshes"] for p in m["primitives"]]
    assert len(doc["meshes"]) == len(primitives) == len(doc["skins"]) == 1
    assert len(doc["materials"]) == len(doc.get("textures", [])) == len(doc.get("images", [])) == 1
    assert "baseColorTexture" in doc["materials"][0]["pbrMetallicRoughness"]
    assert not doc.get("cameras") and "KHR_lights_punctual" not in doc.get("extensions", {})
    prim = primitives[0]
    assert {"POSITION", "NORMAL", "TEXCOORD_0", "COLOR_0", "JOINTS_0", "WEIGHTS_0"} <= prim["attributes"].keys()
    acc = doc["accessors"]
    position = acc[prim["attributes"]["POSITION"]]
    triangles = acc[prim["indices"]]["count"] // 3
    assert triangles <= MAX_TRIANGLES, triangles
    clips = [{"name": a["name"], "duration": round(max(acc[s["input"]]["max"][0] for s in a["samplers"]), 4)}
             for a in doc.get("animations", [])]
    assert [c["name"] for c in clips] == ["Idle"] and abs(clips[0]["duration"] - FRAMES / FPS) < 1e-3, clips
    bones = [doc["nodes"][j]["name"] for j in doc["skins"][0]["joints"]]
    roots = [doc["nodes"][n]["name"] for n in doc["scenes"][doc.get("scene", 0)]["nodes"]]
    meshes = [n["name"] for n in doc["nodes"] if "mesh" in n]
    result = {
        "asset": "bear-man-v01",
        "blender": bpy.app.version_string,
        "source": {"path": SOURCE.relative_to(REPO).as_posix(), "sha256": sha(SOURCE)},
        "atlas": {"path": ATLAS.relative_to(REPO).as_posix(), "sha256": sha(ATLAS)},
        "glb": {"path": TARGET.relative_to(REPO).as_posix(), "sha256": sha(TARGET), "bytes": len(payload)},
        "sceneRoots": roots,
        "meshNodes": meshes,
        "primitives": 1,
        "triangles": triangles,
        "vertices": position["count"],
        "materials": 1,
        "textures": [{"name": image.name, "mimeType": doc["images"][0].get("mimeType"),
                      "size": list(image.size)}],
        "vertexColors": "COLOR_0 = occlusione ambientale per vertice (moltiplica l'atlante)",
        "bones": bones,
        "boneCount": len(bones),
        "clips": clips,
        "units": "metres",
        "height_m": round(position["max"][1], 4),
        "restBounds_m": {"min": [round(v, 4) for v in position["min"]],
                         "max": [round(v, 4) for v in position["max"]]},
        "forward": "+Z",
        "up": "+Y",
        "trianglesPerPart": budget,
    }
    (HERE / "runtime-export.json").write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    return result


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.unit_settings.system = "METRIC"
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "AgX"
    scene.render.image_settings.file_format = "PNG"
    group = collection("BearMan", scene)

    B = model.build()
    J = model.joints()
    J.update(B.joints)
    rig = create_rig(group, J)
    budget = {name: tris for name, (_, tris) in B.parts.items()}
    total = sum(budget.values())
    print("triangles per part", budget, "total", total)
    assert total <= MAX_TRIANGLES, total
    for weights in B.weights:
        assert 0 < len(weights) <= 4 and abs(sum(weights.values()) - 1) < 1e-6
    image = model.paint_atlas(B, ATLAS)
    obj = model.create_object(B, rig, group, image)
    drift = animate(rig, scene)
    print("max ankle drift during Idle (m)", drift)
    cameras = studio(scene)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    scene.frame_set(1)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE))

    options = args()
    if "--stills" in options:
        out = HERE / "dopo"
        out.mkdir(exist_ok=True)
        for name in ("ritratto", "figura", "profilo"):
            render(scene, cameras[name], out / f"{name}.png")
        render(scene, cameras["testa-fronte"], out / "testa-fronte.png", size=(640, 640))
        if "--extra" in options:
            extra = Path(options[options.index("--extra") + 1])
            extra.mkdir(parents=True, exist_ok=True)
            for name in ("testa-fianco", "testa-fronte", "schiena", "mani"):
                render(scene, cameras[name], extra / f"{name}.png", size=(640, 640))
            render(scene, cameras["ritratto"], extra / "ritratto-orecchio.png", frame=30)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    scene.frame_set(1)
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(TARGET), export_format="GLB", use_selection=True, export_apply=True,
        export_yup=True, export_texcoords=True, export_normals=True, export_tangents=False,
        export_materials="EXPORT", export_image_format="AUTO", export_jpeg_quality=90,
        export_vertex_color="ACTIVE", export_skins=True, export_influence_nb=4,
        export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True,
        export_frame_step=1, export_anim_slide_to_zero=True, export_optimize_animation_size=True,
        export_cameras=False, export_lights=False, export_extras=False, export_morph=False)
    print(json.dumps(manifest(obj, image, budget), indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
