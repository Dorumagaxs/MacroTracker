import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Calendar, Trash2, Camera } from 'lucide-react';
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';
import { ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { db } from '../db';
import { formatDateId, getTodayStr } from '../utils/dateUtils';
import { fmt } from '../utils/formatUtils';
import {
  ensureDefaultBodyMetric,
  createBodyMetric,
  deleteBodyMetric,
  addBodyMeasurement,
  updateBodyMeasurement,
  deleteBodyMeasurement
} from '../services/crud';
import ClearableInput from './ClearableInput';
import CalendarPickerModal from './CalendarPickerModal';
import MetricSelectorInput from './MetricSelectorInput';

const MySwal = withReactContent(Swal);

const PERIOD_OPTIONS = [
  { id: '1m', label: 'Último mês' },
  { id: '3m', label: 'Últimos 3 meses' },
  { id: '6m', label: 'Últimos 6 meses' },
  { id: '1y', label: 'Último ano' },
  { id: 'all', label: 'Todo o histórico' },
  { id: 'custom', label: 'Personalizado' }
];

function subtractMonths(baseDate, months) {
  const targetMonth = baseDate.getMonth() - months;
  const d = new Date(baseDate.getFullYear(), targetMonth, 1);
  const lastDayOfTargetMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(baseDate.getDate(), lastDayOfTargetMonth));
  return d;
}

function formatBrDate(dateId) {
  if (!dateId) return '';
  const [y, m, d] = dateId.split('-');
  return `${d}/${m}/${y}`;
}

function formatShortBrDate(dateId, includeYear = false) {
  if (!dateId) return '';
  const [y, m, d] = dateId.split('-');
  return includeYear ? `${d}/${m}/${y.slice(-2)}` : `${d}/${m}`;
}

