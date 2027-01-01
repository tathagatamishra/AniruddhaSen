import React from 'react';
import { createPortal } from 'react-dom';
import { X, Sun, Moon, Palette, Sparkles } from 'lucide-react';
import { setSettings, useSettings, type ModeName, type ThemeName } from '@/app/lib/theme';
import { glassSupported } from '@/app/lib/glass';

function Segment<T extends string>({ value, options, onChange, label }: {
  value: T; label: string; onChange: (v: T) => void;
  options: { id: T; label: string; icon: React.ReactNode }[];
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium transition-all ${
            value === o.id ? 'bg-white text-[#1976D2] shadow-md' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}

/** A very small settings panel: theme (Default / Glass) and mode (Light / Dark). Both combine freely. */
export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useSettings();
  React.useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-label="Settings"
        onMouseDown={(e) => e.stopPropagation()}
        className="absolute bottom-24 left-4 w-[17rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-gray-200 bg-white p-4 shadow-2xl lg:left-[19rem]"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-900">Settings</h2>
          <button type="button" onClick={onClose} aria-label="Close settings" className="rounded-lg p-1 text-gray-500 hover:text-gray-900">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-600">Theme</p>
        <Segment<ThemeName>
          label="Theme" value={s.theme} onChange={(theme) => setSettings({ theme })}
          options={[
            { id: 'default', label: 'Default', icon: <Palette className="h-4 w-4" /> },
            { id: 'glass', label: 'Glass', icon: <Sparkles className="h-4 w-4" /> },
          ]}
        />
        {s.theme === 'glass' && !glassSupported() && (
          <p className="mt-1.5 text-[11px] leading-snug text-gray-600">This browser can't bend the background through the glass, so it shows frosted glass instead. Chrome and Edge show the full effect.</p>
        )}
        <p className="mb-1.5 mt-4 text-xs font-semibold uppercase tracking-wide text-gray-600">Mode</p>
        <Segment<ModeName>
          label="Mode" value={s.mode} onChange={(mode) => setSettings({ mode })}
          options={[
            { id: 'light', label: 'Light', icon: <Sun className="h-4 w-4" /> },
            { id: 'dark', label: 'Night', icon: <Moon className="h-4 w-4" /> },
          ]}
        />
      </div>
    </div>,
    document.body,
  );
}
