export const SOLUTIONS_NAV = [
  { title: "Plan", items: [
    { href: "/solutions/digital-business-consulting", label: "Digital business consulting", hint: "Know what to fix first" },
    { href: "/challenges", label: "Business challenges", hint: "Start from the problem" },
  ] },
  { title: "Build", items: [
    { href: "/solutions/website-design-development", label: "Website design and development", hint: "Planned around your buyers" },
    { href: "/solutions/ecommerce-development", label: "E-commerce", hint: "Stores and dealer portals" },
    { href: "/solutions/website-care-managed-services", label: "Website care", hint: "Updates, backups, changes" },
  ] },
  { title: "Grow", items: [
    { href: "/solutions/lead-generation-sales-funnels", label: "Lead generation and funnels", hint: "Enquiries you can plan around" },
    { href: "/solutions/ai-marketing-sales-automation", label: "AI and sales automation", hint: "Every enquiry answered" },
    { href: "/solutions/business-intelligence-analytics", label: "CRM and analytics", hint: "Numbers everyone believes" },
  ] },
] as const;
export const INDUSTRY_NAV = [
  { href: "/industries/manufacturing", label: "Manufacturing" }, { href: "/industries/healthcare-wellness", label: "Healthcare and wellness" }, { href: "/industries/professional-services", label: "Professional services" },
] as const;
export const TOOLS_NAV = [
  { href: "/assessment", label: "Business health assessment", hint: "4 minutes, score out of 100" },
  { href: "/website-audit", label: "Free website audit", hint: "Speed, mobile, SEO, basics" },
  { href: "/revenue-calculator", label: "Opportunity calculator", hint: "What better conversion could mean" },
  { href: "/ai-readiness", label: "AI readiness assessment", hint: "2 minutes, are you ready?" },
] as const;
