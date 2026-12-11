import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const WEBSITES = [
  { name: 'HTIS', type: 'Education', url: 'https://htis-web-gl.vercel.app/', image: '/images/websites/htis-v2.png', theme: 'school', accentColor: '#FFB72B', labelBorderColor: 'rgba(255,183,43,.42)' },
  { name: "Aishu's World", type: 'Artist portfolio', url: 'https://aishus-world.vercel.app/', image: '/images/websites/aishu-v2.png', theme: 'artist', accentColor: '#FFC34D', labelBorderColor: 'rgba(255,195,77,.42)' },
  { name: 'INKRIOT', type: 'Creative studio', url: 'https://inkriot-website.vercel.app/', image: '/images/websites/inkriot-v2.png', theme: 'studio', accentColor: '#E75BFF', labelBorderColor: 'rgba(231,91,255,.42)' },
  { name: "Lee's Fitness", type: 'Fitness', url: 'https://demo-lees-fitness-website-qnh1.vercel.app/', image: '/images/websites/fitness-v2.png', theme: 'fitness', accentColor: '#FFD52A', labelBorderColor: 'rgba(255,213,42,.42)' },
  { name: 'The Wedding of', type: 'Wedding invitation', url: 'https://wedding-invite-ryev.vercel.app/', image: '/images/websites/wedding-v2.png', theme: 'wedding', accentColor: '#FFC978', labelBorderColor: 'rgba(255,201,120,.42)' },
  { name: 'Apex Gym OS 2026', type: 'Fitness', url: 'https://apex-gym-os-2026.vercel.app/', image: '/images/websites/apex-gym-os-2026-v2.png', theme: 'fitness', accentColor: '#FF4BDB', labelBorderColor: 'rgba(255,75,219,.42)' },
];

const styles = ".web-experiences{position:relative;padding:clamp(5rem,10vw,9rem) 0;color:var(--white,#f6f5f1)}"+
".web-experiences__head{margin-bottom:2.5rem}.web-experiences__title{max-width:11ch;margin:.65rem 0 0}.web-experiences__note{max-width:30rem;color:rgba(246,245,241,.58)}"+
".web-experiences__grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.2rem;perspective:1100px}"+
".site-card{contain:layout paint;--site-accent:#f4b400;position:relative;display:flex;flex-direction:column;min-width:0;padding:.65rem;border:1px solid rgba(246,245,241,.16);border-radius:1.15rem;background:linear-gradient(145deg,rgba(246,245,241,.075),rgba(246,245,241,.025));color:inherit;text-decoration:none;overflow:hidden;transform-style:preserve-3d;transition:border-color .35s}"+
".site-card__electric-border{position:absolute;z-index:4;inset:0;width:100%;height:100%;border-radius:inherit;opacity:0;pointer-events:none;transition:opacity .15s ease}"+
".site-card--electric-active .site-card__electric-border{opacity:1}"+
".site-card:hover,.site-card:focus-visible{border-color:var(--site-accent);outline:none;will-change:transform}.site-card:hover .site-card__screen,.site-card:focus-visible .site-card__screen{will-change:transform}"+
".site-card[data-theme=school]{--site-accent:#8fc8ad}.site-card[data-theme=artist]{--site-accent:#d99ab7}.site-card[data-theme=studio]{--site-accent:#ff624f}.site-card[data-theme=fitness]{--site-accent:#d9ff62}.site-card[data-theme=wedding]{--site-accent:#edc5a7}"+
".site-card__screen{position:relative;aspect-ratio:3/2;height:auto;overflow:hidden;border:1px solid rgba(246,245,241,.18);border-radius:.8rem;background:#10100f;box-shadow:inset 0 0 0 5px rgba(255,255,255,.035);isolation:isolate}"+
".site-card__image{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center;pointer-events:none}"+
".site-card__screen:after{content:'';position:absolute;z-index:1;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.12),transparent 15%,transparent 85%,rgba(0,0,0,.2))}"+
".site-card__scroll-mask{position:absolute;z-index:2;top:0;right:0;bottom:0;width:7px;background:rgba(12,12,12,.3);pointer-events:none}"+
".site-card__screen-label{position:absolute;z-index:3;left:.8rem;top:.75rem;padding:.35rem .55rem;border:1px solid rgba(255,255,255,.22);border-radius:99px;background:rgba(10,10,10,.65);font-size:.58rem;letter-spacing:.13em;text-transform:uppercase;color:var(--site-accent);backdrop-filter:blur(12px)}"+
".site-card__bottom{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.85rem .3rem .25rem}.site-card__name{color:#F6F5F1;font-size:.95rem;font-weight:700}.site-card__category{display:block;margin-top:.25rem;color:#F4B400;font-size:.68rem;letter-spacing:.08em;text-transform:uppercase}.site-card__arrow{display:grid;width:2.35rem;height:2.35rem;place-items:center;border:1px solid rgba(246,245,241,.2);border-radius:50%;color:#F4B400;font-size:1.25rem}"+
"@media(max-width:900px){.web-experiences__grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.web-experiences__grid{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.site-card,.site-card__screen{will-change:auto;transition:none}}";

