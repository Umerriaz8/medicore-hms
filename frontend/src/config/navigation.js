import { LayoutDashboard, Users, Stethoscope, CalendarCheck, FileText, Receipt, CreditCard, Building2, BedDouble, FlaskConical, Pill, ShieldCheck, Settings } from "lucide-react";
export const IMPLEMENTED_ROUTES = new Set(["/", "/patients", "/doctors", "/appointments", "/encounters", "/invoices", "/payments", "/departments", "/admissions", "/labs", "/pharmacy", "/roles", "/settings"]);
export function isRouteImplemented(path) { return IMPLEMENTED_ROUTES.has(path); }
export const NAV_MODULES = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard, roles: [] },
  { label: "Patients", path: "/patients", icon: Users, roles: [] },
  { label: "Doctors", path: "/doctors", icon: Stethoscope, roles: [] },
  { label: "Appointments", path: "/appointments", icon: CalendarCheck, roles: [] },
  { label: "Encounters", path: "/encounters", icon: FileText, roles: [] },
  { label: "Invoices", path: "/invoices", icon: Receipt, roles: [] },
  { label: "Payments", path: "/payments", icon: CreditCard, roles: [] },
  { label: "Departments", path: "/departments", icon: Building2, roles: ["ADMIN"] },
  { label: "Admissions & Beds", path: "/admissions", icon: BedDouble, roles: ["ADMIN", "DOCTOR", "NURSE", "RECEPTIONIST"] },
  { label: "Lab & Diagnostics", path: "/labs", icon: FlaskConical, roles: ["ADMIN", "DOCTOR", "LAB_TECH"] },
  { label: "Pharmacy", path: "/pharmacy", icon: Pill, roles: ["ADMIN", "PHARMACIST"] },
  { label: "Roles & Access", path: "/roles", icon: ShieldCheck, roles: ["ADMIN"] },
  { label: "Settings", path: "/settings", icon: Settings, roles: ["ADMIN"] },
];
