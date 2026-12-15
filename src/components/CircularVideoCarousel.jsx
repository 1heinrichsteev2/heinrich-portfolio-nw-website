import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { flushSync } from 'react-dom';
import { createPortal } from 'react-dom';
import '../styles/CircularCarousel.css';
import { stopScroll, startScroll } from '../hooks/useSmoothScroll';

const PRESETS = {
  cylinder: {
    axis: 'y',
    tilt: -5,
    perspective: 2500,
    curve: 1,
    spread: 1,
    inward: false,
    billboard: false,
    backfaces: false,
    window: 0
  }
};

const DRAG_THRESHOLD = 5;
const SPRING = 118;
const SETTLE_SPEED = 9;
const TO_RAD = Math.PI / 180;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const wrap = degrees => ((((degrees + 180) % 360) + 360) % 360) - 180;

const rotateX = (p, degrees) => {
  const r = degrees * TO_RAD;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
};

const rotateY = (p, degrees) => {
  const r = degrees * TO_RAD;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};

const Digits = ({ value }) => (
  <span className="circular-carousel__digits">
    {String(value).padStart(2, '0').split('').map((digit, index) => (
      <span key={index} className="circular-carousel__digit">
        <span className="circular-carousel__reel" style={{ transform: `translateY(${-Number(digit) * 10}%)` }}>
          {'0123456789'.split('').map(number => <span key={number}>{number}</span>)}
        </span>
      </span>
    ))}
  </span>
);

const usePrefersReducedMotion = () => {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return undefined;
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  return reduced;
};

