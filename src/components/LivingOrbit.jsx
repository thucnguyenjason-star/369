import { useEffectEvent, useLayoutEffect, useRef } from 'react';
import './LivingOrbit.css';

const wrap = value => ((value % 3) + 3) % 3;
const nearestTurn = (position, index) => index + 3 * Math.round((position - index) / 3);

function createOrbit(nav, initial, landscape, select) {
  const bodies = Array.from(nav.querySelectorAll('.steps-task-link'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let position = initial;
  let target = initial;
  let gesture;
  let frame;
  let dragged = false;
  let width, height;

  // A unit of travel is one third of a revolution. Project the ring onto
  // the ground plane and use the remaining depth for light and apparent size.
  function project() {
    bodies.forEach((body, index) => {
      const angle = (index - position) * Math.PI * 2 / 3;
      const depth = (Math.cos(angle) + 1) / 2;
      const x = Math.sin(angle) * width * .42;
      const y = Math.cos(angle) * height * .155;
      body.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      body.style.zIndex = Math.round(100 * depth) + 1;
      body.style.opacity = .72 + .28 * depth;
      body.style.setProperty('--size', .48 + .52 * depth);
      body.style.setProperty('--label-scale', .78 + .22 * depth);
    });
  }
  function resize() {
    width = nav.clientWidth;
    height = nav.clientHeight;
    project();
  }
  function move(next) {
    position = next;
    project();
    landscape.current?.seek(position);
  }
  function snap(next) {
    cancelAnimationFrame(frame);
    target = next;
    const from = position;
    const distance = next - from;
    if (reduced.matches || Math.abs(distance) < .001) {
      move(next);
      return;
    }
    const start = performance.now();
    const duration = 300 + Math.min(1, Math.abs(distance)) * 520;
    function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - (1 - t) ** 4 * (1 + 4 * t);
      move(t === 1 ? next : from + distance * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  function down(event) {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, last: event.clientX,
      time: event.timeStamp, speed: 0, step: Math.max(86, width * .36) };
  }
  function drag(event) {
    if (event.pointerId !== gesture?.id) return;
    const dx = gesture.x - event.clientX;
    if (!dragged) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(event.clientY - gesture.y)) return;
      dragged = true;
      nav.setPointerCapture(event.pointerId);
      gesture.origin = position;
      nav.dataset.dragging = 'true';
    }
    gesture.speed = (gesture.last - event.clientX) / Math.max(8, event.timeStamp - gesture.time);
    gesture.time = event.timeStamp;
    gesture.last = event.clientX;
    const next = gesture.origin + dx / gesture.step;
    gesture.next = next;
    cancelAnimationFrame(frame);
    if (!reduced.matches) frame = requestAnimationFrame(() => move(next));
  }
  function release(event) {
    if (event.pointerId !== gesture?.id) return;
    // On touch, transferring implicit capture from the button to the ring
    // also sends a bubbling lostpointercapture from the button.
    if (event.type === 'lostpointercapture' && event.target !== nav) return;
    if (dragged) {
      delete nav.dataset.dragging;
      const speed = event.timeStamp - gesture.time < 90 ? gesture.speed : 0;
      const coast = Math.max(-.38, Math.min(.38, speed * 85 / gesture.step));
      const next = event.type === 'pointerup' ? Math.round(gesture.next + coast) : target;
      const targetBeforeDrag = target;
      snap(next);
      if (wrap(next) !== wrap(targetBeforeDrag)) select(wrap(next));
    }
    gesture = null;
  }
  function click(event) {
    if (dragged && event.detail !== 0) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
  function motionChange() {
    if (reduced.matches) snap(target);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(nav);
  resize();
  nav.addEventListener('pointerdown', down);
  nav.addEventListener('pointermove', drag);
  nav.addEventListener('pointerup', release);
  nav.addEventListener('pointercancel', release);
  nav.addEventListener('lostpointercapture', release);
  nav.addEventListener('click', click, true);
  reduced.addEventListener('change', motionChange);
  return {
    choose(index) {
      if (wrap(target) !== index) snap(nearestTurn(position, index));
    },
    dispose() {
      cancelAnimationFrame(frame);
      delete nav.dataset.dragging;
      observer.disconnect();
      nav.removeEventListener('pointerdown', down);
      nav.removeEventListener('pointermove', drag);
      nav.removeEventListener('pointerup', release);
      nav.removeEventListener('pointercancel', release);
      nav.removeEventListener('lostpointercapture', release);
      nav.removeEventListener('click', click, true);
      reduced.removeEventListener('change', motionChange);
    },
  };
}

export default function LivingOrbit({ selected, landscape, onSelect, children }) {
  const nav = useRef(null);
  const orbit = useRef(null);
  const select = useEffectEvent(onSelect);
  const connect = useEffectEvent(() => createOrbit(nav.current, selected, landscape, select));
  useLayoutEffect(() => {
    const control = connect();
    orbit.current = control;
    return control.dispose;
  }, []);
  useLayoutEffect(() => { orbit.current.choose(selected); }, [selected]);

  return (
    <nav className="living-orbit" aria-label="Daily sessions" ref={nav}>
      <div className="living-track" aria-hidden="true">
        <i /><i /><i /><i /><i /><i />
      </div>
      {children}
    </nav>
  );
}
