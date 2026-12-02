import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Plus } from 'lucide-react';

/**
 * Custom in-app dropdown selector for body measurements, styled like MealSelectorInput.
 */
export default function MetricSelectorInput({
  metrics = [],
  value,
  onChange,
  onAddNew,
  placeholder = 'Selecionar medida...'
}) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedMetric = metrics.find(m => m.id === value) || null;

  const openPicker = () => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    setIsOpen(true);
  };

  const handleSelect = (metricId) => {
    onChange(metricId);
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={openPicker}
        className="w-full bg-slate-50 border border-slate-200 hover:border-md-primary focus:border-md-primary px-3.5 py-2.5 outline-none rounded-xl transition-colors flex items-center justify-between text-left"
      >
        <span className={selectedMetric ? 'text-slate-800 font-medium text-sm truncate' : 'text-slate-400 text-sm truncate'}>
          {selectedMetric
            ? (selectedMetric.unit ? `${selectedMetric.name} (${selectedMetric.unit})` : selectedMetric.name)
            : placeholder}
        </span>
        <ChevronDown size={18} className="text-slate-400 shrink-0 ml-2" />
      </button>

      {isOpen && createPortal(
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setIsOpen(false); }}
          className="fixed inset-0 bg-black/40 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white w-full max-w-md max-h-[85vh] rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden animate-slide-up">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h3 className="text-lg font-semibold text-slate-800">Selecionar Medida Corporal</h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
                aria-label="Fechar seleção de medida"
              >
                &times;
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2 pb-safe">
              {metrics.map((m) => {
                const isSelected = m.id === selectedMetric?.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelect(m.id)}
                    className={`w-full px-4 py-3 rounded-xl border text-left text-sm flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-md-primary/10 border-md-primary text-md-primary font-semibold'
                        : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50 active:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">
                      {m.name}
                      {m.unit && (
                        <span className={`ml-1.5 text-xs font-normal ${isSelected ? 'text-md-primary/80' : 'text-slate-400'}`}>
                          ({m.unit})
                        </span>
                      )}
                    </span>
                    {isSelected && <Check size={16} className="shrink-0 ml-2" />}
                  </button>
                );
              })}

              {onAddNew && (
                <div className="pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onAddNew();
                    }}
                    className="w-full px-4 py-3 rounded-xl border border-dashed border-slate-300 text-slate-700 hover:border-md-primary hover:text-md-primary hover:bg-md-primary/5 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
                  >
                    <Plus size={16} />
                    <span>Cadastrar nova medida</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
