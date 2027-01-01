# Spatial partners on the website: design

**Why.** Visitors should see which studios are registered with Grounded, and each studio should get a page good enough to send to its own clients. That page is also a reason to register.

**What visitors get**
- `/partners`: every partner shown. On computers, tall photo panels side by side; pointing at one widens it. Past four they wrap into rows. On phones, a shelf of books: one partner open, the rest closed to spines on the right; tapping a spine opens it. Past four it scrolls sideways.
- `/partners/<studio>`: name, practice, city, latest project, introduction, sideways gallery of their work, "Made with Grounded" (photo or video, and the rug), and contact details to use or copy. No enquiry form: contact goes straight to the studio.
- The photo clicked grows into the top of the partner's page. All motion is off for reduced motion.
- Links in the footer and on the registry page, there only while at least one partner is shown.

**What the team gets.** Admin, Spatial Partners, "On the website": add (also from a registration), edit, order, remove. Studios stay saved, and a tick beside each business name shows or hides it at once, without opening the form. A partner appears only when switched on and complete: name, practice, introduction, photo and one contact. Work and the Grounded project are optional and leave no gap.

**Approaches** (chosen by the user from playable mockups in `mockups/partners/`)
1. *Directory.* A table; most businesslike.
2. *Showcase (chosen).* Side-by-side panels on computers, a bookshelf on phones, as in `mockups/partners/showcase.html`. A large partner over a name grid was the other phone layout considered.
3. *Floor plan.* Most distinctive, but drawn for a fixed number of partners.

**Data** is JSON in `site_pages` (slug `partners-showcase`), like Founders and Snowfall, so no database change. That table is publicly readable, so hidden drafts are not secret. Each save re-reads the list and changes only the partner edited. A studio's address is fixed when it is first saved, so shared links keep working.

**Not included.** Partner logins, rates or plans, enquiry forms.
