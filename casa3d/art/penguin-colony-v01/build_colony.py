"""Build the editable Blender source and two review stills.

Run with blender --background --factory-startup --python-exit-code 1 --python build_colony.py.
The mesh faces -Y, Z is up and the soles are at Z=0 in the rest pose.
"""

import hashlib
import json
import math
import random
from pathlib import Path

import bpy
from mathutils import Vector


OUT = Path(__file__).resolve().parent
FPS = 24
LOOP = 432

# Mantle, mantle sheen, belly, upper breast, auricular patch, bill line.
PALETTES = (
    ("Ultravioletto", ("231139", "632FB5", "B2FCE0", "08CACA", "F130B7", "FC659E")),
    ("Mandarino", ("44132E", "982D58", "FFDBAB", "FF8418", "FC3350", "FF9567")),
    ("Acido", ("0B3C37", "16826D", "E2F8C0", "83D80D", "F0EF22", "A8ED4E")),
    ("Iridescente", ("142351", "3552B6", "EAC7FF", "A653FF", "F95489", "FA6EAB")),
)

BONES = {
    "Corpo": ((0, 0, .38), (0, 0, .93), None),
    "Testa": ((0, -.024, .907), (0, -.095, 1.15), "Corpo"),
    "Pinna.L": ((.181, .006, .817), (.438, .125, .304), "Corpo"),
    "Pinna.R": ((-.181, .006, .817), (-.438, .125, .304), "Corpo"),
    "Zampa.L": ((.095, -.026, .043), (.095, -.177, .043), None),
    "Zampa.R": ((-.095, -.026, .043), (-.095, -.177, .043), None),
}


def clamp(value):
    return max(0, min(1, value))


def smooth(low, high, value):
    t = clamp((value - low) / (high - low))
    return t * t * (3 - 2 * t)


def radians(degrees):
    return math.radians(degrees)


