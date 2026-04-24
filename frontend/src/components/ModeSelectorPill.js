import React, { useState, useRef, useEffect } from 'react';
import { Apple, Dumbbell, Zap, ChevronDown, Check } from 'lucide-react';

const MODES = [
  { id: 'MODO_NUTRICIONISTA', label: 'Nutricionista', icon: Apple, color: 'text-green-400' },
  { id: 'MODO_TREINADOR', label: 'Treinador', icon: Dumbbell, color: 'text-blue-400' },
  { id: 'MODO_MOTIVADOR', label: 'Motivador', icon: Zap, color: 'text-purple-400' }
];

/**
 * Seletor de modo estilo Gemini - pill dropdown integrado ao input
 */
export default function ModeSelectorPill({ modo, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const current = MODES.find((m) => m.id === modo) || MODES[0];
  const Icon = current.icon;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [open]);

  return (
    <div ref={containerRef} className="relative" data-testid="mode-selector-pill">
      <button
        type="button"
        data-testid="mode-selector-button"
        onClick={() => !disabled && setOpen((v) => !v)}
        disabled={disabled}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-white transition-all disabled:opacity-50"
      >
        <Icon className={`w-4 h-4 ${current.color}`} strokeWidth={2} />
        <span className="font-medium">{current.label}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} strokeWidth={2} />
      </button>

      {open ? (
        <div
          role="menu"
          data-testid="mode-selector-menu"
          className="absolute bottom-full mb-2 left-0 min-w-[220px] bg-[#141414] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50"
        >
          {MODES.map((m) => {
            const MIcon = m.icon;
            const isActive = m.id === modo;
            return (
              <button
                key={m.id}
                type="button"
                data-testid={`mode-option-${m.id}`}
                onClick={() => {
                  onChange(m.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-white/5 transition-all ${
                  isActive ? 'bg-white/5' : ''
                }`}
              >
                <MIcon className={`w-4 h-4 ${m.color} flex-shrink-0`} strokeWidth={2} />
                <span className="flex-1 text-sm text-white">{m.label}</span>
                {isActive ? <Check className="w-4 h-4 text-green-400" strokeWidth={2} /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export { MODES };
