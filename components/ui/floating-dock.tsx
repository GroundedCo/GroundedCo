"use client";

/**
 * Floating Dock (adapted from Aceternity UI), pinned to the top of the page.
 * Desktop: a dock whose icons swell as the pointer nears them; labels drop
 * below. Mobile: a pill with every item labelled, so nothing hides behind a
 * toggle, and a sage marker that slides to the current page.
 * Uses framer-motion (same library as `motion`) and lucide icons.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  type MotionValue,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type DockItem = {
  title: string;
  icon: React.ReactNode;
  href: string;
  /** Small maroon tag, e.g. "New", shown beside the item. */
  badge?: string | null;
};

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

export const FloatingDock = ({
  items,
  desktopClassName,
  mobileClassName,
}: {
  items: DockItem[];
  desktopClassName?: string;
  mobileClassName?: string;
}) => {
  return (
    <>
      <FloatingDockDesktop items={items} className={desktopClassName} />
      <FloatingDockMobile items={items} className={mobileClassName} />
    </>
  );
};

const Badge = ({ text, className }: { text: string; className?: string }) => (
  <span
    className={cn(
      "rounded-full bg-maroon px-1.5 py-0.5 font-sans text-[9px] font-bold uppercase leading-none tracking-[0.12em] text-cream shadow-sm",
      className,
    )}
  >
    {text}
  </span>
);

const FloatingDockMobile = ({ items, className }: { items: DockItem[]; className?: string }) => {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Site"
      className={cn(
        "flex items-center gap-1 rounded-full border border-cream/15 bg-forest/90 p-1 shadow-[0_14px_34px_-14px_rgba(1,71,46,0.7)] backdrop-blur-md md:hidden",
        className,
      )}
    >
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.title}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-11 items-center gap-2 rounded-full px-4 font-sans text-[11px] font-bold uppercase tracking-[0.18em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage",
              active ? "text-forest" : "text-cream/85 active:text-cream",
            )}
          >
            {active && (
              <motion.span
                layoutId="dock-mobile-marker"
                className="absolute inset-0 rounded-full bg-sage"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                aria-hidden="true"
              />
            )}
            <span className="relative h-4 w-4 shrink-0">{item.icon}</span>
            <span className="relative">{item.title}</span>
            {item.badge && !active && <Badge text={item.badge} className="relative -mr-1" />}
          </Link>
        );
      })}
    </nav>
  );
};

const FloatingDockDesktop = ({ items, className }: { items: DockItem[]; className?: string }) => {
  const mouseX = useMotionValue(Infinity);
  return (
    <motion.nav
      aria-label="Site"
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className={cn(
        "mx-auto hidden h-16 items-start gap-4 rounded-full border border-cream/15 bg-forest/90 px-4 pt-3 shadow-[0_20px_50px_-15px_rgba(1,71,46,0.6)] backdrop-blur-md md:flex",
        className,
      )}
    >
      {items.map((item) => (
        <IconContainer mouseX={mouseX} key={item.title} {...item} />
      ))}
    </motion.nav>
  );
};

function IconContainer({ mouseX, title, icon, href, badge }: DockItem & { mouseX: MotionValue<number> }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const active = isActive(pathname, href);

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  const spring = { mass: 0.1, stiffness: 150, damping: 12 };
  const size = useSpring(useTransform(distance, [-150, 0, 150], [40, 72, 40]), spring);
  const iconSize = useSpring(useTransform(distance, [-150, 0, 150], [20, 34, 20]), spring);

  const [hovered, setHovered] = useState(false);

  return (
    <Link
      href={href}
      aria-label={badge && !active ? `${title} (${badge})` : title}
      aria-current={active ? "page" : undefined}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className="rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
    >
      <motion.div
        ref={ref}
        style={{ width: size, height: size }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={cn(
          "relative flex aspect-square items-center justify-center rounded-full transition-colors",
          active ? "bg-sage text-forest" : "bg-cream/10 text-cream hover:bg-cream/20",
        )}
      >
        <AnimatePresence>
          {hovered && (
            <motion.div
              initial={{ opacity: 0, y: -8, x: "-50%" }}
              animate={{ opacity: 1, y: 0, x: "-50%" }}
              exit={{ opacity: 0, y: -2, x: "-50%" }}
              className="absolute left-1/2 top-full mt-2 w-fit whitespace-pre rounded-full bg-cream px-3 py-1 font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-forest shadow-md"
            >
              {title}
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div style={{ width: iconSize, height: iconSize }} className="flex items-center justify-center">
          {icon}
        </motion.div>
        {badge && !active && <Badge text={badge} className="absolute -right-3 -top-1.5" />}
      </motion.div>
    </Link>
  );
}

export default FloatingDock;
