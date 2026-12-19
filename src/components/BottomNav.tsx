import { ArrowDownRight, ArrowUpRight, BookOpen, History, Info } from 'lucide-react';

export type StoreTab = 'topup' | 'bongkar' | 'riwayat' | 'panduan' | 'tentang' | 'privasi';

interface BottomNavProps {
  activeTab: StoreTab;
  onSelectTab: (tab: StoreTab) => void;
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  const tabs: {
    id: StoreTab;
    label: string;
    icon: typeof ArrowUpRight;
  }[] = [
    { id: 'topup', label: 'Topup', icon: ArrowUpRight },
    { id: 'bongkar', label: 'Bongkar', icon: ArrowDownRight },
    { id: 'riwayat', label: 'Riwayat', icon: History },
    { id: 'panduan', label: 'Panduan', icon: BookOpen },
    { id: 'tentang', label: 'Info App', icon: Info },
  ];

  return (
    <nav
      aria-label="Navigasi utama bawah"
      className="sticky bottom-0 z-40 w-full bg-[#1D0D4A]/95 backdrop-blur-md border-t border-purple-400/30 text-purple-100 md:bottom-2 md:mx-auto md:mb-2 md:w-[480px] md:rounded-xl md:border md:border-purple-400/35 md:shadow-2xl"
    >
      <div className="grid grid-cols-5 items-center h-12">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                isActive ? 'text-emerald-300' : 'text-purple-200/75 hover:text-white'
              }`}
            >
              <span
                className={`px-2.5 py-0.5 rounded-md transition-colors ${
                  isActive ? 'bg-emerald-400/20' : ''
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="text-[10px] font-bold tracking-tight leading-none whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