def linear_color(hex_rgb):
    srgb = [int(hex_rgb[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in srgb) + (1,)


class PenguinMesh:
    def __init__(self):
        self.points = []
        self.faces = []
        self.feathers = []
        self.details = []
        self.skin = []

    def point(self, xyz, feather, detail, skin):
        self.points.append(xyz)
        self.feathers.append((*feather, 1))
        self.details.append((*detail, 1))
        self.skin.append(skin)
        return len(self.points) - 1

    def skin_rings(self, rings):
        self.faces.append(tuple(reversed(rings[0])))
        for lower, upper in zip(rings, rings[1:]):
            for i, a in enumerate(lower):
                j = (i + 1) % len(lower)
                self.faces.append((a, lower[j], upper[j], upper[i]))
        self.faces.append(tuple(rings[-1]))

    def body(self):
        # Height, half width, half depth, Y of section centre.
        sections = (
            (.062, .117, .123, .014), (.078, .152, .153, .014),
            (.101, .173, .174, .020), (.141, .190, .189, .025),
            (.195, .205, .198, .027), (.265, .219, .207, .024),
            (.350, .229, .212, .019), (.445, .234, .212, .012),
            (.535, .232, .206, .007), (.610, .223, .191, .003),
            (.674, .212, .173, .003), (.720, .201, .161, .003),
            (.757, .188, .149, .005), (.790, .175, .136, .008),
            (.822, .156, .125, .011), (.853, .139, .120, .009),
            (.881, .125, .120, .002), (.910, .118, .125, -.009),
            (.939, .121, .133, -.021), (.970, .134, .137, -.032),
            (1.004, .146, .136, -.042), (1.042, .145, .128, -.050),
            (1.077, .131, .112, -.050), (1.109, .105, .093, -.048),
            (1.132, .073, .065, -.045), (1.144, .037, .033, -.048),
        )
        rings = []
        for z, rx, ry, center in sections:
            ring = []
            for i in range(32):
                angle = math.tau * i / 32
                side = abs(math.atan2(math.sin(angle), math.cos(angle)))
                ear = math.exp(-((side - 1.12) / .31) ** 2)
                neckline = .858 + .105 * ear - .018 * math.exp(-((side - .49) / .25) ** 2)
                edge = .86 + .24 * smooth(.49, .78, z) + .43 * ear * smooth(.66, .86, z)
                breast = (1 - smooth(edge - .08, edge + .09, side))
                breast *= 1 - smooth(neckline - .022, neckline + .018, z)
                heat = smooth(.42, .85, z)
                patch = smooth(.775, .942, z + .043 * ear)
                sheen = .25 + .66 * smooth(.2, 1.65, side) * smooth(.28, 1.03, z)
                head = smooth(.895, .988, z)
                ring.append(self.point(
                    (rx * math.sin(angle), center - ry * math.cos(angle), z),
                    (breast, heat, patch), (0, 0, sheen),
                    {"Corpo": 1 - head, "Testa": head},
                ))
            rings.append(ring)
        self.skin_rings(rings)

    def small_oval(self, center, size, detail, side):
        # The eye's local X is tangent to the head; positive depth is outward.
        tangent = Vector((.72, .69 * side, 0))
        outward = Vector((.69 * side, -.72, 0))
        rings = []
        for h in (-.96, -.65, 0, .65, .96):
            radius = math.sqrt(1 - h * h)
            ring = []
            for n in range(8):
                a = math.tau * n / 8
                p = Vector(center) + radius * (tangent * (size[0] * math.sin(a))
                                               + outward * (size[1] * math.cos(a)))
                p.z += h * size[2]
                ring.append(self.point(p, (0, 0, 0), detail, {"Testa": 1}))
            rings.append(ring)
        self.skin_rings(rings)

    def head_details(self):
        # Cross-section of the bill, stepped along -Y. The thin tinted side
        # seam shares the volume's vertices rather than floating over it.
        rings = []
        for y, z, width, height in (
            (-.150, 1.029, .064, .043),
            (-.193, 1.037, .053, .036),
            (-.248, 1.052, .037, .022),
            (-.318, 1.068, .020, .013),
            (-.384, 1.076, .004, .003),
        ):
            perimeter = ((0, 1), (-.78, .65), (-.96, .14), (-1, -.02), (-.99, -.16),
                         (-.91, -.37), (-.53, -.75), (0, -1), (.53, -.75), (.91, -.37),
                         (.99, -.16), (1, -.02), (.96, .14), (.78, .65))
            ring = []
            for x, h in perimeter:
                accent = .94 if abs(x) == 1 and -.35 < y < -.155 else .015
                ring.append(self.point((x * width, y, z + h * height),
                                       (0, 0, 0), (1, accent, .014), {"Testa": 1}))
            rings.append(ring)
        self.skin_rings(rings)
        for side in (-1, 1):
            self.small_oval((side * .106, -.123, 1.056), (.027, .011, .015), (0, 0, .12), side)
            self.small_oval((side * .114, -.130, 1.056), (.017, .008, .010), (1, .045, .008), side)
            self.small_oval((side * .118, -.137, 1.059), (.003, .003, .003), (1, 0, .87), side)

    def flipper(self, side):
        bone = "Pinna.L" if side == 1 else "Pinna.R"
        # Each section is swept from the shoulder toward the rear.
        sections = (
            (.150, .004, .824, .052, .033), (.197, .009, .789, .088, .042),
            (.248, .014, .727, .087, .035), (.299, .029, .641, .074, .027),
            (.354, .052, .541, .056, .019), (.399, .080, .447, .041, .013),
            (.429, .111, .363, .021, .008), (.446, .131, .308, .004, .003),
        )
        rings = []
        for x, y, z, breadth, thickness in sections:
            ring = []
            for i in range(10):
                a = math.tau * i / 10 * side
                p = (side * (x + .88 * thickness * math.cos(a)),
                     y + breadth * math.sin(a) - .19 * thickness * math.cos(a),
                     z + .36 * breadth * math.sin(a) + .39 * thickness * math.cos(a))
                edge = smooth(.18, .99, -math.sin(a))
                ring.append(self.point(p, (0, 0, 0), (0, 0, .20 + .49 * edge), {bone: 1}))
            rings.append(ring)
        self.skin_rings(rings)

    def foot(self, side):
        bone = "Zampa.L" if side == 1 else "Zampa.R"
        outline = ((-.034, .064), (-.057, -.014), (-.064, -.084), (-.054, -.141),
                   (-.027, -.146), (-.018, -.161), (.013, -.159), (.025, -.142),
                   (.049, -.146), (.067, -.129), (.062, -.076), (.037, .052))
        rings = []
        for scale, z, tint in ((.8, 0, .07), (1, .016, .12), (.88, .036, .24), (.52, .059, .19)):
            ring = []
            for x, y in (outline if side == 1 else reversed(outline)):
                ring.append(self.point((side * (.091 + x * scale - .18 * y * scale),
                                        -.026 + y * scale, z),
                                       (0, 0, 0), (1, tint, .04), {bone: 1}))
            rings.append(ring)
        self.skin_rings(rings)

    def build(self):
        self.body()
        self.head_details()
        for side in (-1, 1):
            self.flipper(side)
            self.foot(side)
        mesh = bpy.data.meshes.new("Pinguino • Mesh condivisa")
        mesh.from_pydata(self.points, [], self.faces)
        mesh.validate(verbose=True)
        mesh.update()
        for polygon in mesh.polygons:
            polygon.use_smooth = True
        # Resolve all closed shells consistently before shading.
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        for name, colors in (("Piumaggio", self.feathers), ("Dettagli", self.details)):
            attribute = mesh.color_attributes.new(name=name, type="FLOAT_COLOR", domain="POINT")
            attribute.data.foreach_set("color", [value for rgba in colors for value in rgba])
        return mesh


def feather_material(palette, colors):
    mantle, shine, belly, breast, patch, accent = map(linear_color, colors)
    material = bpy.data.materials.new(palette)
    material.diffuse_color = mantle
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.location = (720, 240)
    shader.inputs["Roughness"].default_value = .55
    shader.inputs["IOR"].default_value = 1.43
    shader.inputs["Specular IOR Level"].default_value = .28
    nodes.get("Material Output").location = (1040, 240)

    def attributes(name, y):
        attr = nodes.new("ShaderNodeVertexColor")
        attr.layer_name = name
        attr.location = (-780, y)
        split = nodes.new("ShaderNodeSeparateColor")
        split.location = (-570, y)
        links.new(attr.outputs["Color"], split.inputs["Color"])
        return split.outputs

    def mix(label, factor, a, b, x, y):
        node = nodes.new("ShaderNodeMixRGB")
        node.label = label
        node.location = (x, y)
        links.new(factor, node.inputs[0])
        for socket, source in zip(list(node.inputs)[1:], (a, b)):
            if isinstance(source, tuple):
                socket.default_value = source
            else:
                links.new(source, socket)
        return node.outputs[0]

    bib, heat, ear = attributes("Piumaggio", 350)
    bare, stripe, sheen = attributes("Dettagli", -35)
    shaded = mix("Manto", sheen, mantle, shine, -330, 515)
    warm = mix("Collo", ear, breast, patch, -330, 285)
    gradient = mix("Sfumatura del petto", heat, belly, warm, -110, 285)
    feathers = mix("Margine del bavaglio", bib, shaded, gradient, 110, 395)
    dark = mix("Grafite e riflesso", sheen, linear_color("151120"), linear_color("F6E8FF"), -330, -25)
    bill = mix("Becco, occhio e zampe", stripe, dark, accent, -110, -25)
    links.new(mix("Piume e dettagli", bare, feathers, bill, 430, 225), shader.inputs["Base Color"])
    return material


def collection(scene, name):
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


def rig_template(scene, group):
    bpy.context.window.scene = scene
    armature = bpy.data.armatures.new("Pinguino • Scheletro condiviso")
    rig = bpy.data.objects.new("Gabbia di costruzione", armature)
    group.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (head, tail, parent) in BONES.items():
        bone = armature.edit_bones.new(name)
        bone.head, bone.tail = head, tail
        if parent:
            bone.parent = armature.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.data.objects.remove(rig, do_unlink=True)
    return armature


def penguin(scene, group, name, size, material, armature, mesh, weights):
    bpy.context.window.scene = scene
    rig = bpy.data.objects.new(name, armature)
    group.objects.link(rig)
    rig.scale = size, size, size
    rig.display_type = "WIRE"
    rig.show_in_front = False
    model = bpy.data.objects.new(name + " • Piumaggio", mesh)
    group.objects.link(model)
    model.parent = rig
    model.material_slots[0].link = "OBJECT"
    model.material_slots[0].material = material
    if not model.vertex_groups:
        vertex_groups = {name: model.vertex_groups.new(name=name) for name in BONES}
        for index, skin in enumerate(weights):
            for bone, weight in skin.items():
                if weight > 0:
                    vertex_groups[bone].add([index], weight, "REPLACE")
    modifier = model.modifiers.new("Deformazione", "ARMATURE")
    modifier.object = rig
    bpy.context.view_layer.update()
    for bone in rig.pose.bones:
        bone.rotation_mode = "XYZ"
    return rig


def pose(rig, roll, lift, stride, head, wing):
    bones = rig.pose.bones
    bones["Corpo"].rotation_euler = (radians(-2 - 3 * lift), 0, radians(roll))
    bones["Corpo"].location.y = lift * .022
    bones["Testa"].rotation_euler = (radians(head), radians(roll * .22), radians(-roll * .22))
    for side, letter in ((1, "L"), (-1, "R")):
        pinna = bones[f"Pinna.{letter}"]
        pinna.rotation_euler = (radians(2 * side * stride), radians(side * 5), radians(side * wing))


def route(angle):
    # A closed asymmetric oval, bowed toward the foreground at the lineup.
    return Vector((2.72 * math.sin(angle) + .22 * math.sin(2 * angle),
                   -1.26 * math.cos(angle) - .19 * math.sin(2 * angle), 0))


def route_table():
    points = [route(i * math.tau / 720) for i in range(721)]
    lengths = [0]
    for a, b in zip(points, points[1:]):
        lengths.append(lengths[-1] + (b - a).length)
    return points, lengths


def procession(scene, rigs):
    from bisect import bisect_right
    points, lengths = route_table()
    distance = lengths[-1]

    def sample(metres):
        metres %= distance
        j = bisect_right(lengths, metres) - 1
        return points[j].lerp(points[j + 1], (metres - lengths[j]) / (lengths[j + 1] - lengths[j]))

    for index, rig in enumerate(rigs):
        prior_yaw = None
        scale = rig.scale.x
        cycles = round(distance / (scale * .37))
        stride_length = distance / cycles / scale
        for offset in range(LOOP + 1):
            frame = offset + 1
            progress = offset / LOOP
            angle = math.tau * progress
            # Slow down before regrouping. Easing leaves velocity positive.
            travel = distance * (progress + .79 * math.sin(angle) / math.tau)
            metres = travel + 1.57 - index * 1.02
            position = sample(metres)
            tangent = (sample(metres + .045) - sample(metres - .045)).normalized()
            normal = Vector((-tangent.y, tangent.x, 0))
            fan = smooth(.89, 1, -math.cos(angle))
            position += normal * fan * (.04, -.23, .26, -.31)[index]
            yaw = math.atan2(tangent.x, -tangent.y) + fan * radians((12, -28, 30, -27)[index])
            if prior_yaw is not None:
                yaw = prior_yaw + math.atan2(math.sin(yaw - prior_yaw), math.cos(yaw - prior_yaw))
            prior_yaw = yaw
            gait = travel / distance * cycles + index * .21
            stride = math.sin(math.tau * gait)
            motion = 1 - .7 * fan
            rig.location = position
            rig.rotation_euler.z = yaw
            pose(rig, (6 * stride) * motion, .42 - .42 * math.cos(math.tau * 2 * gait),
                 stride, 2.5 * math.sin(math.tau * gait + .6) + fan * 7 * math.sin(index + angle),
                 6 + motion * (3 + 2 * math.cos(math.tau * gait)))
            for step_offset, letter in ((0, "L"), (.5, "R")):
                phase = (gait + step_offset) % 1
                stance = .60
                half_step = stride_length * stance / 2
                if phase < stance:
                    toe = half_step - stride_length * phase
                    lift = 0
                else:
                    swing = (phase - stance) / (1 - stance)
                    toe = half_step * (-1 + 2 * smooth(0, 1, swing))
                    lift = .054 * math.sin(math.pi * swing) ** 1.6
                foot = rig.pose.bones[f"Zampa.{letter}"]
                foot.location = foot.bone.matrix_local.to_3x3().inverted() @ Vector((0, -toe, lift))
                foot.rotation_euler = (radians(8) * (lift / .054), 0, 0)
                foot.keyframe_insert("location", frame=frame, group=foot.name)
                foot.keyframe_insert("rotation_euler", frame=frame, group=foot.name)
            rig.keyframe_insert("location", frame=frame)
            rig.keyframe_insert("rotation_euler", index=2, frame=frame)
            for name in ("Corpo", "Testa", "Pinna.L", "Pinna.R"):
                bone = rig.pose.bones[name]
                bone.keyframe_insert("rotation_euler", frame=frame, group=name)
            rig.pose.bones["Corpo"].keyframe_insert("location", index=1, frame=frame, group="Corpo")
        rig.animation_data.action.name = "Fila • " + rig.name
    scene.timeline_markers.new("IN FILA", frame=1)
    scene.timeline_markers.new("SI SPARPAGLIANO", frame=185)
    scene.timeline_markers.new("DI NUOVO IN FILA", frame=250)


def track(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def simple_material(name, color, roughness):
    material = bpy.data.materials.new(name)
    material.diffuse_color = linear_color(color)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = material.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    return material


def stage(scene, position, target, framing, scatter):
    bpy.context.window.scene = scene
    studio = collection(scene, "Solo anteprima • Basalto e luci")
    scene.world = bpy.data.worlds.new(scene.name + " • Ambiente")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (.31, .23, .40, 1)
    scene.world.node_tree.nodes.get("Background").inputs[1].default_value = .33

    floor = bpy.data.meshes.new("Piano di anteprima")
    floor.from_pydata([(-160, -160, -.003), (160, -160, -.003),
                       (160, 160, -.003), (-160, 160, -.003)], [], [(0, 1, 2, 3)])
    ground = bpy.data.objects.new("Regolite • fondale", floor)
    studio.objects.link(ground)
    soil = simple_material("Basalto prugna", "4F3A48", .83)
    nodes, links = soil.node_tree.nodes, soil.node_tree.links
    texture = nodes.new("ShaderNodeTexNoise")
    texture.inputs["Scale"].default_value = 16
    texture.inputs["Detail"].default_value = 3
    coords = nodes.new("ShaderNodeTexCoord")
    links.new(coords.outputs["Object"], texture.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = linear_color("322536")
    ramp.color_ramp.elements[1].color = linear_color("65504C")
    links.new(texture.outputs["Fac"], ramp.inputs[0])
    shader = nodes.get("Principled BSDF")
    links.new(ramp.outputs[0], shader.inputs["Base Color"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .29
    bump.inputs["Distance"].default_value = .014
    links.new(texture.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs[0], shader.inputs["Normal"])
    floor.materials.append(soil)

    rng = random.Random(37)
    for i, (x, y, size) in enumerate(scatter):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=size, location=(x, y, size * .29))
        stone = bpy.context.object
        stone.name = f"Scaglia {i + 1:02d}"
        old_collections = list(stone.users_collection)
        studio.objects.link(stone)
        for group in old_collections:
            group.objects.unlink(stone)
        stone.scale = (1, rng.uniform(.53, .84), rng.uniform(.48, .72))
        stone.rotation_euler = (rng.uniform(-.45, .45), rng.uniform(-.25, .25), rng.uniform(0, math.tau))
        stone.data.materials.append(soil)

    camera = bpy.data.objects.new("Camera di anteprima", bpy.data.cameras.new("Camera di anteprima"))
    studio.objects.link(camera)
    camera.location = position
    track(camera, target)
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = framing
    scene.camera = camera
    for name, xyz, color, power, size in (
        ("Chiave calda", (-3, -4.4, 5), (1, .84, .70), 650, 4),
        ("Rimbalzo lilla", (4, -2.0, 3), (.68, .69, 1), 375, 4),
        ("Controluce azzurro", (1.1, 3.8, 4.0), (.42, .83, 1), 640, 3.8),
    ):
        data = bpy.data.lights.new(name, "AREA")
        light = bpy.data.objects.new(name, data)
        studio.objects.link(light)
        light.location = xyz
        data.color, data.energy, data.shape, data.size = color, power, "DISK", size
        track(light, (0, 0, .4))


def configure(scene, width, height):
    scene.unit_settings.system = "METRIC"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.fps = FPS
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"


def viewport(scene, group):
    bpy.context.window.scene = scene
    bpy.ops.object.select_all(action="DESELECT")
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.overlay.show_overlays = False
                space.shading.color_type = "MATERIAL"
                space.region_3d.view_perspective = "CAMERA"
                if screen.name == "Layout":
                    space.shading.type = "MATERIAL"
                elif screen.name == "Animation":
                    space.shading.type = "SOLID"
    if "Gabbie" not in group.name:
        group.asset_mark()


def render(scene, filename):
    bpy.context.window.scene = scene
    scene.render.filepath = str(OUT / filename)
    bpy.ops.render.render(write_still=True)
    scene.render.filepath = "//"


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    showcase = bpy.context.scene
    showcase.name = "01 • Livree"
    walk = bpy.data.scenes.new("02 • Fila indiana")
    configure(showcase, 1440, 810)
    configure(walk, 1440, 810)
    walk.frame_start, walk.frame_end = 1, LOOP
    palette_group = collection(showcase, "Pinguini • Quattro livree")
    walk_group = collection(walk, "Pinguini • Corteo")
    source = PenguinMesh()
    mesh = source.build()
    materials = [feather_material(name, colors) for name, colors in PALETTES]
    mesh.materials.append(materials[0])
    armature = rig_template(showcase, palette_group)
    staged = []
    walking = []
    for index, (name, _) in enumerate(PALETTES):
        size = (1.04, .93, 1.09, .96)[index]
        stand = penguin(showcase, palette_group, name, size, materials[index], armature, mesh, source.skin)
        stand.location = ((-1.47, -.03, 0), (-.51, .42, 0), (.48, .04, 0), (1.49, .33, 0))[index]
        stand.rotation_euler.z = radians((-43, 40, -21, 53)[index])
        pose(stand, (-3, 5, 0, 3)[index], 0, 0, (7, -4, 2, -8)[index], (8, 2, 9, 6)[index])
        staged.append(stand)
        walking.append(penguin(walk, walk_group, name + " • Corteo", size, materials[index],
                               armature, mesh, source.skin))

    procession(walk, walking)
    stage(showcase, (.02, -6.5, 2.42), (0, .12, .59), 4.65,
          [(-2, .75, .19), (2.12, .67, .18), (-1.88, -.38, .08), (.09, .97, .15),
           (1.11, -.52, .062), (-1.23, .92, .08), (1.7, 1, .14), (.73, -.67, .08),
           (-.24, -.58, .048), (2.05, -.22, .075), (-.95, -.45, .046)])
    stage(walk, (1.65, -6.9, 4.5), (0, 0, .44), 7.05,
          [(-2.87, .87, .18), (2.99, .89, .23), (.66, .0, .15), (1.24, .33, .22),
           (-.93, .12, .08), (-1.72, -.26, .12), (.09, -.12, .055), (3.25, -.85, .12),
           (-.8, -1.73, .13), (1.2, -1.99, .10), (-2.28, 1.08, .08), (.43, .57, .13)])

    walk.frame_set(1)
    showcase.frame_set(1)
    viewport(walk, walk_group)
    viewport(showcase, palette_group)
    blend = OUT / "Pinguini_psichedelici.blend"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True)
    render(showcase, "Livree_pinguini.png")
    walk.frame_set(3)
    render(walk, "Fila_indiana.png")
    mesh.calc_loop_triangles()
    report = {
        "blender": bpy.app.version_string,
        "source": blend.name,
        "sha256": hashlib.sha256(blend.read_bytes()).hexdigest(),
        "bytes": blend.stat().st_size,
        "mesh_vertices": len(mesh.vertices),
        "triangles_per_penguin": len(mesh.loop_triangles),
        "unique_penguin_meshes": 1,
        "bones": len(armature.bones),
        "penguin_materials": len(materials),
        "material_slots_per_penguin": len(mesh.materials),
        "image_textures": len(bpy.data.images) - sum(image.type == "RENDER_RESULT" for image in bpy.data.images),
        "height_metres_unscaled": round(max(p[2] for p in source.points), 3),
        "preview_penguins": len(staged),
        "walk_fps": FPS,
        "walk_playback_frames": LOOP,
        "renders": ["Livree_pinguini.png", "Fila_indiana.png"],
    }
    (OUT / "manifest.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
