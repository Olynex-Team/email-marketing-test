"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mail } from "lucide-react";

interface EmailThumbnailFrameProps {
  html?: string | null;
  title: string;
  heightClassName?: string;
  darkMode?: boolean;
}

const VIRTUAL_DESKTOP_WIDTH = 640;

/**
 * Scales full-width (640px) email HTML cleanly into a responsive thumbnail viewport
 * using ResizeObserver so cards and grid previews never distort or clip edges.
 */
export function EmailThumbnailFrame({
  html,
  title,
  heightClassName = "h-[210px]",
  darkMode = false,
}: EmailThumbnailFrameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.42);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / VIRTUAL_DESKTOP_WIDTH);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!html) {
    return (
      <div
        className={`w-full ${heightClassName} bg-muted/40 flex flex-col items-center justify-center gap-2 text-muted-foreground border-b`}
      >
        <Mail className="h-6 w-6 opacity-40" />
        <span className="text-xs font-medium">No HTML preview</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${heightClassName} overflow-hidden border-b border-border bg-muted/40 select-none`}
    >
      <iframe
        title={title}
        srcDoc={html}
        sandbox=""
        tabIndex={-1}
        className="pointer-events-none border-0 bg-white block"
        style={{
          width: `${VIRTUAL_DESKTOP_WIDTH}px`,
          height: "920px",
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          filter: darkMode ? "invert(0.92) hue-rotate(180deg)" : undefined,
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/10 to-transparent" />
    </div>
  );
}
