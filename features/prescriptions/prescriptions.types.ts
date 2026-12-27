export type PrescriptionStatus = "draft" | "finalized";

export type ConsultationType = "normal" | "special";

export type ConsultationFeeConfig = {
  normalFee?: number | null;
  isSpecialFeeEnabled?: boolean | null;
  specialFee?: number | null;
};

export type ConsultationFeeSnapshot = {
  type: ConsultationType;
  label: string;
  amount: number;
};

export type FollowUpStatus =
  | "pending"
  | "appointment_created"
  | "cancelled"
  | "completed"
  | "expired";

export type ReminderStatus = "pending" | "processing" | "sent" | "failed";

export type ReminderChannel = "whatsapp" | "sms";

export type PrescriptionPatientRef = {
  _id: string;
  publicId?: string;
  patientCode?: string;
  fullName?: string;
  age?: number | null;
  dateOfBirth?: string | null;
  gender?: string;
  phoneNumber?: string | null;
};

export type PrescriptionHistoryItem = {
  publicId: string;
  date: string;
};

export type PrescriptionUserRef = {
  _id: string;
  fullName?: string;
  email?: string;
};

export type PrescriptionDoctorUserRef = {
  _id: string;
  fullName?: string;
  email?: string;
  isActive?: boolean;
};

export type PrescriptionDoctorRef = {
  _id: string;
  publicId?: string;
  registrationNumber?: string;
  qualification?: string;
  specialization?: string;
  phoneNumber?: string | null;
  roomNumber?: string | null;
  userId?: PrescriptionDoctorUserRef | string | null;
};

export type PrescriptionAppointmentRef = {
  _id: string;
  appointmentDateTime?: string;
  appointmentType?: string;
  appointmentStatus?: string;
  disease?: string;
  severityRating?: number | null;
};

export type PrescriptionMedicineRef = {
  _id: string;
  medicineName?: string;
  medicineType?: string;
  route?: string;
  isAvailableInClinic?: boolean;
  stockItemId?: string | null;
  isActive?: boolean;
};

export type PrescriptionMedicineItem = {
  _id: string;
  /** Populated on the detail endpoint; a raw medicine id on the list endpoint. */
  medicineId: PrescriptionMedicineRef | string | null;
  dose: string;
  frequency: string;
  durationDays: number;
  remarks?: string;
};

export type PrescriptionReminder = {
  status: ReminderStatus;
  channel: ReminderChannel;
  sentAt: string | null;
  attempts: number;
  processingAt: string | null;
  nextAttemptAt: string | null;
  lastError: string | null;
};

export type PrescriptionFollowUp = {
  _id: string;
  prescriptionId: string;
  patientId: string;
  doctorId: string;
  followUpDate: string;
  followUpStatus: FollowUpStatus;
  reminder?: PrescriptionReminder;
  createdBy?: string | PrescriptionUserRef | null;
  updatedBy?: string | PrescriptionUserRef | null;
  createdAt?: string;
  updatedAt?: string;
};

export type Prescription = {
  _id: string;
  publicId?: string;
  patientId: PrescriptionPatientRef | string | null;
  doctorId: PrescriptionDoctorRef | string | null;
  appointmentId: PrescriptionAppointmentRef | string | null;
  symptoms: string[];
  notes: string[];
  diagnosis: string[];
  investigations: string[];
  radiology: string[];
  consultations: string[];
  generalAdvice: string[];
  medications: PrescriptionMedicineItem[];
  supplements: PrescriptionMedicineItem[];
  consultationType?: ConsultationType;
  consultationFeeSnapshot?: ConsultationFeeSnapshot | null;
  prescriptionStatus: PrescriptionStatus;
  followUp?: PrescriptionFollowUp | null;
  createdBy?: string | PrescriptionUserRef | null;
  updatedBy?: string | PrescriptionUserRef | null;
  createdAt?: string;
  updatedAt?: string;
};

export type PrescriptionPagination = {
  totalPrescriptions: number;
  currentPage: number;
  totalPages: number;
  limit: number;
};

export type PrescriptionsListResponse = {
  prescriptions: Prescription[];
  pagination: PrescriptionPagination;
};

export type PrescriptionsQuery = {
  page?: number;
  limit?: number;
  search?: string;
  patientId?: string;
  doctorId?: string;
  appointmentId?: string;
  prescriptionStatus?: PrescriptionStatus;
  followUpDate?: string;
  createdDate?: string;
  createdFrom?: string;
  createdTo?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

export type PrescriptionOverview = {
  totalPrescriptions: number;
  draftPrescriptions: number;
  finalizedPrescriptions: number;
};

export type PrescriptionDeleteResult = {
  publicId: string;
  deletedAt: string | null;
  deletedFollowUps: number;
};

export type PrescriptionMedicinePayload = {
  /** Present only for existing embedded items on PATCH updates. */
  _id?: string;
  medicineId: string;
  dose: string;
  frequency: string;
  durationDays: number;
  remarks?: string;
};

export type CreatePrescriptionPayload = {
  patientId: string;
  doctorId: string;
  appointmentId: string;
  symptoms?: string[];
  notes?: string[];
  diagnosis?: string[];
  investigations?: string[];
  radiology?: string[];
  consultations?: string[];
  generalAdvice?: string[];
  medications?: PrescriptionMedicinePayload[];
  supplements?: PrescriptionMedicinePayload[];
  consultationType?: ConsultationType;
  prescriptionStatus?: PrescriptionStatus;
  followUpDate?: string | null;
};

export type UpdatePrescriptionPayload = Partial<CreatePrescriptionPayload>;
