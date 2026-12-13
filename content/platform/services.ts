export type Faq = { q: string; a: string };
export type ServiceContent = {
  situation: string[];
  approach: string;
  deliverables: { title: string; body: string }[];
  measures: string[];
  timeline: string;
  investment: string;
  excluded: string[];
  faqs: Faq[];
  seoTitle: string;
  seoDescription: string;
};
export type Service = {
  slug: string; title: string; short_title: string; outcome: string; summary: string; position: number; content: ServiceContent;
};

export const SERVICES: Service[] = [
  {
    slug: "digital-business-consulting", position: 1,
    title: "Digital Business Consulting", short_title: "Digital business strategy",
    outcome: "Know what to fix first, and why.",
    summary: "A clear view of where your business is losing opportunities, and a written plan that puts your next investments in the right order.",
    content: {
      situation: [
        "You have paid for websites, ads and software over the years, and you can't say which of them earned their cost.",
        "Every agency you meet recommends the thing it happens to sell.",
        "You know the business should grow faster. You don't know which lever to pull.",
      ],
      approach: "I start with your numbers and your customers. We look at where enquiries come from, what happens to them, and where they stop. Only then do we talk about technology.",
      deliverables: [
        { title: "Business and customer review", body: "Conversations with you and your sales team, plus a review of recent won and lost orders." },
        { title: "Digital audit", body: "Website, search visibility, advertising, enquiry handling, CRM and reporting, checked together." },
        { title: "Opportunity map", body: "Each gap listed with its likely effect, effort and cost, so you can see what matters." },
        { title: "Twelve-month roadmap", body: "What to do, in what order, who should do it, and how you will know it worked." },
        { title: "Vendor guidance", body: "A written scope you can hand to any agency or developer, and help judging the quotes." },
      ],
      measures: ["Decisions made and dated", "Spend stopped on work that wasn't helping", "Enquiry, conversion and cost figures you trust"],
      timeline: "Three to four weeks for the review and roadmap. Monthly or weekly sessions after that if you want them.",
      investment: "Single consultations are priced on the pricing page. Full reviews are quoted after a discovery call, because a 20-person firm and a 400-person group need different work.",
      excluded: ["Advertising spend", "Software subscriptions", "Legal, tax or investment advice"],
      faqs: [
        { q: "Do I have to use your team for the implementation?", a: "No. The roadmap is written so any competent team can follow it. Many owners do ask us to implement, because the thinking and the work stay together." },
        { q: "Will you promise a revenue figure?", a: "No. Nobody honest can, because price, product, capacity and follow-up stay in your hands. I will show you the assumptions behind any estimate so you can challenge them." },
      ],
      seoTitle: "Digital Business Consultant in India for Established Businesses",
      seoDescription: "Independent digital business consulting for established Indian companies. A clear audit, an opportunity map and a twelve-month roadmap, led personally by Swapnil Shiwalay.",
    },
  },
  {
    slug: "website-design-development", position: 2,
    title: "Website Design & Development", short_title: "Website transformation",
    outcome: "A website your sales team is proud to send.",
    summary: "Corporate websites planned around how your customers decide, then written, designed and built to bring in enquiries.",
    content: {
      situation: [
        "Your company has grown, and the website still describes the one you ran years ago.",
        "Visitors arrive, look around and leave without getting in touch.",
        "Changing one line of text needs a developer and a week.",
      ],
      approach: "The words come first. We agree on who each page is for, what that person is worried about and what they should do next. Design and development follow from those answers.",
      deliverables: [
        { title: "Page plan and messaging", body: "A sitemap based on your buyers' questions, with copy written for you." },
        { title: "Original design", body: "A visual system made for your brand, shown on desktop and mobile before we build." },
        { title: "Fast, secure build", body: "A modern codebase or WordPress, whichever your team can run more easily." },
        { title: "Enquiry routes", body: "Forms, WhatsApp, calls and downloads that record the source and reach a named person." },
        { title: "Safe move", body: "Old addresses redirected, search rankings protected, analytics connected, and your team trained." },
      ],
      measures: ["Enquiries by page and source", "Share of visitors who take a next step", "Loading speed on a normal phone"],
      timeline: "Six to ten weeks for most corporate sites. The usual delay is content approval, so we plan for it.",
      investment: "Quoted on scope after we agree on the page plan.",
      excluded: ["Domain and hosting charges", "Stock photography and video production", "Paid plugins and third-party licences"],
      faqs: [
        { q: "Can you improve our current website instead of replacing it?", a: "Often, yes. If the structure is sound, rewriting key pages and fixing enquiry routes costs far less than a rebuild. The audit tells us which case you are." },
        { q: "Who owns the website?", a: "You do: the domain, the code, the content and every account, all in your company's name." },
      ],
      seoTitle: "Corporate Website Design & Development Consultant, Mumbai",
      seoDescription: "Corporate websites planned around how your customers decide. Strategy, copy, design, development and migration from a team behind 2,500+ websites.",
    },
  },
  {
    slug: "ecommerce-development", position: 3,
    title: "E-commerce Development", short_title: "E-commerce development",
    outcome: "Sell online without upsetting how you sell today.",
    summary: "Online stores and dealer ordering portals that fit your stock, pricing, delivery and existing sales channels.",
    content: {
      situation: [
        "You sell well offline or on marketplaces, and you want customers of your own.",
        "Your store gets traffic, and carts are abandoned before payment.",
        "Dealers still place repeat orders by phone, and someone retypes every one.",
      ],
      approach: "Before choosing a platform we work out the economics of one order: margin, delivery, returns and the cost of finding the customer. If the sums don't work on paper, a store won't fix them.",
      deliverables: [
        { title: "Order economics", body: "A simple model of what you keep on each order, so prices and offers are set with open eyes." },
        { title: "Store or portal", body: "Shopify, WooCommerce or custom, chosen for your catalogue and team." },
        { title: "Product pages that answer questions", body: "Specifications, sizing, delivery and trust details where buyers look for them." },
        { title: "Payments, delivery and GST", body: "Payment gateway, courier and invoice flows connected and tested." },
        { title: "After-sale messages", body: "Order updates, cart reminders and reorder prompts for customers who agreed to receive them." },
      ],
      measures: ["Margin per order after delivery and returns", "Checkout completion", "Repeat order rate"],
      timeline: "Four to eight weeks for a standard store. Dealer portals depend on the systems they connect to.",
      investment: "Quoted on catalogue size and integrations.",
      excluded: ["Platform and app subscriptions", "Payment gateway and courier charges", "Product photography"],
      faqs: [
        { q: "Can you connect the store to our ERP or Tally?", a: "Usually, when the software allows it. We check the connection before quoting, because this is where e-commerce budgets go wrong." },
        { q: "Should we leave the marketplaces?", a: "Rarely at once. Marketplaces bring reach and your own store brings the relationship. Most businesses need a sensible split." },
      ],
      seoTitle: "E-commerce Development for Established Indian Businesses",
      seoDescription: "Online stores and B2B dealer portals built around your margins, stock and existing channels. Planning, development, payments and after-sale automation.",
    },
  },
  {
    slug: "lead-generation-sales-funnels", position: 4,
    title: "Lead Generation & Sales Funnels", short_title: "Lead generation",
    outcome: "Enquiries you can plan around.",
    summary: "A complete route from a stranger's first search to a qualified conversation with your sales team.",
    content: {
      situation: [
        "Most of your business comes from referrals, and you can't influence how many arrive next month.",
        "Campaigns bring names and numbers that your sales team says are useless.",
        "Advertising costs more every year and brings the same result.",
      ],
      approach: "We define a good enquiry with your sales team first. Then we build one route at a time: one audience, one problem, one offer, one page, one follow-up. When it works, we add the next.",
      deliverables: [
        { title: "Ideal customer definition", body: "Who you want, who you don't, and the questions that separate them." },
        { title: "Offer and landing page", body: "A useful first step for buyers who aren't ready to talk yet, and a page that explains it." },
        { title: "Campaigns", body: "Google, LinkedIn or Meta, depending on where your buyers really look." },
        { title: "Qualification and handover", body: "Questions, scoring and an alert to the right person in your team." },
        { title: "Follow-up", body: "Helpful emails and WhatsApp messages for people who agreed to hear from you." },
      ],
      measures: ["Cost per qualified enquiry", "Enquiry to order rate by source", "Payback time on each channel"],
      timeline: "First route live in four to six weeks. Expect two to three months before the numbers are steady enough to judge.",
      investment: "Part of the Growth and Enterprise plans, or quoted as a project.",
      excluded: ["Advertising budget, paid directly to the platforms", "Purchased contact lists"],
      faqs: [
        { q: "How many leads will we get?", a: "I can't promise a number. After the first month we can forecast from your own results, which is the only forecast worth having." },
        { q: "What do you need from our side?", a: "One person who can approve pages within a few days, access to a salesperson who knows why customers say no, and quick replies to the enquiries that arrive." },
      ],
      seoTitle: "B2B Lead Generation & Sales Funnel Consultant in India",
      seoDescription: "Lead generation for established B2B and service businesses: clear targeting, useful offers, landing pages, campaigns, qualification and follow-up in one system.",
    },
  },
  {
    slug: "ai-marketing-sales-automation", position: 5,
    title: "AI Marketing & Sales Automation", short_title: "AI and automation",
    outcome: "Every enquiry answered, sorted and followed up.",
    summary: "AI and automation for the repeated work around a sale, with a person in charge of the decisions that matter.",
    content: {
      situation: [
        "Enquiries that arrive at night or on Sunday wait until someone notices them.",
        "Good prospects go cold because the second and third follow-up never happened.",
        "Everyone tells you to use AI, and nobody can tell you where.",
      ],
      approach: "We choose one repeated task, measure what it costs you today, and automate that. A person approves what goes out until the results have earned trust. Then we choose the next task.",
      deliverables: [
        { title: "Enquiry response", body: "Instant acknowledgement and answers to common questions on your website and WhatsApp." },
        { title: "Lead qualification", body: "The right questions asked politely, with the answers saved to your CRM." },
        { title: "Follow-up sequences", body: "Scheduled messages that stop the moment a person replies or books." },
        { title: "AI sales agents", body: "Assistants that work from your approved information, admit what they don't know and hand over to a human." },
        { title: "Control", body: "Approval steps, conversation logs, access limits and a written policy for your team." },
      ],
      measures: ["Time to first reply", "Share of enquiries followed up", "Hours returned to your team"],
      timeline: "Two to four weeks for a first supervised workflow.",
      investment: "Included in the Enterprise plan, or quoted per workflow.",
      excluded: ["AI model, WhatsApp and telephony usage charges", "Software subscriptions", "Unsupervised automated decisions on pricing or contracts"],
      faqs: [
        { q: "Will customers know they are talking to AI?", a: "Yes. The assistant says so, and a person is always one step away. Hiding it costs more trust than it saves time." },
        { q: "What about our customer data?", a: "We agree in writing which data each tool may see, limit access to what the task needs, and prefer providers that don't train on your information." },
      ],
      seoTitle: "AI Marketing & Sales Automation Consultant in India",
      seoDescription: "Practical AI for sales and marketing: instant enquiry response, lead qualification, follow-up automation and supervised AI sales agents for established businesses.",
    },
  },
  {
    slug: "business-intelligence-analytics", position: 6,
    title: "Business Intelligence & Analytics", short_title: "CRM and business intelligence",
    outcome: "One set of numbers everyone believes.",
    summary: "A CRM your team will really use, tracking you can trust and a monthly view of what is working.",
    content: {
      situation: [
        "Customer details are spread across phones, inboxes and spreadsheets.",
        "Marketing reports show clicks. You need to see orders.",
        "When a salesperson leaves, their pipeline leaves with them.",
      ],
      approach: "We start from the five or six decisions you make every month and work back to the data each one needs. A CRM with eight fields that everyone fills in beats one with eighty that nobody does.",
      deliverables: [
        { title: "CRM setup or repair", body: "Stages, fields and permissions that match how you sell, with your existing data cleaned and moved in." },
        { title: "Enquiry tracking", body: "Website, calls, WhatsApp and campaigns recorded with their source." },
        { title: "Owner's dashboard", body: "Enquiries, qualified enquiries, orders, revenue and cost by source, on one screen." },
        { title: "Team training", body: "Short sessions on real records, and a simple weekly routine." },
      ],
      measures: ["Share of enquiries recorded with a source", "CRM records kept up to date", "Time taken to prepare the monthly report"],
      timeline: "Three to six weeks, depending on how clean your existing data is.",
      investment: "CRM integration management is part of Growth, dashboards are part of Enterprise. Either can be a project.",
      excluded: ["CRM and reporting software subscriptions", "Manual data entry beyond the agreed migration"],
      faqs: [
        { q: "Which CRM do you recommend?", a: "The simplest one that covers your process. We compare two or three against your needs before you pay for any of them." },
        { q: "My team resisted the last CRM. Why would this be different?", a: "People resist extra typing. We remove fields, automate capture and make sure the salesperson gets something back, such as reminders." },
      ],
      seoTitle: "CRM Implementation & Marketing Analytics Consultant in India",
      seoDescription: "CRM implementation, conversion tracking and owner's dashboards for established businesses. See enquiries, orders and cost by source in one place.",
    },
  },
  {
    slug: "website-care-managed-services", position: 7,
    title: "Website Care & Managed Services", short_title: "Website care and management",
    outcome: "Your website looked after by someone who knows it.",
    summary: "Updates, backups, security monitoring and small changes handled every month, with one person to call.",
    content: {
      situation: [
        "The developer who built your site no longer answers.",
        "You find out the website is down when a customer tells you.",
        "Plugins haven't been updated in months, and nobody wants to touch them.",
      ],
      approach: "We take a full backup, check what is there, and fix the urgent risks in the first two weeks. After that, care becomes a monthly routine with a short report you can read in two minutes.",
      deliverables: [
        { title: "Updates and backups", body: "Software kept current, with backups stored away from the website and test-restored." },
        { title: "Monitoring", body: "Uptime and security checks, with someone who acts on the alert." },
        { title: "Content changes", body: "Text, images and small layout changes within your plan's monthly hours." },
        { title: "Monthly report", body: "What we did, what we noticed and what we recommend." },
      ],
      measures: ["Uptime", "Time to respond to a request", "Age of the last tested backup"],
      timeline: "We can usually take over within a week of receiving access.",
      investment: "Three monthly care plans, listed on the pricing page.",
      excluded: ["Hosting, domain and licence renewals", "New features and redesigns", "Recovery of sites hacked before we took over, which is quoted separately"],
      faqs: [
        { q: "Will you look after a website you didn't build?", a: "Yes, after a short review. If something is unsafe or close to failing, we tell you before you sign up." },
        { q: "How do I give you access safely?", a: "Create a separate user for us, or invite our account. Please don't send passwords by email or WhatsApp." },
      ],
      seoTitle: "Website Maintenance & Managed Care Plans in India",
      seoDescription: "Monthly website care for business websites: updates, tested backups, security monitoring, content changes and a clear monthly report.",
    },
  },
];

