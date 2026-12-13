import type { Definition } from "./types";

/** AI Readiness Assessment. Same engine and same rule as the health assessment: visible points, five areas, 100 total. */
export const aiReadiness: Definition = {
  kind: "ai_readiness",
  version: "ai-1",
  name: "AI Readiness Assessment",
  minutes: "about 2 minutes",
  categories: [
    { id: "use_case", label: "Clear use case", max: 25 },
    { id: "data", label: "Usable data", max: 25 },
    { id: "process", label: "Repeatable process", max: 20 },
    { id: "people", label: "People and ownership", max: 15 },
    { id: "control", label: "Control and privacy", max: 15 },
  ],
  bands: [
    { min: 75, label: "Ready to implement", summary: "You have a defined task, the data behind it and someone to own it. Start one supervised project." },
    { min: 50, label: "Ready for a pilot", summary: "A small, contained pilot makes sense. Close the gaps below while it runs." },
    { min: 25, label: "Prepare first", summary: "AI would currently speed up a process that isn't settled. Fix the process and data first, and AI becomes cheap and simple." },
    { min: 0, label: "Start with the basics", summary: "Your quickest gains are not in AI yet. Put enquiries and customer data in one place first." },
  ],
  sections: [
    {
      id: "task", title: "The task", intro: "What you would hand over, and how it is done today.",
      questions: [
        {
          id: "ai_use_case", prompt: "Do you know which task you want AI to help with?", type: "single", category: "use_case",
          options: [
            { value: "none", label: "Not yet", points: 0 },
            { value: "area", label: "I know the department, not the task", points: 5 },
            { value: "task", label: "Yes, one specific task", points: 10 },
            { value: "measured", label: "Yes, and I know what it costs us today", points: 15 },
          ],
        },
        {
          id: "ai_volume", prompt: "How often is that task repeated?", type: "single", category: "use_case",
          options: [
            { value: "unsure", label: "I'm not sure", points: 0 },
            { value: "weekly", label: "A few times a week", points: 4 },
            { value: "daily", label: "Every day", points: 7 },
            { value: "hourly", label: "Many times a day", points: 10 },
          ],
        },
        {
          id: "ai_process", prompt: "Could a new employee do it from written instructions?", type: "single", category: "process",
          options: [
            { value: "no", label: "No, it lives in people's heads", points: 0 },
            { value: "partly", label: "Partly", points: 8 },
            { value: "mostly", label: "Mostly, with some judgement calls", points: 14 },
            { value: "yes", label: "Yes, it is documented", points: 20 },
          ],
        },
      ],
    },
    {
      id: "data", title: "The data", intro: "AI can only work with what it can read.",
      questions: [
        {
          id: "ai_data_location", prompt: "Where is the information it would need?", type: "single", category: "data",
          options: [
            { value: "scattered", label: "On paper, in phones and in inboxes", points: 0 },
            { value: "files", label: "In files and spreadsheets", points: 6 },
            { value: "systems", label: "In a CRM, ERP or similar system", points: 12 },
            { value: "connected", label: "In systems that already share data", points: 15 },
          ],
        },
        {
          id: "ai_data_quality", prompt: "How far do you trust that information?", type: "single", category: "data",
          options: [
            { value: "low", label: "It is often wrong or missing", points: 0 },
            { value: "medium", label: "Good enough for most things", points: 6 },
            { value: "high", label: "Accurate and up to date", points: 10 },
          ],
        },
      ],
    },
    {
      id: "people", title: "People and control", intro: "Who runs it, and who catches mistakes.",
      questions: [
        {
          id: "ai_owner", prompt: "Who would own this day to day?", type: "single", category: "people",
          options: [
            { value: "nobody", label: "Nobody yet", points: 0 },
            { value: "me", label: "Me, on top of everything else", points: 5 },
            { value: "person", label: "A named person with time for it", points: 10 },
          ],
        },
        {
          id: "ai_team", prompt: "How does your team feel about AI?", type: "single", category: "people",
          options: [
            { value: "worried", label: "Worried about it", points: 0 },
            { value: "curious", label: "Curious but inexperienced", points: 3 },
            { value: "using", label: "Already using it", points: 5 },
          ],
        },
        {
          id: "ai_review", prompt: "What happens if it gets something wrong?", type: "single", category: "control",
          options: [
            { value: "unknown", label: "I haven't thought about it", points: 0 },
            { value: "customer", label: "A customer would see it", points: 3 },
            { value: "review", label: "Someone checks before it goes out", points: 8 },
          ],
        },
        {
          id: "ai_privacy", prompt: "Do you have rules about what staff can put into AI tools?", type: "single", category: "control",
          options: [
            { value: "none", label: "No", points: 0 },
            { value: "informal", label: "An informal understanding", points: 3 },
            { value: "written", label: "Yes, written down", points: 7 },
          ],
        },
      ],
    },
  ],
  advice: [
    { question: "ai_use_case", title: "Choose one task and price it", why: "“We should use AI” can't be measured. “Sorting enquiries takes ten hours a week” can.", action: "Pick one task and work out its monthly cost in hours or missed orders.", first: "Ask your team to note repeated work for one week.", effort: "low", service: "ai-marketing-sales-automation" },
    { question: "ai_volume", title: "Start where the volume is", why: "Automation earns its cost through repetition.", action: "Choose the task done most often, not the most impressive one.", first: "Count how many times the task happened last week.", effort: "low", service: "ai-marketing-sales-automation" },
    { question: "ai_process", title: "Write the process down first", why: "An undocumented process gives AI nothing to follow and you nothing to check against.", action: "Document the steps, the exceptions and what a good result looks like.", first: "Record your best person doing the task once and turn it into a checklist.", effort: "medium", service: "digital-business-consulting" },
    { question: "ai_data_location", title: "Bring the information into one system", why: "AI can't read a diary or a personal phone.", action: "Move the data this task needs into one shared system.", first: "List the five pieces of information the task depends on and where each lives.", effort: "high", service: "business-intelligence-analytics" },
    { question: "ai_data_quality", title: "Clean the data the task depends on", why: "Wrong inputs produce confident wrong answers.", action: "Fix only the fields this task uses, then make them required from now on.", first: "Check twenty records and note what is wrong.", effort: "medium", service: "business-intelligence-analytics" },
    { question: "ai_owner", title: "Name an owner", why: "Tools without an owner are abandoned within months.", action: "Give one person the time and authority to run it.", first: "Choose the person and block two hours a week.", effort: "low", service: "digital-business-consulting" },
    { question: "ai_team", title: "Train the team before the launch", why: "People work around tools they don't trust.", action: "Run a short hands-on session on real work, including where AI fails.", first: "Let one willing person trial it and show the others.", effort: "low", service: "digital-business-consulting" },
    { question: "ai_review", title: "Keep a person in the loop", why: "Early mistakes should reach your team, not your customers.", action: "Require approval for anything customer-facing until the results earn trust.", first: "Decide which outputs always need a human yes.", effort: "low", service: "ai-marketing-sales-automation" },
    { question: "ai_privacy", title: "Write a one-page AI policy", why: "Staff are probably already pasting company information into public tools.", action: "State which tools are approved and which data must never be entered.", first: "Ban customer personal data and pricing from public tools this week.", effort: "low", service: "digital-business-consulting" },
  ],
};
