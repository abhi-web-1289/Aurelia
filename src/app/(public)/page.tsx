import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Compass,
  Handshake,
  KeyRound,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { ScrollMorphHero } from "@/components/home/scroll-morph-hero";
import { ValuationForm } from "@/components/home/valuation-form";
import { PropertyCard } from "@/components/property/property-card";
import { Button } from "@/components/ui/button";
import {
  getAdvisors,
  getFeaturedListings,
  getHeroShowcase,
  getNeighborhoodShowcase,
  getPublicStats,
} from "@/server/queries/listings";
import { formatBDTShort, initials } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "EstateX — Luxury homes in Dhaka & Chattogram" },
  description:
    "Browse verified luxury residences, private estates and landmark developments across Dhaka and Chattogram with EstateX.",
};

const milestones = [
  { value: "18", label: "Years in Bangladesh" },
  { value: "৳420 Cr+", label: "Sales volume" },
  { value: "98%", label: "Client satisfaction" },
  { value: "24h", label: "Valuation response" },
];

const differences = [
  {
    index: "01",
    title: "Off-market access",
    body: "Nearly a third of our sales never reach a public listing. Our network opens those doors first.",
    icon: KeyRound,
  },
  {
    index: "02",
    title: "Honest valuation",
    body: "Data-led pricing and candid advice, so you sell at the right number — not just a flattering one.",
    icon: Compass,
  },
  {
    index: "03",
    title: "White-glove service",
    body: "Staging, photography, legal and relocation handled end to end by one dedicated advisor.",
    icon: Handshake,
  },
];

const services = [
  {
    index: "01",
    title: "Buy",
    body: "A private search shaped around how you actually live — with tours, negotiation and closing managed for you.",
    href: "/properties",
    cta: "Browse homes",
    icon: Building2,
  },
  {
    index: "02",
    title: "Sell",
    body: "Editorial photography, targeted marketing and expert pricing to achieve the strongest result, discreetly.",
    href: "#valuation",
    cta: "Get a valuation",
    icon: BadgeCheck,
  },
  {
    index: "03",
    title: "Invest",
    body: "Portfolio strategy, yield analysis and acquisition support for investors building lasting property wealth.",
    href: "#advisors",
    cta: "Speak with us",
    icon: TrendingUp,
  },
];

const testimonials = [
  {
    quote:
      "They found us a duplex penthouse in Gulshan 2 we hadn't even known was on the market. Every verification and deed transfer was handled with extraordinary care.",
    name: "Tanvir & Nusrat Rahman",
    detail: "Bought · Gulshan 2, Dhaka",
  },
  {
    quote:
      "Our Khulshi Hills villa sold above asking in twelve days. Transparent valuation and trustworthy buyers made all the difference.",
    name: "Farhan Ahmed Chowdhury",
    detail: "Sold · Khulshi, Chattogram",
  },
  {
    quote:
      "Calm, precise and compliant with Bangladesh Bank remittance guidelines. EstateX made our NRB estate investment in Banani effortless.",
    name: "Dr. Sabrina Hossain",
    detail: "NRB investor · Banani, Dhaka",
  },
];

