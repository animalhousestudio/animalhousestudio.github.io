"""Verify the saved scene, shared data and evaluated poses in Blender."""

import itertools
import json
from pathlib import Path

import bpy


def verify():
    showcase = bpy.data.scenes["01 • Livree"]
    walk = bpy.data.scenes["02 • Fila indiana"]
    palette = [obj for obj in showcase.objects if obj.type == "ARMATURE"]
    rigs = [obj for obj in walk.objects if obj.type == "ARMATURE"]
    assert len(palette) == len(rigs) == 4
    models = [rig.children[0] for rig in palette + rigs]
    assert len({model.data for model in models}) == 1
    assert len({rig.data for rig in palette + rigs}) == 1
    assert len({model.material_slots[0].material for model in models}) == 4
    assert len({rig.animation_data.action for rig in rigs}) == 4
    for model in models:
        assert not any(node.type == "TEX_IMAGE" for node in model.material_slots[0].material.node_tree.nodes)
        assert all(abs(sum(group.weight for group in vertex.groups) - 1) < 1e-6 for vertex in model.data.vertices)

    bpy.context.window.scene = walk
    # The first and the terminal key (outside the playback range) must evaluate
    # to the same pose, including heading after one revolution.
    def pose_at(frame):
        walk.frame_set(frame)
        return [matrix.copy() for rig in rigs for matrix in
                [rig.matrix_world, *(bone.matrix for bone in rig.pose.bones)]]

    start = pose_at(walk.frame_start)
    finish = pose_at(walk.frame_end + 1)
    loop_error = max(abs(a - b) for left, right in zip(start, finish)
                     for row1, row2 in zip(left, right) for a, b in zip(row1, row2))
    assert loop_error < 1e-5, loop_error

    minimum_spacing = float("inf")
    minimum_stone_clearance = float("inf")
    lowest_vertex = float("inf")
    highest_sole = 0
    foot_vertices = [vertex.index for vertex in models[0].data.vertices if vertex.co.z < .062 - 1e-6]
    stones = [(stone.location.xy, max(v.co.length for v in stone.data.vertices))
              for stone in walk.objects if stone.name.startswith("Scaglia ")]
    assert stones
    for frame in range(walk.frame_start, walk.frame_end + 1):
        walk.frame_set(frame)
        spacing = min((first.location - second.location).length
                      for first, second in itertools.combinations(rigs, 2))
        minimum_spacing = min(minimum_spacing, spacing)
        clearance = min((rig.location.xy - center).length - radius
                        for rig in rigs for center, radius in stones)
        minimum_stone_clearance = min(minimum_stone_clearance, clearance)
        graph = bpy.context.evaluated_depsgraph_get()
        for model in models[4:]:
            evaluated = model.evaluated_get(graph)
            high_row = evaluated.matrix_world[2]
            floor = min(high_row[0] * v.x + high_row[1] * v.y + high_row[2] * v.z + high_row[3]
                        for v in (evaluated.data.vertices[index].co for index in foot_vertices))
            lowest_vertex = min(lowest_vertex, floor)
            highest_sole = max(highest_sole, floor)
    assert minimum_spacing > .58, minimum_spacing
    assert minimum_stone_clearance > .33, minimum_stone_clearance
    assert -.005 <= lowest_vertex <= .005, lowest_vertex
    assert highest_sole < .005, highest_sole
    return {
        "result": "pass",
        "frames_evaluated": walk.frame_end - walk.frame_start + 1,
        "minimum_root_spacing_m": round(minimum_spacing, 4),
        "minimum_root_to_stone_clearance_m": round(minimum_stone_clearance, 4),
        "lowest_sole_m": round(lowest_vertex, 5),
        "highest_grounded_sole_m": round(highest_sole, 5),
        "max_pose_element_error_at_loop": round(loop_error, 8),
    }


if __name__ == "__main__":
    report = verify()
    path = Path(__file__).with_name("manifest.json")
    manifest = json.loads(path.read_text(encoding="utf-8"))
    manifest["verification"] = report
    path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report))
