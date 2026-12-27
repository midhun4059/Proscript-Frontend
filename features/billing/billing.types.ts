import type { ConsultationFeeSnapshot, ConsultationType } from "@/features/prescriptions/prescriptions.types";

export type BillingStatus = "draft" | "paid";

export type PaymentMode = "UPI" | "Cash";

export type BillPatientRef = {
  _id: string;
  publicId?: string;
  patientCode?: string;
  fullName?: string;
  age?: number | null;
  dateOfBirth?: string | null;
  gender?: string;
  phoneNumber?: string | null;
};

export type BillDoctorUserRef = {
  _id: string;
  fullName?: string;
  email?: string;
  isActive?: boolean;
};

export type BillDoctorRef = {
  _id: string;
  publicId?: string;
  registrationNumber?: string;
  qualification?: string;
  specialization?: string;
  phoneNumber?: string | null;
  roomNumber?: string | null;
  consultationFee?: {
    normalFee?: number | null;
    isSpecialFeeEnabled?: boolean | null;
    specialFee?: number | null;
  } | null;
  userId?: BillDoctorUserRef | string | null;
};

export type BillPrescriptionRef = {
  _id: string;
  publicId?: string;
  prescriptionStatus?: string;
  consultationType?: ConsultationType;
  consultationFeeSnapshot?: ConsultationFeeSnapshot | null;
};

export type BillAppointmentRef = {
  _id: string;
  publicId?: string;
  appointmentDateTime?: string;
  appointmentType?: string;
  appointmentStatus?: string;
};

export type BillUserRef = {
  _id: string;
  fullName?: string;
  email?: string;
};

export type BillBatchOption = {
  _id: string;
  batchNumber: string;
  expiryDate: string | null;
  sellingPrice: number;
  quantityAvailable: number;
  manufacturer?: string;
};

export type BillItem = {
  _id: string;
  receiptId: string;
  medicineId: string;
  medicineName: string;
  stockItemId: string;
  stockItemName: string;
  baseUnit?: string;
  sourceSection?: "medication" | "supplement";
  dose?: string;
  frequency?: string;
  durationDays?: number;
  suggestedQuantity?: number;
  batchId: string | null;
  batchNumber?: string;
  batchExpiryDate?: string | null;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  availableBatches?: BillBatchOption[];
};

export type BillBatchAllocation = {
  batchId: string;
  batchNumber?: string;
  expiryDate?: string | null;
  unitPrice?: number;
  quantity: number;
};

export type BillStockDeduction = {
  stockItemId: string;
  stockItemName?: string;
  quantity: number;
  billed: boolean;
  allocations?: BillBatchAllocation[];
};

export type BillSummary = {
  _id: string;
  publicId?: string;
  receiptNumber: string;
  patientId: BillPatientRef | string | null;
  prescriptionId: BillPrescriptionRef | string | null;
  doctorId: BillDoctorRef | string | null;
  appointmentId: BillAppointmentRef | string | null;
  consultationType: ConsultationType;
  consultationFeeLabel?: string;
  consultationFee: number;
  billingStatus: BillingStatus;
  paymentMode: PaymentMode | null;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  generatedAt: string;
  paidAt: string | null;
  needsReview?: boolean;
  stockDeductions?: BillStockDeduction[];
  createdBy?: BillUserRef | string | null;
  updatedBy?: BillUserRef | string | null;
  createdAt?: string;
  updatedAt?: string;
  /** Detail responses only. */
  receiptId?: string;
  consultationFees?: number;
  items?: BillItem[];
};

export type BillDetail = BillSummary & {
  receiptId: string;
  consultationFees: number;
  items: BillItem[];
  stockDeductions: BillStockDeduction[];
};

export type BillsPagination = {
  totalBills: number;
  currentPage: number;
  totalPages: number;
  limit: number;
};

export type BillsListResponse = {
  bills: BillSummary[];
  pagination: BillsPagination;
};

export type BillingOverview = {
  totalBills: number;
  draftBills: number;
  paidBills: number;
  totalCollected: number;
  totalPending: number;
};

export type BillsQuery = {
  page?: number;
  limit?: number;
  search?: string;
  billingStatus?: BillingStatus;
  paymentMode?: PaymentMode;
  generatedDate?: string;
  generatedFrom?: string;
  generatedTo?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

export type CheckoutBillItemPayload = {
  itemId: string;
  batchId: string;
  quantity: number;
};

export type CheckoutBillPayload = {
  paymentMode: PaymentMode;
  items: CheckoutBillItemPayload[];
};
