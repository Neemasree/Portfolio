const artwork = document.querySelector('.hero-art');
const canvas = artwork?.querySelector('canvas');
const context = canvas?.getContext('2d');
const canTilt = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');

if (context) {
  const turns = 96;
  const sides = 12;
  const fullTurn = Math.PI * 2;
  const scale = canvas.width / 640;

  function center(t) {
    const radius = 1.32 + 0.50 * Math.cos(3 * t);
    return [radius * Math.cos(2 * t), radius * Math.sin(2 * t), 0.59 * Math.sin(3 * t)];
  }

  function normalize([x, y, z]) {
    const length = Math.hypot(x, y, z);
    return [x / length, y / length, z / length];
  }

  const mesh = Array.from({ length: turns }, (_, index) => {
    const t = index * fullTurn / turns;
    const [x, y, z] = center(t);
    const next = center(t + 0.001);
    const [tx, ty, tz] = normalize([next[0] - x, next[1] - y, next[2] - z]);
    const [nx, ny] = normalize([-ty, tx, 0]);
    const binormal = [-tz * ny, tz * nx, tx * ny - ty * nx];
    return Array.from({ length: sides }, (_, side) => {
      const angle = side * fullTurn / sides;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const normal = [nx * c + binormal[0] * s, ny * c + binormal[1] * s, binormal[2] * s];
      return { point: [x, y, z].map((value, axis) => value + normal[axis] * 0.26), normal };
    });
  });

  let pitch = -0.48;
  let yaw = 0.33;
  let frame = 0;

  function draw() {
    frame = 0;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    function rotate([x, y, z]) {
      const horizontal = x * cy + z * sy;
      const depth = -x * sy + z * cy;
      return [horizontal, y * cp - depth * sp, y * sp + depth * cp];
    }

    const rings = mesh.map(ring => ring.map(vertex => {
      const [x, y, z] = rotate(vertex.point);
      const perspective = 114 * 6 / (6 - z);
      return { x: 320 + x * perspective, y: 316 + y * perspective, z, normal: rotate(vertex.normal) };
    }));

    const faces = [];
    rings.forEach((ring, i) => ring.forEach((point, side) => {
      const nextRing = rings[(i + 1) % turns];
      const nextSide = (side + 1) % sides;
      const vertices = [point, ring[nextSide], nextRing[nextSide], nextRing[side]];
      const depth = vertices.reduce((sum, vertex) => sum + vertex.z, 0) / 4;
      const light = vertices.reduce((sum, vertex) => {
        const [x, y, z] = vertex.normal;
        return sum + Math.max(0, -0.44 * x - 0.49 * y + 0.75 * z);
      }, 0) / 4;
      faces.push({ vertices, depth, light, i });
    }));

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    faces.sort((a, b) => a.depth - b.depth);
    for (const { vertices, light, depth, i } of faces) {
      const highlight = light ** 2 * 56;
      const hue = 267 + 44 * Math.sin(i * fullTurn / turns) + 12 * depth;
      const color = `hsl(${hue} 82% ${23 + highlight}%)`;
      context.beginPath();
      context.moveTo(vertices[0].x, vertices[0].y);
      for (const vertex of vertices.slice(1)) context.lineTo(vertex.x, vertex.y);
      context.closePath();
      context.fillStyle = color;
      context.fill();
      context.lineWidth = 0.8;
      context.strokeStyle = color;
      context.stroke();
    }
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function reset() {
    pitch = -0.48;
    yaw = 0.33;
    requestDraw();
  }

  draw();
  artwork.classList.add('ready');
  artwork.addEventListener('pointermove', (event) => {
    if (!canTilt.matches || event.pointerType !== 'mouse') return;
    const bounds = artwork.getBoundingClientRect();
    pitch = -0.48 + (0.5 - (event.clientY - bounds.top) / bounds.height) * 0.95;
    yaw = 0.33 + ((event.clientX - bounds.left) / bounds.width - 0.5) * 1.2;
    requestDraw();
  });
  artwork.addEventListener('pointerleave', reset);
  artwork.addEventListener('pointercancel', reset);
  canTilt.addEventListener('change', reset);
}
