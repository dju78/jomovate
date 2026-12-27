# Measurement and advertising integration

**Current state:** Cloudflare Web Analytics is enabled. Whop page measurement is available only after advertising opt-in on the home, work directory, services, data dashboards service and Brightway sales dashboard pages. No Whop script runs on contact, privacy or other pages. No other ad tag manager is installed.

## Whop advertising

The account scope is `biz_trLnO9GN6EVQhw`. `src/js/advertising-consent.js` queues the documented Whop `page` event and loads `https://t.whop.tw/s.js` only after a saved, affirmative choice. A preference expires after 180 days; rejection is equally prominent and the footer allows changes. Withdrawal reloads an active page. The content security policy permits the specific Whop host, not arbitrary advertising scripts.

Recommended destination for the existing Brightway example: https://jomovate.com/work/brightway-sales-dashboard/. The current integration does not record purchases or lead conversions, and does not send contact form data. Before launching, check the network and browser storage on the deployed landing page before consent, after reject, after accept and after withdrawal. Check Whop's own dashboard verification and live events; its automatic checker may not grant consent, so report this to Whop support if necessary. Do not remove the consent gate to pass review. Confirm actual tracking domains, storage/cookie names, retention and provider disclosures before approving deployment.

## What the site already records

### In each enquiry (stored by Netlify Forms)
| Field | Source |
|---|---|
| `enquiry-source` | Optional "How did you hear about Jomovate?" answer |
| `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` | Campaign parameters on the landing URL |
| `gclid` | Google Ads click ID (auto-tagging), if present |
| `landing_page` | The first page visited with campaign parameters |
| `enquiry-type` | `discussion`, `quote` or `demo` |
| `referring-project` | Case study the visitor came from, if any |

Campaign values are allow-listed and sanitised (`src/js/attribution.js`), carried between pages **in the page address only** (no cookies or storage), and copied into hidden form fields. Use tagged landing URLs in adverts, for example:

```
https://jomovate.com/services/web-development/?utm_source=google&utm_medium=cpc&utm_campaign=web-dev-uk
https://jomovate.com/services/data-analysis/?utm_source=google&utm_medium=cpc&utm_campaign=data-dashboards-uk
```

### Browser events (pushed only if a tag manager has created `window.dataLayer`)
| Event | Meaning | Count as a conversion? |
|---|---|---|
| `cta_click` | Clicked a "Discuss your project" button (with `location`) | No — interest only |
| `contact_click` (`method: email` or `whatsapp`) | Clicked the email or WhatsApp link | No — opening an app is not an enquiry |
| `channel_click` | Clicked "Follow Jomovate on WhatsApp" | No |
| `enquiry_submitted` | **Netlify accepted the form submission** (2xx response) | **Yes — the only lead event** |
| `enquiry_failed` | Submission failed; visitor was shown an error | No |

`enquiry_submitted` fires only after a successful response, never on a click. The site does not create `dataLayer` itself.

## To connect Google Ads, GA4 or another platform later

1. Decide what you need consent for. Analytics and advertising cookies need opt-in consent in the UK (PECR/UK GDPR). Add a consent banner that defaults to "denied" (for Google, use Consent Mode v2) **before** loading any tag.
2. Create the accounts and get the real identifiers (GTM container `GTM-…`, Ads conversion ID/label). Do not use placeholders.
3. Add the tag-manager snippet to `<head>` in `src/layout.mjs`. Because the CSP blocks inline scripts, either load it as a file from `/js/` or add a CSP hash or nonce, and allow the tag domains in `netlify.toml` (`script-src`, `img-src`, `connect-src`).
4. In the tag manager, trigger the Ads conversion and GA4 `generate_lead` on the **`enquiry_submitted`** event only.
5. Update the privacy notice (`privacy()` in `src/pages.mjs`): keep the descriptions of current analytics, consent and third-party services accurate.
6. Re-run `npm test`. Update the tests deliberately if adding an approved integration; keep third-party tags off until the relevant consent.

Offline alternative without any tags: export enquiries from Netlify Forms, and upload those with a `gclid` to Google Ads as offline conversions.
