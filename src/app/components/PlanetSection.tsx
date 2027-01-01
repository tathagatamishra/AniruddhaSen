import React from 'react';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { createAmbient } from '@/app/lib/ambient';

/**
 * Interactive 3D planet (standalone Three.js page in /public/planet, embedded with ?embed=1).
 * The section is one screen tall; the scene is an absolutely positioned layer that bleeds BLEED above and below it and sits
 * BEHIND the neighbouring sections (they are z-10 with transparent backgrounds), so the dark sky runs past them uncropped.
 * The 3D page frames the whole system inside the clickable band (`band` = section height / layer height), so no moon can
 * drift under a neighbouring card; the slider on the right zooms in / out from that fitted view.
 */
const BLEED = 70; // svh above and below the section
const BAND = (100 / (100 + 2 * BLEED)).toFixed(4);

export function PlanetSection() {
  const frame = React.useRef<HTMLIFrameElement>(null);
  const [zoom, setZoom] = React.useState(1);
  const [sound, setSound] = React.useState(false);
  const ambient = React.useRef<ReturnType<typeof createAmbient> | null>(null);
  React.useEffect(() => () => ambient.current?.dispose(), []);
  const toggleSound = async () => {
    ambient.current ??= createAmbient();
    if (ambient.current.playing) { ambient.current.stop(); setSound(false); }
    else { await ambient.current.start(); setSound(true); }   // started from a click, so the browser allows audio
  };

  const send = React.useCallback((value: number) => {
    frame.current?.contentWindow?.postMessage({ type: 'planet-zoom', value }, '*');
  }, []);
  React.useEffect(() => send(zoom), [zoom, send]);

  return (
    <section id="social" className="relative h-[100svh]" aria-label="Social and research profiles">
      <div className="absolute inset-x-0 z-0" style={{ top: `-${BLEED}svh`, bottom: `-${BLEED}svh` }}>
        <iframe
          ref={frame}
          title="Interactive planet of social and research profiles"
          src={`/planet/index.html?embed=1&band=${BAND}`}
          onLoad={() => send(zoom)}
          className="h-full w-full border-0 bg-transparent"
          allow="fullscreen"
        />
      </div>

      {/* minimal zoom control: a thin vertical slider and a reset — lives inside this section only */}
      <div className="absolute right-3 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-3 sm:right-5">
        <button
          type="button" aria-label={sound ? 'Turn ambient sound off' : 'Turn ambient sound on'} aria-pressed={sound} title={sound ? 'Sound off' : 'Ambient sound'}
          onClick={toggleSound}
          className={`transition-colors ${sound ? 'text-[#1976D2]' : 'text-gray-400 hover:text-[#1976D2]'}`}
        >{sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</button>
        <input
          type="range" min={0.8} max={2.2} step={0.01} value={zoom} aria-label="Planet system zoom"
          onChange={e => setZoom(parseFloat(e.target.value))}
          className="planet-zoom h-36 cursor-pointer"
          style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
        />
        <button
          type="button" aria-label="Reset view" title="Reset view"
          onClick={() => { setZoom(1); frame.current?.contentWindow?.postMessage({ type: 'planet-reset' }, '*'); }}
          className="text-gray-400 transition-colors hover:text-[#1976D2]"
        ><RotateCcw className="h-4 w-4" /></button>
      </div>
    </section>
  );
}
