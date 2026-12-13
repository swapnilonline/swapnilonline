/**
 * Default templates. Editable in Admin → Email templates and WhatsApp templates.
 * Available variables: {{first_name}} {{business_name}} {{industry}} {{score}} {{band}} {{top_priority}} {{top_action}}
 * {{second_priority}} {{second_action}} {{report_url}} {{booking_url}} {{calculator_url}} {{checklist_url}} {{article_url}}
 * An unknown or empty variable falls back to the text after the bar, for example {{first_name|there}}.
 */
export type EmailTemplate = { key: string; name: string; category: "marketing" | "transactional"; subject: string; body: string };

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  // ── Transactional ──
  {
    key: "report_delivery", name: "Assessment report delivery", category: "transactional",
    subject: "Your business health report: {{score}} out of 100",
    body: `Hello {{first_name|there}},

Thank you for taking the time. Your report is ready:

[Open your report]({{report_url}})

Your score is **{{score}} out of 100**, in the band "{{band}}". It comes from your own answers and fixed rules, so treat it as a starting point for a conversation. It isn't an industry benchmark.

If you do one thing this week, I'd start here: **{{top_priority}}**.

{{top_action}}

If you'd like to talk it through, you can [choose a time here]({{booking_url}}).

Swapnil`,
  },
  {
    key: "ai_report_delivery", name: "AI readiness report delivery", category: "transactional",
    subject: "Your AI readiness report: {{score}} out of 100",
    body: `Hello {{first_name|there}},

Your AI readiness report is ready:

[Open your report]({{report_url}})

Your score is **{{score}} out of 100**: "{{band}}". A low score isn't bad news. It tells you what to prepare so that AI turns out cheap and simple later.

The first thing to settle: **{{top_priority}}**.

{{top_action}}

Swapnil`,
  },
  {
    key: "audit_delivery", name: "Website audit delivery", category: "transactional",
    subject: "Your website audit for {{website}}",
    body: `Hello {{first_name|there}},

Your website audit is ready:

[Open your audit]({{report_url}})

The report separates what was measured automatically from what needs a person to look at. Where something couldn't be checked, it says "Not assessed".

Reply to this email if you'd like me to look at a particular page.

Swapnil`,
  },
  {
    key: "resource_delivery", name: "Resource delivery", category: "transactional",
    subject: "Your download: {{resource_title}}",
    body: `Hello {{first_name|there}},

Here is the resource you asked for:

[Open {{resource_title}}]({{report_url}})

I hope it's useful.

Swapnil`,
  },
  {
    key: "enquiry_received", name: "Enquiry received", category: "transactional",
    subject: "I've received your message",
    body: `Hello {{first_name|there}},

Thank you for writing. I read every enquiry myself and will reply within one working day.

If it's urgent, WhatsApp is quickest: +91 98193 59393.

Swapnil`,
  },
  {
    key: "booking_confirmed", name: "Booking confirmed", category: "transactional",
    subject: "Confirmed: {{meeting_type}}, {{meeting_time}}",
    body: `Hello {{first_name|there}},

Your {{meeting_type}} is confirmed.

**When:** {{meeting_time}}
**Where:** {{meeting_link|I'll send the video link before we meet}}

The calendar invitation is attached. If the time stops working for you, [reschedule or cancel here]({{manage_url}}).

Before we speak, it helps to have last month's enquiry and sales numbers nearby. Rough figures are fine.

Swapnil`,
  },
  {
    key: "booking_payment", name: "Booking awaiting payment", category: "transactional",
    subject: "One step left to confirm your consultation",
    body: `Hello {{first_name|there}},

I'm holding {{meeting_time}} for you for the next 30 minutes.

[Pay {{amount}} to confirm]({{payment_url}})

If the time runs out, nothing is charged and you can pick another slot.

Swapnil`,
  },
  {
    key: "booking_cancelled", name: "Booking cancelled", category: "transactional",
    subject: "Your meeting on {{meeting_time}} is cancelled",
    body: `Hello {{first_name|there}},

Your {{meeting_type}} on {{meeting_time}} is cancelled. You can [choose another time]({{booking_url}}) whenever you're ready.

Swapnil`,
  },
  {
    key: "reminder_24h", name: "Reminder, 24 hours before", category: "transactional",
    subject: "Tomorrow: our conversation at {{meeting_clock}}",
    body: `Hello {{first_name|there}},

A quick reminder that we're speaking tomorrow, {{meeting_time}}.

**Link:** {{meeting_link|I'll send the video link before we meet}}

Need a different time? [Reschedule here]({{manage_url}}).

Swapnil`,
  },
  {
    key: "reminder_1h", name: "Reminder, 1 hour before", category: "transactional",
    subject: "In one hour: {{meeting_link|our call}}",
    body: `Hello {{first_name|there}},

We're speaking in an hour, at {{meeting_clock}}.

**Link:** {{meeting_link|I'll send the video link shortly}}

Swapnil`,
  },
  {
    key: "post_meeting", name: "After the meeting", category: "transactional",
    subject: "Thank you for today",
    body: `Hello {{first_name|there}},

Thank you for your time today. I'll send my notes and the next step we agreed on within two working days.

If something important comes to mind before then, just reply here.

Swapnil`,
  },
  {
    key: "proposal_sent", name: "Proposal sent", category: "transactional",
    subject: "Your proposal from Swapnil Shiwalay: {{proposal_title}}",
    body: `Hello {{first_name|there}},

Here is the proposal we discussed:

[Read the proposal]({{proposal_url}})

You can download it as a PDF, accept it or ask for changes from the same page. It's valid until {{valid_until}}.

Swapnil`,
  },
  {
    key: "invoice_sent", name: "Invoice sent", category: "transactional",
    subject: "Invoice {{invoice_ref}} from Shiwalay Digital",
    body: `Hello {{first_name|there}},

Invoice **{{invoice_ref}}** for **{{amount}}** is ready. It is due on {{due_on}}.

[View and pay the invoice]({{payment_url}})

Shiwalay Digital Pvt. Ltd.`,
  },
  {
    key: "portal_invite", name: "Client portal invitation", category: "transactional",
    subject: "Your client portal is ready",
    body: `Hello {{first_name|there}},

Welcome. Your project now has its own portal, where you'll find progress, documents, invoices and support.

[Set your password]({{setup_url}})

The link works for 72 hours. Please don't put passwords for your website or any other service into the portal. We'll always ask for access through an invitation instead.

Swapnil`,
  },
  {
    key: "ticket_reply", name: "Support ticket reply", category: "transactional",
    subject: "{{ticket_ref}}: we've replied",
    body: `Hello {{first_name}},

There is a new reply on your support request "{{ticket_subject}}".

[Read and answer it]({{ticket_url}})

Please reply there and not to this email, so everything stays in one place.`,
  },
  {
    key: "team_invite", name: "Team invitation", category: "transactional",
    subject: "You've been added to the Swapnil Online admin",
    body: `Hello {{first_name}},

You now have an account in the admin for swapnilonline.com.

[Set your password]({{setup_url}})

You'll also set up two-step verification with an authenticator app. The link works for 72 hours.`,
  },
  {
    key: "password_reset", name: "Password reset", category: "transactional",
    subject: "Reset your password",
    body: `Hello,

Someone asked to reset the password for this email address. If it was you, [set a new password]({{setup_url}}).

If it wasn't, you can ignore this message.`,
  },
  {
    key: "verify_request", name: "Privacy request confirmation", category: "transactional",
    subject: "Please confirm your privacy request",
    body: `Hello,

We received a request about the personal data we hold for this email address. Please [confirm it was you]({{setup_url}}) and we'll act on it.

If it wasn't you, ignore this message and nothing will change.`,
  },

  // ── Marketing: shared steps ──
  {
    key: "nurture_intro", name: "Day 1: introduction", category: "marketing",
    subject: "Three digital opportunities worth reviewing in your business",
    body: `Hello {{first_name|there}},

I'm Swapnil. I started working on the web in 2002, in Pune, and I've spent the years since helping businesses connect what they spend on technology to what they earn.

When I look at an established business for the first time, three places usually deserve attention:

1. **The first reply.** How long does a new enquiry wait, and who notices if nobody answers?
2. **The second follow-up.** Most teams do the first one. Far fewer do the rest.
3. **The source.** Can you say where your last ten customers came from?

None of these needs new software to check. An hour with your sales team will tell you a lot.

If one of them stings a little, reply and tell me which. I read the replies.

Swapnil`,
  },
  {
    key: "nurture_conversion", name: "Day 3: why enquiries don't convert", category: "marketing",
    subject: "What happens to an enquiry after it arrives",
    body: `Hello {{first_name|there}},

When sales are slow, the usual answer is "we need more leads". Sometimes that's true. Before you pay for more, follow one existing enquiry through your business.

- When did it arrive, and when did someone reply?
- What was the first message: a price, or a question?
- How many times did you follow up?
- What was the reason it ended, and who wrote that reason down?

Do this for ten enquiries. If most of them simply stopped, the cheapest growth you have is already in your inbox.

You can put your own numbers into [this calculator]({{calculator_url}}) to see what a change in conversion would mean. It's arithmetic on your figures, so it won't flatter you.

Swapnil`,
  },
  {
    key: "nurture_recommendations", name: "Day 7: recommendations from the assessment", category: "marketing",
    subject: "Two things I'd look at first in {{business_name|your business}}",
    body: `Hello {{first_name|there}},

Based on the answers in your assessment, these are the two places to start:

**1. {{top_priority|Reply to every enquiry quickly}}**
{{top_action|Send test enquiries through every channel this week and time the reply.}}

**2. {{second_priority|Know where each enquiry came from}}**
{{second_action|Record the source of every enquiry in one place for a month.}}

Do the first one completely before you begin the second. Two half-finished improvements feel busy and change nothing.

Swapnil`,
  },
  {
    key: "nurture_ai", name: "Day 10: AI in lead handling", category: "marketing",
    subject: "Where AI helps with enquiries, and where it shouldn't",
    body: `Hello {{first_name|there}},

AI is useful for enquiries in four places:

- answering at once, at any hour
- asking the first few questions
- writing the details into your CRM
- reminding someone to follow up

I'd keep it away from prices, delivery promises, complaints and contracts. Those need a person who can be held to their word.

A good first test: take the last twenty enquiries and mark which replies could have been written from a one-page fact sheet. That share is roughly what AI can handle for you today.

[This article]({{article_url}}) goes through it step by step.

Swapnil`,
  },
  {
    key: "nurture_invite", name: "Day 14: consultation invitation", category: "marketing",
    subject: "Would an outside view help?",
    body: `Hello {{first_name|there}},

Owners often tell me the same thing: they don't lack ideas, they lack someone neutral to help them put the ideas in order.

If that's where you are, let's talk for twenty minutes. Tell me what you're trying to achieve in the next year and I'll tell you where I'd start. If I'm not the right person, I'll say so.

[Choose a time]({{booking_url}})

Swapnil`,
  },
  {
    key: "nurture_checklist", name: "Day 21: checklist", category: "marketing",
    subject: "A checklist for your next team meeting",
    body: `Hello {{first_name|there}},

I've put the questions I ask in a first review into [a short checklist]({{checklist_url}}). It covers enquiries, follow-up, website, advertising and reporting.

Use it in your next team meeting. Ask each person to answer separately, then compare. Where the answers differ is usually where the work is.

Swapnil`,
  },
  {
    key: "nurture_final", name: "Day 30: final follow-up", category: "marketing",
    subject: "Closing the loop",
    body: `Hello {{first_name|there}},

This is the last email in this series, so I won't keep appearing in your inbox.

If your priorities change, my door is open. You can reply to this message at any time, or [choose a time to talk]({{booking_url}}).

I wish you and the team a good quarter.

Swapnil`,
  },

  // ── Marketing: industry versions of the Day 5 step ──
  {
    key: "nurture_case_manufacturing", name: "Day 5: manufacturing", category: "marketing",
    subject: "How an industrial buyer chooses three suppliers",
    body: `Hello {{first_name|there}},

Picture a purchase manager who needs a new supplier. They search by specification, open six websites and shortlist three. Nobody at the other three ever knows they were considered.

What gets a supplier onto the list is rarely clever marketing. It's finding the grade, the size range, the certificates and a quote form on one page.

Try it for your main product. Search the way a buyer would and see how many clicks it takes to find those four things on your site.

[This guide for manufacturers]({{article_url}}) covers the rest.

Swapnil`,
  },
  {
    key: "nurture_case_professional", name: "Day 5: professional services", category: "marketing",
    subject: "What clients check before they call a professional firm",
    body: `Hello {{first_name|there}},

A referred client still looks you up before calling. They want to confirm three things: that you handle cases like theirs, that you explain things clearly, and that someone senior will be involved.

Read your own website as that client. If the services page could belong to any firm in your field, it isn't helping the referral.

One useful fix is to write a single page answering the question clients ask most often before they hire you. Use the words you use in meetings.

Swapnil`,
  },
  {
    key: "nurture_case_ecommerce", name: "Day 5: e-commerce", category: "marketing",
    subject: "The number to know before you spend more on ads",
    body: `Hello {{first_name|there}},

Before raising the ad budget for a store, work out one number: what you keep from an average order after product cost, packing, delivery, payment charges and returns.

That's the most you can pay for a customer who buys once. If your cost to acquire is above it, growth makes the loss bigger, unless customers come back.

So the second number to know is how many do come back within ninety days.

If you'd like a second pair of eyes on the sums, reply with the two numbers.

Swapnil`,
  },
  {
    key: "nurture_case_healthcare", name: "Day 5: healthcare and wellness", category: "marketing",
    subject: "The call your front desk missed",
    body: `Hello {{first_name|there}},

In most clinics the phone is busiest exactly when the front desk is. A patient who can't get through often tries the next clinic on the list.

You can check this in a day. Ask your phone provider or your receptionist for the number of missed calls yesterday, and how many were called back.

If the gap is large, online booking and an automatic "we'll call you back" message are a kinder first step than more advertising.

Swapnil`,
  },
  {
    key: "nurture_case_established", name: "Day 5: established businesses", category: "marketing",
    subject: "When the business runs on one person's memory",
    body: `Hello {{first_name|there}},

Many good businesses run on the memory of one or two people. They know which customer pays late, who needs a call before Diwali and which quotation is still open.

It works well until that person is ill, on leave or ready to step back.

Here's a simple test. If you were away for a month, what would stop? Whatever comes to mind first is the process to write down this week.

Swapnil`,
  },
];

