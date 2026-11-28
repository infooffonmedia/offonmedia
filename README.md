# offON media — Client Growth Portal (PWA)

Branded responsive website with phone-number lookup (no OTP), client-specific daily/weekly/monthly reports, and PWA install support.

## 1) Google Sheet setup

Create a private Google spreadsheet. Add a tab named `ClientData` and use these exact column headers in row 1:

`phone | client_name | date | reach | enquiries | calls | profile_visits | maps_pct | whatsapp_pct | website_pct`

- `phone`: 10-digit Indian mobile number (text format recommended, without +91)
- `date`: real Google Sheets date value
- numeric columns: numbers, not formatted text
- Add one row per client per date. Multiple rows for a client are supported.
- `maps_pct`, `whatsapp_pct`, `website_pct`: channel percentages for that date.

## 2) Deploy the Google Apps Script API

1. In the spreadsheet, open **Extensions → Apps Script**.
2. Replace the editor contents with the supplied `Code.gs`.
3. Set `SPREADSHEET_ID` at the top of `Code.gs` to the spreadsheet ID (the text between `/d/` and `/edit` in the Sheet URL). Keep the spreadsheet private.
4. Save. Click **Deploy → New deployment → Web app**.
5. Execute as: **Me**. Who has access: **Anyone** (the endpoint must be reachable by the website; it only returns a match for the submitted number).
6. Deploy, authorize, and copy the Web App URL ending in `/exec`.
7. In `app.js`, replace `PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE` with that URL.

The endpoint searches the private Sheet server-side and returns only the matching phone's report through a JSONP callback (to work around cross-origin browser restrictions); the Sheet itself is not published as CSV.

## 3) Host the website and enable PWA

Upload the folder contents to a static host that serves HTTPS (for example, your domain/hosting). Keep `index.html`, `app.js`, `style.css`, `manifest.webmanifest`, `sw.js`, and icons together at the same path. PWA installation/service worker requires HTTPS (or localhost during testing).

The page has **Install App** buttons in the header and client dashboard. Supported browsers show their native install prompt. If no prompt is available, it displays browser-menu instructions (⋮ → Install app / Add to Home screen). The service worker caches the app shell for offline opening; live Sheets reports require internet.

## Important privacy note

This is the requested no-OTP flow: possession of a phone number is treated as account lookup, not verified identity. Anyone who knows a registered client's number may be able to view their report. Use only non-sensitive metrics, and consider adding a client PIN or OTP before showing confidential revenue, ad spend, or private business data. The Apps Script web endpoint is public and has basic phone-number lookup; it is not a full authentication system or abuse-resistant API.

## Report behavior

Daily = current date; Weekly = last 7 days; Monthly = current calendar month. Growth compares with the immediately preceding matching period. Expected data headers are documented above. The dashboard's graph uses the last 7 daily reach/enquiry values.
