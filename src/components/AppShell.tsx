import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  BookText,
  Compass,
  Home,
  MoreHorizontal,
  Plus,
  Trophy,
  UserCircle2,
} from 'lucide-react';
import { PrimaryTab, VisualExperienceMode } from '../types/founder';
import { OfflineBanner } from './PWAInstallBanner';

interface AppShellProps {
  activeTab: PrimaryTab;
  visualMode?: VisualExperienceMode;
  onSelectTab: (tab: PrimaryTab) => void;
  onQuickAddActivity: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: PrimaryTab; label: string; shortLabel: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home },
  { id: 'memo', label: 'Memo', shortLabel: 'Memo', icon: BookText },
  { id: 'dive', label: 'DIVE', shortLabel: 'DIVE', icon: Compass },
  { id: 'leaderboard', label: 'Leaderboard', shortLabel: 'Rank', icon: Trophy },
  { id: 'profile', label: 'My Profile', shortLabel: 'Profile', icon: UserCircle2 },
  { id: 'more', label: 'More', shortLabel: 'More', icon: MoreHorizontal },
];

export function AppShell({
  activeTab,
  visualMode = 'minimal',
  onSelectTab,
  onQuickAddActivity,
  children,
}: AppShellProps) {
  return (
    <div
      data-visual-mode={visualMode}
      className="min-h-screen fa-canvas flex flex-col relative"
    >
      <OfflineBanner />

      {/* Top Navigation Bar — adapts across all 4 visual systems */}
      <header className="sticky top-0 z-30 h-14 md:h-16 fa-header border-b">
        <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Brand wordmark with warm maker dot */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="inline-flex items-center gap-1.5 font-display font-bold text-base lg:text-lg tracking-[-0.03em] text-[#181715] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4B3E7F] rounded"
          >
            <span>FOUNDER ARC</span>
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full bg-[#E8835A] inline-block translate-y-[1px]"
            />
          </button>

          {/* Desktop Primary Nav with shared Framer Motion underline */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-5 lg:gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative min-h-[42px] px-1 text-xs lg:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#181715]'
                      : 'text-[#66625A] hover:text-[#181715]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-underline"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      aria-hidden="true"
                      className="absolute bottom-1 left-0 right-0 h-[2.5px] rounded-full bg-[#E8835A]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Single Primary Action */}
          <div className="flex items-center shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onQuickAddActivity}
              className="min-h-[38px] md:min-h-[40px] px-3 md:px-3.5 rounded-xl bg-[#181715] hover:bg-[#2F2D29] text-[#FBF8F1] text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 text-[#FBE8DA]" aria-hidden="true" />
              <span className="hidden sm:inline">Add activity</span>
              <span className="sm:hidden">Add</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Main Content Area (extra bottom padding keeps space clear for floating companion & mobile bar) */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-36 md:pt-9 md:pb-24">
        {children}
      </main>

      {/* Compact Fixed Mobile Bottom Navigation Bar (6 balanced destinations) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe fa-nav-bar border-t"
      >
        <div className="h-full max-w-lg mx-auto grid grid-cols-6 items-center px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                  isActive ? 'text-[#181715]' : 'text-[#6D6960] hover:text-[#181715]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-nav-indicator"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    aria-hidden="true"
                    className="absolute top-0 w-7 h-[2.5px] rounded-full bg-[#E8835A]"
                  />
                )}
                <Icon
                  className="w-[18px] h-[18px]"
                  strokeWidth={isActive ? 2.3 : 1.8}
                  aria-hidden="true"
                />
                <span className="text-[10px] font-medium tracking-tight leading-none whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
