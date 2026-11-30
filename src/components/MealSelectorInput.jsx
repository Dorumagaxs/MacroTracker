import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, PenLine } from 'lucide-react';
import ClearableInput from './ClearableInput';

export const PRESET_MEALS = [
  'Desjejum',
  'Lanche da Manhã',
  'Almoço',
  'Lanche da Tarde',
  'Jantar',
  'Ceia'
];

/**
 * Custom in-app meal picker that opens a bottom sheet with preset meals and optional custom name entry.
 */
export default function MealSelectorInput({
  value,
  onChange,
  existingMeals = [],
  placeholder = 'Selecionar refeição...'
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customError, setCustomError] = useState('');

  const extraMeals = useMemo(() => {
    const seen = new Set(PRESET_MEALS);
    const extras = [];
    for (const m of existingMeals) {
      if (!m || m.toLowerCase() === 'água' || m.toLowerCase() === 'agua') continue;
      if (!seen.has(m)) {
        seen.add(m);
        extras.push(m);
      }
    }
    return extras;
  }, [existingMeals]);

  const openPicker = () => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    setShowCustomForm(false);
    setCustomName('');
    setCustomError('');
    setIsOpen(true);
  };

  const closePicker = () => {
    setIsOpen(false);
    setShowCustomForm(false);
    setCustomName('');
    setCustomError('');
  };

  const handleSelectMeal = (name) => {
    onChange(name);
    closePicker();
  };

  const handleConfirmCustom = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = customName.trim();
    if (!trimmed) return;
    if (trimmed.toLowerCase() === 'água' || trimmed.toLowerCase() === 'agua') {
      setCustomError('Use o botão "Registrar Água" para registrar água.');
      return;
    }
    onChange(trimmed);
    closePicker();
  };

  return (
    <>
      <button
        type="button"
        onClick={openPicker}
        className="w-full mt-1 bg-white border border-slate-200 hover:border-md-primary focus:border-md-primary px-3 py-2.5 outline-none rounded-lg transition-colors shadow-sm flex items-center justify-between text-left"
      >
        <span className={value ? 'text-slate-800 font-medium text-sm truncate' : 'text-slate-400 text-sm'}>
          {value || placeholder}
        </span>
        <ChevronDown size={18} className="text-slate-400 shrink-0 ml-2" />
      </button>

      {isOpen && createPortal(
        <div
          onClick={(e) => { if (e.target === e.currentTarget) closePicker(); }}
          className="fixed inset-0 bg-black/40 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white w-full max-w-md max-h-[85vh] rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden animate-slide-up">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h3 className="text-lg font-semibold text-slate-800">Selecionar Refeição</h3>
              <button
                type="button"
                onClick={closePicker}
                className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
                aria-label="Fechar seleção de refeição"
              >
                &times;
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4 pb-safe">
              <div className="space-y-2">
                {PRESET_MEALS.map((preset) => {
                  const isSelected = value === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleSelectMeal(preset)}
                      className={`w-full px-4 py-3 rounded-xl border text-left text-sm flex items-center justify-between transition-colors ${
                        isSelected
                          ? 'bg-md-primary/10 border-md-primary text-md-primary font-semibold'
                          : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50 active:bg-slate-100'
                      }`}
                    >
                      <span>{preset}</span>
                      {isSelected && <Check size={16} />}
                    </button>
                  );
                })}
              </div>

              {extraMeals.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs font-medium text-slate-500 mb-2 ml-1">Outras refeições de hoje</p>
                  <div className="flex flex-wrap gap-2">
                    {extraMeals.map((meal) => {
                      const isSelected = value === meal;
                      return (
                        <button
                          key={meal}
                          type="button"
                          onClick={() => handleSelectMeal(meal)}
                          className={`px-3.5 py-2 rounded-full text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-md-primary/10 border-md-primary text-md-primary'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span>{meal}</span>
                          {isSelected && <Check size={14} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100">
                {!showCustomForm ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomName(!PRESET_MEALS.includes(value) && value ? value : '');
                      setCustomError('');
                      setShowCustomForm(true);
                    }}
                    className="w-full px-4 py-3 rounded-xl border border-dashed border-slate-300 text-slate-700 hover:border-md-primary hover:text-md-primary hover:bg-md-primary/5 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
                  >
                    <PenLine size={16} />
                    <span>Escrever outro nome de refeição</span>
                  </button>
                ) : (
                  <form onSubmit={handleConfirmCustom} className="space-y-3">
                    <div>
                      <label className="text-xs font-medium text-slate-500 ml-1">Nome da Refeição</label>
                      <ClearableInput
                        type="text"
                        placeholder="Ex: Pré-treino"
                        value={customName}
                        onChange={(e) => {
                          setCustomName(e.target.value);
                          setCustomError('');
                        }}
                        className="w-full mt-1 bg-slate-50 border border-slate-200 focus:border-md-primary px-3 py-2.5 outline-none rounded-lg text-sm"
                        autoFocus
                        required
                      />
                      {customError && (
                        <p className="text-xs text-red-500 mt-1 ml-1">{customError}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowCustomForm(false);
                          setCustomError('');
                        }}
                        className="flex-1 py-2.5 bg-slate-100 text-slate-700 text-sm font-medium rounded-full hover:bg-slate-200 transition"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-2.5 bg-md-primary text-white text-sm font-medium rounded-full shadow-sm hover:bg-opacity-90 transition"
                      >
                        Usar nome
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
