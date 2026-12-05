# Santalum Aroma — Coming Soon

An animated, 3D coming-soon page for Santalum Aroma® (Essence of Luxury Wood · Estd. 1985), a sandalwood jewellery house. A photoreal, real-time 3D sandalwood bracelet (physically based wood with an oiled
clear-coat finish, gold rondelles, a guru bead and a 140-thread silk tassel, lit by a studio
environment) moves through the page as you scroll and switches between **Red Sandalwood**
(*Pterocarpus santalinus*) and **Classic Sandalwood** (*Santalum album*), the "dual switch" in the project scope.

Built with Next.js 16, React 19, Three.js / React Three Fiber, GSAP ScrollTrigger and Lenis.

## Page sections

1. Loader: animated logo lockup. The emblem outline draws itself, the gold fills in, the letters rise, then the tagline and "Estd. 1985" appear
2. Hero: "Jewellery Time Cannot Repeat." with a Red / Classic wood switch
3. From the Heartwood: introduction
4. Two Woods. One Name.: a sticky scroll section that morphs red → classic with the facts side by side
5. Material · Craft · Restraint
6. Made to Be Worn: the jewellery collections
7. From Piece to Object: Select → Shape → Finish → Inspect → Present
8. Know What You Hold: provenance record
9. Since 1985: the animated logo replays as you scroll in (the bracelet steps aside)
10. Founder quote
11. Stay Close to the Material: "Join the Circle" sign-up form
12. Footer

New sections from the brand building document: **Why we exist / Mission / Core principles / Positioning / Narrative**, **Design philosophy + Product architecture (five levels)** and **Packaging philosophy**.

### 3D products by section

| Section | Piece |
| --- | --- |
| Hero, intro, Two Woods, vision & mission, design philosophy, making, sign-up | Bead bracelet with guru bead and silk tassel |
| Principles, founder | Sandalwood band with gold inlay and liner |
| Collections | Pair of drop earrings |
| Packaging, provenance | Keepsake box (lid opens to show velvet lining and beads) |

Each section picks its piece with `data-product` (and position with `data-pose`) in `app/page.tsx`. All pieces share the same wood material, so the Red ↔ Classic switch applies to every one.

**Theme and inscriptions:** the page is a light beige theme (ink text on warm beige, ivory panels, deep gold). Behind the 3D piece, two faint rings of Devanagari turn slowly in opposite directions: classical Sanskrit lines on sandalwood (no deities), set in Tiro Devanagari Sanskrit (`components/three/Inscriptions.tsx`).

Also: the hero carries **"From the Land of Toys, Channapatna"**, and a **Sacred across faiths** section explains why sandalwood is precious in Hindu, Muslim, Christian, Buddhist and Jain traditions. Classic Sandalwood leads throughout; red sandalwood is called **Red Sanders Wood**.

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
| `NEXT_PUBLIC_LAUNCH_DATE` | `2027-02-14T10:00:00+05:30` | Shows a countdown in the hero. Leave it empty to show "Santalum Aroma opens soon" instead. |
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
