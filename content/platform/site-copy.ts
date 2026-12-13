/** Default for the editable `site` setting. Every value can be changed in Admin → Settings. */
export const SITE_DEFAULTS = {
  hero_intro: "Digital Business Strategist & AI Growth Consultant",
  hero_title: "Your Business Has Grown. Has Your Digital Strategy?",
  hero_body: "I help established businesses attract the right customers, identify missed opportunities and build intelligent marketing and sales systems that support sustainable growth.",
  hero_primary: "Get My Free Business Audit",
  hero_secondary: "Book a Strategy Consultation",
  hero_image: "/swapnil-portrait.jpg",
  trust: ["20+ Years of Experience", "2,500+ Websites Delivered", "Founder-led Consulting", "Strategy to Execution"],
  promise: "Helping businesses make better digital decisions and build systems that support measurable growth.",
  intro_video_url: "",
  contact_email: "contact@swapnilonline.com",
  contact_phone: "+91 98193 59393",
  whatsapp: "919819359393",
  address: "Mumbai, Maharashtra, India",
  linkedin: "",
  youtube: "",
  instagram: "",
  trustpilot: "https://www.trustpilot.com/review/swapnilonline.com",
  company_legal: "Shiwalay Digital Pvt. Ltd.",
  gstin: "",
  billing_address: "Mumbai, Maharashtra, India",
};
export type SiteCopy = typeof SITE_DEFAULTS;

export const CHALLENGES = [
  {
    id: "visitors", title: "Website visitors don't become enquiries",
    situation: "The traffic report looks healthy, but the enquiry inbox doesn't. People read a page or two and go.",
    impact: "You keep paying to bring people to a page that gives them no reason to act.",
    step: "Open your most visited page on your phone. Within ten seconds, can you tell who it's for and what to do next?",
    solution: { label: "Website transformation", href: "/solutions/website-design-development" },
    cta: { label: "Audit my website", href: "/website-audit" },
  },
  {
    id: "followups", title: "Your sales team misses follow-ups",
    situation: "A prospect asks for a quote on Tuesday. Someone means to call back on Friday. By the next week, nobody remembers.",
    impact: "Orders are lost quietly, so they never show up in any report.",
    step: "Pick ten enquiries from last month and write down what happened to each one.",
    solution: { label: "AI and automation", href: "/solutions/ai-marketing-sales-automation" },
    cta: { label: "Calculate the opportunity", href: "/revenue-calculator" },
  },
  {
    id: "costs", title: "Marketing expenses keep increasing",
    situation: "The budget goes up each year. The agency's report is full of green arrows, and your order book looks the same.",
    impact: "Good channels and poor ones get the same money, because nobody can tell them apart.",
    step: "Ask your agency one question: which campaign brought our last five customers?",
    solution: { label: "Business intelligence", href: "/solutions/business-intelligence-analytics" },
    cta: { label: "Check my business health", href: "/assessment" },
  },
  {
    id: "scattered", title: "Customer information is scattered",
    situation: "Half the history is in one person's WhatsApp, the rest is in email, and the spreadsheet was last updated in March.",
    impact: "When someone is on leave or resigns, the relationship goes with them.",
    step: "Ask for a list of every open enquiry today. Time how long it takes to arrive.",
    solution: { label: "CRM and business intelligence", href: "/solutions/business-intelligence-analytics" },
    cta: { label: "Check my business health", href: "/assessment" },
  },
  {
    id: "competitors", title: "Competitors appear more visible online",
    situation: "Your product is better and your company is older. Yet when a buyer searches, the newer firm is the one they find.",
    impact: "You are left out of comparisons you would have won.",
    step: "Search for your main product the way a customer would, in a private window, and note who appears.",
    solution: { label: "Lead generation", href: "/solutions/lead-generation-sales-funnels" },
    cta: { label: "Audit my website", href: "/website-audit" },
  },
  {
    id: "ai", title: "You know AI is important but don't know where to start",
    situation: "Every conference, every newspaper and every nephew says AI will change your business. Nobody says what to do on Monday.",
    impact: "Either nothing happens, or money goes into a tool nobody opens after the first month.",
    step: "Write down the task your team repeats most often. That is your first candidate.",
    solution: { label: "AI and automation", href: "/solutions/ai-marketing-sales-automation" },
    cta: { label: "Check my AI readiness", href: "/ai-readiness" },
  },
] as const;

