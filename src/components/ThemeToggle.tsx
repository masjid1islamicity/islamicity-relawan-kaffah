import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Laptop, Check, ChevronDown } from 'lucide-react';
import { useTheme, ThemeMode } from '../context/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ compact = false, className = '' }) => {
  const { theme, resolvedTheme, setTheme, isDark, isSystem, systemTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (mode: ThemeMode) => {
    setTheme(mode);
    setIsOpen(false);
  };

  // Quick 1-click toggle handler
  const handleQuickToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (resolvedTheme === 'dark') {
      setTheme('light');
    } else {
      setTheme('dark');
    }
  };

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <div className="flex items-center rounded-lg bg-stone-800/90 dark:bg-stone-800/90 border border-stone-700/80 hover:border-emerald-500/60 shadow-xs transition-colors p-0.5">
        {/* Main Quick Toggle Button */}
        <button
          type="button"
          onClick={handleQuickToggle}
          title={`Tema aktif: ${
            theme === 'system'
              ? `Otomatis Sistem (${resolvedTheme === 'dark' ? 'Gelap' : 'Terang'})`
              : theme === 'dark'
              ? 'Mode Gelap'
              : 'Mode Terang'
          }. Klik untuk ganti cepat.`}
          aria-label="Ganti Tema Tampilan"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-stone-200 hover:text-white hover:bg-stone-700/60 transition-all select-none"
        >
          {theme === 'system' ? (
            <div className="flex items-center gap-1 text-emerald-400">
              <Laptop className="w-4 h-4" />
              {!compact && (
                <span className="text-[11px] font-semibold text-stone-300 hidden sm:inline">
                  Auto ({resolvedTheme === 'dark' ? '🌙' : '☀️'})
                </span>
              )}
            </div>
          ) : isDark ? (
            <div className="flex items-center gap-1 text-indigo-300">
              <Moon className="w-4 h-4 fill-indigo-400/20" />
              {!compact && (
                <span className="text-[11px] font-semibold text-stone-300 hidden sm:inline">
                  Gelap
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1 text-amber-400">
              <Sun className="w-4 h-4 fill-amber-400/20 animate-[spin_10s_linear_infinite]" />
              {!compact && (
                <span className="text-[11px] font-semibold text-stone-300 hidden sm:inline">
                  Terang
                </span>
              )}
            </div>
          )}
        </button>

        {/* Dropdown Menu Trigger for full options */}
        <button
          type="button"
          onClick={() => setIsOpen(prev => !prev)}
          aria-label="Pilih Opsi Tema"
          aria-expanded={isOpen}
          className="p-1.5 rounded-md text-stone-400 hover:text-white hover:bg-stone-700/60 transition-colors border-l border-stone-700"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180 text-emerald-400' : ''}`} />
        </button>
      </div>

      {/* Popover / Dropdown Menu */}
      {isOpen && (
        <div 
          className="absolute right-0 mt-2 w-56 rounded-xl bg-stone-900 border border-stone-700/90 shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md"
          role="menu"
        >
          <div className="px-3 py-2 border-b border-stone-800 text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
            Pengaturan Tema Tampilan
          </div>

          {/* Option: Light */}
          <button
            onClick={() => handleSelect('light')}
            className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs transition-colors ${
              theme === 'light'
                ? 'bg-emerald-950/80 text-emerald-300 font-semibold'
                : 'text-stone-300 hover:bg-stone-800 hover:text-white'
            }`}
            role="menuitem"
          >
            <div className="flex items-center gap-2.5">
              <Sun className="w-4 h-4 text-amber-400" />
              <div>
                <div className="font-medium">Mode Terang</div>
                <div className="text-[10px] text-stone-400">Cerah & segar di siang hari</div>
              </div>
            </div>
            {theme === 'light' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
          </button>

          {/* Option: Dark */}
          <button
            onClick={() => handleSelect('dark')}
            className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs transition-colors ${
              theme === 'dark'
                ? 'bg-emerald-950/80 text-emerald-300 font-semibold'
                : 'text-stone-300 hover:bg-stone-800 hover:text-white'
            }`}
            role="menuitem"
          >
            <div className="flex items-center gap-2.5">
              <Moon className="w-4 h-4 text-indigo-400" />
              <div>
                <div className="font-medium">Mode Gelap</div>
                <div className="text-[10px] text-stone-400">Nyaman di mata saat malam/fajar</div>
              </div>
            </div>
            {theme === 'dark' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
          </button>

          {/* Option: System */}
          <button
            onClick={() => handleSelect('system')}
            className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs transition-colors ${
              theme === 'system'
                ? 'bg-emerald-950/80 text-emerald-300 font-semibold'
                : 'text-stone-300 hover:bg-stone-800 hover:text-white'
            }`}
            role="menuitem"
          >
            <div className="flex items-center gap-2.5">
              <Laptop className="w-4 h-4 text-emerald-400" />
              <div>
                <div className="font-medium flex items-center gap-1.5">
                  <span>Otomatis Sistem</span>
                  <span className="text-[9px] bg-emerald-900/90 text-emerald-300 px-1.5 py-0.2 rounded-full font-bold">
                    Rekomendasi
                  </span>
                </div>
                <div className="text-[10px] text-stone-400">
                  Ikuti pengaturan OS ({systemTheme === 'dark' ? 'Sedang Gelap 🌙' : 'Sedang Terang ☀️'})
                </div>
              </div>
            </div>
            {theme === 'system' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
          </button>

          <div className="mt-1 pt-1.5 border-t border-stone-800 px-3 py-1 text-[10px] text-stone-400">
            {isSystem ? (
              <span>⚡ Terhubung sensor tema sistem otomatis</span>
            ) : (
              <span>💡 Preferensi tema disimpan di peramban ini</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
