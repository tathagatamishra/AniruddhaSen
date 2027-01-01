import React from 'react';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { createAmbient } from '@/app/lib/ambient';
import { useSettings } from '@/app/lib/theme';

/**
 * Interactive 3D planet (standalone Three.js page in /public/planet, embedded with ?embed=1).
 * The section is one screen tall; the scene is an absolutely positioned layer that bleeds BLEED above and below it and sits
 * BEHIND the neighbouring sections (they are z-10 with transparent backgrounds), so the dark sky runs past them uncropped.
 * The 3D page frames the whole system inside the clickable band (`band` = section height / layer height), so no moon can
 * drift under a neighbouring card; the slider on the right zooms in / out from that fitted view.
 */
const BLEED = 70; // svh above and below the section
const OVERLAP = 8; // svh: the timeline below is pulled up over the section's bottom edge by this much
// The section is one screen + OVERLAP tall, so when it is scrolled to the top of the window the timeline begins exactly at the
// bottom of the screen and nothing of the neighbouring sections shows. The scene layer is shifted so the planet stays centred on screen.
const BAND = (100 / (100 + 2 * BLEED + OVERLAP)).toFixed(4);

export function PlanetSection() {
  const frame = React.useRef<HTMLIFrameElement>(null);
  const [zoom, setZoom] = React.useState(1);
  const [sound, setSound] = React.useState(false);
  // Don't let the heavy 3D scene compete with the first paint of the page: start it once the page has
  // loaded and the browser is idle, or as soon as the section gets within ~1.5 screens of the viewport.
  const [mount, setMount] = React.useState(false);
  // the scene layer runs under the (glass) sidebar too; tell it how much of its left edge is covered so the planet stays centred on the content
  const [pad, setPad] = React.useState(0);
  const dark = useSettings().mode === 'dark';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const srcInset = React.useMemo(() => pad, [mount]);   // only the value at mount goes in the URL (changing it would reload the scene); later changes use postMessage
  const sectionRef = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    let idle = 0, timer = 0, done = false;
    const go = () => { if (!done) { done = true; setMount(true); io.disconnect(); } };
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) go(); }, { rootMargin: '150% 0px' });
    if (sectionRef.current) io.observe(sectionRef.current);
    const afterLoad = () => { timer = window.setTimeout(() => { idle = (window as any).requestIdleCallback ? (window as any).requestIdleCallback(go, { timeout: 4000 }) : window.setTimeout(go, 1500); }, 800); };
    if (document.readyState === 'complete') afterLoad(); else window.addEventListener('load', afterLoad, { once: true });
    return () => { done = true; io.disconnect(); window.clearTimeout(timer); window.removeEventListener('load', afterLoad); if (idle && (window as any).cancelIdleCallback) (window as any).cancelIdleCallback(idle); };
  }, []);
  const ambient = React.useRef<ReturnType<typeof createAmbient> | null>(null);
  React.useEffect(() => () => ambient.current?.dispose(), []);
  // layout effect: the sidebar offset is known before the first paint, so the scene (and its loader) never starts in the wrong place and jumps
  React.useLayoutEffect(() => {
    const el = sectionRef.current; if (!el) return;
    const measure = () => setPad(Math.max(0, Math.round(el.getBoundingClientRect().left)));
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, []);
  React.useEffect(() => { frame.current?.contentWindow?.postMessage({ type: 'planet-inset', value: pad }, '*'); }, [pad, mount]);
  React.useEffect(() => { frame.current?.contentWindow?.postMessage({ type: 'planet-dark', value: dark }, '*'); }, [dark, mount]);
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
    <section id="social" ref={sectionRef} style={{ height: `${100 + OVERLAP}svh` }} className="relative" aria-label="Social and research profiles">
      <div className="absolute right-0 z-0" style={{ top: `-${BLEED + OVERLAP / 2}svh`, bottom: `-${BLEED - OVERLAP / 2}svh`, left: -pad }}>
        {mount && <iframe
          ref={frame}
          title="Interactive planet of social and research profiles"
          src={`/planet/index.html?embed=1&band=${BAND}&inset=${srcInset}&dark=${dark ? 1 : 0}`}
          onLoad={() => { send(zoom); frame.current?.contentWindow?.postMessage({ type: 'planet-inset', value: pad }, '*'); }}
          style={{ colorScheme: "light" }} className="h-full w-full border-0 bg-transparent"
          allow="fullscreen"
        />}
      </div>

      {/* minimal zoom control: a thin vertical slider and a reset — lives inside this section only */}
      <div style={{ top: "50svh" }} className="absolute right-3 z-20 flex -translate-y-1/2 flex-col items-center gap-3 sm:right-5">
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