export const METHOD = [
  { name: "Discover", body: "Understand the business, its customers and what you want from the next year.", output: "You get: a shared brief, in your words" },
  { name: "Diagnose", body: "Find the bottlenecks, the waste and the opportunities being missed.", output: "You get: findings ranked by effect and effort" },
  { name: "Design", body: "Plan the customer journey, the technical setup and how growth will be measured.", output: "You get: a roadmap with owners and dates" },
  { name: "Deploy", body: "Build the website, automation, CRM and AI workflows, one useful piece at a time.", output: "You get: working systems and a trained team" },
  { name: "Improve", body: "Measure, learn and adjust every month.", output: "You get: a short report and a clear next step" },
] as const;

export const INDUSTRIES = [
  {
    slug: "manufacturing", title: "Manufacturing Solutions", name: "Manufacturing and industrial supply",
    line: "Be found by buyers who already know what they need.",
    intro: "Industrial buyers search by specification, shortlist quietly and contact three suppliers. If your website shows a company photo and a phone number, you may never know you were considered.",
    situations: ["Most orders come through old contacts, exhibitions and dealers", "Export enquiries arrive by email and wait for the one person who handles them", "Your catalogue is a PDF that search engines barely read", "The next generation wants to modernise, and the business can't stop while it happens"],
    work: [
      { title: "Product pages buyers can search", body: "Each product line gets a page with specifications, applications, certifications and a request-for-quote form." },
      { title: "Quote enquiries that reach the right desk", body: "Enquiries are sorted by product, quantity and location, and sent to the person who can answer." },
      { title: "Follow-up for long buying cycles", body: "An industrial order can take months. Planned contact keeps you on the shortlist without nagging." },
      { title: "Dealer and repeat ordering", body: "Regular customers reorder online, and your team stops retyping purchase orders." },
    ],
    article: "manufacturing-b2b-leads",
    seoTitle: "Digital Marketing & Lead Generation for Manufacturers in India", seoDescription: "Digital strategy for Indian manufacturers, industrial suppliers and exporters: searchable product pages, quote enquiries, CRM and follow-up for long buying cycles.",
  },
  {
    slug: "healthcare-wellness", title: "Healthcare & Wellness Solutions", name: "Healthcare and wellness",
    line: "Help patients choose with confidence, and book without friction.",
    intro: "People looking for care are often worried. They want to know who will see them, what happens next and whether they can trust you. Your digital presence should answer calmly and accurately.",
    situations: ["Appointment calls are missed at busy hours", "Patients read reviews before they read your website", "Enquiries stop at “what is the cost?”", "No-shows leave gaps in the day"],
    work: [
      { title: "Clear, responsible information", body: "Pages on conditions, treatments and practitioners that a qualified person on your side approves." },
      { title: "Simple booking", body: "Online and WhatsApp appointments, with reminders for people who agreed to them." },
      { title: "Careful handling of health information", body: "We collect the minimum, restrict who can see it and keep medical details out of marketing tools." },
      { title: "Continuing care", body: "Follow-up and recall messages that support the treatment plan." },
    ],
    article: null,
    seoTitle: "Digital Strategy for Healthcare & Wellness Businesses in India", seoDescription: "Websites, appointment booking, reminders and responsible marketing for clinics, hospitals and wellness businesses, with careful handling of health information.",
  },
  {
    slug: "professional-services", title: "Professional Services", name: "Professional services",
    line: "Turn your reputation into a steady flow of the right clients.",
    intro: "Consultants, architects, accountants, engineers and advisers win work on trust. Referrals bring that trust ready-made. The task is to earn it online from people who haven't met you.",
    situations: ["The partners bring in all the work, and the partners are busy", "Your website lists services in the same words as every competitor", "Proposals go out and silence follows", "You can't say no to poor-fit clients, because you don't know what's coming next"],
    work: [
      { title: "A clear position", body: "Who you serve best and what you're known for, stated plainly enough to be repeated." },
      { title: "Useful thinking, published", body: "Articles and guides on the questions clients ask before they hire." },
      { title: "Qualification before the first meeting", body: "A few good questions, so partners meet people who can go ahead." },
      { title: "Proposal follow-up", body: "A polite, planned sequence after every proposal." },
    ],
    article: "digital-transformation-roadmap-smes",
    seoTitle: "Digital Marketing for Professional Services Firms in India", seoDescription: "Positioning, thought leadership, client qualification and proposal follow-up for consultants, architects, accountants, engineers and advisory firms.",
  },
] as const;