function WebsiteCard({ site, index }) {
  const cardRef = useRef(null);
  const mediaRef = useRef(null);
  const electricBorderRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);
  const isElectricActive = isHovered || isKeyboardFocused;

  useEffect(() => {
    if (!isElectricActive || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const canvas = electricBorderRef.current;
    const context = canvas && canvas.getContext('2d');
    if (!canvas || !context) return undefined;

    let frame = 0;
    let width = 0;
    let height = 0;
    let radius = 0;
    let perimeter = 0;

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      radius = Math.min(18, Math.max(0, (Math.min(width, height) - 1) / 2));
      perimeter = Math.max(1, 2 * (width + height - 2) - 8 * radius + 2 * Math.PI * radius);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const traceBorder = () => {
      const x = 0.5;
      const y = 0.5;
      const right = width - 0.5;
      const bottom = height - 0.5;

      context.beginPath();
      context.moveTo(x + radius, y);
      context.lineTo(right - radius, y);
      context.quadraticCurveTo(right, y, right, y + radius);
      context.lineTo(right, bottom - radius);
      context.quadraticCurveTo(right, bottom, right - radius, bottom);
      context.lineTo(x + radius, bottom);
      context.quadraticCurveTo(x, bottom, x, bottom - radius);
      context.lineTo(x, y + radius);
      context.quadraticCurveTo(x, y, x + radius, y);
      context.closePath();
    };

    const drawElectricBorder = (time) => {
      context.clearRect(0, 0, width, height);
      if (width > 1 && height > 1) {
        traceBorder();
        context.lineWidth = 0.8;
        context.strokeStyle = 'rgba(214, 169, 79, 0.22)';
        context.setLineDash([]);
        context.stroke();

        const trailLength = Math.min(38, perimeter * 0.18);
        const trailGap = Math.max(1, perimeter - trailLength);
        const pulse = 0.3 + (Math.sin(time * 0.012) + 1) * 0.07;

        traceBorder();
        context.lineWidth = 1.15;
        context.strokeStyle = `rgba(225, 180, 86, ${pulse})`;
        context.shadowColor = 'rgba(225, 180, 86, 0.38)';
        context.shadowBlur = 4;
        context.setLineDash([trailLength, trailGap]);
        context.lineDashOffset = -((time * 0.14) % perimeter);
        context.stroke();

        traceBorder();
        context.lineWidth = 0.8;
        context.strokeStyle = 'rgba(255, 229, 169, 0.58)';
        context.shadowBlur = 2;
        context.setLineDash([5, Math.max(1, perimeter - 5)]);
        context.lineDashOffset = -((time * 0.14 + 7) % perimeter);
        context.stroke();
        context.setLineDash([]);
        context.shadowBlur = 0;
      }

      frame = window.requestAnimationFrame(drawElectricBorder);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    frame = window.requestAnimationFrame(drawElectricBorder);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resizeCanvas);
      context.clearRect(0, 0, width, height);
    };
  }, [isElectricActive]);

  useEffect(() => {
    const card = cardRef.current;
    const media = mediaRef.current;
    if (!card || !media) return undefined;

    const touch = window.matchMedia('(hover: none)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (touch || reducedMotion) return undefined;

    const rotateX = gsap.quickTo(card, 'rotationX', { duration: 0.32, ease: 'power2.out' });
    const rotateY = gsap.quickTo(card, 'rotationY', { duration: 0.32, ease: 'power2.out' });
    const moveX = gsap.quickTo(media, 'x', { duration: 0.38, ease: 'power2.out' });
    const moveY = gsap.quickTo(media, 'y', { duration: 0.38, ease: 'power2.out' });

    let moveFrame = 0;
    let pointerX = 0;
    let pointerY = 0;
    let cardBounds;

    const refreshCardBounds = () => {
      cardBounds = card.getBoundingClientRect();
    };

    const applyPointerMotion = () => {
      moveFrame = 0;
      if (!cardBounds) return;
      const px = (pointerX - cardBounds.left) / cardBounds.width - 0.5;
      const py = (pointerY - cardBounds.top) / cardBounds.height - 0.5;
      rotateY(px * 13);
      rotateX(-py * 13);
      moveX(px * -26);
      moveY(py * -26);
    };

    const onMove = (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!moveFrame) moveFrame = requestAnimationFrame(applyPointerMotion);
    };

    const onEnter = () => {
      refreshCardBounds();
      gsap.to(card, { scale: 1.015, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
      gsap.to(media, { scale: 1.04, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
    };

    const onLeave = () => {
      if (moveFrame) {
        cancelAnimationFrame(moveFrame);
        moveFrame = 0;
      }
      rotateX(0);
      rotateY(0);
      moveX(0);
      moveY(0);
      gsap.to(card, { scale: 1, duration: 0.7, ease: 'power3.out', overwrite: 'auto' });
      gsap.to(media, { scale: 1, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
    };

    card.addEventListener('mousemove', onMove);
    card.addEventListener('mouseenter', onEnter);
    card.addEventListener('mouseleave', onLeave);
    window.addEventListener('scroll', refreshCardBounds, true);
    window.addEventListener('resize', refreshCardBounds);
    return () => {
      if (moveFrame) cancelAnimationFrame(moveFrame);
      card.removeEventListener('mousemove', onMove);
      card.removeEventListener('mouseenter', onEnter);
      card.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('scroll', refreshCardBounds, true);
      window.removeEventListener('resize', refreshCardBounds);
      gsap.killTweensOf([card, media]);
    };
  }, []);

  return (
    <a ref={cardRef} className={'site-card' + (isElectricActive ? ' site-card--electric-active' : '')} data-theme={site.theme} style={{ '--site-accent': site.accentColor }} href={site.url} target="_blank" rel="noreferrer" aria-label={'Open ' + site.name + ' website in a new tab'} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)} onFocus={(event) => setIsKeyboardFocused(event.currentTarget.matches(':focus-visible'))} onBlur={() => setIsKeyboardFocused(false)}>
      <canvas ref={electricBorderRef} className="site-card__electric-border" aria-hidden="true" />
      <div className="site-card__screen" ref={mediaRef}>
        <img className="site-card__image" src={site.image} alt={site.name + ' website preview'} loading="lazy" decoding="async" />
        <span className="site-card__scroll-mask" aria-hidden="true" />
        <span className="site-card__screen-label" style={{ color: site.accentColor, borderColor: site.labelBorderColor }}>Website preview · {String(index + 1).padStart(2, '0')}</span>
      </div>
      <div className="site-card__bottom">
        <span><span className="site-card__name">{site.name}</span><span className="site-card__category">{site.type}</span></span>
        <span className="site-card__arrow" aria-hidden="true">↗</span>
      </div>
    </a>
  );
}

export default function WebExperiences() {
  return (
    <section className="web-experiences section" id="websites">
      <style>{styles}</style>
      <div className="wrap">
        <header className="web-experiences__head">
          <span className="eyebrow">Web Experiences</span>
          <h2 className="web-experiences__title display display--l">Made to be explored.</h2>
          <p className="web-experiences__note">A collection of live websites shaped for different people, places and stories. Open any screen for the full experience.</p>
        </header>
        <div className="web-experiences__grid">
          {WEBSITES.map((site, index) => <WebsiteCard site={site} index={index} key={site.name} />)}
        </div>
      </div>
    </section>
  );
}