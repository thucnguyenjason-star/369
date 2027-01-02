// Encode the inverse spiral as a small vector field. The SVG filter samples
// the live DOM, including the landscape canvas, without taking a screenshot.
export function lensMap(width, height, x, y) {
  const map = document.createElement('canvas');
  map.width = map.height = 192;
  const ctx = map.getContext('2d');
  const pixels = ctx.createImageData(map.width, map.height);
  const span = Math.hypot(width, height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const u = ((i / 4 % map.width + .5) * width / map.width - x) / span;
    const v = ((Math.floor(i / 4 / map.width) + .5) * height / map.height - y) / span;
    const r = Math.hypot(u, v);
    const twist = 1.6 / (1 + 12 * r * r);
    pixels.data[i] = 255 * (.5 + twist * (v + .42 * u));
    pixels.data[i + 1] = 255 * (.5 + twist * (.42 * v - u));
    pixels.data[i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return map.toDataURL();
}

const particles = Array.from({ length: 220 }, () => ({
  angle: Math.random() * Math.PI * 2,
  depth: Math.random(),
  size: .35 + Math.random() ** 3 * 1.6,
}));

function smooth(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

export function drawTunnel(ctx, width, height, x, y, ms, pull) {
  const awake = smooth(ms / 200);
  const travel = Math.max(0, (ms - 700) / 600);
  const arrival = smooth((ms - 1300) / 500);
  const span = Math.hypot(width, height);
  ctx.clearRect(0, 0, width, height);
  ctx.canvas.style.opacity = 1 - arrival;
  ctx.save();
  ctx.translate(x, y);
  const sky = ctx.createRadialGradient(0, 0, 0, 0, 0, span * .58);
  sky.addColorStop(0, '#01040d');
  sky.addColorStop(.24, '#102443');
  sky.addColorStop(1, '#030917');
  ctx.fillStyle = sky;
  ctx.globalAlpha = pull;
  ctx.fillRect(-x, -y, width, height);

  const radius = 15 + awake * 3 + span * (.075 * pull ** 4 + .55 * arrival ** 3);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 2.6);
  glow.addColorStop(0, '#01030b');
  glow.addColorStop(.32, '#030716');
  glow.addColorStop(.385, '#ffe4a2');
  glow.addColorStop(.41, '#eab76d66');
  glow.addColorStop(.58, '#4879b733');
  glow.addColorStop(1, '#274d8200');
  ctx.globalAlpha = awake * (1 - .84 * smooth(travel));
  ctx.fillStyle = glow;
  ctx.fillRect(-radius * 3, -radius * 3, radius * 6, radius * 6);
  ctx.rotate((ms / 260) ** 2 * .55);
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = i % 2 ? '#ffdc94aa' : '#fff0c9';
    ctx.lineWidth = i === 0 ? 1.4 : .7;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * (1 + i * .12), radius, i * .65, i, i + 3.8);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pull * .8 + travel * .32);
  for (const { angle, depth, size } of particles) {
    // Perspective projection stretches nearby stars as forward speed rises.
    const z = (depth + 4 - travel * (.25 + .68 * travel)) % 1;
    const r = span * .065 / (z + .045);
    const trail = r * (.008 + Math.min(1, travel) ** 2 * .025 / (z + .045));
    ctx.globalAlpha = pull ** 3 * (1 - z) * smooth((1 - z) * 5);
    ctx.strokeStyle = size > .8 ? '#ffe2a7' : '#a1c6f6';
    ctx.lineWidth = size;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    ctx.beginPath();
    ctx.moveTo(dx * r, dy * r);
    ctx.lineTo(dx * (r + trail), dy * (r + trail));
    ctx.stroke();
  }
  ctx.restore();
}
