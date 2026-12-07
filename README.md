# Santalum Aroma — Coming Soon

An animated coming-soon page for Santalum Aroma® (Essence of Luxury Wood · Estd. 1985), a sandalwood jewellery
house from Channapatna. It opens on the product photo under the SANTALUM wordmark; below, real-time 3D pieces in
physically based sandalwood travel with the scroll, and the whole page switches between **Sandalwood**
(*Santalum album*) and **Red Sanders** (*Pterocarpus santalinus*).

Built with Next.js 16, React 19, Three.js / React Three Fiber, GSAP ScrollTrigger and Lenis.

## Page sections

1. Loader: the animated logo lockup (emblem draws, letters rise, tagline and "Estd. 1985")
2. Hero: "Jewellery time cannot repeat." over the **SANTALUM** wordmark and the product photo: a turned
   red sanders bowl of sandalwood powder, a 108-bead sandalwood mala, sticks and a bottle of Santalum
   sandalwood oil. Labels point to
   *Santalum album* (the contents) and *Pterocarpus santalinus* (the bowl)
3. From the heartwood: introduction with three facts
4. Two woods, one name: sticky section; scrolling moves the bracelet and the whole page from sandalwood to red sanders
5. Sandalwood in scripture: where sandalwood appears in scripture and rite (a Sanskrit subhashita, 1 Kings 10:11–12,
   Dhammapada 54, the Urs sandal ceremony, the Jain ashtaprakari puja)
6. Carvings, malas and jewellery: a first look at the client's pieces, in their own photographs (`public/pieces/`),
   in arch-topped frames, with no captions
7. Material, craft, restraint: principles and the five making steps
8. Heartwood, block and powder: both woods full height (grain, cut wood, powder; `public/material/`). The panel of
   the wood on show is wider; tapping a panel switches the page to that wood
9. Keep the box forever: keepsake box and the provenance record
10. Since 1985: the logo replays, with the founder's quote
11. Stay close to the material: "Join the Circle" sign-up form, in an arch-topped card
12. Footer

### The two woods (theme)

The page has two palettes, **Sandalwood** (gold) and **Red Sanders** (red), switched from the header. A tap
wipes the new colour across the page in a circle from the tap point (View Transitions). Two seconds after
each load the page switches to the other wood for three seconds, then switches back, once (skipped if the
visitor picks a wood first, scrolls away, or prefers reduced motion). In the hero, Sandalwood lights the bowl's
contents and Red Sanders lights the bowl. The 3D wood material follows the same switch.

### 3D pieces and motion

| Section | Piece |
| --- | --- |
| Intro, Two woods, sign-up | Bead bracelet with guru bead and silk tassel |
| Craft | Sandalwood band with gold inlay |
| Keepsake | Keepsake box (lid opens) |

The motion is driven by the scroll position, not by time: the piece rests while a section is read, and
between sections travels with the scroll along an arc, turning once when it crosses the screen. Products
hand over mid-way (one shrinks away while turning, the next grows in). Each section sets its piece and pose with
`data-product` and `data-pose`, and how early the piece arrives with `data-enter`.

The earrings model is still in `components/three/Products.tsx` but no longer on the page: the gallery shows the
client's real pieces instead.

### Type and shape

Gloock for display, Jost for text, EB Garamond italic for scripture, quotes and botanical names, Tiro Devanagari
Sanskrit for the inscription. Rectangles are sharp; portrait photographs and the sign-up card are arch-topped
(after the client's carved pendants and the temple arch); pills are kept for controls and buttons.

### Sanskrit inscription

Classical Sanskrit lines on sandalwood (no deities), in Tiro Devanagari Sanskrit, set as one ring of words in the
bracelet's own plane, so it tilts and turns with it (`components/three/Inscriptions.tsx`). It is tinted with the
wood on screen and appears wherever the bracelet does.

### Photographs

`public/pieces/` and `public/material/` are the client's product photographs, cropped and exported to WebP
(a 640px and a 1200px size). The one exception is the red sanders attar bottle (`vessel`), a three.js render:
`node scripts/bottle/render.js vessel && python3 scripts/bottle/vessel.py` turns, polishes and stages it.

### Hero image

The source is the client-supplied product image (`assets/hero-src/original.png`). Its amber dropper bottle is
replaced by a Santalum bottle: `scripts/bottle/plate.py` enlarges the photo to the page's 2048 × 1144 frame and
paints the dropper out (SAM finds it, LaMa fills the hole), `scripts/bottle/render.js` renders the bottle with
three.js (black glass, the emblem and SANTALUM / AROMA / SANDALWOOD OIL in gold foil, a gold collar and cap),
and `scripts/place-bottle.py` sets it into the bowl with its shadow. `scripts/cut-hero.py` then cuts out the
bowl and its contents (rembg isnet for the whole object, SAM for the bowl's wall), dropping the table. `scripts/bake-hero.py` bakes each wood's look from them into
`public/hero/` (`bg-*` a soft gradient in that wood's colours with the bowl's shadow; `fg-*` the bowl with that
wood's part lit), so switching wood only crossfades pictures.

The page palette is made of registered CSS colour properties, so when the wood changes every colour moves
together. A tap wipes the finished colours in as a circle; transitions are switched off during the wipe.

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
- Browsers without WebGL show the page without the 3D pieces; all content stays readable.
- Mobile uses fewer particles and a lower pixel ratio.
