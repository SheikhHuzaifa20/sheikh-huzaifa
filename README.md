# Sheikh Huzaifa Portfolio

## Production URL

The confirmed production URL is `https://sheikh-huzaifa.vercel.app` (no `www`, no trailing slash). It is used in the site config, canonical and social metadata, JSON-LD, sitemap, robots, and web manifest.

## Project files

```text
index.html, contact.html, 404.html
assets/css/style.css
assets/js/main.js, assets/js/site.config.js
assets/images/ (used images, OG image, and favicon)
api/contact.js (Vercel SMTP contact endpoint; sends owner and visitor emails)
package.json (Nodemailer dependency for the contact function)
vercel.json (Vercel security and cache headers; no hostname redirect)
robots.txt, sitemap.xml, site.webmanifest
.htaccess (Apache/Laragon local rules only; Vercel does not use it)
server/contact-handler.php (legacy Laragon handler; not used by Vercel)
```

## Deploy to Vercel

1. Push this repository to GitHub, then in Vercel choose **Add New → Project** and import the repository.
2. Set Framework Preset to **Other** and leave Build Command and Output Directory empty. Vercel serves the static pages and deploys `api/contact.js` as a serverless function.
3. In Vercel **Project → Settings → Domains**, confirm `sheikh-huzaifa.vercel.app` is assigned. No www redirect is configured because this is a Vercel subdomain.
4. In the Gmail account `sheikh.developer77@gmail.com`, enable 2-Step Verification and create an App Password for mail. Do not use your normal Gmail password.
5. In Vercel **Project → Settings → Environment Variables**, add `SMTP_PASS` with the Gmail App Password. Optionally set `SMTP_USER` to `sheikh.developer77@gmail.com`; the endpoint defaults to this address. Contact notifications are delivered to both `lfsm.sheikhhuzaifa122@gmail.com` and `sheikh.developer77@gmail.com`, and the visitor receives a thank-you email. Add `SMTP_PASS` for Production (and Preview if needed), then redeploy. Keep the App Password out of the repository and browser code.
6. Check `/`, `/contact.html`, `/sitemap.xml`, and `/robots.txt`, then submit a real contact form and confirm both emails arrive. The owner email subject is `Sheikh Huzaifa Portfolio | Web Developer — New Contact Inquiry`; the visitor receives a branded HTML thank-you email with subject `Sheikh Huzaifa Portfolio | Web Developer — Thank You`.

The contact endpoint emails the full submitted name, email, phone, package, and project message to the owner, and sends the visitor a branded HTML confirmation. Both emails are sent over authenticated Gmail SMTP. The site does not send automatic WhatsApp messages: after submit it offers a prefilled WhatsApp link, and if email delivery fails it keeps both direct email and WhatsApp fallbacks.

### Future custom-domain redirect example (not enabled for the current Vercel URL)

`vercel.json` must remain valid JSON, which does not support comments. If a custom domain is added later, adapt this example and add the redirect object to its `redirects` array:

```json
{
  "source": "/:path*",
  "has": [{ "type": "host", "value": "www.example.com" }],
  "destination": "https://example.com/:path*",
  "permanent": false
}
```

## Submit the sitemap to Google Search Console

1. In Google Search Console, add the URL-prefix property `https://sheikh-huzaifa.vercel.app/` and verify it using one of Google's offered methods, such as uploading its HTML verification file to the deployed site.
2. Select the verified property, open **Sitemaps**, enter `sitemap.xml`, and submit it. Its full URL is `https://sheikh-huzaifa.vercel.app/sitemap.xml`.
3. Confirm the sitemap status, then use **URL Inspection** for the home and contact pages and request indexing if appropriate.

## Local preview

The active Laragon folder is `C:\laragon\www\sheikh-huzaifa`, served at `http://localhost/sheikh-huzaifa/`. Use HTTP locally. Vercel serves the same root files at the production domain root; page assets and the `api/contact` path are relative to that root.

## Notes

- The admin recipient emails are `lfsm.sheikhhuzaifa122@gmail.com` and `sheikh.developer77@gmail.com`; the public/display email is `sheikh.developer77@gmail.com`. SMTP environment variables and a valid Gmail App Password must be configured for emails to send.
- Local Laragon routes the form to `server/contact-handler.php`, which connects directly to Gmail SMTP and only returns success after Gmail accepts both messages. It reads credentials from Laragon's external `sendmail.ini`; those credentials are not part of this repository.
- Automatic WhatsApp notification requires a WhatsApp Business/Cloud API setup and approved template; currently visitors can send the inquiry themselves through the prefilled link.
- `.htaccess` is retained for local Apache and has no role in Vercel routing or headers. `server/contact-handler.php` remains as an inactive local legacy file.
