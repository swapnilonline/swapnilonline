import type { Permission } from "@/server/auth/types";
export type NavItem = { href: string; label: string; icon: string; need: Permission; count?: string };
export const ADMIN_NAV: { title: string; items: NavItem[] }[] = [
  { title: "", items: [{ href: "/admin", label: "Overview", icon: "gauge", need: "analytics.read" }] },
  { title: "Sales", items: [
    { href: "/admin/leads", label: "Leads", icon: "users", need: "crm.read" }, { href: "/admin/pipeline", label: "Pipeline", icon: "kanban", need: "crm.read" },
    { href: "/admin/appointments", label: "Appointments", icon: "calendar", need: "crm.read" }, { href: "/admin/assessments", label: "Assessments", icon: "clipboard", need: "crm.read" },
    { href: "/admin/audits", label: "Website audits", icon: "search", need: "crm.read" }, { href: "/admin/proposals", label: "Proposals", icon: "file", need: "crm.read" },
  ] },
  { title: "Delivery", items: [
    { href: "/admin/customers", label: "Customers", icon: "building", need: "customers.read" }, { href: "/admin/projects", label: "Projects", icon: "folder", need: "customers.read" },
    { href: "/admin/tickets", label: "Support tickets", icon: "ticket", need: "customers.read" },
    { href: "/admin/subscriptions", label: "Subscriptions", icon: "repeat", need: "billing.read" }, { href: "/admin/payments", label: "Payments", icon: "rupee", need: "billing.read" },
  ] },
  { title: "Messaging", items: [
    { href: "/admin/automation", label: "Automation", icon: "zap", need: "automation.read" }, { href: "/admin/email-templates", label: "Email templates", icon: "mail", need: "automation.read" },
    { href: "/admin/whatsapp-templates", label: "WhatsApp templates", icon: "message", need: "automation.read" },
  ] },
  { title: "Website", items: [
    { href: "/admin/content/articles", label: "Blog", icon: "pen", need: "content.write" }, { href: "/admin/content/case-studies", label: "Case studies", icon: "award", need: "content.write" },
    { href: "/admin/content/portfolio", label: "Portfolio", icon: "grid", need: "content.write" }, { href: "/admin/content/testimonials", label: "Testimonials", icon: "quote", need: "content.write" },
    { href: "/admin/content", label: "More content", icon: "layers", need: "content.write" }, { href: "/admin/media", label: "Media library", icon: "image", need: "content.write" },
  ] },
  { title: "Business", items: [{ href: "/admin/analytics", label: "Analytics", icon: "chart", need: "analytics.read" }, { href: "/admin/settings", label: "Settings", icon: "settings", need: "settings.write" }] },
];