/** The eight systems on the home page. Two of them live on the automation page. */
export const SYSTEMS = [
  { title: "Digital Business Strategy", outcome: "Know what to fix first", how: "Audit, opportunity map, twelve-month roadmap", href: "/solutions/digital-business-consulting" },
  { title: "Website Transformation", outcome: "A website your sales team is proud to send", how: "Messaging, design, development, migration", href: "/solutions/website-design-development" },
  { title: "E-commerce Development", outcome: "Sell online without upsetting how you sell today", how: "Stores, dealer portals, payments, GST", href: "/solutions/ecommerce-development" },
  { title: "Lead Generation", outcome: "Enquiries you can plan around", how: "Offers, landing pages, search and paid campaigns", href: "/solutions/lead-generation-sales-funnels" },
  { title: "Marketing Automation", outcome: "Follow-up that doesn't rely on memory", how: "Email and WhatsApp sequences, with consent", href: "/solutions/ai-marketing-sales-automation" },
  { title: "AI Sales Agents", outcome: "Replies at 11 pm, handed to a person by morning", how: "Trained on approved information, supervised", href: "/solutions/ai-marketing-sales-automation#ai-sales-agents" },
  { title: "CRM and Business Intelligence", outcome: "One set of numbers everyone believes", how: "CRM, source tracking, owner's dashboard", href: "/solutions/business-intelligence-analytics" },
  { title: "Website Care and Management", outcome: "Someone who answers when the site needs help", how: "Updates, backups, monitoring, small changes", href: "/solutions/website-care-managed-services" },
] as const;
