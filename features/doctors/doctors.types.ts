export type DoctorUser = {
  _id: string;
  fullName: string;
  email?: string;
  isActive?: boolean;
  roleId?: { _id: string; roleName?: string } | string | null;
};

import type { WeekDay } from "./doctors.constants";

export type { WeekDay };

export type ConsultationFee = {
  normalFee: number;
  isSpecialFeeEnabled: boolean;
  specialFee: number | null;
};

export type WeeklyAvailability = {
  day: WeekDay;
  isAvailable: boolean;
  startTime: string;
  endTime: string;
};

export type Doctor = {
  _id: string;
  publicId?: string;
  userId: DoctorUser | string;
  registrationNumber: string;
  qualification: string;
  specialization: string;
  phoneNumber?: string | null;
  roomNumber?: string | null;
  signatureUrl?: string | null;
  consultationFee?: ConsultationFee | null;
  weeklyAvailability?: WeeklyAvailability[] | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type DoctorPagination = {
  totalDoctors: number;
  currentPage: number;
  totalPages: number;
  limit: number;
};

export type DoctorSummary = {
  totalDoctors: number;
  activeDoctors: number;
  inactiveDoctors: number;
};

export type DoctorsListResponse = {
  doctors: Doctor[];
  pagination: DoctorPagination;
  summary?: DoctorSummary;
};

export type DoctorsQuery = {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  specialization?: string;
};

export type DoctorPayload = {
  userId: string;
  registrationNumber: string;
  qualification: string;
  specialization: string;
  phoneNumber: string | null;
  signatureUrl: string | null;
  consultationFee: ConsultationFee;
  weeklyAvailability: WeeklyAvailability[];
};

export type DoctorUpdatePayload = {
  registrationNumber?: string;
  qualification?: string;
  specialization?: string;
  phoneNumber?: string | null;
  signatureUrl?: string | null;
  consultationFee?: ConsultationFee;
  weeklyAvailability?: WeeklyAvailability[];
};

export type UserOption = {
  _id: string;
  fullName: string;
  email?: string;
  isActive?: boolean;
  roleId?: { _id: string; roleName?: string } | string | null;
};
