# Unified Multi-Language Workshop CMS (v2 Sandbox)

This folder contains the upgraded Google Apps Script CMS that powers **all 4 websites** (`NO`, `CZ`, `EN`, `SHE`) from a single dashboard backed by the `Workshop Database v2` tab in the **Dani NO CZ COM** Google Sheet.

## What Changed vs v1
- **Full Workshop Details in the CMS**: Add or edit Title, Slug, Status (`published` / `draft` / `hidden`), Upcoming Dates toggle, Tag, Subtitle, Date, Timing, Location, Price, Price Note, Short Description, Full Description (multi-paragraph), Quote, "What you learn" bullets, Target Audience, What to Bring, Catering, Hosts, Multi-day Program, Testimonials, Card Image, Hero Image, Custom Page URL, and Registration URL.
- **One-Click Language Copy**: Duplicate any workshop into `NO`, `CZ`, `EN`, or `SHE` as a `draft` so you can translate it without re-entering dates, structure, or images.
- **100% Backward Compatible API**: `?api=json` keeps returning `{ NO: [{ text, url }], CZ: [...], EN: [...], SHE: [...] }` for existing upcoming-date widgets, while adding `workshops: { NO: [...], CZ: [...], EN: [...], SHE: [...] }` with every workshop detail.
- **Safe Sandbox Tab**: Reads/writes `Workshop Database v2` so your live `Workshop Database` and `WorkshopDates` tabs stay completely untouched while testing.

## How to Deploy in Apps Script (Sandbox Test)
1. Open your Google Sheet **Dani NO CZ COM** -> **Extensions -> Apps Script** (or create a standalone test Apps Script project).
2. Paste [`Code.gs`](./Code.gs) into `Code.gs`.
3. Create/update an HTML file named `Dashboard` (`Dashboard.html`) and paste [`Dashboard.html`](./Dashboard.html).
4. Click **Deploy -> New deployment -> Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Copy the Web App URL:
   - Open `<WEB_APP_URL>` in your browser to use the upgraded CMS Dashboard.
   - Open `<WEB_APP_URL>?api=json` to verify the live JSON feed.
   - Set `VITE_CMS_API_URL=<WEB_APP_URL>?api=json` in this test repository (or in `.env.local`) to connect the test website live!

## Testing Locally Right Now (Before Deploying Apps Script)
This test repository includes a local Vite preview middleware that reads the real `Workshop Database v2` snapshot so you can test the full website immediately with:
```bash
npm install
npm run dev
```