const COMMON = (day5: string) => [
  [1, "nurture_intro"], [3, "nurture_conversion"], [5, day5], [7, "nurture_recommendations"], [10, "nurture_ai"], [14, "nurture_invite"], [21, "nurture_checklist"], [30, "nurture_final"],
] as [number, string][];

/** Day 0 is the transactional delivery of whatever was requested, sent the moment it is ready. */
export const SEQUENCES = [
  { key: "manufacturing", name: "Manufacturing", audience: "manufacturing,industrial_supply,export", steps: COMMON("nurture_case_manufacturing") },
  { key: "professional_services", name: "Professional services", audience: "professional_services,education", steps: COMMON("nurture_case_professional") },
  { key: "ecommerce", name: "E-commerce", audience: "ecommerce", steps: COMMON("nurture_case_ecommerce") },
  { key: "healthcare", name: "Healthcare and wellness", audience: "healthcare", steps: COMMON("nurture_case_healthcare") },
  { key: "established", name: "Established business owners", audience: "", steps: COMMON("nurture_case_established") },
];

export const WHATSAPP_TEMPLATES = [
  { key: "wa_report_ready", name: "Report ready", provider_name: "report_ready", category: "utility", body: "Hello {{first_name}}, your business health report is ready: {{report_url}}. Reply STOP to stop messages. Swapnil Shiwalay" },
  { key: "wa_booking_confirmed", name: "Booking confirmed", provider_name: "booking_confirmed", category: "utility", body: "Hello {{first_name}}, your {{meeting_type}} is confirmed for {{meeting_time}}. Manage it here: {{manage_url}}" },
  { key: "wa_reminder", name: "Meeting reminder", provider_name: "meeting_reminder", category: "utility", body: "Hello {{first_name}}, a reminder that we're speaking at {{meeting_time}}. Link: {{meeting_link}}" },
  { key: "wa_follow_up", name: "Friendly follow-up", provider_name: "friendly_follow_up", category: "marketing", body: "Hello {{first_name}}, Swapnil here. Did the report raise any questions? You can book a short call: {{booking_url}}. Reply STOP to stop messages." },
];
