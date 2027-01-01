"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function detectDevice(): "Mobile" | "Tablet" | "Desktop" {
  const w = window.innerWidth;
  if (w <= 640) return "Mobile";
  if (w <= 1024) return "Tablet";
  return "Desktop";
}

export function TrafficTracker() {
  const pathname = usePathname();
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname?.startsWith("/admin")) return;
    if (lastTracked.current === pathname) return;
    lastTracked.current = pathname;

    const sendHit = () => {
      let visitorId = localStorage.getItem("looksbay_vid");
      if (!visitorId) {
        visitorId = "v_" + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
        localStorage.setItem("looksbay_vid", visitorId);
      }

      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: pathname,
          visitorId,
          referrer: document.referrer || "Direct",
          device: detectDevice(),
        }),
        keepalive: true,
      }).catch(() => {});
    };

    const timer = window.setTimeout(sendHit, 1200);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
