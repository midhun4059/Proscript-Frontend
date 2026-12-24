"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";

import { getPrescriptionHistory } from "./prescriptions.api";
import type { PrescriptionHistoryItem } from "./prescriptions.types";
import { isValidPatientIdentifier } from "./prescriptions.utils";

const FORBIDDEN_HISTORY_MESSAGE =
  "Your role does not include permission to view prescription history.";

type UsePrescriptionHistoryOptions = {
  patientId: string | null | undefined;
  canView: boolean;
};

type UsePrescriptionHistoryResult = {
  history: PrescriptionHistoryItem[];
  loading: boolean;
  error: string | null;
  canRefresh: boolean;
  refresh: () => void;
};

/**
 * Loads the lightweight visit history for a patient (publicId + date only).
 * History is fetched as soon as a valid patient identifier is available and is
 * not refetched when the drawer is opened. Stale/cancelled responses are
 * ignored so a previous patient can never overwrite the current state.
 */
export function usePrescriptionHistory({
  patientId,
  canView,
}: UsePrescriptionHistoryOptions): UsePrescriptionHistoryResult {
  const normalizedPatientId = patientId?.trim() ?? "";
  const validPatientId = isValidPatientIdentifier(normalizedPatientId);

  const [history, setHistory] = useState<PrescriptionHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const loadHistory = useCallback(async (targetPatientId: string) => {
    abortRef.current?.abort();

    const controller = new AbortController();
    const requestId = ++requestIdRef.current;
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const items = await getPrescriptionHistory(
        targetPatientId,
        controller.signal,
      );

      if (requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }

      setHistory(Array.isArray(items) ? items : []);
    } catch (reason) {
      if (requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }

      setError(
        isForbiddenError(reason)
          ? FORBIDDEN_HISTORY_MESSAGE
          : getApiErrorMessage(reason),
      );
    } finally {
      if (requestId === requestIdRef.current && !controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    requestIdRef.current += 1;

    if (!normalizedPatientId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clears history when no patient is available.
      setHistory([]);
      setLoading(false);
      setError("Patient information is unavailable for this prescription.");
      return;
    }

    if (!validPatientId) {
      setHistory([]);
      setLoading(false);
      setError("Patient information is unavailable for this prescription.");
      return;
    }

    if (!canView) {
      setHistory([]);
      setLoading(false);
      setError(FORBIDDEN_HISTORY_MESSAGE);
      return;
    }

    setHistory([]);
    setError(null);
    void loadHistory(normalizedPatientId);

    return () => {
      requestIdRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [canView, loadHistory, normalizedPatientId, validPatientId]);

  const refresh = useCallback(() => {
    if (!normalizedPatientId || !validPatientId) {
      setHistory([]);
      setLoading(false);
      setError("Patient information is unavailable for this prescription.");
      return;
    }

    if (!canView) {
      setHistory([]);
      setLoading(false);
      setError(FORBIDDEN_HISTORY_MESSAGE);
      return;
    }

    void loadHistory(normalizedPatientId);
  }, [canView, loadHistory, normalizedPatientId, validPatientId]);

  const canRefresh = Boolean(validPatientId && canView);

  return { history, loading, error, canRefresh, refresh };
}
