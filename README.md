# Santalum Maison — Coming Soon

An animated, 3D coming-soon page for Santalum Maison. A real-time WebGL billet of
sandalwood (procedural wood-grain shader, 21 orbiting beads, aroma particles) moves
through the page as you scroll and transforms between **red sandalwood**
(*Pterocarpus santalinus*) and **white sandalwood** (*Santalum album*).

Built with Next.js 16, React 19, Three.js / React Three Fiber, GSAP ScrollTrigger and Lenis.

## Page sections

1. Loader: the Santalum tree emblem grows in
2. Hero: "Objects Time Cannot Repeat." with a Red / White wood switch
3. From the Heartwood: introduction
4. Two Woods. One Name.: a sticky scroll section that morphs red → white with the facts side by side
5. Material · Craft · Restraint
6. Objects for Everyday Rituals: the five collections
7. From Piece to Object: Select → Shape → Finish → Inspect → Present
8. Know What You Hold: provenance record
9. Founder quote
10. Stay Close to the Material: "Join the Circle" sign-up form
11. Footer

All copy lives in [`lib/content.ts`](lib/content.ts).

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build check
```

## Deploy on Vercel

1. Go to https://vercel.com/new and import `santalum-coming-soon-3d` from GitHub.
2. Framework preset: **Next.js** (auto-detected). Keep the default build settings.
3. Add the environment variables below (all are optional), then click **Deploy**.
4. Every push to `main` redeploys production. Every other branch gets a preview URL.
5. To use a custom domain, open **Settings → Domains**, add the domain and set the DNS records Vercel shows.

## Environment variables

| Name | Example | What it does |
| --- | --- | --- |
| `NEXT_PUBLIC_LAUNCH_DATE` | `2027-02-14T10:00:00+05:30` | Shows a countdown in the hero. Leave it empty to show "The Maison is opening soon" instead. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | `hello@example.com` | Email link in the footer |
| `NEXT_PUBLIC_WHATSAPP` | `919800000000` | WhatsApp link (digits only, with country code) |
| `NEXT_PUBLIC_INSTAGRAM` | `https://instagram.com/...` | Instagram link |
| `NEXT_PUBLIC_LINKEDIN` | `https://linkedin.com/company/...` | LinkedIn link |
| `CIRCLE_WEBHOOK_URL` | `https://script.google.com/...` | Where "Join the Circle" sign-ups are sent, as a JSON POST of `{ firstName, email, whatsapp, source, at }`. Works with a Google Apps Script web app writing to a Sheet, Zapier/Make, Formspree, etc. |

> **Important:** if `CIRCLE_WEBHOOK_URL` is not set, sign-ups are only written to the
> Vercel function logs (Project → Logs, search `[circle]`). Set it before sharing the page.

`NEXT_PUBLIC_*` variables are baked in at build time, so redeploy after changing them.

## Accessibility & performance

- `prefers-reduced-motion` disables smooth scrolling, spin and particle drift.
- Browsers without WebGL get a static warm gradient; all content stays readable.
- Mobile uses fewer particles and a lower pixel ratio.
