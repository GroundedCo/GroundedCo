"use client";

/**
 * Floating Dock (adapted from Aceternity UI).
 * Desktop: a dock whose icons swell as the pointer nears them; labels drop
 * below. Mobile: a glass pill with every item labelled, so nothing hides behind
 * a toggle, and a sage marker on the current page. `compact` folds the phone
 * labels away, leaving the icons.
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
  /** Used in the phone menu, where space is tight. */
  shortTitle?: string;
  icon: React.ReactNode;
  href: string;
  /** Small maroon tag, e.g. "New", shown beside the item. */
  badge?: string | null;
};

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

export const FloatingDock = ({
  items,
  compact = false,
  desktopClassName,
  mobileClassName,
}: {
  items: DockItem[];
  compact?: boolean;
  desktopClassName?: string;
  mobileClassName?: string;
}) => {
  return (
    <>
      <FloatingDockDesktop items={items} className={desktopClassName} />
      <FloatingDockMobile items={items} compact={compact} className={mobileClassName} />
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

const FloatingDockMobile = ({
  items,
  compact,
  className,
}: {
  items: DockItem[];
  compact: boolean;
  className?: string;
}) => {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Site"
      data-snow-ledge=""
      className={cn(
        "flex items-center rounded-full border border-cream/20 bg-forest/85 p-1 shadow-[0_14px_34px_-10px_rgba(1,71,46,0.7),inset_0_1px_0_rgba(254,250,224,0.14)] backdrop-blur-xl backdrop-saturate-150 md:hidden",
        className,
      )}
    >
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.title}
            href={item.href}
            aria-label={item.badge && !active ? `${item.title} (${item.badge})` : item.title}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center rounded-full font-sans text-[11px] font-bold uppercase tracking-[0.12em] transition-[height,padding,color] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage",
              compact ? "h-11 px-5" : "h-12 px-2.5 min-[360px]:px-3.5",
              active ? "text-forest" : "text-cream active:text-sage",
            )}
          >
            {active && (
              <motion.span
                layoutId="dock-mobile-marker"
                layoutDependency={pathname}
                className="absolute inset-0 rounded-full bg-sage"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                aria-hidden="true"
              />
            )}
            <span className="relative h-5 w-5 shrink-0">
              {item.icon}
              {/* Stands in for the tag on narrow phones, and while the labels are folded away */}
              {item.badge && !active && (
                <span
                  className={cn(
                    "absolute -right-1 -top-1 h-2 w-2 rounded-full bg-maroon ring-1 ring-cream/70 transition-opacity duration-300",
                    compact ? "opacity-100" : "opacity-0 max-[379px]:opacity-100",
                  )}
                />
              )}
            </span>
            <span
              className={cn(
                "relative grid transition-[grid-template-columns,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]",
                compact ? "grid-cols-[0fr] opacity-0" : "grid-cols-[1fr] opacity-100",
              )}
            >
              <span className="flex min-w-0 items-center gap-1.5 overflow-hidden whitespace-nowrap">
                <span className="pl-1.5">{item.shortTitle ?? item.title}</span>
                {item.badge && !active && <Badge text={item.badge} className="max-[379px]:hidden" />}
              </span>
            </span>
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
      data-snow-ledge=""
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
