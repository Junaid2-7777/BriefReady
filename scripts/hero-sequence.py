# Builds and renders the landing-page hero sequence.
#   blender -b -P scripts/hero-sequence.py -- <output-dir> [frame ...]
# With no frame numbers, every frame is rendered.
import math
import random
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
out_dir = argv[0] if argv else '//hero'
only = [int(value) for value in argv[1:]]

FRAMES = 96
INK = (0.0022, 0.003, 0.008, 1)
PAPER = (0.92, 0.9, 0.84, 1)
LIME = (0.694, 0.93, 0.19, 1)
BLUE = (0.04, 0.062, 0.69, 1)
TEXT = (0.012, 0.016, 0.035, 1)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, FRAMES
random.seed(7)


def material(name, color, emission=0.0, roughness=0.75):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(node for node in mat.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Roughness'].default_value = roughness
    if emission:
        bsdf.inputs['Emission Color'].default_value = color
        bsdf.inputs['Emission Strength'].default_value = emission
    return mat


paper_mat = material('Paper', PAPER, roughness=0.9)
far_mat = material('FarPaper', (0.05, 0.058, 0.095, 1), roughness=0.9)
text_mat = material('Text', TEXT, roughness=0.6)
lime_mat = material('Lime', LIME, emission=0.92, roughness=0.5)
next(n for n in lime_mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (0.02, 0.03, 0.005, 1)


def box(name, size, location, mat, parent=None, origin_left=False):
    """A box in the XZ plane, thin along Y. size = (width, depth, height)."""
    w, d, h = size
    x0, x1 = (0, w) if origin_left else (-w / 2, w / 2)
    verts = [(x, y, z) for x in (x0, x1) for y in (-d / 2, d / 2) for z in (-h / 2, h / 2)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.parent = parent
    scene.collection.objects.link(obj)
    return obj


def key(obj, frame, **values):
    for path, value in values.items():
        setattr(obj, path, value)
        obj.keyframe_insert(path, frame=frame)


# The sheet: the client's message.
W, H = 2.1, 2.97
sheet = box('Sheet', (W, 0.012, H), (0, 0, 0), paper_mat)

ROW_H, ROW_GAP, LEFT, RIGHT = 0.052, 0.158, -0.78, 0.78
rows = 15
top = 1.12
chips_at = {3: (0.34, 0.62), 7: (0.0, 0.5), 11: (0.52, 0.56)}  # row -> (offset from LEFT, width)
chips = []
word_parts = []

for row in range(rows):
    z = top - row * ROW_GAP
    x = LEFT
    end = RIGHT - (random.uniform(0.25, 0.9) if row % 5 == 4 else random.uniform(0, 0.12))
    chip = chips_at.get(row)
    while x < end:
        width = random.uniform(0.07, 0.24)
        if x + width > end:
            break
        in_chip = chip and LEFT + chip[0] - 0.01 <= x and x + width <= LEFT + chip[0] + chip[1] + 0.01
        straddles = chip and not in_chip and x < LEFT + chip[0] + chip[1] and x + width > LEFT + chip[0]
        if straddles:
            x = LEFT + chip[0] if x < LEFT + chip[0] and False else x + 0.02
            if x + width > LEFT + chip[0] and x < LEFT + chip[0]:
                x = LEFT + chip[0]
            continue
        word_parts.append((row, x, width, z, bool(in_chip)))
        x += width + 0.034
    if row % 5 == 4:
        top -= 0.09

# Static words, one object.
for index, (row, x, width, z, in_chip) in enumerate(word_parts):
    if in_chip:
        continue
    box(f'Word{index}', (width, 0.004, ROW_H), (x + width / 2, -0.008, z), text_mat, sheet)

# Chips: an empty carrying a lime slab and the words written on it.
targets = [(1.62, 0.92), (1.62, 0.2), (1.62, -0.52)]
for order, (row, (offset, width)) in enumerate(sorted(chips_at.items())):
    z = next(part[3] for part in word_parts if part[0] == row)
    left = LEFT + offset - 0.025
    holder = bpy.data.objects.new(f'Chip{order}', None)
    holder.parent = sheet
    holder.location = (left, -0.011, z)
    scene.collection.objects.link(holder)
    slab = box(f'Slab{order}', (width + 0.05, 0.006, ROW_H + 0.07), (0, 0, 0), lime_mat, holder, origin_left=True)
    for index, (r, x, w, _, in_chip) in enumerate(word_parts):
        if r == row and in_chip:
            box(f'ChipWord{order}_{index}', (w, 0.004, ROW_H), (x - left + w / 2, -0.006, 0), text_mat, holder)

    sweep = 26 + order * 7
    key(slab, sweep, scale=(0.001, 1, 1))
    key(slab, sweep + 11, scale=(1, 1, 1))

    lift = 56 + order * 4
    tx, tz = targets[order]
    key(holder, lift, location=(left, -0.011, z), scale=(1, 1, 1), rotation_euler=(0, 0, 0))
    key(holder, lift + 10, location=(left + 0.05, -0.42, z + 0.03), scale=(1.12, 1.12, 1.12),
        rotation_euler=(0, 0, math.radians(-8)))
    chips.append((holder, lift))

# Sheet motion: arrive, settle, then step back as the chips leave.
sheet.rotation_mode = 'XYZ'
key(sheet, 1, location=(0.35, 0.6, -0.12), rotation_euler=(math.radians(-16), math.radians(5), math.radians(52)))
key(sheet, 28, location=(0.0, 0, 0), rotation_euler=(math.radians(-3), 0, math.radians(13)))
key(sheet, 56, location=(0.0, 0, 0.02), rotation_euler=(math.radians(-1), 0, math.radians(8)))
key(sheet, 96, location=(-0.72, 0.5, 0.02), rotation_euler=(0, math.radians(-1.5), math.radians(24)))

scene.frame_set(FRAMES)
bpy.context.view_layer.update()
to_sheet = sheet.matrix_world.inverted()
for order, (holder, lift) in enumerate(chips):
    local = to_sheet @ Vector((0.72, -1.0, 0.78 - order * 0.74))
    key(holder, lift + 32, location=local, scale=(1.75, 1.75, 1.75), rotation_euler=(0, 0, math.radians(-24)))
scene.frame_set(1)

# Loose sheets far behind, for depth.
for index in range(9):
    far = box(f'Far{index}', (W, 0.01, H), (0, 0, 0), far_mat)
    start = Vector((random.uniform(-9, 9), random.uniform(5, 15), random.uniform(-5, 5)))
    drift = Vector((random.uniform(-0.5, 0.5), 0, random.uniform(0.3, 0.9)))
    rot = [random.uniform(-1.2, 1.2) for _ in range(3)]
    key(far, 1, location=start, rotation_euler=rot)
    key(far, FRAMES, location=start + drift, rotation_euler=[angle + random.uniform(-0.25, 0.25) for angle in rot])

# Camera.
camera_data = bpy.data.cameras.new('Camera')
camera_data.lens = 36
camera_data.dof.use_dof = True
camera_data.dof.focus_object = sheet
camera_data.dof.aperture_fstop = 0.07
camera = bpy.data.objects.new('Camera', camera_data)
scene.collection.objects.link(camera)
scene.camera = camera
camera.rotation_mode = 'XYZ'
key(camera, 1, location=(-1.75, -8.6, -0.3), rotation_euler=(math.radians(91.5), 0, 0))
key(camera, 28, location=(-1.5, -7.6, 0.0), rotation_euler=(math.radians(90), 0, 0))
key(camera, 56, location=(-0.35, -5.6, 0.1), rotation_euler=(math.radians(90), 0, 0))
key(camera, 96, location=(0.2, -7.4, 0.0), rotation_euler=(math.radians(90), 0, 0))


def light(name, kind, location, energy, color, size=3.0, aim=(0, 0, 0)):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    data.color = color
    if kind == 'AREA':
        data.size = size
    obj = bpy.data.objects.new(name, data)
    obj.location = location
    direction = Vector(aim) - Vector(location)
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(obj)
    return obj


light('Key', 'AREA', (-3.4, -5.2, 3.8), 230, (1, 0.96, 0.9), size=4.5)
light('Rim', 'AREA', (3.6, 2.4, 1.4), 1500, BLUE[:3], size=3)
light('Fill', 'AREA', (2.5, -5, -2.5), 7, (0.95, 0.96, 1), size=6)
light('Back', 'AREA', (0, 2, 7), 1500, (0.3, 0.36, 0.9), size=12, aim=(0, 10, 0))

world = bpy.data.worlds.new('World')
world.use_nodes = True
background = next(node for node in world.node_tree.nodes if node.type == 'BACKGROUND')
background.inputs[0].default_value = INK
scene.world = world

render = scene.render
for engine in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try:
        render.engine = engine
        break
    except TypeError:
        continue
try:
    scene.eevee.taa_render_samples = 48
except AttributeError:
    pass
render.resolution_x, render.resolution_y = 1600, 900
render.resolution_percentage = 100
render.image_settings.file_format = 'PNG'
render.film_transparent = False
scene.view_settings.view_transform = 'Standard'
try:
    scene.view_settings.look = 'None'
except TypeError:
    pass

# Render two images per animation frame so slow scrolling has in-between positions.
STEPS = 2
render.frame_map_old, render.frame_map_new = 100, 100 * STEPS
for frame in only or range(1, FRAMES * STEPS + 1):
    scene.frame_set(frame)
    render.filepath = f'{out_dir}/f{frame:03d}.png'
    bpy.ops.render.render(write_still=True)
    print('rendered', frame)
