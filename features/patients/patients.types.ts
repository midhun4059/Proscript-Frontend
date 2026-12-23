export type PatientContact = {
  _id?: string;
  relatedPatientId?:
    | string
    | {
        _id: string;
        publicId?: string;
        fullName?: string;
        patientCode?: string;
        phoneNumber?: string | null;
      }
    | null;
  contactName: string;
  relationshipToPatient: string;
  phoneNumber?: string | null;
  isPrimary?: boolean;
  canReceiveReminders?: boolean;
  consentForReminders?: boolean;
};

export type PatientLinkedPerson = {
  relationship?: string;
  patient?: {
    _id: string;
    publicId?: string;
    patientCode?: string;
    fullName?: string;
    dateOfBirth?: string | null;
    age?: number | null;
    gender?: string;
    phoneNumber?: string | null;
    isActive?: boolean;
  } | null;
};

export type Patient = {
  _id: string;
  publicId?: string;
  patientCode: string;
  fullName: string;
  dateOfBirth?: string | null;
  age?: number | null;
  calculatedAge?: number | null;
  gender: "Male" | "Female" | "Other";
  phoneNumber?: string | null;
  address?: string;
  diagnosis?: string[];
  isActive: boolean;
  isDeleted?: boolean;
  contacts?: PatientContact[];
  linkedPatients?: PatientLinkedPerson[];
  createdAt?: string;
  updatedAt?: string;
};

export type PatientPagination = {
  totalPatients: number;
  currentPage: number;
  totalPages: number;
  limit: number;
};

export type PatientSummary = {
  totalPatients: number;
  activePatients: number;
  inactivePatients: number;
};

export type PatientsListResponse = {
  patients: Patient[];
  pagination: PatientPagination;
  summary?: PatientSummary;
};

export type PatientsQuery = {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  gender?: string;
};

export type PatientContactPayload = {
  relatedPatientId?: string;
  contactName: string;
  relationshipToPatient: string;
  phoneNumber: string | null;
  isPrimary: boolean;
  canReceiveReminders: boolean;
  consentForReminders: boolean;
};

export type PatientPayload = {
  fullName: string;
  dateOfBirth: string | null;
  age: number | null;
  gender: "Male" | "Female" | "Other";
  phoneNumber: string | null;
  address: string;
  diagnosis: string[];
  contacts: PatientContactPayload[];
};
