import { InventoryItem, OrderItem, ProductRecipe } from '../types';

export interface PlannedInventoryDeduction {
  itemId: string;
  itemName: string;
  sku: string;
  unit: string;
  unitCost: number;
  deductQty: number;
}

/**
 * STRICTLY compute inventory deductions from administrator-configured product recipes ONLY.
 * Zero heuristics or automatic guessing. If a product has no configured recipe, nothing is deducted.
 */
export function computeInventoryDeductions(
  items: OrderItem[],
  inventory: InventoryItem[],
  recipes: ProductRecipe[]
): PlannedInventoryDeduction[] {
  if (inventory.length === 0 || recipes.length === 0 || items.length === 0) {
    return [];
  }

  const invById = new Map(inventory.map((item) => [item.id, item]));
  const recipeByProductId = new Map(recipes.map((r) => [r.productId, r]));
  const totalDeductById = new Map<string, number>();

  items.forEach((orderItem) => {
    if (!orderItem.productId) return;
    const recipe = recipeByProductId.get(orderItem.productId);
    if (!recipe || recipe.ingredients.length === 0) return;

    const soldQty = orderItem.quantity;
    if (soldQty <= 0) return;

    recipe.ingredients.forEach((line) => {
      if (line.qtyPerUnit <= 0) return;
      if (
        line.sizeLabel &&
        line.sizeLabel !== 'all' &&
        orderItem.sizeLabel &&
        line.sizeLabel !== orderItem.sizeLabel
      ) {
        return;
      }
      if (line.sizeLabel && line.sizeLabel !== 'all' && !orderItem.sizeLabel) {
        return;
      }
      if (!invById.has(line.ingredientId)) return;

      const deductAmount = line.qtyPerUnit * soldQty;
      totalDeductById.set(
        line.ingredientId,
        (totalDeductById.get(line.ingredientId) ?? 0) + deductAmount
      );
    });
  });

  const results: PlannedInventoryDeduction[] = [];
  totalDeductById.forEach((deductQty, itemId) => {
    const inv = invById.get(itemId);
    if (!inv || deductQty <= 0) return;
    results.push({
      itemId: inv.id,
      itemName: inv.name,
      sku: inv.sku,
      unit: inv.unit,
      unitCost: inv.unitCost,
      deductQty: Number(deductQty.toFixed(3)),
    });
  });

  return results;
}

/**
 * Generate a unique invoice code in DC-DDMM-XXXX format based on existing orders.
 */
export function generateInvoiceCode(
  existingCodes: Set<string>,
  now = new Date()
): string {
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  let seq = existingCodes.size + 2001;
  let candidate = `DC-${dd}${mm}-${seq}`;
  while (existingCodes.has(candidate)) {
    seq += 1;
    candidate = `DC-${dd}${mm}-${seq}`;
  }
  return candidate;
}
