/* ─────────────────────────────────────────────────────────────
   TUNED site settings. This is the only file you need to edit.
   ───────────────────────────────────────────────────────────── */
window.TUNED_CONFIG = {
  // Shown until Shopify returns the live price, and used if Shopify is unreachable.
  price: '$99',

  // Shopify headless checkout. Fill in domain, storefrontToken and productHandle to switch checkout on.
  shopify: {
    domain: 'x7t10d-wg.myshopify.com',            // your-store.myshopify.com  (always the .myshopify.com address, even if you have a custom domain)
    storefrontToken: '3e694dd179250804d7319c36daa15522',   // Headless channel → Storefront API → PUBLIC access token  (never the private token)
    productHandle: '01-offline-precision-sleep-formula',     // the product's URL handle, e.g. 'offline-precision-sleep-formula'  (easiest)
    variantId: '',         // OR the variant ID, e.g. 51234567890123  (leave blank if you use productHandle)
    apiVersion: '2026-04',
    country: 'AU'
  },

  // Contact + newsletter forms. 'netlify' = Netlify Forms (works automatically once deployed to Netlify).
  forms: 'netlify'
};
