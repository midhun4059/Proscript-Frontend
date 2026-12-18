import type {
  CreateStockBatchPayload,
  CreateStockItemPayload,
  StockBaseUnit,
  StockBatch,
  StockBatchItemRef,
  StockItem,
  StockItemCategory,
  StockItemForm,
  StockPackUnit,
  UpdateStockBatchPayload,
  UpdateStockItemPayload,
} from "./stock.types";
import type {
  StockBatchFormValues,
  StockItemFormValues,
} from "./stock.validation";

export const STOCK_CATEGORY_LABELS: Record<StockItemCategory, string> = {
  MEDICINE: "Medicine",
  CONSUMABLE: "Consumable",
  PRODUCT: "Product",
};

export const STOCK_ITEM_FORM_LABELS: Record<StockItemForm, string> = {
  TABLET: "Tablet",
  CAPSULE: "Capsule",
  SYRUP: "Syrup",
  SUSPENSION: "Suspension",
  INJECTION: "Injection",
  DROPS: "Drops",
  CREAM: "Cream",
  OINTMENT: "Ointment",
  POWDER: "Powder",
  OTHER: "Other",
};

export const STOCK_BASE_UNIT_LABELS: Record<StockBaseUnit, string> = {
  TABLET: "Tablet",
  CAPSULE: "Capsule",
  ML: "ml",
  GRAM: "g",
  KG: "kg",
  PIECE: "Piece",
  VIAL: "Vial",
  AMPOULE: "Ampoule",
  BOTTLE: "Bottle",
  TUBE: "Tube",
  ROLL: "Roll",
  UNIT: "Unit",
};

export const STOCK_PACK_UNIT_LABELS: Record<StockPackUnit, string> = {
  STRIP: "Strip",
  BOX: "Box",
  BOTTLE: "Bottle",
  VIAL: "Vial",
  AMPOULE: "Ampoule",
  TUBE: "Tube",
  ROLL: "Roll",
  PACK: "Pack",
  PIECE: "Piece",
  UNIT: "Unit",
  OTHER: "Other",
};

export function getStockItemFormLabel(itemForm: StockItemForm | null): string {
  return itemForm ? STOCK_ITEM_FORM_LABELS[itemForm] : "Not specified";
}

export function getStockCategoryClasses(category: StockItemCategory): string {
  switch (category) {
    case "MEDICINE":
      return "bg-sky-50 text-sky-700 ring-sky-200";
    case "CONSUMABLE":
      return "bg-teal-50 text-teal-700 ring-teal-200";
    case "PRODUCT":
      return "bg-violet-50 text-violet-700 ring-violet-200";
  }
}

export function getStockCategoryIconClasses(category: StockItemCategory): string {
  switch (category) {
    case "MEDICINE":
      return "bg-sky-50 text-sky-700";
    case "CONSUMABLE":
      return "bg-teal-50 text-teal-700";
    case "PRODUCT":
      return "bg-violet-50 text-violet-700";
  }
}

