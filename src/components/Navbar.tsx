import { Home, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { StoreConfig } from '../types/store';
import type { StoreTab } from './BottomNav';

interface NavbarProps {
  config: StoreConfig;
  activeTab: StoreTab;
  onSelectTab: (tab: StoreTab) => void;
}

export function Navbar({ config, activeTab, onSelectTab }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="relative z-30 bg-gradient-to-r from-[#3D1D8A] via-[#5329B0] to-[#3B1B85] border-b border-purple-400/25 text-white shadow-md">
      <div className="max-w-5xl mx-auto px-3 sm:px-5 h-12 flex items-center justify-between gap-6">
        {/* Zone 1: Brand + Home shortcut */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('topup');
          }}
          className="inline-flex items-center gap-2 text-sm sm:text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          <span className="w-7 h-7 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center">
            <Home className="w-3.5 h-3.5 text-white" aria-hidden="true" />
          </span>
          <span>{config.storeName}</span>
        </a>

        {/* Zone 2: 4 single-line links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-purple-100">
          <button
            type="button"
            onClick={() => onSelectTab('topup')}
            className={`hover:text-emerald-300 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'topup' ? 'text-emerald-300 underline' : 'hover:underline'
            }`}
          >
            Topup
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('bongkar')}
            className={`hover:text-emerald-300 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'bongkar' ? 'text-emerald-300 underline' : 'hover:underline'
            }`}
          >
            Bongkar
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('panduan')}
            className={`hover:text-emerald-300 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'panduan' ? 'text-emerald-300 underline' : 'hover:underline'
            }`}
          >
            Panduan
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('privasi')}
            className={`hover:text-emerald-300 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'privasi' ? 'text-emerald-300 underline' : 'hover:underline'
            }`}
          >
            Kebijakan & Privasi
          </button>
        </nav>

        {/* Zone 3: Mobile Menu Toggle */}
        <div className="flex items-center shrink-0 md:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 border border-white/20 text-white cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-purple-400/20 bg-[#2C1466] px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectTab('topup');
              setMenuOpen(false);
            }}
            className="block w-full text-left px-3 py-2 text-sm font-semibold text-white hover:bg-white/10 rounded-lg"
          >
            Topup
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectTab('bongkar');
              setMenuOpen(false);
            }}
            className="block w-full text-left px-3 py-2 text-sm font-semibold text-white hover:bg-white/10 rounded-lg"
          >
            Bongkar
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectTab('panduan');
              setMenuOpen(false);
            }}
            className="block w-full text-left px-3 py-2 text-sm font-semibold text-white hover:bg-white/10 rounded-lg"
          >
            Panduan
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectTab('privasi');
              setMenuOpen(false);
            }}
            className={`block w-full text-left px-3 py-2 text-sm font-semibold hover:bg-white/10 rounded-lg cursor-pointer ${
              activeTab === 'privasi' ? 'text-emerald-300' : 'text-white'
            }`}
          >
            Kebijakan & Privasi
          </button>
        </div>
      )}
    </header>
  );
}
