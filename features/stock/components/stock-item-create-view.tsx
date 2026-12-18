"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { ArrowLeft } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorMessage } from "@/lib/api/errors";

import { createStockItem } from "../stock.api";
import { useStockPermissions } from "../stock.permissions";
import { toCreateStockItemPayload } from "../stock.utils";
import type { StockItemFormValues } from "../stock.validation";
import { StockItemForm } from "./stock-item-form";

export function StockItemCreateView() {
  const router = useRouter();
  const { canCreateItem } = useStockPermissions();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(values: StockItemFormValues) {
    setSubmitting(true);
    setSubmitError(null);

    try {
      const created = await createStockItem(toCreateStockItemPayload(values));
      router.push(`/stock/${created._id}` as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (!canCreateItem) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Inventory"
          title="Add stock item"
          description="Create a stock item before adding its monthly batches."
        />
        <AccessDeniedCard
          title="Adding stock items is not enabled for your role"
          description="Only Super Admin users with stock item create permission can add new stock items."
          backHref="/stock"
          backLabel="Back to stock"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={"/stock" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft className="size-4" />
        Back to stock items
      </Link>

      <PageHeader
        eyebrow="Inventory"
        title="Add stock item"
        description="Define the item once. After saving, add its batches with manufacturer, expiry, and pack details."
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <StockItemForm
          mode="create"
          submitting={submitting}
          error={submitError}
          submitLabel="Save stock item"
          onSubmit={handleSubmit}
          onCancel={() => router.push("/stock" as Route)}
        />
      </section>
    </div>
  );
}