/** Sample enquiry shown in the automation walkthrough. Always labelled as sample data. */
export const DEMO_STEPS = [
  { time: "9:42 pm", stage: "Enquiry", title: "An enquiry arrives on WhatsApp", detail: "“Hello, we need 500 SS flanges, DN50. Can you supply to Nashik by month end?”", system: "Captured with its source: Google search, product page", human: false },
  { time: "9:42 pm", stage: "Reply", title: "The assistant replies and introduces itself", detail: "“Thank you. I'm the automated assistant for Sample Engineering. Our sales team opens at 10 am. May I note the grade and pressure rating?”", system: "Says it is automated. Makes no price or delivery promise", human: false },
  { time: "9:45 pm", stage: "Qualify", title: "The important details are collected", detail: "Grade 316, PN16, GST invoice needed, buyer is the purchase manager.", system: "Scored 78 out of 100: qualified", human: false },
  { time: "9:46 pm", stage: "CRM", title: "A lead is created and assigned", detail: "Sample lead: R. Kulkarni, Nashik. Product: flanges. Quantity: 500.", system: "Follow-up set for 10:15 am", human: false },
  { time: "10:05 am", stage: "Person", title: "A salesperson takes over", detail: "Your colleague calls with the whole conversation in front of them, and sends the quotation.", system: "A human sets the price and the delivery date", human: true },
  { time: "Day 3", stage: "Follow up", title: "A polite follow-up goes out", detail: "“Did the quotation cover what you needed? Happy to adjust the quantity.”", system: "Stops as soon as the buyer replies", human: false },
  { time: "Every evening", stage: "Report", title: "You get a short summary", detail: "Enquiries received, answered, waiting and won, with anything that needs your decision at the top.", system: "Sample data throughout. Your workflow would use your own rules", human: false },
] as const;

export const FAQS = [
  { q: "What kind of businesses do you work with?", a: "Established businesses, usually with ₹10 to ₹100 crore in turnover, a proven product or service, and no connected system for digital marketing and sales. Manufacturing, industrial supply, exports, healthcare, professional services and e-commerce are common." },
  { q: "Will I work with Swapnil or with a team?", a: "Swapnil leads the strategy and stays your point of contact. Specialists at Shiwalay Digital do the design, development and campaign work." },
  { q: "Do you guarantee leads or revenue?", a: "No. Results depend on your product, pricing, capacity and follow-up as well as our work. We agree on what to measure, report it honestly and change course when something isn't working." },
  { q: "What is extra on top of the monthly fee?", a: "GST, advertising budgets, third-party software, API and messaging charges, and extensive custom development. We tell you the expected cost before you commit to any of them." },
  { q: "How long is the commitment?", a: "We agree on the term and the notice period in writing before you start. Set-up work takes a few weeks, so plan to judge results after the first quarter." },
  { q: "Can you work with our existing agency or IT team?", a: "Yes. We often set the plan and the measurements while your current partners do the work." },
  { q: "Where are you based?", a: "Mumbai. We work with companies across India and abroad by video call, and visit when a project needs it." },
] as const;
