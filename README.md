# TUNED 01 OFFLINE — website

Static site. No build step, no dependencies to install. Hosted on Netlify, checkout by Shopify (headless).

## Files
- `js/config.js` — **the only file you edit**: price, Shopify details, forms.
- `index.html` — all sections and the policy pages (`#privacy`, `#terms`, `#cookies`, `#refunds`, `#shipping`).
- `netlify.toml` — Netlify settings: no build, security headers, `/privacy` → `/#privacy` style links.
- `css/`, `js/site.js`, `js/three.min.js`, `js/textures.js`, `img/` — the site itself.

## Go live: Shopify headless checkout on Netlify

### 1. Shopify: product, price, tax, shipping
1. **Products → Add product**: TUNED 01 OFFLINE, price **$99.00**, track quantity if you want stock to show "Sold out" automatically.
   Note the **URL handle** in the "Search engine listing" section (e.g. `tuned-01-offline`).
2. **Settings → Taxes and duties**: tick **"Include tax in prices"** so $99 is GST-inclusive.
3. **Settings → Shipping and delivery**: in your Australia zone, make one rate called **Express Post** at **$0.00** (it's included in the price). Remove other rates.
4. **Settings → Payments**: activate Shopify Payments. For testing, turn on **test mode**.

### 2. Shopify: Headless channel and token
1. Install the **Headless** sales channel (free, made by Shopify) from the Shopify App Store.
2. **Headless → Create storefront**. Open it → **Storefront API** → copy the **public access token**.
   (Never use the private token in the website.)
3. Check the storefront's API permissions include reading products and **carts/checkouts** (they do by default).
4. Open your product → **Publishing / Sales channels** → tick **Headless**. If it isn't published there, the site can't see it.

### 3. Fill in `js/config.js`
```js
shopify: {
  domain: 'your-store.myshopify.com',   // the .myshopify.com address, even if you have a custom domain
  storefrontToken: 'paste public token',
  productHandle: 'tuned-01-offline',    // from step 1.1
  variantId: '',
  apiVersion: '2026-04',
  country: 'AU'
}
```
That's it. On load the site reads the live price and stock from Shopify. **Checkout** creates a Shopify cart and sends the customer to Shopify's checkout (Shop Pay, Apple Pay, Google Pay, cards). Orders land in Shopify admin as normal.

### 4. Netlify: deploy
1. Put this folder in a GitHub repo (or drag the folder into Netlify → **Add new site → Deploy manually**).
2. If connecting GitHub: **Build command** empty, **Publish directory** `.` (netlify.toml already says this).
3. **Site configuration → Forms → Enable form detection**, then **redeploy** once. The contact and newsletter forms then appear under **Forms** in Netlify.
   Turn on **Form notifications → Email** so enquiries reach your inbox. Export newsletter sign-ups as CSV into your email tool (each one includes the consent wording and timestamp).

### 5. Domains (so checkout is on your brand)
- **tunednutrition.com.au** and **www** → Netlify: **Domain management → Add domain**, then follow Netlify's DNS instructions.
- **shop.tunednutrition.com.au** → Shopify: **Settings → Domains → Connect existing domain**, and make it the **primary** domain. Checkout then shows `shop.tunednutrition.com.au` instead of `myshopify.com`.
- Stop people landing on the bare Shopify theme: **Online Store → Themes → Edit code → layout/theme.liquid**, add as the first line inside `<head>`:
  ```html
  <script>window.location.replace('https://tunednutrition.com.au');</script>
  ```
  (Checkout and order-status pages don't use the theme, so they're unaffected.)

### 6. Test before launch
1. With Shopify Payments **test mode** on, add to cart on the live Netlify site → Checkout → pay with Shopify's test card.
2. Confirm: price $99, Express Post $0, GST shown as included, order appears in admin, confirmation email arrives.
3. Send yourself a contact form and a newsletter sign-up; check both appear in Netlify Forms.
4. Turn test mode **off**.
5. Remove the `noindex` line near the top of `index.html` so Google can index the site.

## Notes
- The claude.ai preview can't reach Shopify; test checkout on the Netlify URL.
- `netlify.toml` sets a Content-Security-Policy that only allows this site and `*.myshopify.com`. If you add Meta Pixel or GA4 later, add their domains to it, and register the tags through `TunedConsent.register('marketing' | 'analytics', fn)` so they only load after opt-in.
- Shopify checkout has its own privacy/cookie settings: **Settings → Customer privacy**.
