import { setLandscapeTint } from '../lib/browserEdges';
import { useEffectEvent, useImperativeHandle, useLayoutEffect, useRef } from 'react';

const palettes = {
  morning: ['#93b8d1','#f9ecda','#ffd7ad','#acafb0','#82999c','#54767b','#31545c','#153742'],
  afternoon: ['#abbeb4','#f7dfae','#ffc876','#c2a476','#a49262','#737852','#485941','#253b32'],
  evening: ['#08152e','#2a4065','#847fa0','#525e80','#35496a','#213655','#132644','#08162d'],
};


const times = { morning: 0, afternoon: 1, evening: 2 };
// Each increment of the 820ms orbit rotation eases into the sky over
// another 2.3s. Overlapping increments retain their own progress on reversal.
const skyFollowMs = 2300;
const colors = Object.values(palettes).map(row =>
  row.map(hex => hex.slice(1).match(/../g).map(channel => parseInt(channel, 16)))
);

function smooth(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function lighting(time) {
  // -1 is last night's sky, directly adjacent to sunrise at 0.
  const start = time < 0 ? -1 : time < 1 ? 0 : 1;
  const amount = smooth(time - start);
  return colors.at(start).map((rgb, i) => {
    const channels = rgb.map((value, j) =>
      Math.round(value + (colors[start + 1][i][j] - value) * amount)
    );
    return '#' + channels.map(n => n.toString(16).padStart(2, '0')).join('');
  });
}

// Geometry and texture stay fixed across every time of day.
function buildScene(canvas) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const scale = Math.min(devicePixelRatio, 2, 2400 / w);
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.scale(scale, scale);
  const compact = w < 760;
  const narrowOrbit = compact && canvas.parentElement.classList.contains('intention');
  let seed = 369;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Interpolate seeded noise at several scales for a stable, craggy skyline.
  const mountains = palettes.morning.slice(3).map((_, i) => {
    const noise = Array.from({ length: 1024 }, () => random() - .5);
    const profile = (t) => {
      let height = 0;
      for (let f = 4; f <= 512; f *= 2) {
        const n = t * f, k = Math.floor(n);
        height += (noise[k] + (noise[k + 1] - noise[k]) * (n - k)) / f ** .85;
      }
      return height;
    };
    const base = .7 + .056 * i;
    const path = new Path2D();
    path.moveTo(-24, h);
    for (let x = 0; x <= w; x++) {
      const t = x / w;
      const slope = Math.abs(t - (i % 2 ? .35 : .62));
      const y = h * (base - slope * .21 + profile(t) * (compact ? .2 : .31));
      if (!x) path.lineTo(-24, y);
      path.lineTo(x, y);
      if (x === w) path.lineTo(w + 24, y);
      if (i >= 2) {
        const tree = random() ** 2 * (i - 1) ** 2 * Math.min(w, h) * .0018;
        path.lineTo(x + .5, y - tree);
        path.lineTo(x + 1, y);
      }
    }
    path.lineTo(w + 24, h);
    return { path, base };
  });

  // Fine paper grain softens gradient banding.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 160;
  const brush = tile.getContext('2d');
  const grain = brush.createImageData(160, 160);
  for (let i = 0; i < grain.data.length; i += 4) {
    grain.data.fill(random() * 255, i, i + 3);
    grain.data[i + 3] = 10;
  }
  brush.putImageData(grain, 0, 0);

  const texture = ctx.createPattern(tile, 'repeat');
  const stars = Array.from({ length: Math.ceil(w * h / 3300) }, () => ({
    x: random() * w, y: random() * h * .63,
    size: .5 + random() ** 4 * 1.7, brightness: random() * .8 + .16,
  }));
  const gradient = (top, bottom, colors) => {
    const fill = ctx.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  };

  function orb(x, y, radius, light, disc, opacity) {
    if (!opacity) return;
    ctx.globalAlpha = opacity;
    const glow = ctx.createRadialGradient(x, y, radius, x, y, radius * 4.6);
    glow.addColorStop(0, light + 'b0');
    glow.addColorStop(.28, light + '48');
    glow.addColorStop(1, light + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  return (time, seconds) => {
    const [sky, haze, horizon, ...ridges] = lighting(time);
    setLandscapeTint(sky, ridges[4]);
    const dawn = smooth(-time);
    const night = dawn || smooth(time - 1);
    const daylight = time < 0 ? 2 * dawn : time;
    const drift = Math.sin(seconds * .12);
    ctx.fillStyle = gradient(0, h * .75, [sky, haze, horizon]);
    ctx.fillRect(0, 0, w, h);

    if (night) {
      ctx.fillStyle = '#fffbea';
      for (const { x, y, size, brightness } of stars) {
        ctx.globalAlpha = brightness * smooth((night - y / h * .6) / .62);
        ctx.fillRect(x, y, size, size);
        if (size > 2.1) {
          ctx.fillRect(x + .7, y - 3, .6, 8);
          ctx.fillRect(x - 3, y + .7, 8, .6);
        }
      }
      ctx.globalAlpha = 1;
    }

    // The sun crests before afternoon. The moon crosses its apex at the
    // evening seam (2 and -1), continuing in the same direction into dawn.
    const sunX = w * (narrowOrbit ? .88 : (compact ? .75 : .73) + .1 * time);
    const sunY = h * ((compact ? .29 : .255) + .36 * (time - .89) ** 2);
    const lunarHour = time < 0 ? time + 1 : time - 2;
    const moonX = w * (narrowOrbit ? .89 : .8 + .11 * lunarHour);
    const moonY = h * ((narrowOrbit ? .2 : compact ? .315 : .265) + .49 * lunarHour ** 2);
    orb(sunX, sunY, Math.min(w * .065, h * .068), '#ffdf95', '#fffae1', 1 - night);
    orb(moonX, moonY, Math.min(w * .065, h * .048), '#e2edff', '#fff9df', night);

    const lightX = sunX * (1 - night) + moonX * night;

    mountains.forEach(({ path, base }, i) => {
      ctx.save();
      ctx.translate((drift + daylight - 1) * (i + 1) * .85, 0);
      ctx.fillStyle = gradient(h * (base - .13), h * (base + .07), [ridges[i], i === 4 ? ridges[i] : haze]);
      ctx.fill(path);
      ctx.clip(path);

      // Raking light moves over the slopes and cools to moonlight at dusk.
      const shade = ctx.createLinearGradient(0, 0, w, 0);
      shade.addColorStop(0, '#071a3440');
      shade.addColorStop(lightX / w, horizon + '44');
      shade.addColorStop(1, '#091c3420');
      ctx.globalAlpha = .42 + .45 * Math.abs(daylight - 1);
      ctx.fillStyle = shade;
      ctx.fillRect(-24, 0, w + 48, h);

      if (i < 4) {
        ctx.translate(w * (.5 + .33 * Math.sin(seconds * .09 + i * 2)), h * (base - .025));
        ctx.scale(w * .62, h * .07);
        const mist = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        mist.addColorStop(0, haze + '95');
        mist.addColorStop(1, haze + '00');
        ctx.fillStyle = mist;
        ctx.fillRect(-1, -1, 2, 2);
      }
      ctx.restore();
    });
    ctx.fillStyle = gradient(h * .84, h, [ridges[4] + '00', ridges[4]]);
    ctx.fillRect(0, h * .84, w, h * .16);
    ctx.fillStyle = texture;
    ctx.fillRect(0, 0, w, h);
  };
}

function animate(canvas, initial, awakening) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let render, frame, timer;
  let current = initial, target = initial, from = initial;
  const travel = [];
  let opening = awakening;
  const openingStart = (document.timeline.currentTime ?? performance.now()) + 2300;
  let started = opening ? openingStart : 0;
  let duration = opening ? 2700 : 3000;
  if (opening) {
    from = initial - 1;
    current = motion.matches ? initial : from;
  }
  let ink;
  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  }
  function draw(now) {
    if (!render || document.hidden) return;
    if (motion.matches) {
      from = target;
      travel.length = 0;
    }
    const elapsed = now - openingStart;
    const progress = smooth((now - started) / duration);
    if (opening) {
      const reveal = smooth((elapsed - 1900) / 800);
      canvas.parentElement.style.setProperty('--home-reveal', reveal);
    }
    current = progress === 1 ? target : from + (target - from) * progress;
    // Subtract only the unfinished part of each movement. Keep the orbit
    // unwrapped until rendering so evening → morning never passes noon.
    while (travel.length && now - travel[0].at >= skyFollowMs) travel.shift();
    for (const { at, distance } of travel) {
      current -= distance * (1 - smooth((now - at) / skyFollowMs));
    }
    const phase = ((current % 3) + 3) % 3;
    const time = phase > 2 ? phase - 3 : phase;
    render(time, motion.matches ? 0 : now / 1000);
    const nextInk = time > 1.59 || time < -.59 ? '#fffaf0' : time > .5 ? '#303b2c' : '#173343';
    // The opening UI belongs to the destination even when the user skips.
    if (!opening && ink !== nextInk) {
      ink = nextInk;
      canvas.parentElement.style.setProperty('--scene-ink', ink);
    }
    if (opening && elapsed < 2700) {
      if (elapsed < 0) timer = setTimeout(refresh, -elapsed);
      else frame = requestAnimationFrame(draw);
      return;
    }
    if (motion.matches) return;
    // Slow ambient drift needs fewer repaints than a session change.
    if (travel.length || current !== target) frame = requestAnimationFrame(draw);
    else timer = setTimeout(() => { frame = requestAnimationFrame(draw); }, 80);
  }
  function refresh() {
    stop();
    draw(performance.now());
  }
  const observer = new ResizeObserver(() => {
    render = buildScene(canvas);
    refresh();
  });
  const initialColors = lighting(current);
  setLandscapeTint(initialColors[0], initialColors.at(-1));
  observer.observe(canvas);
  motion.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  return {
    seek(position) {
      if (opening || position === target) return;
      if (!motion.matches) travel.push({ at: performance.now(), distance: position - target });
      from = target = position;
      if (travel.length <= 1) refresh();
    },
    select(next, launching, controlled) {
      if (opening && !launching) {
        opening = false;
        from = target = current = next;
        canvas.parentElement.style.removeProperty('--home-reveal');
        refresh();
        return;
      }
      if (next === target || (controlled && !opening)) return;
      from = current;
      target = next;
      // A boundary during launch must not restart the Home reveal.
      started = opening ? Math.max(openingStart, performance.now()) : performance.now();
      duration = opening ? Math.max(1, openingStart + 2700 - started) : 3000;
      refresh();
    },
    dispose() {
      stop();
      observer.disconnect();
      // A route change may replace this canvas in the same commit.
      queueMicrotask(() => {
        if (!document.querySelector('.rhythm-landscape')) setLandscapeTint();
      });
      motion.removeEventListener('change', refresh);
      document.removeEventListener('visibilitychange', refresh);
    },
  };
}

export default function Landscape({ period, awakening = false, ref }) {
  const canvas = useRef(null);
  const player = useRef(null);
  // Activity reconnects layout effects when Home is revealed again.
  const start = useEffectEvent(() => animate(canvas.current, times[period], awakening));
  useLayoutEffect(() => {
    const animation = start();
    player.current = animation;
    return () => animation.dispose();
  }, []);
  useImperativeHandle(ref, () => ({ seek: position => player.current.seek(position) }), []);
  useLayoutEffect(() => { player.current.select(times[period], awakening, !!ref); }, [period, awakening, ref]);
  return <canvas className="rhythm-landscape" ref={canvas} aria-hidden="true" />;
}
