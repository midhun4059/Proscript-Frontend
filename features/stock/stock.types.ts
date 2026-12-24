export type StockItemCategory = "MEDICINE" | "CONSUMABLE" | "PRODUCT";

export type StockItemForm =
  | "TABLET"
  | "CAPSULE"
  | "SYRUP"
  | "SUSPENSION"
  | "INJECTION"
  | "DROPS"
  | "CREAM"
  | "OINTMENT"
  | "POWDER"
  | "OTHER";

export type StockBaseUnit =
  | "TABLET"
  | "CAPSULE"
  | "ML"
  | "GRAM"
  | "KG"
  | "PIECE"
  | "VIAL"
  | "AMPOULE"
  | "BOTTLE"
  | "TUBE"
  | "ROLL"
  | "UNIT";

export type StockPackUnit =
  | "STRIP"
  | "BOX"
  | "BOTTLE"
  | "VIAL"
  | "AMPOULE"
  | "TUBE"
  | "ROLL"
  | "PACK"
  | "PIECE"
  | "UNIT"
  | "OTHER";

export type StockItem = {
  _id: string;
  itemCode: string;
  itemName: string;
  itemCategory: StockItemCategory;
  itemForm: StockItemForm | null;
  baseUnit: StockBaseUnit;
  reorderLevel: number;
  /** Derived on the backend as the sum of quantityPurchased across batches. */
  totalQuantityPurchased: number;
  /** Derived on the backend as the sum of quantityAvailable across batches. */
  totalQuantityAvailable: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type StockBatchItemRef = {
  _id: string;
  itemCode: string;
  itemName: string;
  itemCategory: StockItemCategory;
  itemForm: StockItemForm | null;
  baseUnit: StockBaseUnit;
};

export type StockBatch = {
  _id: string;
  /** Populated on GET/PATCH; a raw id string on POST create. */
  stockItemId: StockBatchItemRef | string;
  batchNumber: string;
  manufacturer: string;
  manufactureDate: string;
  expiryDate: string;
  purchasePrice: number;
  sellingPrice: number;
  receivedPackCount: number;
  packUnit: StockPackUnit;
  unitsPerPack: number;
  quantityPurchased: number;
  quantityAvailable: number;
  createdAt?: string;
  updatedAt?: string;
};

export type StockPagination = {
  totalItems: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
};

export type StockItemsListResponse = {
  stockItems: StockItem[];
  pagination: StockPagination;
};

export type StockBatchesListResponse = {
  stockBatches: StockBatch[];
  pagination: StockPagination;
};

export type StockItemsQuery = {
  page?: number;
  limit?: number;
  search?: string;
  itemCategory?: StockItemCategory;
  itemForm?: StockItemForm;
  baseUnit?: StockBaseUnit;
  isActive?: boolean;
};

export type StockBatchesQuery = {
  page?: number;
  limit?: number;
  stockItemId?: string;
  batchNumber?: string;
  manufacturer?: string;
  search?: string;
};

export type CreateStockItemPayload = {
  itemName: string;
  itemCategory: StockItemCategory;
  itemForm: StockItemForm | null;
  baseUnit: StockBaseUnit;
  reorderLevel: number;
};

export type UpdateStockItemPayload = Partial<CreateStockItemPayload>;

export type CreateStockBatchPayload = {
  stockItemId: string;
  batchNumber: string;
  manufacturer: string;
  manufactureDate: string;
  expiryDate: string;
  purchasePrice: number;
  sellingPrice: number;
  receivedPackCount: number;
  packUnit: StockPackUnit;
  unitsPerPack: number;
};

export type UpdateStockBatchPayload = Partial<
  Pick<
    CreateStockBatchPayload,
    | "manufacturer"
    | "manufactureDate"
    | "expiryDate"
    | "purchasePrice"
    | "sellingPrice"
  >
>;

export type StockOverview = {
  totalItems: number;
  activeItems: number;
  inactiveItems: number;
  totalBatches: number;
};
