import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const WEBSITES = [
  { name: 'HTIS', type: 'Education', url: 'https://htis-web-gl.vercel.app/', theme: 'school' },
  { name: "Aishu's World", type: 'Artist portfolio', url: 'https://aishus-world.vercel.app/', theme: 'artist' },
  { name: 'INKRIOT', type: 'Creative studio', url: 'https://inkriot-website.vercel.app/', theme: 'studio' },
  { name: "Lee's Fitness", type: 'Fitness', url: 'https://demo-lees-fitness-website-qnh1.vercel.app/', theme: 'fitness' },
  { name: 'The Wedding of', type: 'Wedding invitation', url: 'https://wedding-invite-ryev.vercel.app/', theme: 'wedding' },
];

const styles = ".web-experiences{position:relative;padding:clamp(5rem,10vw,9rem) 0;color:var(--white,#f6f5f1)}"+
".web-experiences__head{margin-bottom:2.5rem}.web-experiences__title{max-width:11ch;margin:.65rem 0 0}.web-experiences__note{max-width:30rem;color:rgba(246,245,241,.58)}"+
".web-experiences__grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.2rem;perspective:1100px}"+
".site-card{contain:layout paint;--site-accent:#f4b400;position:relative;display:flex;flex-direction:column;min-width:0;padding:.65rem;border:1px solid rgba(246,245,241,.16);border-radius:1.15rem;background:linear-gradient(145deg,rgba(246,245,241,.075),rgba(246,245,241,.025));color:inherit;text-decoration:none;overflow:hidden;transform-style:preserve-3d;transition:border-color .35s}"+
".site-card:hover,.site-card:focus-visible{border-color:var(--site-accent);outline:none;will-change:transform}.site-card:hover .site-card__screen,.site-card:focus-visible .site-card__screen{will-change:transform}"+
".site-card[data-theme=school]{--site-accent:#8fc8ad}.site-card[data-theme=artist]{--site-accent:#d99ab7}.site-card[data-theme=studio]{--site-accent:#ff624f}.site-card[data-theme=fitness]{--site-accent:#d9ff62}.site-card[data-theme=wedding]{--site-accent:#edc5a7}"+
".site-card__screen{position:relative;height:clamp(240px,27vw,340px);overflow:hidden;border:1px solid rgba(246,245,241,.18);border-radius:.8rem;background:#10100f;box-shadow:inset 0 0 0 5px rgba(255,255,255,.035);isolation:isolate}"+
".site-card__iframe{position:absolute;top:0;left:0;width:320%;height:320%;border:0;pointer-events:none;backface-visibility:hidden;transform:scale(.3125);transform-origin:top left}"+
".site-card__screen:after{content:'';position:absolute;z-index:1;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.12),transparent 15%,transparent 85%,rgba(0,0,0,.2))}"+
".site-card__scroll-mask{position:absolute;z-index:2;top:0;right:0;bottom:0;width:7px;background:rgba(12,12,12,.3);pointer-events:none}"+
".site-card__screen-label{position:absolute;z-index:3;left:.8rem;top:.75rem;padding:.35rem .55rem;border:1px solid rgba(255,255,255,.22);border-radius:99px;background:rgba(10,10,10,.65);font-size:.58rem;letter-spacing:.13em;text-transform:uppercase;color:var(--site-accent);backdrop-filter:blur(12px)}"+
".site-card__bottom{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.85rem .3rem .25rem}.site-card__name{font-size:.95rem;font-weight:700}.site-card__category{display:block;margin-top:.25rem;color:rgba(246,245,241,.48);font-size:.68rem;letter-spacing:.08em;text-transform:uppercase}.site-card__arrow{display:grid;width:2.35rem;height:2.35rem;place-items:center;border:1px solid rgba(246,245,241,.2);border-radius:50%;color:var(--site-accent);font-size:1.25rem}"+
"@media(max-width:900px){.web-experiences__grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.web-experiences__grid{grid-template-columns:1fr}.site-card__screen{height:280px}}@media(prefers-reduced-motion:reduce){.site-card,.site-card__screen{will-change:auto;transition:none}}";

function WebsiteCard({ site, index }) {
  const cardRef = useRef(null);
  const mediaRef = useRef(null);
  const [isPreviewNearViewport, setIsPreviewNearViewport] = useState(false);

  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return undefined;

    let removalTimer;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (removalTimer !== undefined) {
          window.clearTimeout(removalTimer);
          removalTimer = undefined;
        }
        setIsPreviewNearViewport(true);
      } else if (removalTimer === undefined) {
        removalTimer = window.setTimeout(() => {
          removalTimer = undefined;
          setIsPreviewNearViewport(false);
        }, 2000);
      }
    }, { rootMargin: '100px 0px' });

    observer.observe(media);
    return () => {
      observer.disconnect();
      if (removalTimer !== undefined) window.clearTimeout(removalTimer);
    };
  }, []);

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
    <a ref={cardRef} className="site-card" data-theme={site.theme} href={site.url} target="_blank" rel="noreferrer" aria-label={'Open ' + site.name + ' website in a new tab'}>
      <div className="site-card__screen" ref={mediaRef}>
        <iframe className="site-card__iframe" src={isPreviewNearViewport ? site.url : undefined} title={site.name + ' live website preview'} loading="lazy" tabIndex="-1" />
        <span className="site-card__scroll-mask" aria-hidden="true" />
        <span className="site-card__screen-label">Live site · {String(index + 1).padStart(2, '0')}</span>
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