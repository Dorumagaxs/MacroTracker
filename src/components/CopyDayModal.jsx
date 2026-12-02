import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { db } from '../db';
import { formatDateId, isToday, isYesterday, isTomorrow } from '../utils/dateUtils';
import { fmt } from '../utils/formatUtils';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/**
 * Calendar modal for selecting a source day whose meals and foods will be copied to targetDate.
 */
export default function CopyDayModal({ targetDate, targetLabel, onClose, onConfirmCopy }) {
  const [sourceDate, setSourceDate] = useState(
    () => new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate() - 1)
  );
  const [viewYear, setViewYear] = useState(() => sourceDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => sourceDate.getMonth());
  const [isCopying, setIsCopying] = useState(false);

  const targetDateId = formatDateId(targetDate);
  const sourceDateId = formatDateId(sourceDate);
  const todayDateId = formatDateId(new Date());

  const monthStartId = formatDateId(new Date(viewYear, viewMonth, 1));
  const monthEndId = formatDateId(new Date(viewYear, viewMonth + 1, 0));

  const monthEntries = useLiveQuery(
    () => db.meal_entries.where('date_id').between(monthStartId, monthEndId, true, true).toArray(),
    [monthStartId, monthEndId]
  ) || [];

  const daysWithMeals = useMemo(() => {
    const set = new Set();
    for (const entry of monthEntries) {
      if (!entry.is_water && entry.meal_name !== 'Água') {
        set.add(entry.date_id);
      }
    }
    return set;
  }, [monthEntries]);

  const sourceEntries = useLiveQuery(
    () => db.meal_entries.where({ date_id: sourceDateId }).toArray(),
    [sourceDateId]
  ) || [];

  const { mealCount, foodCount, totalCalories } = useMemo(() => {
    const foodEntries = sourceEntries.filter(e => !e.is_water && e.meal_name !== 'Água');
    return {
      mealCount: new Set(foodEntries.map(e => e.meal_name)).size,
      foodCount: foodEntries.length,
      totalCalories: foodEntries.reduce((sum, e) => sum + (Number(e.calories) || 0), 0)
    };
  }, [sourceEntries]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(viewYear, viewMonth, day);
      cells.push({
        day,
        dateObj,
        dateId: formatDateId(dateObj)
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear(y => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear(y => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const monthTitle = useMemo(() => {
    const mes = new Date(viewYear, viewMonth, 1).toLocaleString('pt-BR', { month: 'long' });
    return `${mes.charAt(0).toUpperCase() + mes.slice(1)} ${viewYear}`;
  }, [viewYear, viewMonth]);

  const getSourceLabel = (d) => {
    if (isToday(d)) return 'Hoje';
    if (isYesterday(d)) return 'Ontem';
    if (isTomorrow(d)) return 'Amanhã';
    return d.toLocaleDateString('pt-BR');
  };

  const sourceLabel = getSourceLabel(sourceDate);
  const sourceDateFormatted = sourceDate.toLocaleDateString('pt-BR');
  const sourceHeader = sourceLabel === sourceDateFormatted ? sourceDateFormatted : `${sourceLabel} (${sourceDateFormatted})`;

  const handleConfirm = async () => {
    if (foodCount === 0 || sourceDateId === targetDateId || isCopying) return;
    setIsCopying(true);
    try {
      await onConfirmCopy(sourceDateId);
    } finally {
      setIsCopying(false);
    }
  };

  return createPortal(
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full max-w-md max-h-[90vh] rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden animate-slide-up">
        <div className="p-4 border-b border-slate-100 flex justify-between items-start shrink-0">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">Copiar Dia</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Escolha o dia de origem para copiar para {targetLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
            aria-label="Fechar copiar dia"
          >
            &times;
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-4 pb-safe">
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
              aria-label="Mês anterior"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="font-semibold text-slate-800 text-sm">{monthTitle}</span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
              aria-label="Próximo mês"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map(w => (
              <div key={w} className="text-[11px] font-medium text-slate-400 py-1">
                {w}
              </div>
            ))}
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-10" />;
              }
              const isTarget = cell.dateId === targetDateId;
              const isSelected = cell.dateId === sourceDateId;
              const isTodayCell = cell.dateId === todayDateId;
              const hasMeals = daysWithMeals.has(cell.dateId);

              return (
                <button
                  key={cell.dateId}
                  type="button"
                  disabled={isTarget}
                  onClick={() => setSourceDate(cell.dateObj)}
                  className={`h-10 rounded-xl flex flex-col items-center justify-center text-sm transition-colors relative ${
                    isTarget
                      ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400'
                      : isSelected
                      ? 'bg-md-primary text-white font-semibold shadow-sm'
                      : `text-slate-700 hover:bg-slate-100 ${isTodayCell ? 'ring-1 ring-md-primary/40' : ''}`
                  }`}
                >
                  <span className="leading-none">{cell.day}</span>
                  {hasMeals && (
                    <span
                      className={`w-1 h-1 rounded-full mt-1 ${
                        isSelected ? 'bg-white' : 'bg-md-primary'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
            <p className="text-xs font-semibold text-slate-700">{sourceHeader}</p>
            {foodCount > 0 ? (
              <p className="text-xs text-md-primary font-medium mt-1">
                {mealCount} {mealCount === 1 ? 'refeição' : 'refeições'} • {foodCount} {foodCount === 1 ? 'alimento' : 'alimentos'} • {fmt(totalCalories)} kcal
              </p>
            ) : (
              <p className="text-xs text-slate-400 mt-1">
                Nenhuma refeição ou alimento registrado neste dia.
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 bg-slate-100 text-slate-700 font-medium rounded-full hover:bg-slate-200 transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={foodCount === 0 || sourceDateId === targetDateId || isCopying}
              onClick={handleConfirm}
              className="flex-1 py-3.5 bg-md-primary text-white font-medium rounded-full shadow-md hover:bg-opacity-90 transition flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Copy size={16} />
              <span>{isCopying ? 'Copiando...' : 'Copiar Dia'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
