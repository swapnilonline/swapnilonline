/** Answer options shared by the assessment, booking, CRM and lead scoring, so one vocabulary runs end to end. */
export type Option = { value: string; label: string };

export const INDUSTRIES: Option[] = [
  { value: "manufacturing", label: "Manufacturing" },
  { value: "industrial_supply", label: "Industrial supply or distribution" },
  { value: "export", label: "Exports" },
  { value: "professional_services", label: "Professional services" },
  { value: "healthcare", label: "Healthcare or wellness" },
  { value: "ecommerce", label: "E-commerce or consumer brand" },
  { value: "real_estate", label: "Real estate or construction" },
  { value: "education", label: "Education or training" },
  { value: "other", label: "Something else" },
];

export const TURNOVER: Option[] = [
  { value: "lt_1cr", label: "Under ₹1 crore" },
  { value: "1_10cr", label: "₹1 to ₹10 crore" },
  { value: "10_50cr", label: "₹10 to ₹50 crore" },
  { value: "50_100cr", label: "₹50 to ₹100 crore" },
  { value: "gt_100cr", label: "Above ₹100 crore" },
  { value: "undisclosed", label: "Prefer not to say" },
];

/** Monthly, excluding salaries. */
export const BUDGET: Option[] = [
  { value: "none", label: "No fixed budget" },
  { value: "lt_25k", label: "Under ₹25,000" },
  { value: "25_50k", label: "₹25,000 to ₹50,000" },
  { value: "50k_1l", label: "₹50,000 to ₹1 lakh" },
  { value: "1_5l", label: "₹1 to ₹5 lakh" },
  { value: "gt_5l", label: "Above ₹5 lakh" },
];

export const TIMELINE: Option[] = [
  { value: "now", label: "Within 30 days" },
  { value: "quarter", label: "In the next 3 months" },
  { value: "half", label: "In 3 to 6 months" },
  { value: "exploring", label: "Just exploring" },
];

export const CHALLENGES: Option[] = [
  { value: "few_enquiries", label: "Not enough enquiries" },
  { value: "lead_quality", label: "Enquiries are the wrong kind" },
  { value: "missed_followups", label: "Follow-ups get missed" },
  { value: "unclear_roi", label: "Marketing spend with unclear results" },
  { value: "outdated_website", label: "Outdated website or weak online presence" },
  { value: "scattered_data", label: "Customer information is scattered" },
  { value: "manual_work", label: "Too much depends on people remembering" },
  { value: "ai_direction", label: "Not sure where AI fits" },
];

export const COMPANY_SIZE: Option[] = [
  { value: "1_10", label: "1 to 10 people" },
  { value: "11_50", label: "11 to 50 people" },
  { value: "51_200", label: "51 to 200 people" },
  { value: "gt_200", label: "More than 200 people" },
];

export const SERVICE_INTEREST: Option[] = [
  { value: "digital-business-consulting", label: "Digital business strategy" },
  { value: "website-design-development", label: "Website transformation" },
  { value: "ecommerce-development", label: "E-commerce" },
  { value: "lead-generation-sales-funnels", label: "Lead generation and funnels" },
  { value: "ai-marketing-sales-automation", label: "AI and automation" },
  { value: "business-intelligence-analytics", label: "CRM, reporting and analytics" },
  { value: "website-care-managed-services", label: "Website care" },
];

export const STAGES: Option[] = [
  { value: "new", label: "New lead" },
  { value: "assessment_completed", label: "Assessment completed" },
  { value: "contact_attempted", label: "Contact attempted" },
  { value: "qualified", label: "Qualified" },
  { value: "consultation_booked", label: "Consultation booked" },
  { value: "consultation_completed", label: "Consultation completed" },
  { value: "proposal_sent", label: "Proposal sent" },
  { value: "negotiation", label: "Negotiation" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
  { value: "long_term_nurture", label: "Long-term nurture" },
];

export const QUALIFICATION: Option[] = [
  { value: "high_priority", label: "High priority" },
  { value: "qualified", label: "Qualified" },
  { value: "nurture", label: "Nurture" },
  { value: "educational", label: "Educational content" },
];

export const label = (opts: Option[], v: string | null | undefined): string => opts.find((o) => o.value === v)?.label ?? v ?? "";
export const values = (opts: Option[]) => opts.map((o) => o.value) as [string, ...string[]];
