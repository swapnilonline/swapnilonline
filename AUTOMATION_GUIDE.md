# Automation guide

## What happens after a form is sent

1. The lead is saved, or added to the person's existing record.
2. It is scored out of 100 for budget, authority, need, urgency and fit.
3. Whatever they asked for is sent: a report, a confirmation, a download.
4. A high-priority lead creates a notification.
5. If they agreed to marketing email, the series for their industry starts.

## The series

Day 0 is whatever they asked for. The rest follows on these days, at 10:00 am India time.

| Day | Message |
|---|---|
| 1 | Introduction |
| 3 | Why websites don't convert |
| 5 | An example for their industry |
| 7 | Their own top priorities from the assessment |
| 10 | Where AI helps, and where it doesn't |
| 14 | Invitation to a consultation |
| 21 | A checklist |
| 30 | Last message |

There are five versions: manufacturing, professional services, e-commerce, healthcare, and a general one.

The day 5 messages explain an approach. They aren't client case studies. Add a real one only with the client's permission.

## Rules that always apply

These are in the code, so a template or a setting can't skip them.

- No consent, no marketing. Agreeing to email doesn't cover WhatsApp.
- The series stops when someone books, gets a proposal, becomes a customer, is marked lost or unsubscribes.
- Marketing goes out from 9:00 am to 7:00 pm only. Late messages wait until morning.
- At most four marketing messages in seven days, and at least 20 hours apart.
- An unsubscribe or a STOP reply blocks the address until that person opts in again. A bounce or complaint blocks it for good.
- Every marketing email has a one-click unsubscribe link.

Change the hours and limits in Settings → Messaging rules. WhatsApp marketing is off until you turn it on there.

## Approve before sending

Settings → Messaging rules → "Hold every marketing message until I approve it". Held messages wait under Automation → Needs approval. It is off at the start, so turn it on before you switch sending on, and keep it on for the first month.

## Editing the words

**Email templates** shows each message with a preview. Service messages also have a test button. Words in double braces are filled in, such as `{{first_name}}` or `{{booking_url}}`. Saving is refused if a name in braces doesn't exist.

Keep to one idea and one link per message. Don't add deadlines or scarcity that aren't real.

## When something fails

A failed message is tried four times, with longer gaps each time. Then it appears under Automation → Failed with the reason and a retry button, and you get a notification. Messages that were deliberately not sent are under Skipped.

| Reason shown | Meaning |
|---|---|
| Simulated | Sending is off, or the provider isn't connected |
| Series is no longer active | The person unsubscribed, or the series was stopped |
| Stage changed | They moved past the point where nurturing makes sense |
| No assessment to base recommendations on | The day 7 message needs an assessment, so it was left out |
| Meeting moved or cancelled | The reminder no longer applied |

## Your day

**Each morning, about 15 minutes**: Overview → tasks due and high-priority leads. Reply to new enquiries. Approve waiting messages. Check today's calls.

**Each week**: move every pipeline card that has changed, chase proposals viewed but not answered, publish or plan one article.

**Each month**: review draft invoices before sending, enter marketing spend so cost per lead is right, compare recurring revenue with the target, look at which sources brought qualified leads.
