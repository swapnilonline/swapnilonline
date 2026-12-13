export type Package = {
  slug: string; kind: "retainer" | "care" | "consultation"; category: "consulting" | "automation" | "care" | "other";
  name: string; tagline: string; price: number; setup_fee: number; includes: string[]; limits: string[]; excludes: string[];
  support: string; highlight: string; position: number;
};

const THIRD_PARTY = ["GST at the applicable rate", "Advertising budgets", "Third-party software and licences", "API, AI model, WhatsApp and SMS usage charges", "Extensive custom development"];

export const PACKAGES: Package[] = [
  {
    slug: "essential", kind: "retainer", category: "consulting", name: "Essential", position: 1,
    tagline: "For businesses that need a sound website and steady advice.",
    price: 25_000, setup_fee: 50_000, highlight: "",
    includes: ["Website management", "Basic technical SEO", "Analytics setup and review", "Security monitoring", "Backup monitoring", "Monthly performance report", "One strategic consultation a month", "Up to 4 hours of minor website changes a month"],
    limits: ["One website", "Unused hours don't carry forward", "Work beyond 4 hours is quoted before it starts"],
    excludes: THIRD_PARTY, support: "Monday to Friday, 10 am to 6 pm IST. First reply within one working day.",
  },
  {
    slug: "growth", kind: "retainer", category: "consulting", name: "Growth", position: 2,
    tagline: "For businesses ready to build a dependable flow of enquiries.",
    price: 50_000, setup_fee: 100_000, highlight: "Recommended for Established Businesses",
    includes: ["Everything in Essential", "Lead-generation strategy", "Landing page optimisation", "CRM integration management", "WhatsApp automation management", "Competitor monitoring", "Conversion tracking", "Up to two active campaigns", "Consultation every fortnight", "Monthly sales funnel analysis"],
    limits: ["One website and one CRM", "Two campaigns active at a time", "One new landing page or major revision a month"],
    excludes: THIRD_PARTY, support: "Monday to Friday, 10 am to 6 pm IST. First reply within 8 working hours.",
  },
  {
    slug: "enterprise", kind: "retainer", category: "automation", name: "Enterprise", position: 3,
    tagline: "For businesses connecting marketing, sales and AI in one system.",
    price: 100_000, setup_fee: 200_000, highlight: "",
    includes: ["Everything in Growth", "AI lead qualification", "AI follow-up workflows", "Business intelligence dashboard", "Advanced CRM automation", "Marketing and sales integration", "Customer journey optimisation", "Weekly strategy meetings", "Priority support", "Quarterly digital transformation roadmap"],
    limits: ["One business unit", "Up to three automated workflows built or revised a month", "AI output that reaches customers needs an approver on your side"],
    excludes: THIRD_PARTY, support: "Monday to Saturday, 10 am to 7 pm IST. First reply within 4 working hours, with a direct line for urgent problems.",
  },
  {
    slug: "care-basic", kind: "care", category: "care", name: "Basic care", position: 4, tagline: "Keeps a small website safe and current.", price: 2_500, setup_fee: 0, highlight: "",
    includes: ["Monthly software updates", "Weekly backups", "Uptime monitoring", "30 minutes of small changes a month"],
    limits: ["One website, up to 15 pages", "No online store"], excludes: ["GST at the applicable rate", "Hosting, domain and licences", "New features or redesign"], support: "Email support. First reply within two working days.",
  },
  {
    slug: "care-business", kind: "care", category: "care", name: "Business care", position: 5, tagline: "For company websites that bring in enquiries.", price: 5_000, setup_fee: 0, highlight: "",
    includes: ["Fortnightly software updates", "Daily backups", "Uptime and security monitoring", "Monthly enquiry form tests", "2 hours of small changes a month", "Short monthly report"],
    limits: ["One website, up to 50 pages"], excludes: ["GST at the applicable rate", "Hosting, domain and licences", "New features or redesign"], support: "Email and WhatsApp. First reply within one working day.",
  },
  {
    slug: "care-premium", kind: "care", category: "care", name: "Premium care", position: 6, tagline: "For stores and websites you can't afford to lose for a day.", price: 10_000, setup_fee: 0, highlight: "",
    includes: ["Weekly software updates, tested on a copy first", "Daily backups with a quarterly restore test", "Uptime, security and speed monitoring", "5 hours of small changes a month", "Monthly report and a 20-minute review call"],
    limits: ["One website or store"], excludes: ["GST at the applicable rate", "Hosting, domain and licences", "New features or redesign"], support: "Email, WhatsApp and phone. First reply within 4 working hours.",
  },
  {
    slug: "strategy-consultation", kind: "consultation", category: "other", name: "Digital Strategy Consultation", position: 7, tagline: "Sixty minutes on your business with Swapnil.", price: 5_000, setup_fee: 0, highlight: "",
    includes: ["Your answers and website reviewed before we speak", "60-minute video call", "A one-page summary of priorities afterwards"],
    limits: ["One business per session"], excludes: ["GST where applicable"], support: "Reschedule free of charge up to 24 hours before.",
  },
];

export const ADDITIONAL = [
  { title: "Digital business consulting", body: "A one-time review and roadmap.", href: "/solutions/digital-business-consulting" },
  { title: "Corporate website transformation", body: "Strategy, copy, design and build.", href: "/solutions/website-design-development" },
  { title: "E-commerce development", body: "Stores and dealer portals.", href: "/solutions/ecommerce-development" },
  { title: "AI agent implementation", body: "One supervised workflow at a time.", href: "/solutions/ai-marketing-sales-automation" },
  { title: "Marketing audits", body: "Where the money goes, and what it returns.", href: "/solutions/digital-business-consulting" },
  { title: "Corporate training", body: "Digital marketing and sales systems for your team.", href: "/book?type=corporate" },
  { title: "AI readiness workshops", body: "Half a day to choose your first useful AI project.", href: "/ai-readiness" },
] as const;
