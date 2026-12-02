import Dexie from 'dexie';
import { defaultFoods } from './data/seedData';

export const db = new Dexie('MacroTrackerDB');
db.version(6).stores({
  settings: 'id', foods: 'id, name, barcode', meals: 'id, name', daily_logs: 'date_id', meal_entries: 'id, date_id, meal_group_id'
});

export const DEFAULT_BODY_METRICS = [
  { id: 'metric-peso', name: 'Peso', unit: 'kg' }
];

db.version(7).stores({
  settings: 'id',
  foods: 'id, name, barcode',
  meals: 'id, name',
  daily_logs: 'date_id',
  meal_entries: 'id, date_id, meal_group_id',
  body_metrics: 'id, name',
  body_measurements: 'id, metric_id, date_id, [metric_id+date_id]'
}).upgrade(async (tx) => {
  const count = await tx.table('body_metrics').count();
  if (count === 0) {
    await tx.table('body_metrics').bulkAdd(DEFAULT_BODY_METRICS);
  }
});

const defaultGoals = { calories: 2500, protein: 160, fat: 70, carbs: 300, water: 3000 };
export const DEFAULT_WATER_PRESETS = [
  { id: 'preset-copo-200', label: 'Copo', amount: 200 },
  { id: 'preset-garrafa-500', label: 'Garrafa 500ml', amount: 500 },
  { id: 'preset-garrafa-1000', label: 'Garrafa 1L', amount: 1000 }
];

db.on('populate', () => {
  db.settings.add({ 
    id: 1, mode: 'global', diaryMealOrder: [], global: defaultGoals, 
    custom: { '0':{}, '1':{}, '2':{}, '3':{}, '4':{}, '5':{}, '6':{} },
    waterPresets: DEFAULT_WATER_PRESETS
  });
  const foodsWithIds = defaultFoods.map(f => ({ ...f, id: crypto.randomUUID() }));
  db.foods.bulkAdd(foodsWithIds);
  db.body_metrics.bulkAdd(DEFAULT_BODY_METRICS);
});