export function formatStockNumber(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatStockCurrency(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatStockDate(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function toStockDateInputValue(value: string | null | undefined): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10);
}

export function getStockBatchItem(
  batch: StockBatch,
): StockBatchItemRef | null {
  return typeof batch.stockItemId === "string" ? null : batch.stockItemId;
}

export function getStockBatchItemId(batch: StockBatch): string {
  return typeof batch.stockItemId === "string"
    ? batch.stockItemId
    : batch.stockItemId._id;
}

export function getStockBatchItemName(batch: StockBatch): string {
  return getStockBatchItem(batch)?.itemName ?? "Unknown stock item";
}

export type ExpiryTone = "expired" | "soon" | "valid";

export function getBatchExpiryMeta(expiryDate: string): {
  tone: ExpiryTone;
  label: string;
  daysRemaining: number;
} {
  const expiry = new Date(expiryDate);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const expiryDay = new Date(expiry);
  expiryDay.setUTCHours(0, 0, 0, 0);

  if (Number.isNaN(expiryDay.getTime())) {
    return { tone: "valid", label: "—", daysRemaining: 0 };
  }

  const daysRemaining = Math.round(
    (expiryDay.getTime() - today.getTime()) / 86_400_000,
  );

  if (daysRemaining < 0) {
    return {
      tone: "expired",
      label: "Expired",
      daysRemaining,
    };
  }

  if (daysRemaining <= 30) {
    return {
      tone: "soon",
      label:
        daysRemaining === 0
          ? "Expires today"
          : `Expires in ${daysRemaining} day${daysRemaining === 1 ? "" : "s"}`,
      daysRemaining,
    };
  }

  return { tone: "valid", label: "Valid", daysRemaining };
}

export function getExpiryBadgeClasses(tone: ExpiryTone): string {
  switch (tone) {
    case "expired":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    case "soon":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "valid":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  }
}

export function toStockItemFormValues(
  item: StockItem,
): StockItemFormValues {
  return {
    itemName: item.itemName,
    itemCategory: item.itemCategory,
    itemForm: item.itemForm ?? "",
    baseUnit: item.baseUnit,
    reorderLevel: String(item.reorderLevel),
  };
}

export function toCreateStockItemPayload(
  values: StockItemFormValues,
): CreateStockItemPayload {
  return {
    itemName: values.itemName.trim(),
    itemCategory: values.itemCategory,
    itemForm: values.itemForm || null,
    baseUnit: values.baseUnit,
    reorderLevel: Number(values.reorderLevel),
  };
}

export function toUpdateStockItemPayload(
  values: StockItemFormValues,
  original: StockItem,
): UpdateStockItemPayload {
  const payload: UpdateStockItemPayload = {};
  const itemName = values.itemName.trim();
  const itemForm = values.itemForm || null;
  const reorderLevel = Number(values.reorderLevel);

  if (itemName !== original.itemName) {
    payload.itemName = itemName;
  }

  if (values.itemCategory !== original.itemCategory) {
    payload.itemCategory = values.itemCategory;
  }

  if (itemForm !== original.itemForm) {
    payload.itemForm = itemForm;
  }

  if (values.baseUnit !== original.baseUnit) {
    payload.baseUnit = values.baseUnit;
  }

  if (reorderLevel !== original.reorderLevel) {
    payload.reorderLevel = reorderLevel;
  }

  return payload;
}

export function toStockBatchFormValues(
  batch: StockBatch,
): StockBatchFormValues {
  return {
    stockItemId: getStockBatchItemId(batch),
    batchNumber: batch.batchNumber,
    manufacturer: batch.manufacturer,
    manufactureDate: toStockDateInputValue(batch.manufactureDate),
    expiryDate: toStockDateInputValue(batch.expiryDate),
    purchasePrice: String(batch.purchasePrice),
    sellingPrice: String(batch.sellingPrice),
    receivedPackCount: String(batch.receivedPackCount),
    packUnit: batch.packUnit,
    unitsPerPack: String(batch.unitsPerPack),
  };
}

export function toCreateStockBatchPayload(
  values: StockBatchFormValues,
): CreateStockBatchPayload {
  return {
    stockItemId: values.stockItemId,
    batchNumber: values.batchNumber.trim(),
    manufacturer: values.manufacturer.trim(),
    manufactureDate: values.manufactureDate,
    expiryDate: values.expiryDate,
    purchasePrice: Number(values.purchasePrice),
    sellingPrice: Number(values.sellingPrice),
    receivedPackCount: Number(values.receivedPackCount),
    packUnit: values.packUnit,
    unitsPerPack: Number(values.unitsPerPack),
  };
}

export function toUpdateStockBatchPayload(
  values: StockBatchFormValues,
  original: StockBatch,
): UpdateStockBatchPayload {
  const payload: UpdateStockBatchPayload = {};
  const manufacturer = values.manufacturer.trim();
  const purchasePrice = Number(values.purchasePrice);
  const sellingPrice = Number(values.sellingPrice);
  const manufactureDate = values.manufactureDate;
  const expiryDate = values.expiryDate;

  if (manufacturer !== original.manufacturer) {
    payload.manufacturer = manufacturer;
  }

  if (manufactureDate !== toStockDateInputValue(original.manufactureDate)) {
    payload.manufactureDate = manufactureDate;
  }

  if (expiryDate !== toStockDateInputValue(original.expiryDate)) {
    payload.expiryDate = expiryDate;
  }

  if (purchasePrice !== original.purchasePrice) {
    payload.purchasePrice = purchasePrice;
  }

  if (sellingPrice !== original.sellingPrice) {
    payload.sellingPrice = sellingPrice;
  }

  return payload;
}

export function getStockItemDisplayMeta(item: {
  itemCategory: StockItemCategory;
  itemForm: StockItemForm | null;
  baseUnit: StockBaseUnit;
}): string {
  return [
    STOCK_CATEGORY_LABELS[item.itemCategory],
    item.itemForm ? STOCK_ITEM_FORM_LABELS[item.itemForm] : null,
    STOCK_BASE_UNIT_LABELS[item.baseUnit],
  ]
    .filter(Boolean)
    .join(" · ");
}

// Section accents: Stock items uses a blue theme, Batches uses a green theme,
// so switching modes is immediately recognizable alongside the tab animation.
export const STOCK_SECTION_THEMES = {
  items: {
    primaryButton:
      "bg-blue-600 shadow-[0_12px_24px_-14px_rgba(37,99,235,0.9)] hover:bg-blue-700 focus-visible:ring-4 focus-visible:ring-blue-500/30",
    fieldFocus: "focus:border-blue-500 focus:ring-blue-500/15",
    linkHover: "hover:text-blue-700",
    iconActionHover: "hover:bg-blue-50 hover:text-blue-700",
    secondaryHover: "hover:border-blue-200 hover:text-blue-700",
  },
  batches: {
    primaryButton:
      "bg-emerald-600 shadow-[0_12px_24px_-14px_rgba(5,150,105,0.9)] hover:bg-emerald-700 focus-visible:ring-4 focus-visible:ring-emerald-500/30",
    fieldFocus: "focus:border-emerald-500 focus:ring-emerald-500/15",
    linkHover: "hover:text-emerald-700",
    iconActionHover: "hover:bg-emerald-50 hover:text-emerald-700",
    secondaryHover: "hover:border-emerald-200 hover:text-emerald-700",
  },
} as const;
