import { db, DEFAULT_BODY_METRICS } from '../db';
import { formatDateId } from '../utils/dateUtils';
import { defaultFoods } from '../data/seedData';

export async function restoreDefaultFoods() {
    const existingFoods = await db.foods.toArray();
    const existingNames = new Set(existingFoods.map(f => f.name.toLowerCase()));
    const foodsToAdd = defaultFoods.filter(f => !existingNames.has(f.name.toLowerCase())).map(f => ({ ...f, id: crypto.randomUUID() }));
    if (foodsToAdd.length > 0) { await db.foods.bulkAdd(foodsToAdd); }
    return foodsToAdd.length;
}

export async function getFoodByBarcode(barcode) {
    return await db.foods.where('barcode').equals(barcode).first();
}

export async function recalculateDailyTotal(date_id) {
  const entries = await db.meal_entries.where({ date_id }).toArray();
  let total_calories = 0, total_protein = 0, total_fat = 0, total_carbs = 0, total_water = 0;
  for (const entry of entries) {
     total_calories += Number(entry.calories) || 0;
     total_protein += Number(entry.macros?.protein) || 0;
     total_fat += Number(entry.macros?.fat) || 0;
     total_carbs += Number(entry.macros?.carbs) || 0;
     total_water += Number(entry.water) || 0;
  }
  await db.daily_logs.put({ date_id, total_calories, total_protein, total_fat, total_carbs, total_water });
}

export async function addWaterEntry(amount, dateObj, name = '') {
  const date_id = formatDateId(dateObj);
  const trimmedName = name ? name.trim() : '';
  await db.meal_entries.add({
    id: crypto.randomUUID(), date_id, meal_name: 'Água', food_name: trimmedName, is_custom: true, is_water: true,
    is_preset_water: Boolean(trimmedName), qty_consumed: Number(amount), serving_unit: 'ml', calories: 0,
    macros: { protein: 0, fat: 0, carbs: 0 }, water: Number(amount), created_at: Date.now()
  });
  await recalculateDailyTotal(date_id);
}

export async function addCustomEntry(meal_name, calories, protein, fat, carbs, dateObj) {
  const date_id = formatDateId(dateObj);
  await db.meal_entries.add({
    id: crypto.randomUUID(), date_id, meal_name, food_name: 'Customizado', is_custom: true, is_water: false,
    qty_consumed: 1, serving_unit: 'un', calories: Number(calories),
    macros: { protein: Number(protein), fat: Number(fat), carbs: Number(carbs) }, created_at: Date.now()
  });
  await recalculateDailyTotal(date_id);
}

export async function addFoodEntry(meal_name, food, qty_consumed, dateObj) {
  const date_id = formatDateId(dateObj);
  const ratio = Number(qty_consumed) / food.base_serving;
  await db.meal_entries.add({
    id: crypto.randomUUID(), date_id, meal_name, food_id: food.id, food_name: food.name, is_custom: false, is_water: false,
    qty_consumed: Number(qty_consumed), serving_unit: food.serving_unit,
    calories: food.calories * ratio,
    macros: { protein: food.macros.protein * ratio, fat: food.macros.fat * ratio, carbs: food.macros.carbs * ratio }, created_at: Date.now()
  });
  await recalculateDailyTotal(date_id);
}

export async function addSavedMealToDiary(meal_name, saved_meal, dateObj) {
  const date_id = formatDateId(dateObj);
  const timestamp = Date.now();
  const entriesToAdd = saved_meal.items.map((item, index) => {
      const ratio = Number(item.qty) / item.food.base_serving;
      return {
          id: crypto.randomUUID(), date_id, meal_name: meal_name, food_id: item.food.id, food_name: item.food.name, is_custom: false, is_water: false,
          qty_consumed: Number(item.qty), serving_unit: item.food.serving_unit, calories: item.food.calories * ratio,
          macros: { protein: item.food.macros.protein * ratio, fat: item.food.macros.fat * ratio, carbs: item.food.macros.carbs * ratio }, created_at: timestamp + index 
      };
  });
  await db.meal_entries.bulkAdd(entriesToAdd);
  await recalculateDailyTotal(date_id);
}

export async function createNewFood(name, base_serving, unit, calories, protein, fat, carbs, barcode = null) {
  const newFood = { id: crypto.randomUUID(), name, base_serving: Number(base_serving), serving_unit: unit, calories: Number(calories), macros: { protein: Number(protein), fat: Number(fat), carbs: Number(carbs) } };
  if(barcode) newFood.barcode = barcode;
  await db.foods.add(newFood);
  return newFood;
}

