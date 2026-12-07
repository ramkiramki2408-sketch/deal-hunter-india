# Deal Hunter India — automatic import starter

This starter keeps your existing storefront design and adds a secure server endpoint for live Flipkart affiliate product search.

## What is included

- `public/index.html` — your existing website with debounced live-search integration.
- `functions/api/products.js` — Cloudflare Pages Function at `/api/products?q=iphone`.
- `wrangler.toml` — Cloudflare Pages project configuration.
- `package.json` — local development and deployment commands.

## Important current status

The integration is **not live yet** because you said you do not have affiliate API access. The endpoint safely returns an empty result until the required server-side credentials are configured. It does not invent prices or product availability.

Amazon and Meesho are not connected in this first starter. Add them only after the relevant affiliate programme/API or authorised product feed approves access.

## Before registration or accepting programme terms

Because affiliate programmes involve account eligibility and contractual terms, ask a parent or guardian to review and handle any required registration and agreements. Do not share API keys in chat, source code, screenshots, or a public Git repository.

## Step 1 — Get Flipkart affiliate access

1. Have your parent/guardian review the official Flipkart Affiliate registration page:
   https://affiliate.flipkart.com/registerme
2. Once the affiliate account is approved, generate its API token from the affiliate dashboard.
3. Follow the official API documentation:
   https://affiliate.flipkart.com/api-docs/af_register.html
4. Keep the Affiliate ID and API Token private.

Flipkart's documented keyword search API returns up to 10 products per search. Product details include product title, images, prices, stock status and product URL:
https://affiliate.flipkart.com/api-docs/af_prod_ref.html

## Step 2 — Deploy on Cloudflare Pages

1. Create a GitHub repository for this project and upload the contents of this folder.
2. In Cloudflare, open **Workers & Pages → Create → Pages → Connect to Git**.
3. Select the repository.
4. Set the build command to blank (no build step) and the output directory to `public`.
5. Deploy the project.
6. In the Pages project, open **Settings → Variables and Secrets** and add these as encrypted secrets:
   - `FLIPKART_AFFILIATE_ID`
   - `FLIPKART_AFFILIATE_TOKEN`
7. Redeploy the project after adding the secrets.

Do not put credentials into `public/index.html`, JavaScript, `wrangler.toml`, or GitHub.

## Step 3 — Test

After deployment, open this URL in your browser (replace the domain with your Pages domain):

`https://YOUR-PAGES-DOMAIN/api/products?q=iphone`

Expected outcomes:
- Before credentials: `configured: false` and an empty products array.
- After valid credentials and API access: `configured: true` and live Flipkart product records (if available for the query).

Then open the home page and search for `iphone`, `laptop`, or `headphones`. The page asks the API for results after a short pause while typing.

## Local development

Requires Node.js installed on your computer.

```bash
npm install
npx wrangler pages dev public
```

To test live API calls locally, create `.dev.vars` in the project root (never commit this file):

```ini
FLIPKART_AFFILIATE_ID=your_private_tracking_id
FLIPKART_AFFILIATE_TOKEN=your_private_token
```

## Price and policy notes

- Prices and availability are supplied by the marketplace API and may change. Show a clear "price last checked" timestamp in a future UI enhancement.
- Do not scrape marketplace pages or copy product images/prices from unauthorised sources.
- Use only affiliate links and product data in ways permitted by each programme's current terms.
- Cloudflare free-tier limits and terms can change; check the current dashboard before publishing.


## Product image upload
The admin product form now uses a device file picker instead of an image URL. Images are resized to a maximum 900px edge and compressed to JPEG before being stored as data URLs in this browser's local catalogue. This avoids external image URL hotlink/CORS issues and keeps the uploaded image with the exported product JSON backup.

Important: this starter is still local-first. Uploaded images are stored only in the same browser/device using localStorage; they are not automatically shared with every visitor or across devices. For public shared product images, connect a proper storage service (for example Supabase Storage or Cloudflare R2) and save the returned public image URL in the product record. If browser storage becomes full, export a catalogue backup and use fewer/smaller images.
