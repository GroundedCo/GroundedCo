# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: homeowners in India** furnishing a room, choosing a rug as a lasting piece rather than a quick décor purchase. They browse, preview, and either buy a ready piece or commission a custom one.
- **Secondary: trade (Spatial Partners)** — architects, interior designers and spatial studios who register for priority One-of-1 previews, bespoke commissions and material dossiers.
- **Internal: the Grounded team**, who run products, orders, invoices, consultations, partner bids, carousel, site pages and Studio templates/colours through `/admin`.

## Product Purpose

Grounded (The Grounded Company, thegrounded.co.in) sells handcrafted rugs woven by artisans in India and lets customers design their own. Success is a visitor either checking out a ready rug, sending a Studio design for a custom quotation, or booking a consultation.

## Positioning

Two equal pillars, held together:

1. **Artisan heritage** — every rug is handmade in India from natural fibres, rooted in traditional techniques.
2. **Design-your-own** — the Studio lets a customer pick a heritage pattern (or trace a photo of their own rug), colour it from Grounded's yarn palette, preview it in their room (AR), and send it to be woven.

Neither pillar should be presented without the other carrying weight on primary surfaces.

## Operating Context

- **Shop:** featured products and carousel (from Supabase, with static fallbacks), product modal, checkout per product, Razorpay payment, order confirmation.
- **One-of-1 pieces:** unique single rugs that cannot be reordered; enquiries go through a dedicated inquiry flow.
- **Studio (`/studio`):** choose pattern or upload own-rug photo → colour → preview (including AR via model-viewer) → enquiry for a custom quotation.
- **Consult (`/consult`):** customer shares their space and preferences for a personal rug consultation.
- **Spatial Partner Registry (`/spatial-partners`):** private trade directory sign-up.
- **Content pages:** About, Contact, Shipping, Privacy, care guide; About content is editable from admin.
- **Admin (`/admin`):** operational back office; an Operate surface, not a marketing one.

## Capabilities and Constraints

- Stack: Next.js 16 (App Router, Turbopack; APIs differ from older Next — check `node_modules/next/dist/docs/`), React 19, Tailwind CSS v4 (`@theme` in `app/globals.css`, no tailwind.config), shadcn (radix-nova style, lucide icons), Framer Motion + GSAP, three.js, Supabase, Razorpay, Microsoft Clarity analytics.
- Delivery is **India-only** for now; prices in INR.
- Terminology in use: "One-of-1", "Spatial Partner", "the Studio", "Grounded".

## Brand Commitments

- Name: **Grounded** / **The Grounded Company**. Tagline in use: "Handcrafted Rugs Rooted in Tradition".
- Voice in existing copy: calm, warm, grounded; short declaratives ("A home that is… perfectly grounded."), story of heritage meeting modern design.

## Evidence on Hand

Copy may state as fact:

- Rugs are **handmade in India** by artisans.
- **Natural fibres only** (no synthetic pile).
- **Ships within India only.**
- Some pieces are **one-of-one** and cannot be reordered.

Real assets: product photography and data in Supabase; hero room photography (`public/images/hero-*`); wool-process and yarn imagery (`public/images/wool_process`, `public/images/yarn`); `Shadow.mp4`.

Not on hand — never fabricate: customer testimonials, review counts or star ratings, press mentions, artisan names/villages/counts, weaving-time or knot-count figures, certifications, or return/warranty terms beyond what the Shipping page states.

## Product Principles

1. **Craft and choice carry equal weight.** Heritage is the reason to trust; the Studio is the reason to act.
2. **Homeowner first.** Primary surfaces speak to someone furnishing their own home; trade gets its own door, not the front one.
3. **Truth over flourish.** Only confirmed facts in copy; scarcity (One-of-1) is real and stated plainly, never manufactured.
4. **Every path ends in a person or a purchase** — checkout, quotation, or consultation; never a dead end.
5. **Admin is a tool.** Back-office screens optimise for speed and clarity, not brand theatre.
