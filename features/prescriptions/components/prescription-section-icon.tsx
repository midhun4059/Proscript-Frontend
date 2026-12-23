import {
  ClipboardList,
  FileText,
  FlaskConical,
  Lightbulb,
  MessageSquare,
  Package,
  Pill,
  ScanLine,
} from "lucide-react";

import type { PrescriptionSectionKey } from "../prescriptions.form";

export function PrescriptionSectionIcon({
  sectionKey,
}: {
  sectionKey: PrescriptionSectionKey;
}) {
  const className = "size-4";

  switch (sectionKey) {
    case "notes":
      return <FileText className={className} aria-hidden="true" />;
    case "diagnosis":
      return <ClipboardList className={className} aria-hidden="true" />;
    case "medications":
      return <Pill className={className} aria-hidden="true" />;
    case "investigations":
      return <FlaskConical className={className} aria-hidden="true" />;
    case "radiology":
      return <ScanLine className={className} aria-hidden="true" />;
    case "supplements":
      return <Package className={className} aria-hidden="true" />;
    case "consultations":
      return <MessageSquare className={className} aria-hidden="true" />;
    case "generalAdvice":
      return <Lightbulb className={className} aria-hidden="true" />;
  }
}
