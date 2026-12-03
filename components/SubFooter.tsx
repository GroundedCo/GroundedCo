/** `transparent` lets a page's own backdrop show through (the Studio). */
export default function SubFooter({ transparent = false }: { transparent?: boolean } = {}) {
  const year = new Date().getFullYear()

  const links = [
    { label: 'About', href: '/about' },
    { label: 'Studio', href: '/studio' },
    { label: 'Contact', href: '/contact' },
    { label: 'Privacy', href: '/privacy' },
    { label: 'Shipping', href: '/shipping' },
  ]

  return (
    <footer data-nav-theme="light" className={`relative py-8 px-6 border-t border-forest/10 ${transparent ? 'bg-transparent' : 'bg-cream'}`}>
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand */}
        <span className="font-display text-forest/60 text-2xl uppercase tracking-tighter">
          Grounded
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
            © {year} Grounded. All rights reserved.
          </span>
          <a
            href="/admin/login"
            className="inline-flex min-h-11 items-center font-sans font-bold text-forest/75 text-xs tracking-[0.2em] uppercase hover:text-forest transition-colors duration-200"
          >
            Admin
          </a>
        </div>
      </div>
    </footer>
  )
}