export async function updateFood(id, updatedData) { await db.foods.update(id, updatedData); }
export async function deleteFood(id) { await db.foods.delete(id); }
export async function createSavedMeal(name, items) { const newMeal = { id: crypto.randomUUID(), name, items }; await db.meals.add(newMeal); return newMeal; }
export async function updateSavedMeal(id, name, items) { await db.meals.update(id, { name, items }); }
export async function deleteSavedMeal(id) { await db.meals.delete(id); }
export async function updateFoodEntry(entryId, meal_name, foodBase, qty_consumed, date_id) {
  const qty = Number(qty_consumed);
  const baseServing = Number(foodBase.base_serving) || 1;
  const ratio = qty / baseServing;
  await db.meal_entries.update(entryId, {
    meal_name: meal_name.trim(),
    qty_consumed: qty,
    serving_unit: foodBase.serving_unit,
    calories: (Number(foodBase.calories) || 0) * ratio,
    macros: {
      protein: (Number(foodBase.macros?.protein) || 0) * ratio,
      fat: (Number(foodBase.macros?.fat) || 0) * ratio,
      carbs: (Number(foodBase.macros?.carbs) || 0) * ratio
    }
  });
  await recalculateDailyTotal(date_id);
}

export async function updateCustomEntry(entryId, meal_name, calories, protein, fat, carbs, date_id) {
  await db.meal_entries.update(entryId, {
    meal_name: meal_name.trim(),
    calories: Number(calories) || 0,
    macros: {
      protein: Number(protein) || 0,
      fat: Number(fat) || 0,
      carbs: Number(carbs) || 0
    }
  });
  await recalculateDailyTotal(date_id);
}

export async function updateWaterEntry(entryId, amount, date_id, name = '') {
  const val = Number(amount);
  const trimmedName = name ? name.trim() : '';
  await db.meal_entries.update(entryId, {
    qty_consumed: val,
    water: val,
    food_name: trimmedName,
    is_preset_water: Boolean(trimmedName)
  });
  await recalculateDailyTotal(date_id);
}

export async function copyDayEntries(sourceDateId, targetDateId) {
  if (!sourceDateId || !targetDateId || sourceDateId === targetDateId) return 0;
  const sourceEntries = await db.meal_entries.where({ date_id: sourceDateId }).sortBy('created_at');
  const foodEntries = sourceEntries.filter(e => !e.is_water && e.meal_name !== 'Água');
  if (foodEntries.length === 0) return 0;

  const baseTimestamp = Date.now();
  const clones = foodEntries.map((entry, index) => ({
    ...entry,
    id: crypto.randomUUID(),
    date_id: targetDateId,
    macros: {
      protein: Number(entry.macros?.protein) || 0,
      fat: Number(entry.macros?.fat) || 0,
      carbs: Number(entry.macros?.carbs) || 0
    },
    created_at: baseTimestamp + index
  }));

  await db.meal_entries.bulkAdd(clones);
  await recalculateDailyTotal(targetDateId);
  return clones.length;
}

export async function clearDayEntries(date_id) {
  if (!date_id) return;
  await db.meal_entries.where({ date_id }).delete();
  await recalculateDailyTotal(date_id);
}

export async function deleteEntry(id, date_id) { await db.meal_entries.delete(id); await recalculateDailyTotal(date_id); }
export async function resetDiary() { await db.daily_logs.clear(); await db.meal_entries.clear(); }
export async function resetCatalog() { await db.foods.clear(); await db.meals.clear(); }

export async function ensureDefaultBodyMetric() {
  const count = await db.body_metrics.count();
  if (count === 0) {
    await db.body_metrics.bulkAdd(DEFAULT_BODY_METRICS);
  }
}

export async function createBodyMetric(name, unit = '') {
  const metric = { id: crypto.randomUUID(), name: name.trim(), unit: unit.trim() };
  await db.body_metrics.add(metric);
  return metric;
}

export async function deleteBodyMetric(id) {
  await db.body_metrics.delete(id);
  await db.body_measurements.where({ metric_id: id }).delete();
}

export async function addBodyMeasurement(metric_id, value, date_id, photo = null) {
  const measurement = {
    id: crypto.randomUUID(),
    metric_id,
    value: Number(value),
    date_id,
    photo: photo || null,
    created_at: Date.now()
  };
  await db.body_measurements.add(measurement);
  return measurement;
}

export async function updateBodyMeasurement(id, value, date_id, photo = null) {
  await db.body_measurements.update(id, {
    value: Number(value),
    date_id,
    photo: photo || null
  });
}

export async function deleteBodyMeasurement(id) {
  await db.body_measurements.delete(id);
}
