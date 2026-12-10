import axios from "axios";

export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
};

export type ApiValidationError = {
  field: string;
  message: string;
};

export type ApiErrorBody = {
  success?: false;
  message?: string;
  errors?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isValidationError(value: unknown): value is ApiValidationError {
  return (
    isRecord(value) &&
    typeof value.field === "string" &&
    typeof value.message === "string"
  );
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data;

    if (isRecord(body) && typeof body.message === "string") {
      return body.message;
    }

    if (error.code === "ERR_NETWORK") {
      return "Unable to reach the ProScript server. Check that the backend is running and try again.";
    }

    return error.message || "The request could not be completed.";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

export function getApiValidationErrors(error: unknown): ApiValidationError[] {
  if (!axios.isAxiosError(error)) {
    return [];
  }

  const body = error.response?.data;

  if (!isRecord(body) || !Array.isArray(body.errors)) {
    return [];
  }

  return body.errors.filter(isValidationError);
}

export function isUnauthorizedError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export function isForbiddenError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 403;
}
