import React, { useState, useRef } from 'react';
import { useNumericKeypad } from './NumericKeypadContext';

export default function SwipeNumberInput({ value, onChange, label, colorClass }) {
  const { openKeypad } = useNumericKeypad();
  const [isDragging, setIsDragging] = useState(false);
  const startY = useRef(0);
  const startVal = useRef(value);
  const didDragRef = useRef(false);

  const handleTouchStart = (e) => {
    setIsDragging(true);
    didDragRef.current = false;
    startY.current = e.touches[0].clientY;
    startVal.current = value;
  };
  const handleTouchMove = (e) => {
    if (!isDragging) return;
    const deltaY = startY.current - e.touches[0].clientY;
    if (Math.abs(deltaY) >= 4) {
      didDragRef.current = true;
    }
    onChange(Math.max(0, startVal.current + Math.round(deltaY / 4)));
  };
  const handleTouchEnd = () => setIsDragging(false);
  const handleWheel = (e) => { e.preventDefault(); onChange(Math.max(0, value + (e.deltaY > 0 ? -1 : 1))); };

  const handleTapValue = () => {
    if (didDragRef.current) return;
    openKeypad({
      value: String(value ?? 0),
      label,
      allowDecimal: false,
      onChange: (nextVal) => onChange(Math.max(0, Number(nextVal) || 0))
    });
  };

  return (
    <div>
      <label className="text-xs font-medium text-slate-500 ml-1">{label}</label>
      <div className={`w-full mt-1 bg-slate-50 border-b-2 border-slate-300 focus-within:${colorClass} flex items-center justify-between px-1 py-2 outline-none rounded-t-md select-none`} style={{ touchAction: 'none' }} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} onWheel={handleWheel}>
         <button type="button" className="w-7 h-7 text-slate-400 font-bold hover:bg-slate-200 rounded-full flex items-center justify-center" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onChange(Math.max(0, value - 1)); }}>-</button>
         <span onClick={handleTapValue} className="font-semibold text-slate-800 text-lg cursor-pointer px-1">{value}</span>
         <button type="button" className="w-7 h-7 text-slate-400 font-bold hover:bg-slate-200 rounded-full flex items-center justify-center" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onChange(value + 1); }}>+</button>
      </div>
    </div>
  );
}
