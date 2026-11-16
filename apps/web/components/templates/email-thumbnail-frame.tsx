'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mail } from 'lucide-react';

interface EmailThumbnailFrameProps {
  html?: string | null;
  title: string;
  heightClassName?: string;
  darkMode?: boolean;
  /** Render the scaled email inside a crisp matte paper stage (default: true). */
  framed?: boolean;
}

const VIRTUAL_DESKTOP_WIDTH = 640;

/**
 * Scales full-width (640px) email HTML cleanly into a responsive thumbnail viewport
 * using ResizeObserver so cards and grid previews never distort or clip edges.
 */
export function EmailThumbnailFrame({
  html,
  title,
  heightClassName = 'h-[210px]',
  darkMode = false,
  framed = true,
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
  }, [framed]);

  if (!html) {
    return (
      <div
        className={`w-full ${heightClassName} bg-muted/45 flex flex-col items-center justify-center gap-2 text-muted-foreground border-b border-border/70`}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background/80">
          <Mail className="h-4 w-4 text-muted-foreground/70" />
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          No HTML preview
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${heightClassName} overflow-hidden border-b border-border/70 bg-muted/50 dark:bg-muted/25 select-none ${
        framed ? 'px-3 pt-3' : ''
      }`}
    >
      <div
        ref={containerRef}
        className={`relative h-full w-full overflow-hidden bg-white transition-transform duration-300 ease-out group-hover:scale-[1.015] ${
          framed
            ? 'rounded-t-lg shadow-[0_2px_10px_-2px_rgba(0,0,0,0.08)] ring-1 ring-black/6'
            : ''
        }`}
      >
        <iframe
          title={title}
          srcDoc={html}
          sandbox=""
          tabIndex={-1}
          className="pointer-events-none border-0 bg-white block"
          style={{
            width: `${VIRTUAL_DESKTOP_WIDTH}px`,
            height: '920px',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            filter: darkMode ? 'invert(0.92) hue-rotate(180deg)' : undefined,
          }}
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-linear-to-t from-background/45 via-background/10 to-transparent" />
    </div>
  );
}
