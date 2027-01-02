"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, ShieldCheck, Store, User } from "lucide-react";
import { cn } from "@looksbay/ui";

interface Particle {
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  isStar: boolean;
}

/**
 * Check if normalized point (nx, ny) lies inside the slanted dual-wing emblem
 * matching the ShadcnDashboard dark authentication canvas.
 */
function insideWingEmblem(nx: number, ny: number): boolean {
  const inRoundedWing = (
    x: number,
    y: number,
    cx: number,
    cy: number,
    halfW: number,
    halfH: number,
    skew: number,
    radius: number
  ): boolean => {
    const dy = y - cy;
    const dx = x - cx + dy * skew;
    const clampedX = Math.max(-halfW + radius, Math.min(halfW - radius, dx));
    const clampedY = Math.max(-halfH + radius, Math.min(halfH - radius, dy));
    const rx = dx - clampedX;
    const ry = dy - clampedY;
    return rx * rx + ry * ry <= radius * radius;
  };

  const upperWing = inRoundedWing(nx, ny, 0.03, -0.22, 0.42, 0.14, 0.65, 0.12);
  const lowerWing = inRoundedWing(nx, ny, -0.03, 0.16, 0.42, 0.14, 0.65, 0.12);
  return upperWing || lowerWing;
}

function ParticleFieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: Particle[] = [];
    let rafId = 0;

    const buildParticles = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(rect.width, 320);
      height = Math.max(rect.height, 480);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      const next: Particle[] = [];
      const minDim = Math.min(width, height);
      const scale = minDim * 0.42;
      const cx = width * 0.5;
      const cy = height * 0.47;

      // Ambient starfield particles
      for (let i = 0; i < 200; i++) {
        const sx = Math.random() * width;
        const sy = Math.random() * height;
        next.push({
          hx: sx,
          hy: sy,
          x: sx,
          y: sy,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.18,
          size: 0.7 + Math.random() * 1.1,
          alpha: 0.18 + Math.random() * 0.45,
          isStar: true,
        });
      }

      // Dense emblem particles forming the slanted twin-wing mark
      let placed = 0;
      let attempts = 0;
      while (placed < 1100 && attempts < 14000) {
        attempts += 1;
        const nx = (Math.random() - 0.5) * 1.4;
        const ny = (Math.random() - 0.5) * 1.1;
        if (insideWingEmblem(nx, ny)) {
          const px = cx + nx * scale;
          const py = cy + ny * scale;
          next.push({
            hx: px,
            hy: py,
            x: px,
            y: py,
            vx: 0,
            vy: 0,
            size: 1.0 + Math.random() * 1.3,
            alpha: 0.45 + Math.random() * 0.52,
            isStar: false,
          });
          placed += 1;
        }
      }

      particles = next;
    };

    const draw = () => {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      const pointer = pointerRef.current;
      const interactRadius = 115;

      for (const p of particles) {
        if (p.isStar) {
          if (!reducedMotion) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 0) p.x = width;
            if (p.x > width) p.x = 0;
            if (p.y < 0) p.y = height;
            if (p.y > height) p.y = 0;
          }
        } else if (!reducedMotion) {
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < interactRadius * interactRadius && distSq > 0.01) {
              const dist = Math.sqrt(distSq);
              const force = ((interactRadius - dist) / interactRadius) * 2.4;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }
          p.vx += (p.hx - p.x) * 0.065;
          p.vy += (p.hy - p.y) * 0.065;
          p.vx *= 0.82;
          p.vy *= 0.82;
          p.x += p.vx;
          p.y += p.vy;
        }

        ctx.fillStyle = `rgba(244, 244, 245, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    buildParticles();
    draw();

    const handleResize = () => {
      buildParticles();
      if (reducedMotion) draw();
    };

    window.addEventListener("resize", handleResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        };
      }}
      onMouseLeave={() => {
        pointerRef.current.active = false;
      }}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}

export type AuthRegisterRole = "user" | "seller" | "admin";

interface AuthSplitShellProps {
  title: string;
  subtitle: string;
  activeRegisterRole?: AuthRegisterRole;
  maxWidthClass?: string;
  children: React.ReactNode;
}

const ROLE_TABS: {
  id: AuthRegisterRole;
  label: string;
  href: string;
  icon: React.ReactNode;
}[] = [
  { id: "user", label: "User", href: "/register", icon: <User className="h-3.5 w-3.5" /> },
  { id: "seller", label: "Seller", href: "/register/seller", icon: <Store className="h-3.5 w-3.5" /> },
  {
    id: "admin",
    label: "Admin",
    href: "/register/admin",
    icon: <ShieldCheck className="h-3.5 w-3.5" />,
  },
];

export function AuthSplitShell({
  title,
  subtitle,
  activeRegisterRole,
  maxWidthClass = "max-w-[400px]",
  children,
}: AuthSplitShellProps) {
  return (
    <div className="dashboard-theme dark min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-[#0a0a0a] text-[#fafafa]">
      {/* Left Interactive Particle Canvas */}
      <section className="relative hidden lg:flex flex-col justify-end overflow-hidden bg-black border-r border-white/10 p-10 xl:p-14 select-none">
        <ParticleFieldCanvas />

        <div className="relative z-10 max-w-md space-y-3 pointer-events-none">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-[#a1a1a1]">
            <span className="size-1.5 rounded-full bg-[#e5e5e5]" />
            <span>Looksbay Dashboard</span>
          </div>
          <h2 className="text-2xl xl:text-[30px] font-semibold leading-[1.24] tracking-tight text-[#fafafa]">
            A particle field that reacts
            <br />
            to every move you make.
          </h2>
        </div>
      </section>

      {/* Right Authentication Form Panel */}
      <section className="flex min-h-screen flex-col justify-between bg-[#0a0a0a] px-5 py-6 sm:px-10 lg:px-12">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#141414] px-3 py-1.5 text-xs font-medium text-[#d4d4d8] transition-colors hover:border-white/20 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Marketplace</span>
          </Link>

          {activeRegisterRole ? (
            <nav
              aria-label="Account registration role"
              className="inline-flex items-center rounded-lg border border-white/10 bg-[#141414] p-0.5"
            >
              {ROLE_TABS.map((tab) => {
                const isActive = tab.id === activeRegisterRole;
                return (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors",
                      isActive
                        ? "bg-[#e5e5e5] text-[#171717]"
                        : "text-[#a1a1a1] hover:text-[#fafafa]"
                    )}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </Link>
                );
              })}
            </nav>
          ) : (
            <Link
              href="/register"
              className="text-xs font-medium text-[#a1a1a1] hover:text-[#fafafa] transition-colors"
            >
              Create an account
            </Link>
          )}
        </header>

        <div className={cn("mx-auto w-full my-auto py-8", maxWidthClass)}>
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-[#fafafa]">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-[#a1a1a1]">{subtitle}</p>
          </div>

          {children}
        </div>

        <footer className="flex items-center justify-center gap-6 pt-4 text-xs text-[#737373]">
          <Link href="/terms" className="hover:text-[#fafafa] transition-colors">
            Terms
          </Link>
          <Link href="/privacy" className="hover:text-[#fafafa] transition-colors">
            Privacy
          </Link>
          <Link href="/contact" className="hover:text-[#fafafa] transition-colors">
            Support
          </Link>
        </footer>
      </section>
    </div>
  );
}

interface DarkInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
}

export const AuthDarkInput = React.forwardRef<HTMLInputElement, DarkInputProps>(
  ({ icon, className, ...props }, ref) => {
    return (
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]">
            {icon}
          </span>
        ) : null}
        <input
          ref={ref}
          className={cn(
            "flex h-10 w-full rounded-lg border border-white/10 bg-[#141414] px-3 py-2 text-sm text-[#fafafa] placeholder:text-[#6e6e73] transition-colors focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-white/15 disabled:cursor-not-allowed disabled:opacity-50",
            icon && "pl-9",
            className
          )}
          {...props}
        />
      </div>
    );
  }
);
AuthDarkInput.displayName = "AuthDarkInput";

interface DarkPasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
}

export const AuthDarkPasswordInput = React.forwardRef<
  HTMLInputElement,
  DarkPasswordInputProps
>(({ icon, className, ...props }, ref) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      {icon ? (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]">
          {icon}
        </span>
      ) : null}
      <input
        ref={ref}
        type={visible ? "text" : "password"}
        className={cn(
          "flex h-10 w-full rounded-lg border border-white/10 bg-[#141414] py-2 pr-10 text-sm text-[#fafafa] placeholder:text-[#6e6e73] transition-colors focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-white/15 disabled:cursor-not-allowed disabled:opacity-50",
          icon ? "pl-9" : "px-3",
          className
        )}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] transition-colors hover:text-[#fafafa]"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
});
AuthDarkPasswordInput.displayName = "AuthDarkPasswordInput";

export function AuthGoogleButton({
  loading,
  onClick,
  label = "Continue with Google",
}: {
  loading: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      disabled={loading}
      onClick={onClick}
      className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-white/10 bg-[#141414] px-4 text-sm font-medium text-[#fafafa] transition-colors hover:border-white/20 hover:bg-[#1b1b1b] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M12 10.2v3.92h5.45c-.24 1.26-.96 2.33-2.04 3.04l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.48 0-.72-.06-1.41-.19-2.04H12z"
        />
        <path
          fill="#4285F4"
          d="M12 22c2.7 0 4.97-.9 6.62-2.44l-3.3-2.56c-.9.6-2.06.96-3.32.96-2.55 0-4.71-1.72-5.48-4.04H3.11v2.64C4.76 19.83 8.12 22 12 22z"
        />
        <path
          fill="#FBBC05"
          d="M6.52 13.92A5.99 5.99 0 0 1 6.2 12c0-.66.11-1.31.32-1.92V7.44H3.11A9.99 9.99 0 0 0 2 12c0 1.61.39 3.14 1.11 4.56l3.41-2.64z"
        />
        <path
          fill="#34A853"
          d="M12 6.04c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.96 2.99 14.7 2 12 2 8.12 2 4.76 4.17 3.11 7.44l3.41 2.64C7.29 7.76 9.45 6.04 12 6.04z"
        />
      </svg>
      <span>{loading ? "Connecting..." : label}</span>
    </button>
  );
}
