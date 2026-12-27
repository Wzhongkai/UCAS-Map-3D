"""Export the linked campus and its cover with Blender in background mode."""
import base64
import json
import os
from pathlib import Path
import sys
import tempfile
import zlib

import bpy
import numpy as np


def encode_mesh(mesh):
    """Give each vertex/material pair its own RGB565 color, including hard boundaries."""
    mesh.calc_loop_triangles()
    xyz = np.empty(len(mesh.vertices) * 3, 'f4')
    mesh.vertices.foreach_get('co', xyz)
    indices = np.empty(len(mesh.loop_triangles) * 3, 'i4')
    mesh.loop_triangles.foreach_get('vertices', indices)
    slots = np.empty(len(mesh.loop_triangles), 'i4')
    mesh.loop_triangles.foreach_get('material_index', slots)
    default = (.5, .45, .36)
    rgb = np.array([mat.diffuse_color[:3] if mat else default for mat in mesh.materials] or [default])
    rgb = np.rint(np.clip(rgb, 0, 1) ** .45455 * [31, 63, 31]).astype('u2')
    colors = (rgb[:, 0] << 11) | (rgb[:, 1] << 5) | rgb[:, 2]
    points = xyz.reshape(-1, 3)
    if len(colors) == 1:
        color = np.full(len(points), colors[0], dtype='u2')
    else:
        pairs = indices.astype('int64') * 65536 + np.repeat(colors[slots], 3)
        unique, indices = np.unique(pairs, return_inverse=True)
        points = points[unique >> 16]
        color = (unique & 65535).astype('u2')
    return points, color, indices.astype('u4').reshape(-1)


