import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDateId, getTodayStr } from '../utils/dateUtils';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function parseLocalDateId(dateId) {
  if (!dateId || typeof dateId !== 'string') return new Date();
  const parts = dateId.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return new Date();
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

/**
 * Reusable in-app monthly calendar picker modal.
 */
export default function CalendarPickerModal({ valueDateId, title = 'Selecionar Data', onSelect, onClose }) {
  const initialDate = useMemo(() => parseLocalDateId(valueDateId), [valueDateId]);
  const [viewYear, setViewYear] = useState(() => initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => initialDate.getMonth());

  const todayDateId = getTodayStr();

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
        dateId: formatDateId(dateObj)
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthTitle = useMemo(() => {
    const mes = new Date(viewYear, viewMonth, 1).toLocaleString('pt-BR', { month: 'long' });
    return `${mes.charAt(0).toUpperCase() + mes.slice(1)} ${viewYear}`;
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

  const handlePick = (dateId) => {
    onSelect(dateId);
    onClose();
  };

  return createPortal(
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 bg-black/40 z-[65] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden animate-slide-up">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center shrink-0">
          <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
            aria-label="Fechar calendário"
          >
            &times;
          </button>
        </div>

        <div className="p-4 space-y-4 pb-safe">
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
              const isSelected = cell.dateId === valueDateId;
              const isTodayCell = cell.dateId === todayDateId;

              return (
                <button
                  key={cell.dateId}
                  type="button"
                  onClick={() => handlePick(cell.dateId)}
                  className={`h-10 rounded-xl flex items-center justify-center text-sm transition-colors ${
                    isSelected
                      ? 'bg-md-primary text-white font-semibold shadow-sm'
                      : `text-slate-700 hover:bg-slate-100 ${isTodayCell ? 'ring-1 ring-md-primary/40 font-medium' : ''}`
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-slate-100 text-slate-700 text-sm font-medium rounded-full hover:bg-slate-200 transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => handlePick(todayDateId)}
              className="flex-1 py-3 bg-md-primary/10 text-md-primary text-sm font-medium rounded-full hover:bg-md-primary/20 transition"
            >
              Hoje
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
