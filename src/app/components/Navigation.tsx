import React, { useState, useEffect, useRef } from 'react';
import {
  Menu,
  X,
  User,
  Share2,
  Clock,
  TrendingUp,
  Briefcase,
  GraduationCap,
  Beaker,
  FileText,
  Award,
  Users,
  Presentation,
  ChevronLeft,
  ChevronsLeft,
  Settings as SettingsIcon
} from 'lucide-react';
import { SettingsModal } from '@/app/components/SettingsModal';
import { Button } from '@/app/components/ui/button';

const navItems = [
  { id: 'personal', label: 'Personal Details', icon: User },
  { id: 'social', label: 'Social Profile', icon: Share2 },
  { id: 'timeline', label: 'My Timeline', icon: Clock },
  { id: 'scores', label: 'Research Scores', icon: TrendingUp },
  { id: 'experience', label: 'Academic Experience', icon: Briefcase },
  { id: 'qualifications', label: 'Qualifications', icon: GraduationCap },
  { id: 'research', label: 'Research & Project', icon: Beaker },
  { id: 'publications', label: 'Papers & Publications', icon: FileText },
  { id: 'certifications', label: 'Certifications', icon: Award },
  { id: 'conferences', label: 'Conference Attended', icon: Users },
  { id: 'workshops', label: 'Workshop Attended', icon: Presentation },
];

export type SidebarMode = 'full' | 'icons' | 'hidden';

