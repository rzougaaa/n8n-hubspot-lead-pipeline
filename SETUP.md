# Run the lead pipeline

The template is inactive. The original account connections, spreadsheet references, chat IDs and webhook identifiers have been removed or replaced. The two JavaScript nodes retain the original rules.

## Check the logic offline

From the repository root, run the following command with Node.js 20 or newer. No packages or API keys are required.

```sh
node test-workflow.cjs
```

The test runs the two Code nodes against sample data and checks the branch connections. It does not run n8n, deliver messages or write to a CRM.

## Configure a test workspace

1. Import [lead-routing.json](lead-routing.json) into n8n. Keep it inactive during setup.
2. In **Webhook**, choose a unique POST path. The example path is shared by every copy of this repository. Configure access controls before exposing it outside a test workspace.
3. In **noreply client**, connect Gmail. During testing, replace the recipient expression with an inbox you control. Restore `{{ $json.email }}` only when you intend to email submitters.
4. In **Team Alert** and **incomplete lead Alert**, add Telegram bot credentials and replace `YOUR_TELEGRAM_CHAT_ID` with a test chat ID in both nodes.
5. Create a blank Google Sheet with [these column headers](sheet-headers.csv) in row one. In **save in google sheets**, select your credentials, document and tab. Check that automatic column mapping is on and `email` is the matching column. Format phone numbers as plain text.
6. In **save contact in hubspot**, connect a test HubSpot account that can create and update contacts. Confirm that email, first name, phone and lifecycle stage match your intended properties.

## Try the three submissions

Run the webhook in test mode and copy its test URL. From the repository root, replace the URL in this Bash example. Start with the incomplete payload. Even a test execution can send real alerts and write records when integrations are connected.

```bash
TEST_URL='PASTE_YOUR_N8N_TEST_URL_HERE'
curl -X POST "$TEST_URL" -H 'Content-Type: application/json' \
  --data-binary @example-incomplete.json
```

Restart the webhook listener for each run and change the filename. If you configured authentication, supply the corresponding credentials locally.

| Sample | Expected result |
| --- | --- |
| [Incomplete](example-incomplete.json) | The incomplete Telegram alert lists `email` and `phone`. Gmail, Sheets and HubSpot do not run. |
| [Complete](example-complete.json) | The team sees `Krankenversicherung`, priority `Hoch` and an immediate call recommendation. Gmail sends an acknowledgment, Sheets records the row and HubSpot receives the contact. |
| [Tally dropdown](example-tally.json) | The selected option resolves to `Altersvorsorge`, priority `Mittel`. The source defaults to `Tally Form`. This example reuses the complete example’s email to exercise the Sheets update. |

## Connect a form

Use the exact lowercase labels `name`, `email`, `phone`, `interest`, `source` and `message`. The workflow reads the first selected option for a dropdown. The form can require more fields than the workflow itself checks. For a flat JSON submission, the fallback source is `Unknown`.

Before using real inquiries, review who can access the Telegram chat, spreadsheet, execution history and CRM. Test how the workflow handles invalid addresses, repeated requests and service failures. The current rules use broad substring matching, so an unrelated word containing `bu` can trigger a high-priority match.