def pack(scene, project):
    missing = [x.name for x in bpy.data.user_map() if x.is_missing]
    if missing:
        raise RuntimeError(f'Missing linked data: {missing}')
    assets = []
    for obj in scene.objects:
        if obj.instance_type != 'COLLECTION':
            continue
        group = obj.users_collection[0]
        if group.name.startswith('90'):
            continue
        collection = obj.instance_collection
        distant = group.name.startswith('20')
        if distant:
            # The full DEM stays in Blender. Only opt-in low-poly meshes go online.
            if not any(o.name.startswith('远景轻量｜') for o in collection.all_objects):
                continue
            group.hide_viewport = False
        file = Path(bpy.path.abspath(collection.library.filepath)).resolve().relative_to(project)
        assets.append((file.as_posix(), obj.name.removeprefix('布局｜'), collection, distant))

    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    # Different contributors may use identical object names in separate .blend files.
    worlds = {i.object.original: np.array(i.matrix_world, dtype='f4')
              for i in deps.object_instances if i.is_instance}
    vertices, faces, items = [], [], []
    cache = {}
    nv = nf = 0

    def glazing(obj):
        return obj.name == '果壳咖啡｜玻璃与栏板' or obj.name.startswith('门廊透明板｜')

    for file, name, collection, distant in sorted(assets, key=lambda item: item[0]):
        start = nf
        glass_count = 0
        positions, colors, parts = [], [], []
        offset = 0
        for obj in sorted(collection.all_objects, key=glazing):
            if distant and not obj.name.startswith('远景轻量｜'):
                continue
            if obj.type != 'MESH' or obj.hide_render or obj not in worlds:
                continue
            mesh = obj.evaluated_get(deps).data
            if mesh not in cache:
                cache[mesh] = encode_mesh(mesh)
            p, c, f = cache[mesh]
            if not len(f):
                continue
            transform = worlds[obj]
            positions.append(p @ transform[:3, :3].T + transform[:3, 3])
            colors.append(c)
            parts.append(f + offset)
            if glazing(obj):
                glass_count += len(f)
            offset += len(p)
        if not positions:
            raise ValueError(f'No visible mesh in {file}. Check the linked collection.')
        points = np.concatenate(positions)
        if not np.isfinite(points).all():
            raise ValueError(f'Non-finite coordinates in {file}')
        low = points.min(axis=0)
        span = np.maximum(points.max(axis=0) - low, .0005)
        record = np.empty((len(points), 4), dtype='<u2')
        record[:, :3] = np.rint((points - low) / span * 65535)
        record[:, 3] = np.concatenate(colors)
        # Quantization can collapse narrow faces, even on valid Blender meshes.
        # Test in integer space before building draw ranges and collision geometry.
        local = np.concatenate(parts).reshape(-1, 3)
        a, b, c = record[local, :3].astype(np.int64).transpose(1, 0, 2)
        valid = np.any(np.cross(b - a, c - a), axis=1)
        if not np.any(valid):
            raise ValueError(f'All faces collapsed while packing {file}')
        if glass_count:
            # Transparent triangles are sorted last, and counts are in indices.
            glass_count = 3 * int(np.sum(valid[-(glass_count // 3):]))
        local = local[valid].ravel()
        used = np.zeros(len(record), dtype=bool)
        used[local] = True
        if not used.all():
            local = np.cumsum(used, dtype=np.uint32)[local] - 1
            record = record[used]
        vertices.append(record)
        faces.append(local + nv)
        nv += len(record)
        nf += len(local)
        items.append(dict(name=name, file=file, start=start, count=nf - start,
                          origin=[round(float(x), 5) for x in low],
                          size=[round(float(x), 5) for x in span]))
        if glass_count:
            items[-1]['glazing'] = glass_count
        if distant:
            items[-1]['backdrop'] = True
        print(f'{file}: {(nf - start) // 3} triangles')

    points, indices = np.concatenate(vertices), np.concatenate(faces)
    assert len(indices) == nf and len(points) == nv and indices.max() < nv
    # Match the browser decoder: byte planes of vertex records, then of index deltas.
    delta = np.diff(indices, prepend=np.uint32(0)).astype('<u4')
    data = points.view('u1').T.tobytes() + delta.view('u1').reshape(-1, 4).T.tobytes()
    metadata = json.dumps(dict(items=items, nv=nv, nf=nf), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(items)} models, {nv} vertices, {nf // 3} triangles')
    return metadata.replace('<', '\\u003c'), base64.b64encode(zlib.compress(data, 6)).decode('ascii')


def render_cover(scene, dest):
    camera = scene.camera.data
    if camera.type == 'ORTHO':
        camera.ortho_scale *= 1.112
    else:
        camera.lens *= .904
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 15
    scene.cycles.max_bounces = 4
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1140
    scene.render.resolution_percentage = 100
    scene.view_settings.exposure -= .18
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 91
    scene.render.filepath = str(dest)
    bpy.ops.render.render(write_still=True)
    return base64.b64encode(dest.read_bytes()).decode('ascii')


def main():
    layout = Path(bpy.data.filepath).resolve()
    if not bpy.app.background or layout.name != 'campus.blend':
        raise RuntimeError('Run Blender in background mode with campus.blend')
    dest = Path(sys.argv[sys.argv.index('--') + 1]).resolve() if '--' in sys.argv else layout.parent
    dest.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.frame_set(92)
    meta, geometry = pack(scene, layout.parent)
    source = Path(__file__).parent
    template = (source / 'template.html').read_text(encoding='utf-8-sig')
    navigation = '\n'.join((source / file).read_text(encoding='utf-8-sig')
                           for file in ('world.js', 'roam.js', 'render.js', 'photo.js'))
    with tempfile.TemporaryDirectory(dir=dest) as work:
        stage = Path(work)
        poster = render_cover(scene, stage / 'campus.jpg')
        for key, value in [('NAVIGATION', navigation), ('DATA', meta), ('PACKED', geometry), ('POSTER', poster)]:
            marker = f'%%{key}%%'
            if template.count(marker) != 1:
                raise ValueError(f'Expected one {marker} in template.html')
            template = template.replace(marker, value)
        (stage / 'preview.html').write_text(template, encoding='utf-8', newline='\n')
        for name in ['campus.jpg', 'preview.html']:
            os.replace(stage / name, dest / name)


if __name__ == '__main__':
    main()
