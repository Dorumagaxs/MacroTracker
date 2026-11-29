import React, { useState, useMemo } from 'react';
import ClearableInput from './ClearableInput';
import { fmt } from '../utils/formatUtils';

/**
 * Modal for editing an existing food or custom entry in the diary.
 */
export default function EditEntryModal({ entry, foodBase, mealSuggestions, onClose, onSaveFood, onSaveCustom }) {
  const [mealName, setMealName] = useState(entry.meal_name || '');
  const [qty, setQty] = useState(String(entry.qty_consumed ?? ''));
  const [cal, setCal] = useState(String(entry.calories ?? ''));
  const [prot, setProt] = useState(String(entry.macros?.protein ?? ''));
  const [fat, setFat] = useState(String(entry.macros?.fat ?? ''));
  const [carb, setCarb] = useState(String(entry.macros?.carbs ?? ''));

  const isFoodEntry = !entry.is_custom && Boolean(foodBase);

  const previewMacros = useMemo(() => {
    if (!isFoodEntry) return null;
    const numericQty = Number(qty);
    const baseServing = Number(foodBase.base_serving);
    if (qty === '' || !Number.isFinite(numericQty) || numericQty <= 0 || !Number.isFinite(baseServing) || baseServing <= 0) {
      return null;
    }
    const ratio = numericQty / baseServing;
    return {
      calories: (Number(foodBase.calories) || 0) * ratio,
      protein: (Number(foodBase.macros?.protein) || 0) * ratio,
      fat: (Number(foodBase.macros?.fat) || 0) * ratio,
      carbs: (Number(foodBase.macros?.carbs) || 0) * ratio
    };
  }, [isFoodEntry, foodBase, qty]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedMeal = mealName.trim();
    if (!trimmedMeal) return;

    if (isFoodEntry) {
      const numericQty = Number(qty);
      if (!qty || isNaN(numericQty) || numericQty <= 0) return;
      await onSaveFood(trimmedMeal, numericQty);
      return;
    }

    if (cal === '' || isNaN(Number(cal))) return;
    await onSaveCustom(trimmedMeal, cal, prot || 0, fat || 0, carb || 0);
  };

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full max-w-md max-h-[85vh] rounded-t-3xl sm:rounded-3xl flex flex-col animate-slide-up shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center shrink-0">
          <h3 className="text-lg font-semibold text-slate-800">
            {entry.is_custom ? 'Editar Entrada' : 'Editar Alimento'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-4 bg-slate-50 shrink-0 border-b border-slate-100">
            <label className="text-xs font-medium text-slate-500 ml-1">Refeição Destino</label>
            <ClearableInput
              list="edit-meal-names-list"
              type="text"
              value={mealName}
              onChange={e => setMealName(e.target.value)}
              className="w-full mt-1 bg-white border border-slate-200 focus:border-md-primary px-3 py-2 outline-none rounded-lg transition-colors shadow-sm"
              placeholder="Ex: Café da Manhã"
              required
            />
            <datalist id="edit-meal-names-list">
              {mealSuggestions.map(m => <option key={m} value={m} />)}
            </datalist>
          </div>

          <div className="p-4 overflow-y-auto flex-1 space-y-4">
            {isFoodEntry ? (
              <>
                <div className="p-4 bg-md-primary/10 rounded-xl border border-md-primary/20">
                  <h4 className="font-semibold text-md-primary mb-1">{foodBase.name}</h4>
                  <p className="text-xs text-md-secondary">
                    Base: {fmt(foodBase.calories)} kcal / {fmt(foodBase.base_serving)}{foodBase.serving_unit}
                  </p>
                  {previewMacros && (
                    <div className="mt-2 pt-2 border-t border-md-primary/15 text-xs text-slate-700 font-medium">
                      {fmt(previewMacros.calories)} kcal • P: {fmt(previewMacros.protein)}g • G: {fmt(previewMacros.fat)}g • C: {fmt(previewMacros.carbs)}g
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 ml-1">
                    Quantidade Consumida ({foodBase.serving_unit})
                  </label>
                  <ClearableInput
                    type="number"
                    step="any"
                    min="0.01"
                    value={qty}
                    onChange={e => setQty(e.target.value)}
                    className="w-full mt-1 bg-slate-50 border-b-2 border-slate-300 focus:border-md-primary px-3 py-2.5 outline-none rounded-t-md text-lg"
                    autoFocus
                    required
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="text-xs font-medium text-slate-500 ml-1">Calorias (kcal)</label>
                  <ClearableInput
                    type="number"
                    step="any"
                    min="0"
                    value={cal}
                    onChange={e => setCal(e.target.value)}
                    className="w-full mt-1 bg-slate-50 border-b-2 border-slate-300 focus:border-md-primary px-3 py-2 outline-none rounded-t-md"
                    autoFocus
                    required
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-500 ml-1">Prot (g)</label>
                    <ClearableInput
                      type="number"
                      step="any"
                      min="0"
                      value={prot}
                      onChange={e => setProt(e.target.value)}
                      className="w-full mt-1 bg-slate-50 border-b-2 border-slate-300 focus:border-blue-500 px-3 py-2 outline-none rounded-t-md"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 ml-1">Gord (g)</label>
                    <ClearableInput
                      type="number"
                      step="any"
                      min="0"
                      value={fat}
                      onChange={e => setFat(e.target.value)}
                      className="w-full mt-1 bg-slate-50 border-b-2 border-slate-300 focus:border-amber-500 px-3 py-2 outline-none rounded-t-md"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 ml-1">Carb (g)</label>
                    <ClearableInput
                      type="number"
                      step="any"
                      min="0"
                      value={carb}
                      onChange={e => setCarb(e.target.value)}
                      className="w-full mt-1 bg-slate-50 border-b-2 border-slate-300 focus:border-purple-500 px-3 py-2 outline-none rounded-t-md"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="flex gap-3 pt-2 pb-safe">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3.5 bg-slate-100 text-slate-700 font-medium rounded-full hover:bg-slate-200 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 py-3.5 bg-md-primary text-white font-medium rounded-full shadow-md hover:bg-opacity-90 transition"
              >
                Salvar Alterações
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
