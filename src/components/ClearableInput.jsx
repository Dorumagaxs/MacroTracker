import React from 'react';
import { useNumericKeypad } from './NumericKeypadContext';

export default function ClearableInput({
  value,
  onChange,
  className = '',
  type = 'text',
  label,
  allowDecimal = true,
  placeholder,
  name,
  step,
  min,
  max,
  required,
  autoFocus,
  ...props
}) {
  const { openKeypad } = useNumericKeypad();
  const hasValue = value !== '' && value !== undefined && value !== null;

  if (type === 'number') {
    const handleOpen = () => {
      openKeypad({
        value: hasValue ? String(value) : '',
        label: label || placeholder || 'Valor',
        allowDecimal,
        onChange: (nextVal) => onChange({ target: { name, value: nextVal } })
      });
    };

    return (
      <div className="relative w-full flex items-center">
        <div
          role="button"
          tabIndex={0}
          onClick={handleOpen}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpen();
            }
          }}
          className={`${className} pr-10 cursor-pointer flex items-center select-none overflow-hidden`}
          {...props}
        >
          <span className={hasValue ? 'truncate' : 'text-slate-400 truncate'}>
            {hasValue ? String(value).replace('.', ',') : (placeholder || '\u00A0')}
          </span>
        </div>
        {hasValue && (
          <button
            type="button"
            tabIndex="-1"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onChange({ target: { name, value: '' } });
            }}
            className="absolute right-3 text-slate-400 hover:text-red-500 font-bold text-lg leading-none transition-colors pb-0.5"
          >
            &times;
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full flex items-center">
      <input
        type={type}
        value={value}
        onChange={onChange}
        name={name}
        placeholder={placeholder}
        required={required}
        autoFocus={autoFocus}
        className={`${className} pr-10`}
        {...props}
      />
      {hasValue && (
        <button
          type="button"
          tabIndex="-1"
          onClick={(e) => {
            e.preventDefault();
            onChange({ target: { name, value: '' } });
          }}
          className="absolute right-3 text-slate-400 hover:text-red-500 font-bold text-lg leading-none transition-colors pb-0.5"
        >
          &times;
        </button>
      )}
    </div>
  );
}
