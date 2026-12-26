import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { BookText, Home, MoreHorizontal, Plus } from 'lucide-react';
import { PrimaryTab } from '../types/founder';
import { OfflineBanner } from './PWAInstallBanner';

interface AppShellProps {
  activeTab: PrimaryTab;
  onSelectTab: (tab: PrimaryTab) => void;
  onQuickAddActivity: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: PrimaryTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'memo', label: 'Memo', icon: BookText },
  { id: 'more', label: 'More', icon: MoreHorizontal },
];

export function AppShell({
  activeTab,
  onSelectTab,
  onQuickAddActivity,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-[#F6F2EA] text-[#181715] flex flex-col relative">
      {/* Subtle paper-dot canvas texture in background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 paper-dots opacity-[0.42] -z-10"
      />

      <OfflineBanner />

      {/* Top Navigation Bar — clean editorial 3-zone header */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-[#F6F2EA]/90 backdrop-blur-md border-b border-[#181715]/10">
        <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Brand wordmark with warm maker dot */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="inline-flex items-center gap-1.5 font-display font-bold text-lg tracking-[-0.03em] text-[#181715] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4B3E7F] rounded"
          >
            <span>FOUNDER ARC</span>
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full bg-[#E8835A] inline-block translate-y-[1px]"
            />
          </button>

          {/* Desktop Primary Nav with shared Framer Motion underline */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-9">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative min-h-[42px] px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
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
              className="min-h-[38px] md:min-h-[40px] px-3.5 md:px-4 rounded-xl bg-[#181715] hover:bg-[#2F2D29] text-[#FBF8F1] text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 text-[#FBE8DA]" aria-hidden="true" />
              <span>Add activity</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Main Content Area (extra bottom padding keeps space clear for floating companion & mobile bar) */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-36 md:pt-9 md:pb-24">
        {children}
      </main>

      {/* Compact Fixed Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-[#FBF8F1]/96 backdrop-blur-md border-t border-[#181715]/12"
      >
        <div className="h-full max-w-md mx-auto grid grid-cols-3 items-center px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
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
                    className="absolute top-0 w-8 h-[2.5px] rounded-full bg-[#E8835A]"
                  />
                )}
                <Icon
                  className="w-5 h-5"
                  strokeWidth={isActive ? 2.3 : 1.8}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
