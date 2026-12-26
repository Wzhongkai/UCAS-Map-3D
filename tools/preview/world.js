// Use the same indexed triangles for rendering, walkable surfaces and obstructions.
// Keep the mesh quantized. Only unpack the small patch around the walker.
function campusWorld(items, vertices, indices) {
  const radius = .22, step = .39, height = 1.8;

  // Closed walk boundaries in campus metres, simplified from the perimeter mesh
  // source (OpenStreetMap contributors, relation 13070360). Keep the five gate
  // forecourts inside and close gaps on the hillsides and at service entrances.
  const west = [
    [-336.2,731.9],[-302.6,773.2],[-143.4,746.1],[-103,734.7],[-77.8,694.5],[-70.5,699.5],
    [-59.5,681.8],[-67.1,677.4],[-19.8,597],[-1.2,560.8],[32,482.2],[47.4,438.5],
    [30.6,440.7],[28.9,435.4],[50.2,427.5],[55.7,422.2],[67.8,394],[75.4,394.2],
    [81,374],[84,354.5],[72.2,354],[80.9,301.3],[60.4,300.1],[63.4,282.9],
    [85.4,276],[161.4,-177.4],[168.5,-184.5],[168.5,-241.7],[171.2,-242.7],[192.7,-376],
    [186.8,-399.6],[186.4,-408.9],[-98.6,-407.9],[-103.5,-409.6],[-106.5,-414.8],[-149.7,-415.4],
    [-159.9,-449.8],[-154.6,-449.6],[-157.3,-466.4],[-152.9,-495],[-191.4,-501.2],[-196.2,-506.4],
    [-196.7,-573.2],[-192,-590.8],[-245.2,-661.2],[-247.5,-671.8],[-263.9,-651.9],[-296.9,-640.2],
    [-316.6,-618.4],[-322.2,-616.7],[-349.5,-586.1],[-364.9,-556.7],[-380.5,-541.6],[-392.8,-538.6],
    [-412.8,-515.3],[-376.8,-494.5],[-379.8,-488],[-408.7,-491.5],[-412.1,-458.5],[-393.5,-449.5],
    [-390.4,-424.4],[-432.7,-418.2],[-425.6,-391.7],[-505.1,-385.9],[-529.6,-366],[-570.9,-354.7],
    [-570,-336.8],[-585.9,-310.3],[-611.7,-312.3],[-630.4,-303.7],[-647.7,-281.5],[-647.4,-268],
    [-660.5,-257],[-676.2,-262.7],[-701.6,-265.9],[-742.5,-265.4],[-746.1,-250.7],[-735.2,-223],
    [-731.4,-190.6],[-768,-190.6],[-786.7,-177.2],[-794.8,-185.9],[-849.2,-152.7],[-809.6,-70.4],
    [-801.7,-60.7],[-793.9,-53.8],[-770.8,-43],[-740.1,-40.4],[-726.5,-32.3],[-721.4,-25.6],
    [-716.3,-12.7],[-700.5,94.3],[-703.7,107.8],[-708.5,114.5],[-715.3,120.4],[-710.6,127.3],
    [-690.5,116.2],[-669.8,108.7],[-439.6,105.9],[-423.1,106.2],[-407,109.5],[-398.1,112.5],
    [-288.4,169.9],[-284.3,169.4],[-264.4,190.9],[-244.6,243],[-215.6,255.3],[-202.1,263.8],
    [-173.6,298.7],[-173.6,301.8],[-179.1,304.9],[-221.1,348.3],[-229.6,361.2],[-226.2,369.9],
    [-258.9,413.2],[-268.5,435.8],[-273.2,454.2],[-272.7,477.6],[-270.4,489.2],[-265.4,499.2],
    [-267.8,504.1],[-274.6,511.1],[-336.3,545.7],[-378.5,567.3],[-377.1,604.7],[-383.8,667.1],
    [-370.7,688.2],[-373.7,691.9],[-368.8,724.9],
  ];
  const east = [
    [264.9,-186.7],[237.4,-17.8],[239.9,22.8],[319.8,29],[378.6,24.9],[384.6,-14.9],
    [414.6,-13.3],[439.5,-8.8],[468.5,-6.8],[525.7,-10.5],[533.6,-13.6],[540.6,-28.7],
    [537.4,-41.9],[545.4,-63.6],[546.7,-79.8],[560.1,-83.8],[558.1,-116.4],[570.7,-131.5],
    [554.7,-144.3],[555.3,-167.5],[564.5,-183.5],[553.4,-232.7],[534.2,-229.6],[516.3,-297.6],
    [575.8,-355.7],[595.4,-371.5],[612.3,-379.4],[630.4,-376],[758,-387.8],[766.1,-399.7],
    [761.2,-472.6],[947.8,-506.3],[957.5,-523.6],[964.1,-542.8],[967.5,-558.9],[968.5,-575.7],
    [965.7,-605.4],[953.7,-602.6],[952.7,-612.8],[918.7,-603.6],[915.8,-630.5],[923.7,-632],
    [922.6,-638.4],[957.9,-645.4],[945.9,-705.7],[932.8,-759.1],[930.2,-761.3],[579.5,-758.2],
    [509.5,-759.4],[366.2,-758.6],[359.5,-763.5],[347.5,-746.5],[354.5,-741.5],[356.2,-736],
    [298.4,-400.4],[290.9,-400.3],[288.3,-372.7],[292.2,-372.9],[290.8,-345.4],[271,-222],
    [262.5,-223],
    // Include the south pedestrian canopy and its flush approach, up to the outer kerb.
    [259.9,-207],[251.25,-207],[251.25,-202.05],[259.45,-202.05],[257.8,-191],[266,-190],
  ];
  // The staff residences form a detached site. Its walk limits are approximate,
  // based on the building footprints plus space for the south-facing viewpoints.
  const residences = [[770,560],[785,430],[957,395],[1083,407],[1135,457],
    [1128,640],[996,665],[847,675]];
  function inRing(ring,x,y) {
    let odd = false;
    for (let i=0,j=ring.length-1; i<ring.length; j=i++) {
      const a=ring[j], b=ring[i];
      if ((a[1]>y)!==(b[1]>y) && x<a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])) odd=!odd;
    }
    return odd;
  }
  // The two crossings overlap public roads in plan. Reserve just the bridge
  // deck and the three sloping tunnel lanes, including room to jump.
  const onBridge = (x,y) => x>138 && x<247 && Math.abs(y+73.1652-(x-103.935)*.16572)<2.75-radius;
  const inTunnel = (x,y) => x>183 && x<299 && Math.abs(y+386.5433-(x-159.2878)*.00660)<9.9-radius;
  function inside(x,y,z) {
    if (x>760 && y>390) return inRing(residences,x,y);
    if ((x<193 && inRing(west,x,y)) || (x>237 && inRing(east,x,y))) return true;
    if (onBridge(x,y)) return z>6.7 && z<9;
    if (inTunnel(x,y)) return z>=-2.1 && z<(x<207 ? 4 : 2.8-.015*(x-207));
    return false;
  }

  const cell = 6, cache = new Map(), chunks = [];
  for (const item of items) {
    if (item.backdrop) continue;
    const {origin, size, start, count, glazing = 0} = item;
    const scale = size.map(n => n / 65535);
    const trees = item.file.includes('/trees-');
    const end = start + count - glazing;
    const batch = 3 * (trees ? 1024 : 256);
    item.batches = [];
    // Include the separate glass pass in collision tests but keep it out of opaque draws.
    for (let i = start; i < start+count;) {
      let lx = 65535, ly = 65535, lz = 65535, hx = 0, hy = 0, hz = 0;
      const stop = Math.min(i + batch, i < end ? end : start+count);
      for (let j = i; j < stop; ++j) {
        const k = indices[j] * 4;
        const x = vertices[k], y = vertices[k + 1], z = vertices[k + 2];
        lx = Math.min(lx, x); ly = Math.min(ly, y); lz = Math.min(lz, z);
        hx = Math.max(hx, x); hy = Math.max(hy, y); hz = Math.max(hz, z);
      }
      const lo = [lx, ly, lz].map((n, a) => origin[a] + scale[a] * n);
      const hi = [hx, hy, hz].map((n, a) => origin[a] + scale[a] * n);
      const block = {i, stop, origin, scale, lo, hi};
      if (i < end) item.batches.push(block);
      if (!trees) chunks.push(block);
      i = stop;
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
          walls.push({minX,maxX,minY,maxY,low,high,ax,ay,az,bx,by,bz,cx,cy,cz});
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
  // On a slope only the part of an edge beside the walker can block movement.
  // A retaining wall can be metres higher at the far end of the triangle.
  function nearEdge(x,y,z,ax,ay,az,bx,by,bz) {
    const dx=bx-ax, dy=by-ay, dz=bz-az;
    let lo=0, hi=1;
    if (dz===0) {
      if (az<=z+step || az>=z+height) return false;
    } else {
      const a=(z+step-az)/dz, b=(z+height-az)/dz;
      lo=Math.max(0,Math.min(a,b));
      hi=Math.min(1,Math.max(a,b));
      if (lo>hi) return false;
    }
    const k=Math.max(lo,Math.min(hi,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy || 1)));
    return (x-ax-dx*k)**2 + (y-ay-dy*k)**2 < radius*radius;
  }
  function blocked(x,y,z) {
    for (const w of patch(x,y).walls) {
      if (w.high <= z+step || w.low >= z+height || x < w.minX-radius ||
          y < w.minY-radius || x > w.maxX+radius || y > w.maxY+radius) continue;
      if (nearEdge(x,y,z,w.ax,w.ay,w.az,w.bx,w.by,w.bz) || nearEdge(x,y,z,w.bx,w.by,w.bz,w.cx,w.cy,w.cz) ||
          nearEdge(x,y,z,w.cx,w.cy,w.cz,w.ax,w.ay,w.az)) return true;
    }
    return false;
  }
  function landing(x,y,limit = Infinity,free = false) {
    // When switching from overhead, skip bridge arches and the highway above the tunnel.
    if (!free && onBridge(x,y)) limit=Math.min(limit,8);
    if (!free && inTunnel(x,y) && x>=207 && x<=286) limit=Math.min(limit,2);
    const z = surface(x,y,limit);
    if (!Number.isFinite(z) || (!free && !inside(x,y,z)) ||
        blocked(x,y,z) || surface(x,y,z+step,true) < z+height) return null;
    return [x,y,z];
  }
  // Collision is resolved one axis at a time so diagonal motion slides along a wall.
  function walk(body,dx,dy,dt) {
    for (const axis of [0,1]) {
      if (!(axis ? dy : dx)) continue;
      const x = body.x + (axis ? 0 : dx), y = body.y + (axis ? dy : 0);
      const maxZ = body.z + (body.grounded ? step : .04);
      const floor = surface(x,y,maxZ);
      if (!Number.isFinite(floor) || !inside(x,y,floor)) continue;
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
  return {surface,landing,walk,inside};
}
