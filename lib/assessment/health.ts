import { BUDGET, CHALLENGES, INDUSTRIES, TIMELINE, TURNOVER } from "@/lib/options";
import type { Definition } from "./types";

/**
 * Digital Business Health Assessment.
 * Scoring is transparent: every scored answer carries its own points, the points in a category add up to its
 * maximum, and the eight maximums add up to 100. Change the points here and bump `version`.
 */
export const health: Definition = {
  kind: "health",
  version: "health-1",
  name: "Digital Business Health Assessment",
  minutes: "about 4 minutes",
  categories: [
    { id: "presence", label: "Digital presence", max: 15 },
    { id: "conversion", label: "Website conversion", max: 15 },
    { id: "acquisition", label: "Customer acquisition", max: 15 },
    { id: "sales", label: "Sales process", max: 15 },
    { id: "leads", label: "Lead management", max: 10 },
    { id: "automation", label: "Automation readiness", max: 10 },
    { id: "analytics", label: "Analytics", max: 10 },
    { id: "retention", label: "Customer retention", max: 10 },
  ],
  bands: [
    { min: 80, label: "Advanced Digital Operations", summary: "Most of the system is in place. The gains now come from tuning what already works and removing the last manual steps." },
    { min: 60, label: "Established Digital Foundation", summary: "The basics hold. A few specific gaps are limiting what you get back from work you are already doing." },
    { min: 40, label: "Significant Improvement Opportunities", summary: "You have working parts that are not connected yet. Joining them up usually matters more than adding new ones." },
    { min: 0, label: "Foundation Needs Attention", summary: "Growth is depending on effort and memory more than on a system. Start with the first two priorities below and leave the rest." },
  ],
  sections: [
    {
      id: "business", title: "Your business", intro: "So the advice fits your situation.",
      questions: [
        { id: "business_name", prompt: "What is your business called?", type: "text", placeholder: "Business name" },
        { id: "industry", prompt: "Which industry are you in?", type: "single", options: INDUSTRIES },
        {
          id: "business_type", prompt: "How does the business mainly make money?", type: "single",
          options: [
            { value: "b2b_products", label: "Products sold to businesses" },
            { value: "b2b_services", label: "Services sold to businesses" },
            { value: "b2c_products", label: "Products sold to consumers" },
            { value: "b2c_services", label: "Services sold to consumers" },
            { value: "mixed", label: "A mix of these" },
          ],
        },
        { id: "turnover", prompt: "What is your annual turnover?", type: "single", options: TURNOVER },
      ],
    },
    {
      id: "numbers", title: "Your numbers", intro: "Rough figures are fine. They are not scored.",
      questions: [
        {
          id: "monthly_enquiries", prompt: "How many new enquiries do you get in a month?", type: "single",
          options: [
            { value: "lt_10", label: "Fewer than 10" }, { value: "10_50", label: "10 to 50" },
            { value: "50_200", label: "50 to 200" }, { value: "gt_200", label: "More than 200" }, { value: "unknown", label: "I don't know" },
          ],
        },
        {
          id: "monthly_customers", prompt: "How many become customers?", type: "single",
          options: [
            { value: "0_2", label: "0 to 2" }, { value: "3_10", label: "3 to 10" },
            { value: "11_50", label: "11 to 50" }, { value: "gt_50", label: "More than 50" }, { value: "unknown", label: "I don't know" },
          ],
        },
        {
          id: "transaction_value", prompt: "What is a typical order or contract worth?", type: "single",
          options: [
            { value: "lt_10k", label: "Under ₹10,000" }, { value: "10k_1l", label: "₹10,000 to ₹1 lakh" },
            { value: "1_10l", label: "₹1 to ₹10 lakh" }, { value: "gt_10l", label: "Above ₹10 lakh" },
          ],
        },
        { id: "budget", prompt: "What do you spend on marketing each month?", type: "single", options: BUDGET },
      ],
    },
    {
      id: "presence", title: "Your website", intro: "What a new customer finds when they look you up.",
      questions: [
        { id: "website_url", prompt: "What is your website address?", help: "Skip this if you don't have one.", type: "url", optional: true, placeholder: "yourcompany.com" },
        {
          id: "website_management", prompt: "How is your website looked after?", type: "single", category: "presence",
          options: [
            { value: "none", label: "We don't have a website", points: 0 },
            { value: "outdated", label: "It exists, but nobody has touched it in over a year", points: 3 },
            { value: "occasional", label: "Someone updates it when we remember", points: 6 },
            { value: "active", label: "Someone owns it and updates it every month", points: 9 },
          ],
        },
        {
          id: "seo", prompt: "What are you doing to be found on Google?", type: "single", category: "presence",
          options: [
            { value: "none", label: "Nothing deliberate", points: 0 },
            { value: "basics", label: "Basic setup was done once", points: 2 },
            { value: "some", label: "We publish or optimise now and then", points: 4 },
            { value: "ongoing", label: "Ongoing work, with rankings tracked", points: 6 },
          ],
        },
        {
          id: "website_conversion", prompt: "What can a visitor do when they are interested?", type: "single", category: "conversion",
          options: [
            { value: "none", label: "Nothing, there is no website", points: 0 },
            { value: "contact_page", label: "Find our phone number on a contact page", points: 3 },
            { value: "form", label: "Fill in an enquiry form or tap WhatsApp on any page", points: 6 },
            { value: "offers", label: "Choose a next step made for their need, such as a quote, demo or guide", points: 10 },
          ],
        },
        {
          id: "website_share", prompt: "How many of your enquiries start on the website?", type: "single", category: "conversion",
          options: [
            { value: "none", label: "Almost none", points: 0 },
            { value: "unknown", label: "I don't know", points: 1 },
            { value: "some", label: "Some of them", points: 3 },
            { value: "many", label: "A third or more", points: 5 },
          ],
        },
      ],
    },
    {
      id: "acquisition", title: "Finding customers", intro: "Where new business comes from today.",
      questions: [
        {
          id: "channels", prompt: "Where do most new customers come from?", type: "single", category: "acquisition",
          options: [
            { value: "referral", label: "Almost all from referrals and existing contacts", points: 2 },
            { value: "one_channel", label: "Referrals plus one other channel", points: 5 },
            { value: "few_channels", label: "Two or three channels that work regularly", points: 8 },
            { value: "measured", label: "Several channels, and we know what each one costs us", points: 10 },
          ],
        },
        {
          id: "paid_ads", prompt: "Do you run paid advertising?", type: "single", category: "acquisition",
          options: [
            { value: "stopped", label: "We tried it and stopped", points: 1 },
            { value: "untracked", label: "Yes, but we can't link it to sales", points: 2 },
            { value: "not_needed", label: "No, we haven't needed it", points: 3 },
            { value: "tracked", label: "Yes, and we track it through to sales", points: 5 },
          ],
        },
        {
          id: "reporting", prompt: "How do you know which marketing is working?", type: "single", category: "analytics",
          options: [
            { value: "gut", label: "Mostly a feeling", points: 0 },
            { value: "agency", label: "Our agency sends a report", points: 3 },
            { value: "traffic", label: "We look at website traffic and enquiries", points: 6 },
            { value: "revenue", label: "We see enquiries, sales and cost by source every month", points: 10 },
          ],
        },
      ],
    },
    {
      id: "sales", title: "Handling enquiries", intro: "What happens after someone gets in touch.",
      questions: [
        {
          id: "response_time", prompt: "How quickly does a new enquiry get a reply?", type: "single", category: "leads",
          options: [
            { value: "unknown", label: "It depends who sees it", points: 0 },
            { value: "day_plus", label: "The next day or later", points: 1 },
            { value: "same_day", label: "The same day", points: 3 },
            { value: "hour", label: "Within an hour", points: 4 },
          ],
        },
        {
          id: "crm", prompt: "Where do you keep enquiries and customer details?", type: "single", category: "leads",
          options: [
            { value: "scattered", label: "In WhatsApp, email and people's phones", points: 0 },
            { value: "sheet", label: "In a spreadsheet", points: 2 },
            { value: "crm_partial", label: "In a CRM that not everyone uses", points: 4 },
            { value: "crm_full", label: "In a CRM the whole team uses", points: 6 },
          ],
        },
        {
          id: "sales_process", prompt: "What happens between the first call and the order?", type: "single", category: "sales",
          options: [
            { value: "owner", label: "I handle it myself, case by case", points: 2 },
            { value: "informal", label: "The team knows what to do, but it isn't written down", points: 4 },
            { value: "stages", label: "We have clear stages", points: 6 },
            { value: "measured", label: "Clear stages, and we measure each one", points: 8 },
          ],
        },
        {
          id: "follow_up", prompt: "What happens when a prospect goes quiet?", type: "single", category: "sales",
          options: [
            { value: "nothing", label: "Usually nothing", points: 0 },
            { value: "once", label: "One follow-up, if someone remembers", points: 2 },
            { value: "manual", label: "Several follow-ups, done by hand", points: 5 },
            { value: "system", label: "Scheduled follow-ups that don't rely on memory", points: 7 },
          ],
        },
      ],
    },
    {
      id: "systems", title: "Systems and retention", intro: "What runs without someone having to remember.",
      questions: [
        {
          id: "whatsapp", prompt: "How does the business use WhatsApp?", type: "single", category: "automation",
          options: [
            { value: "personal", label: "Personal numbers of the team", points: 0 },
            { value: "not_used", label: "We don't use it for business", points: 1 },
            { value: "business_app", label: "The WhatsApp Business app, on one phone", points: 3 },
            { value: "integrated", label: "Connected to our CRM or shared by the team", points: 5 },
          ],
        },
        {
          id: "ai_usage", prompt: "How are you using AI or automation?", type: "single", category: "automation",
          options: [
            { value: "none", label: "We aren't yet", points: 0 },
            { value: "individual", label: "A few people use ChatGPT or similar", points: 2 },
            { value: "some_flows", label: "One or two processes are automated", points: 4 },
            { value: "embedded", label: "It is part of how sales and marketing run", points: 5 },
          ],
        },
        {
          id: "retention", prompt: "What happens after a customer's first order?", type: "single", category: "retention",
          options: [
            { value: "nothing", label: "We wait for them to come back", points: 0 },
            { value: "adhoc", label: "We call our biggest customers now and then", points: 3 },
            { value: "regular", label: "We contact all customers regularly", points: 7 },
            { value: "system", label: "Renewals, reorders and referrals follow a planned process", points: 10 },
          ],
        },
      ],
    },
    {
      id: "direction", title: "Where you want to go", intro: "Last three.",
      questions: [
        { id: "challenge", prompt: "What is your biggest challenge right now?", type: "single", options: CHALLENGES },
        {
          id: "desired_outcome", prompt: "What would make the next twelve months a success?", type: "single",
          options: [
            { value: "more_customers", label: "More of the right customers" },
            { value: "better_conversion", label: "More sales from the enquiries we already get" },
            { value: "less_dependence", label: "A business that depends less on me" },
            { value: "clear_numbers", label: "Clear numbers to make decisions with" },
            { value: "new_market", label: "Entering a new market or launching something new" },
          ],
        },
        { id: "timeline", prompt: "When do you want to start?", type: "single", options: TIMELINE },
      ],
    },
  ],
  advice: [
    { question: "website_management", title: "Give your website an owner", why: "A site nobody maintains slowly stops matching what you sell, and buyers notice before you do.", action: "Name one person responsible, fix what is out of date, and set a monthly review.", first: "List every page that is wrong or missing, and correct the three your customers see most.", effort: "medium", service: "website-design-development" },
    { question: "seo", title: "Be findable for what you actually sell", why: "People searching for your product or service by name are the closest to buying. If you don't appear, someone else does.", action: "Build one strong page for each product or service line, written around the words buyers use.", first: "Ask your sales team for the ten phrases customers use, and check who appears on Google for each.", effort: "high", service: "lead-generation-sales-funnels" },
    { question: "website_conversion", title: "Give interested visitors a clear next step", why: "A phone number on a contact page only works for people who are ready to talk today. Most are not.", action: "Add an enquiry route to every important page, and one useful step for people who are still comparing.", first: "Put one enquiry button on your five most visited pages and test that it reaches a person.", effort: "low", service: "lead-generation-sales-funnels" },
    { question: "website_share", title: "Find out what your website contributes", why: "Without knowing where enquiries start, you can't tell whether the website needs money, words or nothing at all.", action: "Record the source of every enquiry, online and offline, in one place.", first: "Add “How did you find us?” to your form and to the first call.", effort: "low", service: "business-intelligence-analytics" },
    { question: "channels", title: "Reduce your dependence on referrals", why: "Referrals are excellent customers, but you can't decide how many arrive next month.", action: "Add one channel you control, prove it on a small budget, then decide on the next.", first: "List your last twenty customers and where each came from. The pattern picks the channel.", effort: "high", service: "lead-generation-sales-funnels" },
    { question: "paid_ads", title: "Connect advertising to sales", why: "Clicks and impressions do not tell you whether a campaign paid for itself.", action: "Track each campaign from click to enquiry to order before changing the budget.", first: "Set up conversion tracking on your enquiry form, calls and WhatsApp button.", effort: "medium", service: "business-intelligence-analytics" },
    { question: "reporting", title: "Build one monthly report you trust", why: "When each person has different numbers, decisions go to whoever speaks with most confidence.", action: "Agree on five numbers: enquiries, qualified enquiries, sales, revenue and cost, all by source.", first: "Put last month's five numbers on one page, even if some are estimates.", effort: "medium", service: "business-intelligence-analytics" },
    { question: "response_time", title: "Reply to every enquiry quickly, every time", why: "Buyers often contact several suppliers at once, and the first useful reply sets the terms.", action: "Send an instant acknowledgement and alert one named person, with a backup.", first: "Send test enquiries through every channel this week and time the reply.", effort: "low", service: "ai-marketing-sales-automation" },
    { question: "crm", title: "Put every enquiry in one place", why: "Enquiries in personal phones leave when the person does.", action: "Move to one shared CRM with only the fields your team will really fill in.", first: "Collect this month's open enquiries from every phone and inbox into one list.", effort: "medium", service: "business-intelligence-analytics" },
    { question: "sales_process", title: "Write down how you sell", why: "If the process lives in your head, sales stop growing when your calendar is full.", action: "Define your stages, what must be true to move forward, and who owns each one.", first: "Write the steps of your last three won orders. The common ones are your stages.", effort: "medium", service: "digital-business-consulting" },
    { question: "follow_up", title: "Make follow-up automatic", why: "A quiet prospect is often a busy one. Stopping after one message leaves the decision to chance.", action: "Set a sequence of useful follow-ups that stops the moment someone replies.", first: "Contact every prospect from the last 60 days who went quiet, with one helpful question.", effort: "low", service: "ai-marketing-sales-automation" },
    { question: "whatsapp", title: "Move customer chats to a business account", why: "Conversations on personal numbers can't be shared, searched or handed over.", action: "Use one business number the team can share, and connect it to your CRM when volume justifies it.", first: "Set up a WhatsApp Business profile with your catalogue, hours and quick replies.", effort: "low", service: "ai-marketing-sales-automation" },
    { question: "ai_usage", title: "Automate one repetitive task first", why: "AI pays back fastest on narrow, repeated work that has a clear right answer.", action: "Pick one task, such as sorting enquiries or drafting follow-ups, and keep a person approving the output.", first: "Ask each team member for the task they repeat most often. Choose the most boring one.", effort: "medium", service: "ai-marketing-sales-automation" },
    { question: "retention", title: "Plan what happens after the first order", why: "You already paid to win these customers. Silence after delivery gives competitors a fresh start.", action: "Set a simple rhythm: a check-in, a review request, a reorder or renewal reminder.", first: "List customers who haven't ordered in six months and contact ten of them personally.", effort: "low", service: "lead-generation-sales-funnels" },
  ],
};