/** Desktop sidebar has three stages: full -> icons only -> hidden (restored from the floating button in App). Mobile keeps its own slide-in drawer. */
export function Navigation({ mode = 'full', onModeChange }: { mode?: SidebarMode; onModeChange?: (m: SidebarMode) => void }) {
  const icons = mode === 'icons';
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('personal');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  // while a menu click is smooth-scrolling, the scroll handler must not re-highlight every section it passes
  const lockRef = useRef<{ release: () => void } | null>(null);

  useEffect(() => {
    // Sections can sit inside positioned wrappers (offsetTop would then be relative to the wrapper), so everything
    // is measured with getBoundingClientRect. The active item is the last section whose top has passed the reading line.
    let frame = 0;
    const update = () => {
      frame = 0;
      if (lockRef.current) { setIsScrolled(window.scrollY > 20); return; }
      setIsScrolled(window.scrollY > 20);
      const line = window.innerHeight * 0.35;
      let current = navItems[0].id;
      for (const item of navItems) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= line) current = item.id;
      }
      // at the very bottom the last section may never reach the line
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = navItems[navItems.length - 1].id;
      setActiveSection(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (frame) cancelAnimationFrame(frame); };
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = window.innerWidth < 1024 ? 64 : 0;
      window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY - offset, behavior: 'smooth' });
      setActiveSection(id);
      setIsSidebarOpen(false);
      // hold the highlight on the target until scrolling has stopped (no scroll event for 150 ms), with a 1.5 s safety cap
      lockRef.current?.release();
      let idle = 0, cap = 0;
      const release = () => {
        clearTimeout(idle); clearTimeout(cap); window.removeEventListener('scroll', bump);
        lockRef.current = null; window.dispatchEvent(new Event('resize'));
      };
      const bump = () => { clearTimeout(idle); idle = window.setTimeout(release, 150); };
      lockRef.current = { release };
      cap = window.setTimeout(release, 1500);
      window.addEventListener('scroll', bump, { passive: true }); bump();
    }
  };

  return (
    <>
      {/* Mobile Header */}
      <div data-glass className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white/75 backdrop-blur-xl backdrop-saturate-150 border-b border-gray-200/50 shadow-lg">
        <div className="flex items-center justify-between px-4 py-4">
          <h1 className="text-xl font-bold bg-gradient-to-r from-[#1976D2] to-[#7B1FA2] bg-clip-text text-transparent">
             Aniruddha Sen
          </h1>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="hover:bg-[#E3F2FD] transition-colors"
          >
            <Menu className="h-6 w-6 text-gray-700 size-6" />
          </Button>
        </div>
      </div>

      {/* Overlay for mobile */}
      {isSidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-screen max-h-screen rounded-r-3xl lg:top-3 lg:left-3 lg:h-[calc(100vh-1.5rem)] lg:max-h-none lg:rounded-3xl overflow-hidden bg-white/80 backdrop-blur-xl border border-gray-200/50 shadow-2xl z-50 transition-all duration-300 flex flex-col ${isSidebarOpen ? 'translate-x-0' : mode === 'hidden' ? '-translate-x-full lg:-translate-x-[calc(100%+1.5rem)]' : '-translate-x-full lg:translate-x-0'
          } w-72 ${icons ? 'lg:w-20' : 'lg:w-[16.5rem]'}`}
      >
        {/* Sidebar Header */}
        <div className={`shrink-0 border-b border-gray-200/50 bg-gradient-to-br from-[#E3F2FD]/50 to-[#F3E5F5]/50 ${icons ? 'p-6 lg:px-3 lg:py-4' : 'p-6'}`}>
          <div className={`flex items-center justify-between mb-2 ${icons ? 'lg:flex-col lg:gap-2 lg:mb-0' : ''}`}>
            {icons && (
              <button type="button" onClick={() => onModeChange?.('full')} aria-label="Expand sidebar" title="Expand sidebar"
                className="hidden lg:flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#1976D2] to-[#7B1FA2] text-white font-bold">AS</button>
            )}
            <h1 className={`text-2xl font-bold bg-gradient-to-r from-[#1976D2] to-[#7B1FA2] bg-clip-text text-transparent ${icons ? 'lg:hidden' : ''}`}>
               Aniruddha Sen
            </h1>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden hover:bg-white/50"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>
          <p className={`text-sm text-gray-600 font-medium ${icons ? 'lg:hidden' : ''}`}>Researcher</p>
        </div>

        {/* Navigation Items */}
        <nav className={`flex-1 min-h-0 overflow-y-auto space-y-1 ${icons ? 'p-4 lg:px-3' : 'p-4'}`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            return (
              <button
                key={item.id}
                onClick={() => scrollToSection(item.id)}
                data-active={isActive ? '' : undefined}
                title={icons ? item.label : undefined}
                className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-left transition-all duration-300 group relative overflow-hidden ${icons ? 'lg:justify-center lg:px-2' : ''} ${isActive
                    ? 'text-white shadow-lg shadow-[#1976D2]/30'
                    : 'text-gray-700 hover:bg-[#E3F2FD]/50 hover:text-[#1976D2]'
                  }`}
              >
                {/* Active Background Gradient */}
                {isActive && (
                  <span className="absolute inset-0 bg-gradient-to-r from-[#1976D2] to-[#7B1FA2] rounded-xl" />
                )}

                {/* Icon */}
                <div className={`relative z-10 w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300 ${isActive
                    ? 'bg-white/20 shadow-lg'
                    : 'bg-white/50 group-hover:bg-white group-hover:shadow-md'
                  }`}>
                  <Icon className={`w-5 h-5 transition-all duration-300 ${isActive ? 'text-white' : 'text-[#1976D2] group-hover:scale-110'
                    }`} />
                </div>

                {/* Label */}
                <span className={`relative z-10 font-medium text-sm flex-1 ${icons ? 'lg:hidden' : ''}`}>
                  {item.label}
                </span>

                {/* Active Indicator */}
                {isActive && (
                  <span className={`relative z-10 w-2 h-2 rounded-full bg-white animate-pulse ${icons ? 'lg:hidden' : ''}`} />
                )}

              </button>
            );
          })}
        </nav>

        {/* Collapse control: pinned to the bottom so it never scrolls out of view (desktop only) */}
        <div className={`shrink-0 border-t border-gray-200/50 py-3 ${icons ? 'px-3' : 'px-4'}`}>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onModeChange?.(icons ? 'hidden' : 'icons')}
              aria-label={icons ? 'Hide sidebar' : 'Collapse sidebar'}
              title={icons ? 'Hide sidebar' : 'Collapse sidebar'}
              className={`group hidden lg:flex flex-1 min-w-0 items-center gap-4 px-4 py-3.5 rounded-xl text-left text-gray-700 hover:bg-[#E3F2FD]/50 hover:text-[#1976D2] transition-all duration-300 ${icons ? 'justify-center px-2' : ''}`}
            >
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/50 group-hover:bg-white group-hover:shadow-md transition-all duration-300">
                {icons ? <ChevronsLeft className="w-5 h-5 text-[#1976D2]" /> : <ChevronLeft className="w-5 h-5 text-[#1976D2]" />}
              </div>
              {!icons && <span className="font-medium text-sm flex-1">Collapse</span>}
            </button>
            {/* Settings: only in the expanded sidebar */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
              title="Settings"
              className={`group items-center justify-center rounded-xl px-2.5 py-3.5 text-gray-700 hover:bg-[#E3F2FD]/50 hover:text-[#1976D2] transition-all duration-300 ${icons ? 'flex lg:hidden' : 'flex'}`}
            >
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/50 group-hover:bg-white group-hover:shadow-md transition-all duration-300">
                <SettingsIcon className="w-5 h-5 text-[#1976D2] transition-transform duration-500 group-hover:rotate-90" />
              </div>
            </button>
          </div>
        </div>
        <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

        {/* Sidebar Footer */}
        {/* <div className="min-h-[80px] p-4 border-t border-gray-200/50 bg-gradient-to-br from-[#E8F5E9]/50 to-[#E0F2F1]/50">
          <div className="flex items-center justify-around text-center">
            <div>
              <p className="text-lg font-bold text-[#1976D2]">89</p>
              <p className="text-xs text-gray-600">Publications</p>
            </div>
            <div className="w-px h-8 bg-gray-300" />
            <div>
              <p className="text-lg font-bold text-[#388E3C]">2,847</p>
              <p className="text-xs text-gray-600">Citations</p>
            </div>
            <div className="w-px h-8 bg-gray-300" />
            <div>
              <p className="text-lg font-bold text-[#7B1FA2]">34</p>
              <p className="text-xs text-gray-600">h-index</p>
            </div>
          </div>
        </div> */}
      </aside>
    </>
  );
}