export default function CircularVideoCarousel({
  items,
  cardWidth = 320,
  aspectRatio = 16 / 10,
  gap = 8,
  curve = 1,
  tilt = -5,
  perspective = 1800,
  direction = 'left',
  draggable = true,
  momentum = 0.6,
  snap = true,
  pauseOnHover = true,
  focusOnClick = true,
  parallax = 0.3,
  stretch = 0.5,
  depthFade = 0.55,
  fadeColor = '#050505',
  innerShade = 0.6,
  cornerRadius = 12,
  captions = true
}) {
  const incoming = items?.length ? items : [];
  const [list, setList] = useState(incoming);
  const [viewportWidth, setViewportWidth] = useState(
    typeof window === 'undefined' ? 1440 : window.innerWidth
  );
  const count = list.length;
  const reduced = usePrefersReducedMotion();
  const layout = PRESETS.cylinder;
  const axis = layout.axis;
  const curveValue = clamp(curve ?? layout.curve, 0, 1);
  const cardW = Math.max(40, viewportWidth <= 700 ? 240 : cardWidth);
  const cardH = cardW / clamp(aspectRatio, 0.2, 5);
  const along = cardW;
  const step = 360 / count;

  const radius = useMemo(() => {
    const n = Math.max(count, 3);
    const pitch = (along + gap) * layout.spread;
    const chord = pitch / (2 * Math.sin(Math.PI / n));
    const arc = (n * pitch) / (2 * Math.PI);
    return Math.max(chord + (arc - chord) * curveValue, along * 0.6);
  }, [count, along, gap, curveValue, layout.spread]);

  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const cameraRef = useRef(null);
  const ringRef = useRef(null);
  const cardRefs = useRef([]);
  const videoRefs = useRef([]);
  const wakeRef = useRef(() => {});
  const measureRef = useRef(() => {});
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [muted, setMuted] = useState(true);
  const [inView, setInView] = useState(false);
  const [sectionVisible, setSectionVisible] = useState(false);
  const [tabVisible, setTabVisible] = useState(!document.hidden);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const lightboxVideoRef = useRef(null);
  const [lightboxMuted, setLightboxMuted] = useState(false);
  const [lightboxVolume, setLightboxVolume] = useState(1);
  const [lightboxPlaying, setLightboxPlaying] = useState(false);
  const [lightboxError, setLightboxError] = useState('');
  const lightboxCloseRef = useRef(null);
  const lastCardFocusRef = useRef(null);
  const readyRef = useRef(false);
  readyRef.current = ready;

  const stateRef = useRef({
    angle: 0,
    velocity: 0,
    target: null,
    dir: direction === 'right' ? 1 : -1,
    press: null,
    drag: false,
    hover: false,
    pointer: { inside: false, x: 0, y: 0 },
    yaw: 0,
    pitch: 0,
    holdUntil: 0,
    wheelTimer: 0,
    suppressClick: false,
    fit: 1,
    shift: 0,
    last: 0
  });

  const settings = {
    count, step, radius, layout, axis, tilt,
    perspective: perspective ?? layout.perspective,
    cardW, cardH,
    draggable, momentum: clamp(momentum, 0, 1), snap,
    pauseOnHover, parallax: reduced ? 0 : clamp(parallax, 0, 1),
    stretch: reduced ? 0 : clamp(stretch, 0, 1),
    depthFade: clamp(depthFade, 0, 1),
    captions, reduced
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => setList(incoming), [items]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      setSectionVisible(entry.isIntersecting);
    }, {
      threshold: 0.16
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    setMuted(true);
  }, [active]);

  useEffect(() => {
    if (selectedIndex === null) return undefined;

    lastCardFocusRef.current = document.activeElement;
    const scrollY = window.scrollY;
    const body = document.body;
    const html = document.documentElement;
    const bodyStyle = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
      overflow: body.style.overflow
    };
    const htmlOverflow = html.style.overflow;
    const bodyWasLocked = body.classList.contains('is-locked');

    stopScroll();
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.width = '100%';
    body.style.overflow = 'hidden';
    html.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => lightboxCloseRef.current?.focus(), 60);

    return () => {
      clearTimeout(focusTimer);
      body.style.position = bodyStyle.position;
      body.style.top = bodyStyle.top;
      body.style.width = bodyStyle.width;
      body.style.overflow = bodyStyle.overflow;
      html.style.overflow = htmlOverflow;
      startScroll();
      if (bodyWasLocked) body.classList.add('is-locked');
      else body.classList.remove('is-locked');
      window.scrollTo(0, scrollY);
      if (lastCardFocusRef.current?.focus) lastCardFocusRef.current.focus();
    };
  }, [selectedIndex !== null, count]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedIndex === null) return undefined;
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        setSelectedIndex(null);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        openLightbox((selectedIndex - 1 + count) % count, false);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        openLightbox((selectedIndex + 1) % count, false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, count]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const nextIndex = selectedIndex;
    setActive(nextIndex);

    const video = lightboxVideoRef.current;
    if (!video) return;
    video.muted = false;
    video.volume = lightboxVolume;
    video.currentTime = 0;
    if (video.paused) video.play().catch(() => {});
  }, [selectedIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const shouldPlay = inView && sectionVisible && tabVisible && selectedIndex === null;
    videoRefs.current.forEach((video, index) => {
      if (!video) return;
      const circularDistance = Math.min(
        Math.abs(index - active),
        count - Math.abs(index - active)
      );
      const visible = circularDistance <= 2;
      video.muted = index === active ? muted : true;
      video.preload = visible ? 'metadata' : 'none';
      if (shouldPlay && visible) {
        if (video.paused) video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [active, count, inView, sectionVisible, tabVisible, muted, selectedIndex]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const camera = cameraRef.current;
    const ring = ringRef.current;
    if (!root || !stage || !camera || !ring) return undefined;

    const state = stateRef.current;
    let raf = 0;
    let sectionVisible = true;

    const nearest = angle => Math.round(angle / settingsRef.current.step) * settingsRef.current.step;

    const measure = () => {
      const s = settingsRef.current;
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const width = rect.width * 0.94;
      const height = rect.height * 0.92;
      const P = s.perspective;
      let minY = Infinity;
      let maxY = -Infinity;
      const corners = [
        [-s.cardW / 2, -s.cardH / 2],
        [s.cardW / 2, -s.cardH / 2],
        [-s.cardW / 2, s.cardH / 2],
        [s.cardW / 2, s.cardH / 2]
      ];
      for (let a = -78; a <= 78; a += 6) {
        for (const [cx, cy] of corners) {
          const p = rotateX(rotateY([cx, cy, s.radius], a), s.tilt);
          const projected = [p[0], p[1], p[2] - s.radius];
          if (projected[2] >= P * 0.95) continue;
          const k = P / (P - projected[2]);
          minY = Math.min(minY, projected[1] * k);
          maxY = Math.max(maxY, projected[1] * k);
        }
      }
      const spanY = Math.max(maxY - minY, 1);
      const mobile = rect.width <= 700;
      const fit = mobile
        ? Math.min(1.05, width / (s.cardW * 1.45), height / (s.cardH * 2.7))
        : Math.min(1.05, width / (s.cardW * 2.8), height / (s.cardH * 2.45));
      state.fit = fit;
      state.shift = -((minY + maxY) / 2) * fit;
      stage.style.perspective = `${P}px`;
      stage.style.transform = `translate3d(0, ${state.shift}px, 0) scale(${fit})`;
    };
    measureRef.current = measure;

    const advance = (s, dt) => {
      const paused = (s.pauseOnHover && state.hover) || state.drag || performance.now() < state.holdUntil;
      const cruise = 0;
      let busy = state.drag;
      if (state.drag) {
        state.velocity = 0;
      } else if (state.target !== null) {
        let remaining = dt;
        const damping = 2 * Math.sqrt(SPRING);
        while (remaining > 0) {
          const h = Math.min(remaining, 1 / 240);
          const accel = SPRING * (state.target - state.angle) - damping * state.velocity;
          state.velocity += accel * h;
          state.angle += state.velocity * h;
          remaining -= h;
        }
        if (Math.abs(state.target - state.angle) < 0.004 && Math.abs(state.velocity) < 0.03) {
          state.angle = state.target;
          state.velocity = 0;
          state.target = null;
        }
        busy = true;
      } else {
        const tau = 0.18 + s.momentum * 1.5;
        state.velocity += (cruise - state.velocity) * (1 - Math.exp(-dt / tau));
        state.angle += state.velocity * dt;
        if (cruise === 0 && s.snap && Math.abs(state.velocity) < SETTLE_SPEED) {
          state.target = nearest(state.angle);
        }
        busy = Math.abs(state.velocity) > 0.01 || state.target !== null;
      }
      if (performance.now() < state.holdUntil) busy = true;

      const ease = 1 - Math.exp(-dt / 0.35);
      const aimYaw = state.pointer.inside ? state.pointer.x * s.parallax * 9 : 0;
      const aimPitch = state.pointer.inside ? -state.pointer.y * s.parallax * 6 : 0;
      state.yaw += (aimYaw - state.yaw) * ease;
      state.pitch += (aimPitch - state.pitch) * ease;
      if (Math.abs(aimYaw - state.yaw) > 0.01 || Math.abs(aimPitch - state.pitch) > 0.01) busy = true;
      return { busy, paused };
    };

    const render = s => {
      const swell = 1 + s.stretch * 0.12 * Math.min(1, Math.abs(state.velocity) / 420);
      const R = s.radius * swell;
      camera.style.transform = `translate3d(0, 0, ${-R}px) rotateX(${s.tilt + state.pitch}deg) rotateY(${state.yaw}deg)`;
      ring.style.transform = `rotateY(${state.angle}deg)`;

      for (let index = 0; index < s.count; index++) {
        const card = cardRefs.current[index];
        if (!card) continue;
        const base = index * s.step;
        card.style.transform = `rotateY(${base}deg) translateZ(${R}px)`;
        const world = wrap(base + state.angle);
        const facing = Math.cos(world * TO_RAD);
        const fade = s.depthFade * Math.pow((1 - facing) / 2, 1.25);
        card.style.setProperty('--cc-depth', fade.toFixed(3));
        card.style.visibility = Math.abs(world) > 125 ? 'hidden' : '';
      }

      const index = ((Math.round(-state.angle / s.step) % s.count) + s.count) % s.count || 0;
      if (index !== activeRef.current) {
        activeRef.current = index;
        setActive(index);
      }
    };

    const frame = now => {
      raf = 0;
      const s = settingsRef.current;
      const dt = state.last ? Math.min((now - state.last) / 1000, 0.05) : 1 / 60;
      state.last = now;
      const { busy } = advance(s, dt);
      render(s);
      if (busy && sectionVisible && !document.hidden) raf = requestAnimationFrame(frame);
      else state.last = 0;
    };

    const wake = () => {
      if (!raf && sectionVisible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    wakeRef.current = wake;

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        state.last = 0;
      } else wake();
    };

    const resize = new ResizeObserver(() => {
      measure();
      wake();
    });
    resize.observe(root);

    const io = new IntersectionObserver(([entry]) => {
      sectionVisible = entry.isIntersecting;
      setSectionVisible(entry.isIntersecting);
      if (sectionVisible) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
        state.last = 0;
      }
    });
    io.observe(root);

    const onWheel = event => {
      if (!settingsRef.current.draggable) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : 0;
      if (!delta) return;
      event.preventDefault();
      const s = settingsRef.current;
      const perPixel = 180 / (Math.PI * s.radius * state.fit);
      state.target = null;
      state.angle -= delta * perPixel;
      state.velocity = -delta * perPixel * 30;
      state.holdUntil = performance.now() + 1600;
      clearTimeout(state.wheelTimer);
      state.wheelTimer = setTimeout(() => {
        if (settingsRef.current.snap) state.target = nearest(state.angle + state.velocity * 0.12);
        wake();
      }, 140);
      wake();
    };
    root.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('visibilitychange', onVisibility);

    measure();
    render(settingsRef.current);
    wake();
    setReady(true);

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      io.disconnect();
      clearTimeout(state.wheelTimer);
      root.removeEventListener('wheel', onWheel);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [radius, cardW, cardH, tilt, perspective, curve, count]);

  useLayoutEffect(() => {
    measureRef.current();
    wakeRef.current();
  }, [radius, cardW, cardH, tilt, perspective, curve, count]);

  useEffect(() => wakeRef.current());

  const focusIndex = useCallback(index => {
    const state = stateRef.current;
    const s = settingsRef.current;
    let target = -index * s.step;
    target += 360 * Math.round((state.angle - target) / 360);
    state.target = target;
    state.holdUntil = performance.now() + 2800;
    wakeRef.current();
  }, []);

  const stepBy = useCallback(delta => {
    const state = stateRef.current;
    const s = settingsRef.current;
    const base = state.target ?? Math.round(state.angle / s.step) * s.step;
    state.target = base - delta * s.step;
    state.holdUntil = performance.now() + 2800;
    wakeRef.current();
  }, []);

  const updatePointer = event => {
    const rect = rootRef.current.getBoundingClientRect();
    const pointer = stateRef.current.pointer;
    pointer.x = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    pointer.y = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
  };

  const handlePointerDown = event => {
    const state = stateRef.current;
    state.suppressClick = false;
    if (!draggable || event.button !== 0) return;
    state.press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      angle: state.angle,
      moved: false,
      origin: 0,
      samples: [{ time: performance.now(), angle: state.angle }]
    };
  };

  const handlePointerMove = event => {
    const state = stateRef.current;
    if (event.pointerType === 'mouse') {
      state.pointer.inside = true;
      updatePointer(event);
    }
    const press = state.press;
    if (!press || press.id !== event.pointerId) {
      wakeRef.current();
      return;
    }
    const s = settingsRef.current;
    const delta = event.clientX - press.x;
    const cross = event.clientY - press.y;
    if (!press.moved) {
      if (Math.abs(delta) < DRAG_THRESHOLD) return;
      if (Math.abs(cross) > Math.abs(delta) * 1.2 && event.pointerType !== 'mouse') {
        state.press = null;
        return;
      }
      press.moved = true;
      press.origin = delta;
      state.drag = true;
      state.target = null;
      state.velocity = 0;
      setDragging(true);
      try { rootRef.current.setPointerCapture(event.pointerId); } catch {}
    }
    const perPixel = 180 / (Math.PI * s.radius * state.fit);
    state.angle = press.angle + (delta - press.origin) * perPixel;
    const now = performance.now();
    press.samples.push({ time: now, angle: state.angle });
    while (press.samples.length > 2 && now - press.samples[0].time > 110) press.samples.shift();
    wakeRef.current();
  };

  const releasePointer = event => {
    const state = stateRef.current;
    const press = state.press;
    if (!press || press.id !== event.pointerId) return;
    state.press = null;
    if (!press.moved) return;
    state.drag = false;
    setDragging(false);
    state.suppressClick = true;
    const s = settingsRef.current;
    const first = press.samples[0];
    const last = press.samples[press.samples.length - 1];
    const span = (last.time - first.time) / 1000;
    const velocity = span > 0.008 ? clamp((last.angle - first.angle) / span, -1400, 1400) : 0;
    state.velocity = velocity;
    if (Math.abs(velocity) > 60) state.dir = Math.sign(velocity);
    const coasting = false;
    if (s.snap && !coasting) {
      const tau = 0.18 + s.momentum * 1.5;
      state.target = Math.round((state.angle + velocity * tau * 0.55) / s.step) * s.step;
    }
    wakeRef.current();
  };

  const handlePointerEnter = event => {
    if (event.pointerType !== 'mouse') return;
    stateRef.current.hover = true;
    wakeRef.current();
  };

  const handlePointerLeave = event => {
    if (event.pointerType === 'mouse') {
      stateRef.current.hover = false;
      stateRef.current.pointer.inside = false;
    }
    wakeRef.current();
  };

  const openLightbox = (index, resetVolume = true) => {
    setLightboxMuted(false);
    if (resetVolume) setLightboxVolume(1);
    setLightboxError('');
    setLightboxPlaying(false);
    flushSync(() => {
      setActive(index);
      setSelectedIndex(index);
    });
    const video = lightboxVideoRef.current;
    if (video) {
      video.muted = false;
      video.volume = resetVolume ? 1 : lightboxVolume;
      video.currentTime = 0;
      video.play()
        .then(() => setLightboxPlaying(true))
        .catch(error => {
          setLightboxPlaying(false);
          setLightboxError(error?.message || 'Unable to play this video with sound.');
        });
    }
  };

  const changeLightbox = delta => {
    if (selectedIndex === null) return;
    openLightbox((selectedIndex + delta + count) % count, false);
  };

  const playLightboxWithSound = () => {
    const video = lightboxVideoRef.current;
    if (!video) {
      setLightboxError('The video player is not available.');
      return;
    }
    video.defaultMuted = false;
    video.muted = false;
    video.volume = 1;
    setLightboxVolume(1);
    setLightboxMuted(false);
    setLightboxError('');
    video.play()
      .then(() => setLightboxPlaying(true))
      .catch(error => {
        setLightboxPlaying(false);
        setLightboxError(error?.message || 'Unable to play this video with sound.');
      });
  };

  const handleClick = event => {
    if (stateRef.current.suppressClick) {
      stateRef.current.suppressClick = false;
      return;
    }
    const card = event.target.closest?.('[data-cc-index]');
    if (!card) return;
    const index = Number(card.getAttribute('data-cc-index'));
    if (focusOnClick) focusIndex(index);
    openLightbox(index);
  };

  const handleKeyDown = event => {
    if (event.key === 'ArrowRight') stepBy(1);
    else if (event.key === 'ArrowLeft') stepBy(-1);
    else if (event.key === 'Home') focusIndex(0);
    else if (event.key === 'End') focusIndex(count - 1);
    else return;
    event.preventDefault();
  };

  const current = list[active] || list[0];
  const selected = selectedIndex !== null ? list[selectedIndex] : null;

  return (
    <>
    <div
      ref={rootRef}
      className="circular-carousel"
      style={{
        '--cc-fade': fadeColor,
        '--cc-radius': `${Math.max(0, cornerRadius)}px`,
        '--cc-inner': (1 - clamp(innerShade, 0, 1)).toFixed(3)
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label="AI video edits carousel"
      tabIndex={0}
      data-axis={axis}
      data-shape="cylinder"
      data-ready={ready ? '' : undefined}
      data-draggable={draggable ? '' : undefined}
      data-dragging={dragging ? '' : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={releasePointer}
      onPointerCancel={releasePointer}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <div className="circular-carousel__view">
        <div ref={stageRef} className="circular-carousel__stage">
          <div ref={cameraRef} className="circular-carousel__camera">
            <div ref={ringRef} className="circular-carousel__ring">
              {list.map((item, index) => (
                <div
                  key={item.file}
                  ref={element => { cardRefs.current[index] = element; }}
                  className="circular-carousel__card"
                  data-cc-index={index}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${item.title}, ${index + 1} of ${count}`}
                >
                  <div
                    className="circular-carousel__frame"
                    style={{
                      width: cardW,
                      height: cardH,
                      left: -cardW / 2,
                      top: -cardH / 2,
                      borderRadius: `${Math.max(0, cornerRadius)}px`
                    }}
                  >
                    <video
                      ref={node => { videoRefs.current[index] = node; }}
                      className="circular-carousel__photo circular-carousel__video"
                      src={item.src}
                      muted={index === active ? muted : true}
                      loop
                      autoPlay
                      playsInline
                      preload="none"
                      draggable={false}
                      style={{ width: cardW, height: cardH }}
                      aria-label={item.title}
                    />
                    <div className="circular-carousel__shade" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {captions && current && (
        <div className="circular-carousel__caption" aria-hidden="true">
          <span key={active} className="circular-carousel__title">
            {current.title}
          </span>
          <span className="circular-carousel__count">
            <Digits value={active + 1} />
            <span className="circular-carousel__slash">/</span>
            <span>{String(count).padStart(2, '0')}</span>
          </span>
        </div>
      )}
      <button
        type="button"
        className="circular-carousel__mute"
        onClick={event => {
          event.stopPropagation();
          setMuted(currentMuted => {
            const nextMuted = !currentMuted;
            const selectedVideo = videoRefs.current[active];
            if (selectedVideo) {
              selectedVideo.muted = nextMuted;
              if (!nextMuted) {
                selectedVideo.volume = 1;
                if (selectedVideo.paused) selectedVideo.play().catch(() => {});
              }
            }
            return nextMuted;
          });
        }}
        aria-label={muted ? `Unmute ${current?.title}` : `Mute ${current?.title}`}
      >
        {muted ? 'Unmute' : 'Mute'}
      </button>
      <div className="circular-carousel__live" aria-live="polite" aria-atomic="true">
        {`${current?.title || ''}, ${active + 1} of ${count}`}
      </div>
    </div>
    {selected && createPortal(
      <div
        className="circular-carousel__lightbox"
        role="dialog"
        aria-modal="true"
        aria-label={`${selected.title} video`}
        onClick={event => {
          if (event.target === event.currentTarget) setSelectedIndex(null);
        }}
      >
        <button
          type="button"
          className="circular-carousel__lightbox-backdrop"
          aria-label="Close video"
          tabIndex={-1}
          onClick={() => setSelectedIndex(null)}
        />
        <div className="circular-carousel__lightbox-stage">
          <video
            ref={lightboxVideoRef}
            className="circular-carousel__lightbox-video"
            src={selected.src}
            autoPlay
            playsInline
            controls
            loop
            key={selected.src}
            onVolumeChange={event => {
              setLightboxMuted(event.currentTarget.muted);
              setLightboxVolume(event.currentTarget.volume);
            }}
            onLoadedMetadata={event => {
              const video = event.currentTarget;
              video.muted = false;
              video.volume = lightboxVolume;
              if (video.paused) {
                video.play()
                  .then(() => setLightboxPlaying(true))
                  .catch(error => {
                    setLightboxPlaying(false);
                    setLightboxError(error?.message || 'Unable to play this video with sound.');
                  });
              }
            }}
            onPlay={() => setLightboxPlaying(true)}
            onPause={() => setLightboxPlaying(false)}
            onError={() => setLightboxError('This video could not be loaded.')}
          />
          {!lightboxPlaying && (
            <button
              type="button"
              className="circular-carousel__play-sound"
              onClick={event => {
                event.stopPropagation();
                playLightboxWithSound();
              }}
              onPointerDown={event => event.stopPropagation()}
            >
              Play with sound
            </button>
          )}
          {lightboxError && (
            <p className="circular-carousel__lightbox-error" role="alert">
              {lightboxError}
            </p>
          )}
          <span className="circular-carousel__lightbox-title">{selected.title}</span>
        </div>
        <button
          type="button"
          className="circular-carousel__lightbox-arrow circular-carousel__lightbox-arrow--prev"
          aria-label="Previous video"
          onClick={() => changeLightbox(-1)}
          onPointerDown={event => event.stopPropagation()}
        >
          <span aria-hidden="true">‹</span>
        </button>
        <button
          type="button"
          className="circular-carousel__lightbox-arrow circular-carousel__lightbox-arrow--next"
          aria-label="Next video"
          onClick={() => changeLightbox(1)}
          onPointerDown={event => event.stopPropagation()}
        >
          <span aria-hidden="true">›</span>
        </button>
        <button
          ref={lightboxCloseRef}
          type="button"
          className="circular-carousel__lightbox-close"
          aria-label="Close video"
          onClick={() => setSelectedIndex(null)}
          onPointerDown={event => event.stopPropagation()}
        >
          <span />
          <span />
        </button>
      </div>,
      document.body
    )}
    </>
  );
}
