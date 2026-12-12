/** The one footer for every public page. Where the phone menu floats at the foot, it leaves room for it. */
export default function SubFooter() {
  const year = new Date().getFullYear()

  const links = [
    { label: 'Our Story', href: '/about' },
    { label: 'Studio', href: '/studio' },
    { label: 'Artist', href: '/art-and-the-artist' },
    { label: 'Contact', href: '/contact' },
    { label: 'Privacy', href: '/privacy' },
    { label: 'Shipping', href: '/shipping' },
  ]

  return (
    <footer data-nav-theme="light" className="relative border-t border-forest/10 bg-cream max-md:in-[main:has([data-site-dock])]:pb-20">
      <p className="px-6 py-10 text-center text-balance font-display text-2xl uppercase tracking-tighter text-forest/60 sm:text-3xl">
        Woven from heritage, designed for you.
      </p>

      <div className="border-t border-forest/10 px-6 py-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Brand */}
          <span className="font-display text-forest/60 text-2xl uppercase tracking-tighter whitespace-nowrap">
            The Grounded Co
          </span>

          {/* Links */}
          <nav className="flex flex-wrap items-center justify-center gap-x-6">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="inline-flex min-h-11 items-center font-sans font-bold text-forest/75 text-xs tracking-[0.2em] uppercase hover:text-forest transition-colors duration-200"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Copyright + Admin */}
          <div className="flex items-center gap-4">
            <span className="font-sans font-bold text-forest/75 text-xs tracking-wide">
              © {year} The Grounded Co. All rights reserved.
            </span>
            <a
              href="/admin/login"
              className="inline-flex min-h-11 items-center font-sans font-bold text-forest/75 text-xs tracking-[0.2em] uppercase hover:text-forest transition-colors duration-200"
            >
              Admin
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
