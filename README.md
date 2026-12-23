# Insurance lead routing with n8n and HubSpot

I built this workflow to give the sales team a clear next step for each insurance inquiry. A complete request gets a priority, a confirmation email and a place in the CRM. If contact details are missing, the team gets a separate Telegram alert listing what to collect first.

![n8n workflow showing the validation gate, the two Telegram alerts, Gmail, Google Sheets and HubSpot](workflow.png)

[Workflow JSON](lead-routing.json) · [Setup and testing](SETUP.md) · [Example request](example-complete.json)

## Two requests, two outcomes

| Incoming request | What the team sees | What gets saved |
| --- | --- | --- |
| A health insurance inquiry with a name, email and phone number | **Hoch** (high). Call immediately and offer a consultation. | A Google Sheets row matched by email, followed by a HubSpot contact with lifecycle stage `lead`. |
| The same inquiry without email and phone | **Fehlende Felder** (missing fields) lists `email` and `phone`. Collect both before sales follow-up. | The incomplete branch skips Sheets, HubSpot and the confirmation email. |

## How it works

1. **Receive the inquiry.** A POST webhook accepts a Tally form submission or a flat JSON object. The first JavaScript node turns Tally dropdown IDs into readable answers.
2. **Check the required fields.** The workflow checks for `name`, `interest`, `email` and `phone`. It records any missing fields and routes incomplete submissions to a dedicated Telegram alert.
3. **Choose a follow-up.** The second JavaScript node matches German keywords in the insurance interest. It adds a category, priority and recommended action to the lead.
4. **Notify and record.** Gmail sends a German acknowledgment. Telegram gives the team the contact details, source, message and next step. The Google Sheets branch adds or updates a row before passing the contact to HubSpot.

## Priority rules

The first matching row wins. The workflow lowercases the interest and looks for substrings.

| Keywords | Category | Priority | Suggested action |
| --- | --- | --- | --- |
| `berufsunfähigkeit` or `bu` | Berufsunfähigkeit | Hoch | Call now and offer a consultation. |
| `kranken` | Krankenversicherung | Hoch | Call now and offer a consultation. |
| `altersvorsorge` or `rente` | Altersvorsorge | Mittel | Get in touch today to clarify needs. |
| `gewerbe` | Gewerbeversicherung | Hoch | Call now and offer a consultation. |
| No match | Allgemein | Normal | Review and contact within 24 hours. |

The action is advice for the team. The workflow does not make calls or book appointments.

<details>
<summary>View the original Tally form</summary>

![Blank insurance lead form with name, email, phone, interest, source and message fields](tally-form.png)

</details>

## Implementation notes

- **Validation** checks whether values are present. It does not verify that an email address or phone number works.
- **Repeated submissions** can send another confirmation and Telegram alert even when Sheets updates an existing row.
- **HubSpot** receives the submitted name in the first-name field, plus email, phone and lifecycle stage. The detailed classification stays in Sheets and the team alert.
