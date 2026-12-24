"use client";

import Link from "next/link";
import type { Route } from "next";
import { Eye } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import type { StockBaseUnit, StockBatch } from "../stock.types";
import {
  STOCK_BASE_UNIT_LABELS,
  STOCK_SECTION_THEMES,
  formatStockCurrency,
  formatStockDate,
  formatStockNumber,
  getBatchExpiryMeta,
  getExpiryBadgeClasses,
} from "../stock.utils";

const BATCH_THEME = STOCK_SECTION_THEMES.batches;

export function StockBatchesTable({
  batches,
  baseUnit,
}: {
  batches: StockBatch[];
  baseUnit: StockBaseUnit;
}) {
  const baseUnitLabel = STOCK_BASE_UNIT_LABELS[baseUnit];

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[920px] text-left">
        <thead>
          <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            <th className="px-5 py-3">Batch</th>
            <th className="px-5 py-3">Manufacturer</th>
            <th className="px-5 py-3">Expiry</th>
            <th className="px-5 py-3">Purchased</th>
            <th className="px-5 py-3">Available</th>
            <th className="px-5 py-3">Purchase price</th>
            <th className="px-5 py-3">Selling price</th>
            <th className="px-5 py-3 text-right">View</th>
          </tr>
        </thead>
        <tbody>
          {batches.map((batch) => {
            const expiry = getBatchExpiryMeta(batch.expiryDate);

            return (
              <tr
                key={batch._id}
                className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
              >
                <td className="px-5 py-4">
                  <Link
                    href={`/stock/batches/${batch._id}` as Route}
                    className={cn(
                      "text-sm font-semibold text-slate-900 transition-colors",
                      BATCH_THEME.linkHover,
                    )}
                  >
                    {batch.batchNumber}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {batch.receivedPackCount} × {batch.packUnit.toLowerCase()} (
                    {batch.unitsPerPack} {baseUnitLabel}/pack)
                  </p>
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">
                  {batch.manufacturer}
                </td>
                <td className="px-5 py-4">
                  <p className="text-sm font-medium text-slate-800">
                    {formatStockDate(batch.expiryDate)}
                  </p>
                  <span
                    className={cn(
                      "mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1",
                      getExpiryBadgeClasses(expiry.tone),
                    )}
                  >
                    {expiry.label}
                  </span>
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">
                  {formatStockNumber(batch.quantityPurchased)}{" "}
                  <span className="text-xs text-slate-400">
                    {baseUnitLabel}
                  </span>
                </td>
                <td className="px-5 py-4 text-sm font-semibold text-slate-900">
                  {formatStockNumber(batch.quantityAvailable)}{" "}
                  <span className="text-xs font-normal text-slate-400">
                    {baseUnitLabel}
                  </span>
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">
                  {formatStockCurrency(batch.purchasePrice)}
                </td>
                <td className="px-5 py-4 text-sm font-medium text-slate-800">
                  {formatStockCurrency(batch.sellingPrice)}
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center justify-end">
                    <Link
                      href={`/stock/batches/${batch._id}` as Route}
                      className={cn(
                        "rounded-lg p-2 text-slate-500 transition",
                        BATCH_THEME.iconActionHover,
                      )}
                      aria-label={`View batch ${batch.batchNumber}`}
                      title="View batch"
                    >
                      <Eye className="size-4" />
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
