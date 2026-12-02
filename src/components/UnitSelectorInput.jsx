import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

export const UNIT_OPTIONS = [
  { value: 'g', label: 'gramas (g)' },
  { value: 'ml', label: 'mililitros (ml)' },
  { value: 'un', label: 'unidades (un)' }
];

/**
 * Custom in-app unit picker that replaces native <select> elements on WebView.
 */
export default function UnitSelectorInput({ value, onChange, className = '' }) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedOption = UNIT_OPTIONS.find(o => o.value === value) || UNIT_OPTIONS[0];

  const openPicker = () => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    setIsOpen(true);
  };

  const handleSelect = (optValue) => {
    onChange(optValue);
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={openPicker}
        className={`${className} flex items-center justify-between text-left`}
      >
        <span className="truncate">{selectedOption.label}</span>
        <ChevronDown size={16} className="text-slate-400 shrink-0 ml-2" />
      </button>

      {isOpen && createPortal(
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setIsOpen(false); }}
          className="fixed inset-0 bg-black/40 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden animate-slide-up">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h3 className="text-lg font-semibold text-slate-800">Selecionar Unidade</h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
                aria-label="Fechar seleção de unidade"
              >
                &times;
              </button>
            </div>

            <div className="p-4 space-y-2 pb-safe">
              {UNIT_OPTIONS.map((opt) => {
                const isSelected = opt.value === selectedOption.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full px-4 py-3 rounded-xl border text-left text-sm flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-md-primary/10 border-md-primary text-md-primary font-semibold'
                        : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50 active:bg-slate-100'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check size={16} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
