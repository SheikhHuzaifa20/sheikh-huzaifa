# Sheikh Huzaifa Portfolio

## Final project layout

```text
portfolio/
├── index.html
├── contact.html
├── 404.html
├── .htaccess
├── .gitattributes
├── robots.txt
├── sitemap.xml
├── site.webmanifest
├── README.md
├── .vscode/settings.json          # preserved: Laragon Live Server port 5502
├── assets/
│   ├── css/style.css
│   ├── js/main.js
│   ├── js/site.config.js
│   ├── images/                    # only images referenced by the pages/manifest
│   └── fonts/                     # no local fonts are referenced; Google Fonts is remote
└── server/contact-handler.php
```

## Local preview

Laragon's default Apache document root is `C:\laragon\www`, so this folder is served at `http://localhost/portfolio/`. Open `http://localhost/portfolio/` and `http://localhost/portfolio/contact.html` using **HTTP**, not HTTPS. Local Laragon has no TLS certificate for `localhost`; HTTPS can show `ERR_SSL_PROTOCOL_ERROR`. The `.htaccess` contains no active redirect.

## Before production

- Replace `[DOMAIN-TO-CONFIRM]` / `[DOMAIN TO CONFIRM]` with the verified domain in both page canonical and OG metadata, `robots.txt`, and `sitemap.xml`.
- Confirm the receiving email and WhatsApp number in `assets/js/site.config.js`.
- Add verified GitHub, LinkedIn, and Fiverr/Upwork links.
- Confirm project links and that the package scope/prices are accurate.
- `formEndpoint` points to `server/contact-handler.php`. Laragon's current `sendmail.ini` targets Gmail but has empty SMTP authentication fields; test messages were discarded with “Mail Sender's Email is empty.” The handler now returns HTTP 503 instead of falsely reporting delivery. Configure `auth_username` with the confirmed sending Gmail account, `auth_password` with its Gmail App Password, and `force_sender` with that account in `C:\laragon\bin\sendmail\sendmail.ini`. Then restart Laragon Apache and verify inbox delivery for both the owner notification and client thank-you email.
- Automatic WhatsApp notification requires Meta WhatsApp Cloud API credentials and an approved template configured in the PHP server environment (`WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME`, and optionally `WHATSAPP_TEMPLATE_LANGUAGE` / `WHATSAPP_GRAPH_API_VERSION`). Without these, the contact success state offers a prefilled WhatsApp message for the visitor to send manually; the site does not claim an automatic WhatsApp delivery.
- Turn on HTTPS at the production host first. Only then edit the commented production redirect/HSTS examples in `.htaccess`; any redirect example uses temporary `302` until confirmed.

## Asset and folder notes

Only page-referenced images are kept in `assets/images/`. No local font file is referenced by the current CSS; the existing Plus Jakarta Sans and Inter links load from Google Fonts. Unused original template files and the nested project copy are preserved in `C:\laragon\portfolio_unused`, outside the served `www` tree. The original nested `.git` directory was moved intact to this project root; history was not rewritten and no commit was made. The favicon at `assets/images/favicon.png` is the transparent SH monogram derived from the supplied SH logo.
