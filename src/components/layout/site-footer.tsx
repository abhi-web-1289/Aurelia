import Link from "next/link";
import { NewsletterForm } from "@/components/home/newsletter-form";

const columns = [
  {
    title: "Explore",
    links: [
      { label: "Residences", href: "/properties" },
      { label: "Featured homes", href: "/#listings" },
      { label: "Neighborhoods", href: "/#neighborhoods" },
      { label: "Services", href: "/#services" },
    ],
  },
  {
    title: "Portals",
    links: [
      { label: "Buyer portal", href: "/login" },
      { label: "Seller workspace", href: "/login" },
      { label: "Admin operations", href: "/login" },
      { label: "Create account", href: "/register" },
    ],
  },
  {
    title: "Contact",
    links: [
      { label: "+880 (2) 988-1234", href: "tel:+88029881234" },
      { label: "hello@estatex.estate", href: "mailto:hello@estatex.estate" },
      { label: "Road 79, Gulshan 2, Dhaka 1212", href: "/#about" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-deep-black text-white">
      <div className="mx-auto w-full max-w-[1400px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <span className="eyebrow">Stay in the know</span>
            <h2 className="mt-4 max-w-xl text-4xl leading-tight sm:text-5xl">
              New residences, <em className="italic text-tertiary">before</em>{" "}
              the market.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/60">
              Private previews, off-market opportunities and calm market notes
              from our advisory team.
            </p>
            <div className="mt-7">
              <NewsletterForm />
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            {columns.map((column) => (
              <div key={column.title}>
                <h3 className="text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-2.5 text-xs text-white/60">
                  {column.links.map((link) => (
                    <li key={`${column.title}-${link.label}`}>
                      <Link
                        href={link.href}
                        className="transition-colors hover:text-white"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <p
          aria-hidden
          className="mt-16 select-none font-display text-[clamp(4rem,16vw,13rem)] leading-none tracking-tight text-white/5"
        >
          EstateX
        </p>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-[0.66rem] uppercase tracking-[0.16em] text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 EstateX Bangladesh. All rights reserved.</span>
          <div className="flex gap-5">
            <Link
              href="/properties"
              className="transition-colors hover:text-white"
            >
              Properties
            </Link>
            <Link href="/login" className="transition-colors hover:text-white">
              Client portal
            </Link>
            <Link href="/#about" className="transition-colors hover:text-white">
              About
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
