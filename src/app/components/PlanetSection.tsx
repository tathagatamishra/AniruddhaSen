import React from 'react';

/**
 * Interactive 3D planet (standalone Three.js page in /public/planet, embedded with ?embed=1).
 * The section itself is one screen tall, but the scene is an absolutely positioned layer that bleeds above and below it
 * and sits BEHIND the neighbouring sections (they are z-10 with transparent backgrounds), so nothing crops it.
 */
export function PlanetSection() {
  return (
    <section id="social" className="relative h-[100svh] min-h-[640px]" aria-label="Social and research profiles">
      <div className="absolute inset-x-0 -top-[45svh] -bottom-[45svh] z-0">
        <iframe
          title="Interactive planet of social and research profiles"
          src="/planet/index.html?embed=1"
          loading="lazy"
          className="h-full w-full border-0 bg-transparent"
          allow="fullscreen"
        />
      </div>
    </section>
  );
}