function readAndCompressImage(file, maxDimension = 1280, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler imagem.'));
    reader.onload = () => {
      const dataUrl = reader.result;
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const { width, height } = img;
        if (!width || !height || (width <= maxDimension && height <= maxDimension && file.size <= 350 * 1024)) {
          resolve(dataUrl);
          return;
        }
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        const targetW = Math.round(width * scale);
        const targetH = Math.round(height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function CustomMetricTooltip({ active, payload, unit }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white p-3 rounded-xl shadow-lg border border-slate-100 text-sm">
        <p className="font-semibold text-slate-800 mb-1 border-b border-slate-50 pb-1">{data.fullDate}</p>
        <p className="text-md-primary font-bold">
          {fmt(data.value)}{unit ? ` ${unit}` : ''}
        </p>
      </div>
    );
  }
  return null;
}

/**
 * Body measurements tracking screen with metric selector, period filters, Recharts trend graph, and entry history.
 */
export default function BodyMeasurementsManager() {
  const [selectedMetricId, setSelectedMetricId] = useState('metric-peso');
  const [period, setPeriod] = useState('1m');
  const [customStartDateId, setCustomStartDateId] = useState(() => formatDateId(subtractMonths(new Date(), 1)));
  const [customEndDateId, setCustomEndDateId] = useState(() => getTodayStr());
  const [calendarTarget, setCalendarTarget] = useState(null);

  const [showEntryModal, setShowEntryModal] = useState(false);
  const [editingMeasurement, setEditingMeasurement] = useState(null);
  const [entryValue, setEntryValue] = useState('');
  const [entryDateId, setEntryDateId] = useState(() => getTodayStr());
  const [entryPhoto, setEntryPhoto] = useState(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [showFullPhoto, setShowFullPhoto] = useState(false);
  const photoInputRef = useRef(null);

  const [showNewMetricModal, setShowNewMetricModal] = useState(false);
  const [newMetricName, setNewMetricName] = useState('');
  const [newMetricUnit, setNewMetricUnit] = useState('');
  const [newMetricError, setNewMetricError] = useState('');

  useEffect(() => {
    ensureDefaultBodyMetric();
  }, []);

  const metrics = useLiveQuery(() => db.body_metrics.toArray()) || [];

  const sortedMetrics = useMemo(() => {
    const isPeso = (m) => m.id === 'metric-peso' || m.name.trim().toLowerCase() === 'peso';
    return [...metrics].sort((a, b) => {
      const aPeso = isPeso(a);
      const bPeso = isPeso(b);
      if (aPeso && !bPeso) return -1;
      if (!aPeso && bPeso) return 1;
      return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
    });
  }, [metrics]);

  const activeMetric = useMemo(() => {
    return sortedMetrics.find(m => m.id === selectedMetricId) || sortedMetrics[0] || null;
  }, [sortedMetrics, selectedMetricId]);

  const allMetricMeasurements = useLiveQuery(
    () => (activeMetric ? db.body_measurements.where({ metric_id: activeMetric.id }).toArray() : []),
    [activeMetric?.id]
  ) || [];

  const { startDateId, endDateId } = useMemo(() => {
    const today = new Date();
    const todayId = formatDateId(today);
    switch (period) {
      case '1m':
        return { startDateId: formatDateId(subtractMonths(today, 1)), endDateId: todayId };
      case '3m':
        return { startDateId: formatDateId(subtractMonths(today, 3)), endDateId: todayId };
      case '6m':
        return { startDateId: formatDateId(subtractMonths(today, 6)), endDateId: todayId };
      case '1y':
        return { startDateId: formatDateId(subtractMonths(today, 12)), endDateId: todayId };
      case 'custom':
        if (customStartDateId <= customEndDateId) {
          return { startDateId: customStartDateId, endDateId: customEndDateId };
        }
        return { startDateId: customEndDateId, endDateId: customStartDateId };
      case 'all':
      default:
        return { startDateId: null, endDateId: null };
    }
  }, [period, customStartDateId, customEndDateId]);

  const filteredMeasurements = useMemo(() => {
    return allMetricMeasurements.filter(m => {
      if (startDateId && m.date_id < startDateId) return false;
      if (endDateId && m.date_id > endDateId) return false;
      return true;
    });
  }, [allMetricMeasurements, startDateId, endDateId]);

  const sortedList = useMemo(() => {
    return [...filteredMeasurements].sort(
      (a, b) => b.date_id.localeCompare(a.date_id) || (b.created_at || 0) - (a.created_at || 0)
    );
  }, [filteredMeasurements]);

  const chartData = useMemo(() => {
    const asc = [...filteredMeasurements].sort(
      (a, b) => a.date_id.localeCompare(b.date_id) || (a.created_at || 0) - (b.created_at || 0)
    );
    const byDate = new Map();
    for (const entry of asc) {
      byDate.set(entry.date_id, entry);
    }
    const uniqueDays = Array.from(byDate.values());
    const years = new Set(uniqueDays.map(e => e.date_id.slice(0, 4)));
    const spansMultipleYears = years.size > 1;
    return uniqueDays.map(entry => ({
      dateId: entry.date_id,
      label: formatShortBrDate(entry.date_id, spansMultipleYears),
      fullDate: formatBrDate(entry.date_id),
      value: Number(entry.value)
    }));
  }, [filteredMeasurements]);

  const yDomain = useMemo(() => {
    if (chartData.length === 0) return [0, 'auto'];
    let min = Infinity;
    let max = -Infinity;
    for (const pt of chartData) {
      if (pt.value < min) min = pt.value;
      if (pt.value > max) max = pt.value;
    }
    if (min === max) {
      const lower = min < 0 ? Number((min - 1).toFixed(1)) : Math.max(0, Number((min - 1).toFixed(1)));
      const upper = Number((max + 1).toFixed(1));
      return [lower, upper];
    }
    const pad = Math.max(0.5, (max - min) * 0.15);
    const lower = min < 0 ? Number((min - pad).toFixed(1)) : Math.max(0, Number((min - pad).toFixed(1)));
    const upper = Number((max + pad).toFixed(1));
    return [lower, upper];
  }, [chartData]);

  const latestPoint = chartData.length > 0 ? chartData[chartData.length - 1] : null;
  const periodVariation = chartData.length >= 2 ? chartData[chartData.length - 1].value - chartData[0].value : null;

  const openAddMeasurement = () => {
    setEditingMeasurement(null);
    setEntryValue('');
    setEntryDateId(getTodayStr());
    setEntryPhoto(null);
    setShowFullPhoto(false);
    setShowEntryModal(true);
  };

  const openEditMeasurement = (entry) => {
    setEditingMeasurement(entry);
    setEntryValue(String(entry.value));
    setEntryDateId(entry.date_id);
    setEntryPhoto(entry.photo || null);
    setShowFullPhoto(false);
    setShowEntryModal(true);
  };

  const closeEntryModal = () => {
    setShowEntryModal(false);
    setEditingMeasurement(null);
    setEntryValue('');
    setEntryPhoto(null);
    setShowFullPhoto(false);
    setIsProcessingPhoto(false);
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsProcessingPhoto(true);
    try {
      const compressed = await readAndCompressImage(file);
      setEntryPhoto(compressed);
    } catch {
      MySwal.fire('Erro', 'Não foi possível carregar a imagem selecionada.', 'error');
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (isProcessingPhoto) return;
    const num = Number(entryValue);
    if (!activeMetric || entryValue === '' || isNaN(num) || num <= 0 || !entryDateId) return;
    if (editingMeasurement) {
      await updateBodyMeasurement(editingMeasurement.id, num, entryDateId, entryPhoto);
    } else {
      await addBodyMeasurement(activeMetric.id, num, entryDateId, entryPhoto);
    }
    closeEntryModal();
  };

  const handleDeleteEntry = (e, entry) => {
    e.stopPropagation();
    MySwal.fire({
      title: 'Apagar registro?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ba1a1a',
      confirmButtonText: 'Apagar',
      cancelButtonText: 'Cancelar'
    }).then(async (res) => {
      if (res.isConfirmed) {
        await deleteBodyMeasurement(entry.id);
      }
    });
  };

  const openNewMetric = () => {
    setNewMetricName('');
    setNewMetricUnit('');
    setNewMetricError('');
    setShowNewMetricModal(true);
  };

  const closeNewMetric = () => {
    setShowNewMetricModal(false);
    setNewMetricName('');
    setNewMetricUnit('');
    setNewMetricError('');
  };

  const handleCreateMetric = async (e) => {
    e.preventDefault();
    const trimmed = newMetricName.trim();
    if (!trimmed) return;
    const duplicate = metrics.some(m => m.name.toLowerCase() === trimmed.toLowerCase());
    if (duplicate) {
      setNewMetricError('Já existe uma medida com este nome.');
      return;
    }
    const created = await createBodyMetric(trimmed, newMetricUnit);
    setSelectedMetricId(created.id);
    closeNewMetric();
  };

  const handleDeleteMetric = () => {
    if (!activeMetric || activeMetric.id === 'metric-peso' || metrics.length <= 1) return;
    MySwal.fire({
      title: `Apagar "${activeMetric.name}"?`,
      text: 'Todos os registros desta medida também serão apagados.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ba1a1a',
      confirmButtonText: 'Apagar',
      cancelButtonText: 'Cancelar'
    }).then(async (res) => {
      if (res.isConfirmed) {
        await deleteBodyMetric(activeMetric.id);
        setSelectedMetricId('metric-peso');
      }
    });
  };

  const calendarValue =
    calendarTarget === 'customStart'
      ? customStartDateId
      : calendarTarget === 'customEnd'
      ? customEndDateId
      : entryDateId;

  const calendarTitle =
    calendarTarget === 'customStart'
      ? 'Data de Início'
      : calendarTarget === 'customEnd'
      ? 'Data de Fim'
      : 'Data da Medida';

  const handleCalendarSelect = (dateId) => {
    if (calendarTarget === 'customStart') {
      setCustomStartDateId(dateId);
    } else if (calendarTarget === 'customEnd') {
      setCustomEndDateId(dateId);
    } else if (calendarTarget === 'entryDate') {
      setEntryDateId(dateId);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white p-4 rounded-[20px] shadow-sm border border-slate-100">
        <label className="text-xs font-medium text-slate-500 ml-1 block mb-1.5">Medida Corporal</label>
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <MetricSelectorInput
              metrics={sortedMetrics}
              value={activeMetric?.id || ''}
              onChange={setSelectedMetricId}
              onAddNew={openNewMetric}
            />
          </div>
          <button
            type="button"
            onClick={openNewMetric}
            className="shrink-0 bg-md-primary/10 text-md-primary px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 hover:bg-md-primary/15 transition-colors"
          >
            <Plus size={14} />
            <span>Nova</span>
          </button>
        </div>
      </div>

      <div className="bg-white p-5 rounded-[24px] shadow-sm border border-slate-100 animate-fade-in">
        <div className="flex justify-between items-center gap-2 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-semibold text-slate-800 text-lg truncate">
              {activeMetric ? activeMetric.name : 'Medidas Corporais'}
              {activeMetric?.unit && <span className="text-sm font-normal text-slate-400 ml-1">({activeMetric.unit})</span>}
            </h3>
            {activeMetric && activeMetric.id !== 'metric-peso' && metrics.length > 1 && (
              <button
                type="button"
                onClick={handleDeleteMetric}
                className="text-slate-400 hover:text-red-500 p-1 rounded-full hover:bg-red-50 transition-colors shrink-0"
                aria-label="Apagar medida"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={openAddMeasurement}
            disabled={!activeMetric}
            className="shrink-0 bg-md-primary text-white text-xs font-medium px-3.5 py-2 rounded-full shadow-sm hover:bg-opacity-90 transition flex items-center gap-1 disabled:opacity-40"
          >
            <Plus size={14} />
            <span>Registrar</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {PERIOD_OPTIONS.map((opt) => {
            const isSelected = period === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-md-primary text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {period === 'custom' && (
          <div className="grid grid-cols-2 gap-3 mb-4 p-3 bg-slate-50 rounded-2xl border border-slate-100">
            <div>
              <label className="text-[11px] font-medium text-slate-500 ml-1">Início</label>
              <button
                type="button"
                onClick={() => setCalendarTarget('customStart')}
                className="w-full mt-1 bg-white border border-slate-200 hover:border-md-primary px-3 py-2 rounded-xl text-xs font-medium text-slate-700 flex items-center justify-between transition-colors"
              >
                <span>{formatBrDate(customStartDateId)}</span>
                <Calendar size={14} className="text-slate-400" />
              </button>
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-500 ml-1">Fim</label>
              <button
                type="button"
                onClick={() => setCalendarTarget('customEnd')}
                className="w-full mt-1 bg-white border border-slate-200 hover:border-md-primary px-3 py-2 rounded-xl text-xs font-medium text-slate-700 flex items-center justify-between transition-colors"
              >
                <span>{formatBrDate(customEndDateId)}</span>
                <Calendar size={14} className="text-slate-400" />
              </button>
            </div>
          </div>
        )}

        {latestPoint && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-3 px-1">
            <span>
              Último: <strong className="text-slate-800">{fmt(latestPoint.value)}{activeMetric?.unit ? ` ${activeMetric.unit}` : ''}</strong>
            </span>
            {periodVariation !== null && (
              <span>
                Variação: <strong className="text-md-primary">{periodVariation > 0 ? '+' : ''}{fmt(periodVariation)}{activeMetric?.unit ? ` ${activeMetric.unit}` : ''}</strong>
              </span>
            )}
          </div>
        )}

        {chartData.length === 0 ? (
          <p className="text-center text-sm text-slate-400 py-14">Nenhum registro neste período.</p>
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  domain={yDomain}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                />
                <Tooltip content={<CustomMetricTooltip unit={activeMetric?.unit} />} cursor={{ stroke: '#cbd5e1', strokeDasharray: '4 4' }} />
                <Area type="monotone" dataKey="value" fill="#386a20" fillOpacity={0.1} stroke="none" />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#386a20"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#386a20', stroke: 'none' }}
                  activeDot={{ r: 6, fill: '#386a20', stroke: 'none' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 overflow-hidden">
        <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex justify-between items-center">
          <h4 className="font-semibold text-slate-700 text-sm">Histórico de Registros</h4>
          <span className="text-xs text-slate-500">
            {sortedList.length} {sortedList.length === 1 ? 'registro' : 'registros'}
          </span>
        </div>

        <div className="divide-y divide-slate-50">
          {sortedList.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-8">Nenhuma medida registrada neste período.</p>
          ) : (
            sortedList.map((entry) => (
              <div
                key={entry.id}
                onClick={() => openEditMeasurement(entry)}
                className="p-4 flex justify-between items-center cursor-pointer hover:bg-slate-50 active:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm font-medium text-slate-700">{formatBrDate(entry.date_id)}</span>
                  {entry.photo && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-md-primary/10 text-md-primary text-[11px] font-medium shrink-0"
                      title="Possui foto anexa"
                    >
                      <Camera size={12} />
                      <span>Foto</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-semibold text-md-primary">
                    {fmt(entry.value)}{activeMetric?.unit ? ` ${activeMetric.unit}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteEntry(e, entry)}
                    className="text-red-400 hover:text-red-600 text-xl leading-none"
                    aria-label="Apagar registro"
                  >
                    &times;
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showEntryModal && activeMetric && createPortal(
        <div
          onClick={(e) => { if (e.target === e.currentTarget) closeEntryModal(); }}
          className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form onSubmit={handleSaveEntry} className="bg-white w-full max-w-sm max-h-[90vh] rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl animate-slide-up overflow-hidden">
            <div className="px-6 pt-5 pb-3 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h3 className="text-lg font-semibold text-slate-800">
                {editingMeasurement ? `Editar ${activeMetric.name}` : `Registrar ${activeMetric.name}`}
              </h3>
              <button
                type="button"
                onClick={closeEntryModal}
                className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <div className="p-6 pb-safe overflow-y-auto space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-500 ml-1">
                  Valor{activeMetric.unit ? ` (${activeMetric.unit})` : ''}
                </label>
                <ClearableInput
                  type="number"
                  label={`${activeMetric.name}${activeMetric.unit ? ` (${activeMetric.unit})` : ''}`}
                  placeholder="Ex: 75,5"
                  value={entryValue}
                  onChange={e => setEntryValue(e.target.value)}
                  className="w-full mt-1 bg-slate-50 border-b-2 border-slate-300 focus:border-md-primary px-4 py-3 outline-none rounded-t-md text-lg"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-500 ml-1">Data</label>
                <button
                  type="button"
                  onClick={() => setCalendarTarget('entryDate')}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 hover:border-md-primary px-4 py-3 rounded-xl text-sm font-medium text-slate-700 flex items-center justify-between transition-colors"
                >
                  <span>{formatBrDate(entryDateId)}</span>
                  <Calendar size={16} className="text-slate-400" />
                </button>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-500 ml-1">Foto (opcional)</label>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                {entryPhoto ? (
                  <div className="mt-1 space-y-2">
                    <div
                      onClick={() => setShowFullPhoto(true)}
                      className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer group"
                    >
                      <img
                        src={entryPhoto}
                        alt={`Foto de ${activeMetric.name}`}
                        className="w-full max-h-56 object-cover"
                      />
                      <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full">
                        Toque para ampliar
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        disabled={isProcessingPhoto}
                        className="flex-1 py-2 bg-slate-100 text-slate-700 text-xs font-medium rounded-xl hover:bg-slate-200 transition"
                      >
                        Alterar foto
                      </button>
                      <button
                        type="button"
                        onClick={() => setEntryPhoto(null)}
                        className="px-3 py-2 bg-red-50 text-red-600 text-xs font-medium rounded-xl hover:bg-red-100 transition"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={isProcessingPhoto}
                    className="w-full mt-1 py-3 px-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-md-primary hover:bg-md-primary/5 text-slate-600 hover:text-md-primary text-sm font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <Camera size={16} />
                    <span>{isProcessingPhoto ? 'Carregando foto...' : 'Anexar foto'}</span>
                  </button>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeEntryModal}
                  className="flex-1 py-3.5 bg-slate-100 text-slate-700 font-medium rounded-full hover:bg-slate-200 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isProcessingPhoto}
                  className="flex-1 py-3.5 bg-md-primary text-white font-medium rounded-full shadow-md hover:bg-opacity-90 transition disabled:opacity-50"
                >
                  Salvar
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body
      )}

      {showFullPhoto && entryPhoto && createPortal(
        <div
          onClick={() => setShowFullPhoto(false)}
          className="fixed inset-0 bg-black/90 z-[75] flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setShowFullPhoto(false)}
            className="absolute top-4 right-4 text-white/80 hover:text-white text-3xl leading-none p-2"
            aria-label="Fechar imagem"
          >
            &times;
          </button>
          <img
            src={entryPhoto}
            alt={`Foto de ${activeMetric?.name || 'medida'}`}
            className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>,
        document.body
      )}

      {showNewMetricModal && createPortal(
        <div
          onClick={(e) => { if (e.target === e.currentTarget) closeNewMetric(); }}
          className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form onSubmit={handleCreateMetric} className="bg-white w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-6 pb-safe shadow-2xl animate-slide-up space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-slate-800">Nova Medida Corporal</h3>
              <button
                type="button"
                onClick={closeNewMetric}
                className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-500 ml-1">Nome da Medida</label>
              <ClearableInput
                type="text"
                placeholder="Ex: Cintura, Braço, % Gordura"
                value={newMetricName}
                onChange={e => {
                  setNewMetricName(e.target.value);
                  setNewMetricError('');
                }}
                className="w-full mt-1 bg-slate-50 border border-slate-200 focus:border-md-primary px-3 py-2.5 outline-none rounded-lg text-sm"
                autoFocus
                required
              />
              {newMetricError && <p className="text-xs text-red-500 mt-1 ml-1">{newMetricError}</p>}
            </div>

            <div>
              <label className="text-xs font-medium text-slate-500 ml-1">Unidade (opcional)</label>
              <ClearableInput
                type="text"
                placeholder="Ex: kg, cm, %"
                value={newMetricUnit}
                onChange={e => setNewMetricUnit(e.target.value)}
                className="w-full mt-1 bg-slate-50 border border-slate-200 focus:border-md-primary px-3 py-2.5 outline-none rounded-lg text-sm"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={closeNewMetric}
                className="flex-1 py-3.5 bg-slate-100 text-slate-700 font-medium rounded-full hover:bg-slate-200 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 py-3.5 bg-md-primary text-white font-medium rounded-full shadow-md hover:bg-opacity-90 transition"
              >
                Criar Medida
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {calendarTarget && (
        <CalendarPickerModal
          valueDateId={calendarValue}
          title={calendarTitle}
          onSelect={handleCalendarSelect}
          onClose={() => setCalendarTarget(null)}
        />
      )}
    </div>
  );
}
