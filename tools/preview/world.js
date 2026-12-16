// Use the same indexed triangles for rendering, walkable surfaces and obstructions.
// Keep the mesh quantized. Only unpack the small patch around the walker.
function campusWorld(items, vertices, indices) {
  const radius = .22, step = .39, height = 1.8;
  const cell = 6, cache = new Map(), chunks = [];
  for (const item of items) {
    const {origin, size, start, count, glazing = 0} = item;
    const scale = size.map(n => n / 65535);
    const trees = item.file.includes('/trees-');
    const end = start + count - glazing;
    const batch = 3 * (trees ? 1024 : 256);
    item.batches = [];
    for (let i = start; i < end; i += batch) {
      let lx = 65535, ly = 65535, lz = 65535, hx = 0, hy = 0, hz = 0;
      const stop = Math.min(i + batch, end);
      for (let j = i; j < stop; ++j) {
        const k = indices[j] * 4;
        const x = vertices[k], y = vertices[k + 1], z = vertices[k + 2];
        lx = Math.min(lx, x); ly = Math.min(ly, y); lz = Math.min(lz, z);
        hx = Math.max(hx, x); hy = Math.max(hy, y); hz = Math.max(hz, z);
      }
      const lo = [lx, ly, lz].map((n, a) => origin[a] + scale[a] * n);
      const hi = [hx, hy, hz].map((n, a) => origin[a] + scale[a] * n);
      const block = {i, stop, origin, scale, lo, hi};
      item.batches.push(block);
      if (!trees) chunks.push(block);
    }
  }

  function patch(x, y) {
    const x0 = Math.floor(x / cell) * cell, y0 = Math.floor(y / cell) * cell;
    const key = x0 + ',' + y0;
    if (cache.has(key)) return cache.get(key);
    const left = x0 - radius, right = x0 + cell + radius;
    const bottom = y0 - radius, top = y0 + cell + radius;
    const floors = [], walls = [];
    for (const block of chunks) {
      const {lo, hi, origin, scale, i, stop} = block;
      if (lo[0] > right || hi[0] < left || lo[1] > top || hi[1] < bottom) continue;
      const [ox, oy, oz] = origin, [sx, sy, sz] = scale;
      for (let j = i; j < stop; j += 3) {
        const a = indices[j] * 4, b = indices[j+1] * 4, c = indices[j+2] * 4;
        const ax = ox + vertices[a] * sx, bx = ox + vertices[b] * sx, cx = ox + vertices[c] * sx;
        const minX = Math.min(ax,bx,cx), maxX = Math.max(ax,bx,cx);
        if (maxX < left || minX > right) continue;
        const ay = oy + vertices[a+1] * sy, by = oy + vertices[b+1] * sy, cy = oy + vertices[c+1] * sy;
        const minY = Math.min(ay,by,cy), maxY = Math.max(ay,by,cy);
        if (maxY < bottom || minY > top) continue;
        const az = oz + vertices[a+2] * sz, bz = oz + vertices[b+2] * sz, cz = oz + vertices[c+2] * sz;
        const ux = bx-ax, uy = by-ay, uz = bz-az, vx = cx-ax, vy = cy-ay, vz = cz-az;
        const nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx;
        if (nz*nz >= .75*(nx*nx+ny*ny) && Math.abs(nz) > .00001) {
          floors.push({minX,maxX,minY,maxY,ax,ay,az,ux,uy,uz,vx,vy,vz,inv:1/nz});
        } else if (nx*nx+ny*ny > .000001) {
          const low = Math.min(az,bz,cz), high = Math.max(az,bz,cz);
          walls.push({minX,maxX,minY,maxY,low,high,ax,ay,bx,by,cx,cy});
        }
      }
    }
    if (cache.size >= 9) cache.delete(cache.keys().next().value);
    const result = {floors,walls};
    cache.set(key, result);
    return result;
  }

  // Vertical ray in either direction. Several floors may overlap in XY at a bridge or tunnel.
  function surface(x, y, limit = Infinity, up = false) {
    let answer = up ? Infinity : -Infinity;
    for (const t of patch(x,y).floors) {
      if (x < t.minX || x > t.maxX || y < t.minY || y > t.maxY) continue;
      const dx = x-t.ax, dy = y-t.ay;
      const s = (dx*t.vy-dy*t.vx)*t.inv, r = (dy*t.ux-dx*t.uy)*t.inv;
      if (s < -1e-6 || r < -1e-6 || s+r > 1.000001) continue;
      const z = t.az + s*t.uz + r*t.vz;
      if (up ? z >= limit && z < answer : z <= limit && z > answer) answer = z;
    }
    return answer;
  }
  function nearEdge(x,y,ax,ay,bx,by) {
    const dx = bx-ax, dy = by-ay;
    const k = Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy || 1)));
    return (x-ax-dx*k)**2 + (y-ay-dy*k)**2 < radius*radius;
  }
  function blocked(x,y,z) {
    for (const w of patch(x,y).walls) {
      if (w.high <= z+step || w.low >= z+height || x < w.minX-radius ||
          y < w.minY-radius || x > w.maxX+radius || y > w.maxY+radius) continue;
      if (nearEdge(x,y,w.ax,w.ay,w.bx,w.by) || nearEdge(x,y,w.bx,w.by,w.cx,w.cy) ||
          nearEdge(x,y,w.cx,w.cy,w.ax,w.ay)) return true;
    }
    return false;
  }
  function landing(x,y,limit = Infinity) {
    const z = surface(x,y,limit);
    if (!Number.isFinite(z) || blocked(x,y,z) || surface(x,y,z+step,true) < z+height) return null;
    return [x,y,z];
  }
  // Collision is resolved one axis at a time so diagonal motion slides along a wall.
  function walk(body,dx,dy,dt) {
    for (const axis of [0,1]) {
      if (!(axis ? dy : dx)) continue;
      const x = body.x + (axis ? 0 : dx), y = body.y + (axis ? dy : 0);
      const maxZ = body.z + (body.grounded ? step : .04);
      const floor = surface(x,y,maxZ);
      if (!Number.isFinite(floor)) continue;
      const feet = Math.max(body.z,floor);
      if (blocked(x,y,feet) || surface(x,y,maxZ+.001,true) < feet+height) continue;
      body.x = x; body.y = y;
      if (body.grounded && floor >= body.z-step) body.z = floor;
    }
    const ground = surface(body.x,body.y,body.z+.045);
    body.vz -= 17.5 * dt;
    let z = body.z + body.vz*dt;
    if (body.vz > 0) {
      const head = surface(body.x,body.y,body.z+height-.005,true);
      if (z+height >= head) {z = head-height-.001; body.vz = 0;}
    }
    body.grounded = z <= ground && body.vz <= 0;
    body.z = body.grounded ? ground : z;
    if (body.grounded) body.vz = 0;
  }
  return {surface,landing,walk};
}
