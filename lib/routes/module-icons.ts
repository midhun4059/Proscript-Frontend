import {
  Activity,
  Boxes,
  Building2,
  CalendarDays,
  ClipboardList,
  CreditCard,
  FileText,
  FolderOpen,
  HeartPulse,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  Menu,
  Package,
  Pill,
  Settings,
  ShieldCheck,
  Stethoscope,
  UserCog,
  UserRound,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const moduleIcons: Record<string, LucideIcon> = {
  activity: Activity,
  appointment: CalendarDays,
  appointments: CalendarDays,
  billing: CreditCard,
  boxes: Boxes,
  calendar: CalendarDays,
  component: ListChecks,
  components: ListChecks,
  dashboard: LayoutDashboard,
  document: FolderOpen,
  documents: FolderOpen,
  docotor: Stethoscope,
  doctor: Stethoscope,
  doctors: Stethoscope,
  finance: CreditCard,
  heart: HeartPulse,
  medicine: Pill,
  medicines: Pill,
  menu: Menu,
  package: Package,
  packages: Package,
  patient: HeartPulse,
  patients: HeartPulse,
  permission: ShieldCheck,
  permissions: ShieldCheck,
  prescription: FileText,
  prescriptions: FileText,
  role: KeyRound,
  roles: KeyRound,
  setting: Settings,
  settings: Settings,
  stock: Boxes,
  user: UserRound,
  user_cog: UserCog,
  users: Users,
  clinic: Building2,
  clipboard: ClipboardList,
};

export function getModuleIcon(
  iconName: string | null | undefined,
): LucideIcon {
  if (!iconName) {
    return LayoutGrid;
  }

  return moduleIcons[iconName.trim().toLowerCase()] ?? LayoutGrid;
}