export default async function HomePage() {
  const [stats, featured, neighborhoods, advisors, heroCards] =
    await Promise.all([
      getPublicStats(),
      getFeaturedListings(3),
      getNeighborhoodShowcase(),
      getAdvisors(8),
      getHeroShowcase(),
    ]);

  return (
    <main>
      <ScrollMorphHero
        listingCount={stats.listings}
        neighborhoodCount={stats.neighborhoods}
        cards={heroCards}
      />

      <section className="border-b border-outline-variant bg-white/60">
        <div className="mx-auto grid w-full max-w-[1400px] grid-cols-2 gap-6 px-5 py-10 sm:px-8 lg:grid-cols-4 lg:px-12">
          {milestones.map((milestone) => (
            <div key={milestone.label}>
              <p className="font-display text-3xl leading-none sm:text-4xl">
                {milestone.value}
              </p>
              <p className="mt-2 text-[0.62rem] uppercase tracking-[0.18em] text-secondary">
                {milestone.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="listings" className="bg-surface py-20 sm:py-24">
        <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="eyebrow">Featured residences</span>
              <h2 className="mt-4 max-w-2xl text-4xl leading-tight sm:text-5xl">
                Homes worth <em className="italic text-tertiary">the wait.</em>
              </h2>
            </div>
            <div className="flex flex-wrap gap-2 text-[0.64rem] font-semibold uppercase tracking-[0.14em]">
              {[
                { label: "All", href: "/properties" },
                { label: "For sale", href: "/properties?purpose=SALE" },
                { label: "For rent", href: "/properties?purpose=RENT" },
                { label: "New", href: "/properties?purpose=NEW" },
              ].map((tab) => (
                <Link
                  key={tab.label}
                  href={tab.href}
                  className="rounded-full border border-outline-variant bg-white px-4 py-2 text-secondary transition-colors hover:border-primary hover:text-primary"
                >
                  {tab.label}
                </Link>
              ))}
            </div>
          </div>

          {featured.length > 0 ? (
            <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {featured.map((listing) => (
                <PropertyCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-[22px] border border-dashed border-outline-variant bg-white/60 p-10 text-center">
              <p className="font-display text-2xl">
                The collection is being prepared.
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-secondary">
                New residences are published after verification. Check back
                shortly or speak with an advisor about off-market homes.
              </p>
            </div>
          )}

          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button href="/properties" size="lg">
              Explore the full catalog
              <ArrowRight className="size-4" />
            </Button>
            <Button href="#valuation" variant="ghost" size="lg">
              Talk to an advisor
            </Button>
          </div>
        </div>
      </section>

      <section
        id="about"
        className="border-y border-outline-variant bg-surface-container-low py-20 sm:py-24"
      >
        <div className="mx-auto grid w-full max-w-[1400px] items-center gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:px-12">
          <div className="relative grid grid-cols-2 gap-4">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-surface-container">
              <Image
                src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80"
                alt="Interior of a signature EstateX residence"
                fill
                sizes="(min-width: 1024px) 25vw, 45vw"
                className="object-cover"
              />
            </div>
            <div className="relative mt-10 aspect-[4/5] overflow-hidden rounded-[24px] bg-surface-container">
              <Image
                src="https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=80"
                alt="Architectural detail of a luxury home"
                fill
                sizes="(min-width: 1024px) 25vw, 45vw"
                className="object-cover"
              />
            </div>
            <div className="absolute left-1/2 top-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/60 bg-primary text-center text-surface shadow-float">
              <div>
                <p className="font-display text-2xl leading-none">18</p>
                <p className="mt-1 text-[0.5rem] uppercase tracking-[0.16em] text-white/60">
                  Years of craft
                </p>
              </div>
            </div>
          </div>

          <div>
            <span className="eyebrow">The EstateX difference</span>
            <h2 className="mt-4 text-4xl leading-tight sm:text-5xl">
              A calmer way to buy, sell and{" "}
              <em className="italic text-tertiary">invest.</em>
            </h2>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-secondary sm:text-base">
              We are a small team of advisors who treat every property like a
              work of art and every client like family. No pressure, no noise —
              just honest guidance and exceptional access.
            </p>

            <div className="mt-8 space-y-5">
              {differences.map((item) => (
                <div key={item.index} className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full border border-outline-variant bg-white text-tertiary">
                    <item.icon className="size-5" strokeWidth={1.7} />
                  </span>
                  <div>
                    <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-tertiary">
                      {item.index}
                    </p>
                    <h3 className="mt-1 font-display text-xl leading-tight">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-secondary">
                      {item.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <Button href="#advisors" className="mt-8">
              Meet our advisors
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </section>

      <section id="neighborhoods" className="bg-surface py-20 sm:py-24">
        <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="eyebrow">Neighborhoods</span>
              <h2 className="mt-4 max-w-2xl text-4xl leading-tight sm:text-5xl">
                Know the <em className="italic text-tertiary">address</em>{" "}
                before the house.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-secondary">
              Every great home begins with a great street. Explore the places
              our clients love most.
            </p>
          </div>

          {neighborhoods.length > 0 ? (
            <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {neighborhoods.map((neighborhood) => (
                <Link
                  key={neighborhood.id}
                  href={`/properties?neighborhood=${neighborhood.id}`}
                  className="group rounded-[22px] border border-outline-variant bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
                        {neighborhood.region}
                      </p>
                      <h3 className="mt-2 font-display text-2xl leading-tight">
                        {neighborhood.name}
                      </h3>
                    </div>
                    <span className="grid size-9 place-items-center rounded-full border border-outline-variant text-secondary transition-colors group-hover:border-tertiary group-hover:text-tertiary">
                      <ArrowRight className="size-4" />
                    </span>
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-outline-variant pt-4 text-xs text-secondary">
                    <span>
                      {neighborhood.count} residence
                      {neighborhood.count === 1 ? "" : "s"}
                    </span>
                    {neighborhood.avgPrice ? (
                      <span>Avg {formatBDTShort(neighborhood.avgPrice)}</span>
                    ) : (
                      <span>Price on request</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-10 text-sm text-secondary">
              Neighborhood guides will appear here once published.
            </p>
          )}
        </div>
      </section>

      <section
        id="services"
        className="border-y border-outline-variant bg-surface-container-low py-20 sm:py-24"
      >
        <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <span className="eyebrow">Services</span>
          <h2 className="mt-4 text-4xl leading-tight sm:text-5xl">
            Every step, <em className="italic text-tertiary">handled.</em>
          </h2>

          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {services.map((service) => (
              <article
                key={service.index}
                className="flex flex-col rounded-[22px] border border-outline-variant bg-white p-7 shadow-soft"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
                    {service.index}
                  </span>
                  <span className="grid size-10 place-items-center rounded-full bg-surface-container text-primary">
                    <service.icon className="size-5" strokeWidth={1.7} />
                  </span>
                </div>
                <h3 className="mt-6 font-display text-3xl leading-tight">
                  {service.title}
                </h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-secondary">
                  {service.body}
                </p>
                <Link
                  href={service.href}
                  className="mt-6 inline-flex items-center gap-2 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-primary transition-colors hover:text-tertiary"
                >
                  {service.cta}
                  <ArrowRight className="size-4" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        id="valuation"
        className="bg-deep-black py-20 text-white sm:py-24"
      >
        <div className="mx-auto grid w-full max-w-[1400px] items-start gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_0.9fr] lg:px-12">
          <div>
            <span className="eyebrow">Complimentary valuation</span>
            <h2 className="mt-4 max-w-xl text-4xl leading-tight sm:text-5xl">
              What is your home <em className="italic text-tertiary">really</em>{" "}
              worth?
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/60 sm:text-base">
              Receive a private, data-backed estimate from a senior advisor
              within 24 hours. No obligation, no hard sell.
            </p>

            <ol className="mt-8 space-y-4">
              {[
                "Share a few details about your property",
                "An advisor reviews comparable sales and demand",
                "Receive your tailored valuation report",
              ].map((step, index) => (
                <li
                  key={step}
                  className="flex items-center gap-4 text-sm text-white/70"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-white/20 text-[0.68rem] font-semibold text-tertiary">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>

            <div className="mt-8 flex items-center gap-3 text-[0.68rem] uppercase tracking-[0.16em] text-white/40">
              <ShieldCheck className="size-4 text-tertiary" />
              Your details stay private with our advisory team.
            </div>
          </div>

          <div className="rounded-[26px] bg-white p-6 text-on-surface shadow-float sm:p-8">
            <h3 className="font-display text-2xl leading-tight">
              Request your valuation
            </h3>
            <p className="mt-1 text-xs text-secondary">
              Takes less than a minute.
            </p>
            <div className="mt-6">
              <ValuationForm />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-surface py-20 sm:py-24">
        <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <span className="eyebrow">Client stories</span>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {testimonials.map((testimonial) => (
              <figure
                key={testimonial.name}
                className="flex flex-col rounded-[22px] border border-outline-variant bg-white p-7 shadow-soft"
              >
                <blockquote className="flex-1 font-display text-xl leading-snug text-on-surface">
                  “{testimonial.quote}”
                </blockquote>
                <figcaption className="mt-6 border-t border-outline-variant pt-4">
                  <p className="text-sm font-semibold">{testimonial.name}</p>
                  <p className="mt-1 text-[0.68rem] uppercase tracking-[0.12em] text-secondary">
                    {testimonial.detail}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section
        id="advisors"
        className="border-t border-outline-variant bg-surface-container-low py-20 sm:py-24"
      >
        <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="eyebrow">Advisors</span>
              <h2 className="mt-4 text-4xl leading-tight sm:text-5xl">
                The people behind{" "}
                <em className="italic text-tertiary">the keys.</em>
              </h2>
            </div>
            <Button href="/register" variant="ghost">
              Join the network
              <ArrowRight className="size-4" />
            </Button>
          </div>

          {advisors.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {advisors.map((advisor) => (
                <article key={advisor.id}>
                  <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-surface-container">
                    {advisor.photoUrl ? (
                      <Image
                        src={advisor.photoUrl}
                        alt={advisor.name}
                        fill
                        sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 90vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="grid h-full place-items-center font-display text-4xl text-tertiary">
                        {initials(advisor.name)}
                      </div>
                    )}
                    {advisor.email ? (
                      <a
                        href={`mailto:${advisor.email}`}
                        className="absolute inset-x-3 bottom-3 flex items-center justify-between rounded-xl bg-white/90 px-4 py-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-primary backdrop-blur transition-colors hover:bg-white"
                      >
                        Contact
                        <ArrowRight className="size-3.5" />
                      </a>
                    ) : null}
                  </div>
                  <h3 className="mt-4 font-display text-xl leading-tight">
                    {advisor.name}
                  </h3>
                  <p className="mt-1 text-[0.66rem] uppercase tracking-[0.12em] text-secondary">
                    {advisor.title ?? "Property advisor"}
                    {advisor.region ? ` · ${advisor.region}` : ""}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-10 text-sm text-secondary">
              Our advisor directory will appear here once seeded.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
