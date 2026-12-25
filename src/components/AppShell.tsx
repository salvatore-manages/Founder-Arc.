import { ReactNode } from 'react';
import { BookText, Home, MoreHorizontal, Plus } from 'lucide-react';
import { PrimaryTab } from '../types/founder';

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
    <div className="min-h-screen bg-[#FAF8F4] text-[#1A1A1A] flex flex-col">
      {/* Desktop & Mobile Top Bar (strict 3-zone contract on desktop, compact 56px on mobile) */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-[#FAF8F4]/92 backdrop-blur-md border-b border-[#E6E2D9]">
        <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="font-display font-bold text-lg tracking-[-0.02em] text-[#1A1A1A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4F4186] rounded"
          >
            FOUNDER ARC.
          </button>

          {/* Zone 2: Exactly 3 primary nav links on desktop */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-8"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative min-h-[40px] px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#1A1A1A]'
                      : 'text-[#6E6D68] hover:text-[#1A1A1A]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1 left-0 right-0 h-[2px] rounded-full bg-[#4F4186]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onQuickAddActivity}
              className="min-h-[40px] md:min-h-[40px] px-3.5 md:px-4 rounded-xl bg-[#1A1A1A] hover:bg-[#30302E] text-white text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add activity</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area (bottom padding accounts for fixed mobile tab bar) */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:py-9">
        {children}
      </main>

      {/* Fixed Mobile Bottom Navigation Bar — Exactly 3 Tabs (64px height, <=15% combined sticky) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 backdrop-blur-md border-t border-[#E6E2D9]"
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
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                  isActive ? 'text-[#4F4186]' : 'text-[#6E6D68] hover:text-[#1A1A1A]'
                }`}
              >
                <Icon
                  className="w-5 h-5"
                  strokeWidth={isActive ? 2.4 : 1.8}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {item.label.toUpperCase()}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
