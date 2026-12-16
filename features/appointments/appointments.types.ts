export type AppointmentStatus =
  | "Scheduled"
  | "Arrived"
  | "In Consultation"
  | "Completed"
  | "Cancelled"
  | "No Show"
  | "Rescheduled";

export type AppointmentType = "New Appointment" | "Follow-Up";

export type AppointmentSeverity = "mild" | "moderate" | "severe" | "";

export type AppointmentPatient = {
  _id: string;
  patientCode?: string;
  fullName?: string;
  age?: number | null;
  gender?: string;
  phoneNumber?: string | null;
};

export type AppointmentDoctorUser = {
  _id: string;
  fullName?: string;
  email?: string;
  isActive?: boolean;
};

export type AppointmentDoctor = {
  _id: string;
  publicId?: string;
  registrationNumber?: string;
  qualification?: string;
  specialization?: string;
  userId?: AppointmentDoctorUser | string | null;
};

export type AppointmentUserRef = {
  _id: string;
  fullName?: string;
  email?: string;
};

export type Appointment = {
  _id: string;
  patientId: AppointmentPatient | null;
  doctorId: AppointmentDoctor | null;
  appointmentDateTime: string;
  appointmentType: AppointmentType;
  appointmentStatus: AppointmentStatus;
  disease?: string;
  severityRating?: number | null;
  reservesSlot?: boolean;
  existingPatient?: boolean;
  createdBy?: AppointmentUserRef | null;
  updatedBy?: AppointmentUserRef | null;
  createdAt?: string;
  updatedAt?: string;
};

export type AppointmentsPagination = {
  totalAppointments: number;
  currentPage: number;
  totalPages: number;
  limit: number;
};

export type AppointmentsListResponse = {
  appointments: Appointment[];
  pagination: AppointmentsPagination;
};

export type AppointmentSeverityFilter = Exclude<AppointmentSeverity, "">;

export type AppointmentsQuery = {
  page?: number;
  limit?: number;
  search?: string;
  severity?: AppointmentSeverityFilter;
  appointmentStatus?: AppointmentStatus;
  appointmentType?: AppointmentType;
  doctorId?: string;
  patientId?: string;
  appointmentDate?: string;
};

export type AppointmentQueue = {
  date: string;
  inConsultation: Appointment | null;
  nextPatient: Appointment | null;
  /** Arrived patients waiting behind the next patient (max 3 returned for display). */
  waitingPatients: Appointment[];
  /** Total patients currently in the waiting lounge (arrived, excluding up next). */
  waitingCount: number;
};

export type CreateAppointmentPayload = {
  patientId: string;
  doctorId: string;
  appointmentDate: string;
  appointmentTime: string;
  appointmentType: AppointmentType;
  disease: string;
  severityRating: number | null;
};

export type UpdateAppointmentPayload = Partial<CreateAppointmentPayload>;
