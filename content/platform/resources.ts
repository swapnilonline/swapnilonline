export type ChecklistSection = { title: string; items: string[] };
export type Resource = { slug: string; title: string; description: string; kind: string; content: ChecklistSection[]; is_gated: boolean; position: number };

export const RESOURCES: Resource[] = [
  {
    slug: "digital-business-review-checklist", position: 1, kind: "checklist", is_gated: true,
    title: "The Digital Business Review Checklist", description: "Thirty questions to ask in your next team meeting about enquiries, follow-up, website, advertising and reporting.",
    content: [
      { title: "Enquiries", items: ["Can we list every way a customer can contact us?", "Who is responsible for each one, and who covers when they are away?", "How long did the last ten enquiries wait for a reply?", "Where is each enquiry written down?", "Do we record where it came from?", "What happens to an enquiry that arrives on Sunday?"] },
      { title: "Follow-up", items: ["How many times do we contact someone who goes quiet?", "Who decides when to stop?", "Do we write down why we lost an order?", "Which open quotations are older than 30 days?", "Does a follow-up offer something useful, or only ask for a decision?", "What would happen to the pipeline if our best salesperson left tomorrow?"] },
      { title: "Website", items: ["Can a stranger tell what we do within ten seconds, on a phone?", "Does each main product or service have its own page?", "Is there a clear next step on every important page?", "When did we last test the enquiry form?", "Is any information out of date?", "Do we own the domain, hosting and analytics accounts in our company's name?"] },
      { title: "Advertising", items: ["What did we spend last month, in total, including fees?", "How many qualified enquiries did it bring?", "Which campaign brought our last five customers?", "What would happen if we paused each channel for a month?", "Who can see inside our advertising accounts?", "When did we last change the offer, as opposed to the picture?"] },
      { title: "Reporting", items: ["Which five numbers do we review every month?", "Do sales and marketing use the same definition of a good enquiry?", "How long does it take to prepare the report?", "What decision did last month's report change?", "Do we know our cost to win a customer?", "Do we know what a customer is worth over two years?"] },
    ],
  },
  {
    slug: "agency-evaluation-questions", position: 2, kind: "guide", is_gated: true,
    title: "Twelve Questions to Ask a Digital Agency", description: "Use these before you sign, and again after ninety days. Each comes with what a good answer sounds like.",
    content: [
      { title: "Before you sign", items: ["Who exactly will work on our account? A good answer gives names and roles.", "What would make you tell us not to spend money? A good answer has an example.", "Which accounts will be in our name? The right answer is all of them.", "How will you decide whether this is working? A good answer mentions orders or qualified enquiries, not only traffic.", "What do you need from us every month? A good answer is specific.", "What happens to our data and website if we leave? A good answer is in writing."] },
      { title: "After ninety days", items: ["What did you stop doing, and why?", "Which number improved, and how do you know the work caused it?", "What did you learn about our customers that we didn't know?", "What would you do with half the budget?", "What is blocked on our side?", "What is the one thing you would change next quarter?"] },
    ],
  },
  {
    slug: "ai-use-policy-template", position: 3, kind: "template", is_gated: true,
    title: "One-page AI Use Policy for Your Team", description: "A plain starting point you can adapt with your lawyer, so staff know which AI tools are allowed and which data stays out.",
    content: [
      { title: "What our team may do", items: ["Use the approved tools on our list for drafting, summarising and research.", "Ask for a new tool to be reviewed. The owner of this policy replies within a week.", "Use AI to prepare a first draft of customer messages, which a person then checks."] },
      { title: "What must never go into an AI tool", items: ["Customer names, phone numbers, email addresses or health information.", "Prices, margins, supplier terms or unpublished financial figures.", "Passwords, keys, contracts or anything covered by a confidentiality agreement."] },
      { title: "What always needs a person", items: ["Prices, discounts, delivery dates and contract terms.", "Replies to complaints.", "Decisions about hiring, pay or performance."] },
      { title: "When something goes wrong", items: ["Tell the owner of this policy the same day. Reporting early is never punished.", "Note the tool, what was entered and what came out.", "The owner decides whether a customer must be told."] },
    ],
  },
];

export const MILESTONES = [
  { kind: "career", year_label: "2002", title: "Started in Pune", body: "Swapnil's professional journey began on the early commercial web.", position: 1, status: "published" },
  { kind: "career", year_label: "Two decades", title: "2,500+ websites delivered", body: "From single-page sites to corporate platforms, stores and lead-generation systems, across many industries.", position: 2, status: "published" },
  { kind: "career", year_label: "Founder", title: "Shiwalay Digital Pvt. Ltd., Mumbai", body: "A consulting and implementation company working on strategy, websites, marketing, automation and AI.", position: 3, status: "published" },
  { kind: "career", year_label: "Today", title: "Strategy, systems and practical AI", body: "Founder-led consulting for established businesses that want marketing, sales and technology to work as one.", position: 4, status: "published" },
  { kind: "teaching", year_label: "Teaching", title: "Social media advertising, Mithibai College, Mumbai", body: "Teaching students how advertising decisions are made and measured.", position: 1, status: "published" },
  { kind: "speaking", year_label: "[Year]", title: "[PLACEHOLDER] Speaking engagement", body: "[PLACEHOLDER] Add the event, city and topic. Publish only after checking the details.", position: 1, status: "draft" },
  { kind: "career", year_label: "[Year]", title: "[PLACEHOLDER] Career milestone", body: "[PLACEHOLDER] Add dates and facts you can support, such as the year the company was registered.", position: 9, status: "draft" },
] as const;

export const EDITORIAL_CATEGORIES = [
  { slug: "lead-generation", name: "Lead generation" },
  { slug: "manufacturing-marketing", name: "Manufacturing marketing" },
  { slug: "digital-transformation", name: "Digital transformation" },
  { slug: "ai-automation", name: "AI and automation" },
  { slug: "business-strategy", name: "Business strategy" },
  { slug: "website-conversion", name: "Website conversion" },
  { slug: "marketing-analytics", name: "Marketing measurement" },
  { slug: "professional-consulting", name: "Professional consulting" },
];
