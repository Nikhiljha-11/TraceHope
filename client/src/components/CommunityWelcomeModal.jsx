import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, CheckCircle2, HeartHandshake, ShieldCheck, X } from 'lucide-react';

const CONFETTI_COLORS = ['#FFD21F', '#4D91F7', '#18C784', '#E5484D', '#FFFFFF'];

/**
 * Celebratory one-time welcome modal with animated neo-brutalist confetti poppers
 * shown immediately after a new Community Member creates their account.
 */
export default function CommunityWelcomeModal({
  memberName,
  city,
  area,
  onClose,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Spawn two celebratory confetti cannons (left & right corners)
    const particles = [];
    const spawnCannon = (originX, direction) => {
      for (let i = 0; i < 65; i += 1) {
        const angle =
          direction === 'right'
            ? -Math.PI / 4 + (Math.random() - 0.5) * 0.75
            : (-3 * Math.PI) / 4 + (Math.random() - 0.5) * 0.75;
        const speed = 7 + Math.random() * 11;
        particles.push({
          x: originX,
          y: canvas.height * 0.85,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 3,
          w: 8 + Math.random() * 7,
          h: 5 + Math.random() * 6,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.22,
          gravity: 0.24 + Math.random() * 0.1,
          drag: 0.985,
          opacity: 1,
        });
      }
    };

    spawnCannon(24, 'right');
    spawnCannon(canvas.width - 24, 'left');

    let frameId = 0;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = 0;
      for (const p of particles) {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;

        if (elapsed > 2600) {
          p.opacity = Math.max(0, p.opacity - 0.015);
        }

        if (p.opacity > 0.02 && p.y < canvas.height + 40) {
          alive += 1;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#111111';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }

      if (alive > 0 && elapsed < 5200) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="community-welcome-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/60 p-4 backdrop-blur-[2px]"
    >
      {/* Animated Confetti Popper Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 h-full w-full"
      />

      {/* Welcome Card */}
      <div className="relative z-20 w-full max-w-lg rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[8px_8px_0px_#111111] sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close welcome message"
          className="absolute right-4 top-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-2 border-[#111111] bg-[#F5F7FA] text-[#111111] hover:bg-[#FFD21F]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#FFD21F] px-3 py-1 text-xs font-extrabold tracking-wide text-[#111111]">
          <HeartHandshake className="h-4 w-4" />
          WELCOME TO TRACEHOPE COMMUNITY
        </div>

        <h2
          id="community-welcome-title"
          className="mt-4 font-display text-2xl font-extrabold leading-tight text-[#111111] sm:text-3xl"
        >
          Thank you for joining us{memberName ? `, ${memberName}` : ''}!
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-[#374151] sm:text-base">
          Welcome to a trusted community built to help families and protect people across our
          cities and the world. Every verified alert you pay attention to—and every safe, honest
          sighting lead you share—can help reunite someone with their loved ones.
        </p>

        <div className="mt-5 space-y-2.5 rounded-xl border-2 border-[#111111] bg-[#E0EDFF]/60 p-4 text-xs text-[#111111] sm:text-sm">
          {city && area && (
            <div className="flex items-start gap-2">
              <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
              <span>
                <strong>Alert Area Active:</strong> Your alerts are pre-set for{' '}
                <strong>
                  {area}, {city}
                </strong>
                .
              </span>
            </div>
          )}
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#18C784]" />
            <span>
              <strong>Waiting for Admin Verification:</strong> Your details were sent privately to
              platform administrators. You can browse missing-person alerts right now—sighting
              reporting unlocks once an Admin approves your account.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <span>
              <strong>Safety First:</strong> Never confront or follow anyone—always report
              factual sightings privately for responder review.
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            className="neo-btn flex-1 cursor-pointer rounded-lg bg-[#4D91F7] px-5 py-2.5 text-center text-sm font-bold text-[#111111] hover:bg-[#66A3FA]"
          >
            Go to My Dashboard
          </button>
          <Link
            to="/community/alerts"
            onClick={onClose}
            className="neo-btn flex-1 rounded-lg bg-[#FFD21F] px-5 py-2.5 text-center text-sm font-bold text-[#111111] hover:bg-[#ffe055]"
          >
            View Active Alerts
          </Link>
        </div>
      </div>
    </div>
  );
}
