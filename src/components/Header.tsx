import { Shield, ShieldCheck } from 'lucide-react';
import { BgbEmblem } from './BgbEmblem';
import { TEXT } from '../data/translations';
import type { AppTab, Language } from '../types/directory';

interface HeaderProps {
  lang: Language;
  activeTab: AppTab;
  adminMode: boolean;
  favoritesCount: number;
  onSelectTab: (tab: AppTab) => void;
  onToggleAdmin: () => void;
}

export function Header({
  lang,
  activeTab,
  adminMode,
  favoritesCount,
  onSelectTab,
  onToggleAdmin,
}: HeaderProps) {
  const t = TEXT[lang];

  const navItems: Array<{ id: AppTab; label: string }> = [
    { id: 'directory', label: t.navDirectory },
    { id: 'chain', label: t.navChain },
    { id: 'map', label: t.navMap },
    {
      id: 'favorites',
      label: favoritesCount > 0 ? `${t.navFavorites} (${favoritesCount})` : t.navFavorites,
    },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('directory')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] rounded-md"
        >
          <BgbEmblem className="w-7 h-7 shrink-0" />
          <span className="text-[17px] font-bold tracking-tight text-[#064E3B]">
            {t.brandTitle}
          </span>
        </button>

        {/* Zone 2: Primary Navigation (Desktop) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#064E3B]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#064E3B]" />
                )}
              </button>
            );
          })}
          {adminMode && (
            <button
              type="button"
              onClick={() => onSelectTab('admin')}
              className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'admin'
                  ? 'text-[#B45309]'
                  : 'text-slate-600 hover:text-[#B45309]'
              }`}
            >
              {t.adminPanelTitle.split(' ')[0]}
              {activeTab === 'admin' && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#F59E0B]" />
              )}
            </button>
          )}
        </nav>

        {/* Zone 3: Admin Mode Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleAdmin}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              adminMode
                ? 'bg-[#F59E0B] text-slate-950 hover:bg-[#D97706]'
                : 'bg-[#064E3B] text-white hover:bg-[#04392B]'
            }`}
            title={adminMode ? 'Lock / Exit Admin Mode' : 'Unlock Admin Mode with PIN'}
          >
            {adminMode ? (
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Shield className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{adminMode ? 'Lock Admin' : t.adminMode}</span>
          </button>
        </div>
      </div>

      {/* Mobile Compact Navigation Row */}
      <nav
        aria-label="Mobile Navigation"
        className="flex md:hidden items-center gap-1 px-4 pb-2 overflow-x-auto clean-scroll border-t border-slate-100"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-[#ECFDF5] text-[#064E3B]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
        {adminMode && (
          <button
            type="button"
            onClick={() => onSelectTab('admin')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'admin'
                ? 'bg-amber-50 text-[#B45309]'
                : 'text-slate-600 hover:text-[#B45309]'
            }`}
          >
            {t.tabAddUnit} / Admin
          </button>
        )}
      </nav>
    </header>
  );
}
