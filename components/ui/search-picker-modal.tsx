"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { LoaderCircle, Search, X } from "lucide-react";

import { getApiErrorMessage } from "@/lib/api/errors";

type SearchPickerModalProps<T extends { _id: string }> = {
  title: string;
  description: string;
  ariaLabel: string;
  searchLabel: string;
  placeholder: string;
  loadingLabel: string;
  emptyHint: string;
  noResultsLabel: string;
  search: (query: string) => Promise<T[]>;
  renderItem: (item: T) => ReactNode;
  onClose: () => void;
  onSelect: (item: T) => void;
};

/**
 * Shared search modal used by entity pickers. Search starts at three
 * characters, auto-runs after a short debounce, supports Enter/manual search,
 * and ignores stale responses.
 */
export function SearchPickerModal<T extends { _id: string }>({
  title,
  description,
  ariaLabel,
  searchLabel,
  placeholder,
  loadingLabel,
  emptyHint,
  noResultsLabel,
  search,
  renderItem,
  onClose,
  onSelect,
}: SearchPickerModalProps<T>) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const requestIdRef = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 50);
    return () => window.clearTimeout(timer);
  }, []);

  const runSearch = useCallback(
    async (searchValue: string) => {
      const trimmed = searchValue.trim();

      if (trimmed.length < 3) {
        requestIdRef.current += 1;
        setResults([]);
        setError(null);
        setHasSearched(false);
        setLoading(false);
        return;
      }

      const requestId = ++requestIdRef.current;
      setLoading(true);
      setError(null);
      setHasSearched(true);

      try {
        const items = await search(trimmed);
        if (requestId !== requestIdRef.current) return;
        setResults(items);
      } catch (reason) {
        if (requestId !== requestIdRef.current) return;
        setResults([]);
        setError(getApiErrorMessage(reason));
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    },
    [search],
  );

  useEffect(() => {
    if (query.trim().length < 3) return;

    const timer = window.setTimeout(() => {
      void runSearch(query);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [query, runSearch]);

  function handleQueryChange(value: string) {
    setQuery(value);
    if (value.trim().length < 3) {
      requestIdRef.current += 1;
      setResults([]);
      setError(null);
      setHasSearched(false);
      setLoading(false);
    }
  }

  const trimmed = query.trim();
  const canSearch = trimmed.length >= 3;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-[#101B35]/20">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-[#F4F7FD] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#101B35]">{title}</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-[#101B35]"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div>
            <label
              htmlFor={inputId}
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              {searchLabel}
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
                />
                <input
                  ref={inputRef}
                  id={inputId}
                  type="text"
                  value={query}
                  onChange={(event) => handleQueryChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void runSearch(query);
                    }
                  }}
                  placeholder={placeholder}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#155EEF] focus:ring-4 focus:ring-[#155EEF]/10"
                />
              </div>
              <button
                type="button"
                disabled={!canSearch}
                onClick={() => void runSearch(query)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#155EEF] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#175CD3] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Search className="size-4" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Type at least 3 characters to search automatically.
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          ) : null}

          <div className="max-h-[22rem] overflow-y-auto rounded-xl border border-slate-200">
            {loading ? (
              <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500">
                <LoaderCircle className="size-4 animate-spin text-[#155EEF]" />
                {loadingLabel}
              </div>
            ) : !canSearch ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500">
                {emptyHint}
              </div>
            ) : results.length === 0 && hasSearched ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500">
                {noResultsLabel} {JSON.stringify(trimmed)}.
              </div>
            ) : results.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500">
                Matching records will appear here.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {results.map((item) => (
                  <li key={item._id}>
                    <button
                      type="button"
                      onClick={() => onSelect(item)}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-[#F4F7FD]"
                    >
                      {renderItem(item)}
                      <span className="mt-1 shrink-0 text-xs font-semibold text-[#155EEF]">
                        Select
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
