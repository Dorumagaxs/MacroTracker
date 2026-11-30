import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Delete, Check } from 'lucide-react';

const NumericKeypadContext = createContext(null);

const MAX_LENGTH = 10;

/**
 * Provides an in-app numeric keypad bottom sheet so numeric fields never trigger the OS keyboard.
 */
export function NumericKeypadProvider({ children }) {
  const [keypadConfig, setKeypadConfig] = useState(null);
  const [draftValue, setDraftValue] = useState('');
  const draftValueRef = useRef('');
  const onChangeRef = useRef(null);

  const applyValue = useCallback((nextVal) => {
    if (nextVal.length > MAX_LENGTH) return;
    draftValueRef.current = nextVal;
    setDraftValue(nextVal);
    onChangeRef.current?.(nextVal);
  }, []);

  const openKeypad = useCallback(({ value, label, allowDecimal = true, onChange }) => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    const initial = value === null || value === undefined ? '' : String(value).replace(',', '.');
    onChangeRef.current = onChange;
    draftValueRef.current = initial;
    setDraftValue(initial);
    setKeypadConfig({ label: label || 'Valor', allowDecimal });
  }, []);

  const commitAndClose = useCallback(() => {
    const current = draftValueRef.current;
    if (current.endsWith('.')) {
      const cleaned = current.slice(0, -1);
      draftValueRef.current = cleaned;
      setDraftValue(cleaned);
      onChangeRef.current?.(cleaned);
    }
    setKeypadConfig(null);
    onChangeRef.current = null;
  }, []);

  const handleDigit = useCallback((d) => {
    const current = draftValueRef.current;
    let next;
    if (d === '00') {
      next = current === '' || current === '0' ? '0' : current + '00';
    } else if (current === '0') {
      next = d;
    } else {
      next = current + d;
    }
    applyValue(next);
  }, [applyValue]);

  const handleDecimal = useCallback(() => {
    if (!keypadConfig?.allowDecimal) return;
    const current = draftValueRef.current;
    if (current.includes('.')) return;
    applyValue(current === '' ? '0.' : current + '.');
  }, [keypadConfig, applyValue]);

  const handleBackspace = useCallback(() => {
    applyValue(draftValueRef.current.slice(0, -1));
  }, [applyValue]);

  const handleClear = useCallback(() => {
    applyValue('');
  }, [applyValue]);

  useEffect(() => {
    if (!keypadConfig) return;
    const onKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === '.' || e.key === ',') {
        e.preventDefault();
        handleDecimal();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Delete') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        commitAndClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keypadConfig, handleDigit, handleDecimal, handleBackspace, handleClear, commitAndClose]);

  const keyBtnClass = 'h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xl font-semibold flex items-center justify-center active:scale-95 transition';

  return (
    <NumericKeypadContext.Provider value={{ openKeypad, closeKeypad: commitAndClose, isOpen: Boolean(keypadConfig) }}>
      {children}
      {keypadConfig && createPortal(
        <div
          onClick={(e) => { if (e.target === e.currentTarget) commitAndClose(); }}
          className="fixed inset-0 bg-black/30 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-4 pb-safe shadow-2xl border-t border-slate-100 select-none animate-slide-up">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-medium text-slate-500">{keypadConfig.label}</span>
              <button
                type="button"
                onClick={commitAndClose}
                className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
                aria-label="Fechar teclado numérico"
              >
                &times;
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 mb-3 flex items-center justify-end min-h-[54px]">
              <span className={`text-2xl font-bold tracking-tight ${draftValue ? 'text-slate-800' : 'text-slate-400'}`}>
                {draftValue ? draftValue.replace('.', ',') : '0'}
              </span>
              <span className="inline-block w-0.5 h-6 bg-md-primary ml-0.5 animate-pulse" />
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              <button type="button" onClick={() => handleDigit('1')} className={keyBtnClass}>1</button>
              <button type="button" onClick={() => handleDigit('2')} className={keyBtnClass}>2</button>
              <button type="button" onClick={() => handleDigit('3')} className={keyBtnClass}>3</button>
              <button
                type="button"
                onClick={handleBackspace}
                className="h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center active:scale-95 transition"
                aria-label="Apagar dígito"
              >
                <Delete size={20} />
              </button>

              <button type="button" onClick={() => handleDigit('4')} className={keyBtnClass}>4</button>
              <button type="button" onClick={() => handleDigit('5')} className={keyBtnClass}>5</button>
              <button type="button" onClick={() => handleDigit('6')} className={keyBtnClass}>6</button>
              <button
                type="button"
                onClick={handleClear}
                className="h-13 rounded-2xl bg-red-50 hover:bg-red-100 text-red-600 text-lg font-semibold flex items-center justify-center active:scale-95 transition"
              >
                C
              </button>

              <button type="button" onClick={() => handleDigit('7')} className={keyBtnClass}>7</button>
              <button type="button" onClick={() => handleDigit('8')} className={keyBtnClass}>8</button>
              <button type="button" onClick={() => handleDigit('9')} className={keyBtnClass}>9</button>
              <button
                type="button"
                onClick={commitAndClose}
                className="row-span-2 bg-md-primary text-white rounded-2xl font-semibold flex flex-col items-center justify-center gap-1 shadow-md hover:bg-opacity-90 active:scale-95 transition"
              >
                <Check size={22} />
                <span className="text-xs">OK</span>
              </button>

              {keypadConfig.allowDecimal ? (
                <button type="button" onClick={handleDecimal} className={keyBtnClass}>,</button>
              ) : null}
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className={`${keyBtnClass} ${!keypadConfig.allowDecimal ? 'col-span-2' : ''}`}
              >
                0
              </button>
              <button type="button" onClick={() => handleDigit('00')} className={keyBtnClass}>00</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </NumericKeypadContext.Provider>
  );
}

export function useNumericKeypad() {
  const ctx = useContext(NumericKeypadContext);
  if (!ctx) {
    throw new Error('useNumericKeypad must be used within a NumericKeypadProvider');
  }
  return ctx;
}
