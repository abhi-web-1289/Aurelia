import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Check,
  Heart,
  Mail,
  MapPin,
  Phone,
  Ruler,
  ShieldCheck,
} from "lucide-react";
import { Gallery } from "@/components/property/gallery";
import { PropertyCard } from "@/components/property/property-card";
import { TourForm } from "@/components/property/tour-form";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/server/auth/dal";
import { toggleSavedAction } from "@/server/actions/saved";
import { getFeaturedListings, getListingById } from "@/server/queries/listings";
import { formatBDT, formatNumber, titleCase } from "@/lib/format";
import { LISTING_PURPOSES } from "@/lib/constants";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListingById(id);

  if (!listing || listing.moderationStatus !== "APPROVED") {
    return {
      title: "Property not found",
      robots: { index: false, follow: false },
    };
  }

  const description = listing.description.slice(0, 160);
  const absoluteImage =
    listing.imageUrl && /^https?:\/\//.test(listing.imageUrl)
      ? listing.imageUrl
      : undefined;

  return {
    title: listing.title,
    description,
    openGraph: {
      title: listing.title,
      description,
      type: "website",
      images: absoluteImage ? [absoluteImage] : undefined,
    },
  };
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const { id } = await params;
  const viewer = await getCurrentUser();
  const listing = await getListingById(id, viewer?.id);

  if (!listing) notFound();

  const canPreview =
    listing.moderationStatus === "APPROVED" ||
    Boolean(
      viewer && (viewer.role === "ADMIN" || viewer.id === listing.sellerId),
    );
  if (!canPreview) notFound();

  const similar = (await getFeaturedListings(6))
    .filter((item) => item.id !== listing.id)
    .slice(0, 3);

  const purposeLabel =
    LISTING_PURPOSES[listing.purpose as keyof typeof LISTING_PURPOSES] ??
    listing.purpose;
  const loginHref = `/login?returnUrl=${encodeURIComponent(`/properties/${listing.id}`)}`;

  const specs = [
    { label: "Property type", value: listing.type },
    { label: "Purpose", value: purposeLabel },
    { label: "Bedrooms", value: listing.beds ?? "—" },
    { label: "Bathrooms", value: listing.baths ?? "—" },
    {
      label: "Living area",
      value: listing.areaSqFt ? `${formatNumber(listing.areaSqFt)} sq ft` : "—",
    },
    { label: "Land / lot", value: listing.lotSize ?? "—" },
    { label: "Year built", value: listing.estYear ?? "—" },
    { label: "Outlook", value: listing.view ?? "—" },
    {
      label: "Service charge",
      value: listing.hoa ? `${formatBDT(listing.hoa)} / month` : "—",
    },
    { label: "Swimming pool", value: listing.pool ? "Yes" : "No" },
  ];

  return (
    <main>
      <div className="mx-auto w-full max-w-[1400px] px-5 pt-8 sm:px-8 lg:px-12">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-secondary"
        >
          <Link href="/" className="transition-colors hover:text-primary">
            Home
          </Link>
          <span aria-hidden>/</span>
          <Link
            href="/properties"
            className="transition-colors hover:text-primary"
          >
            Properties
          </Link>
          <span aria-hidden>/</span>
          <span className="max-w-[18rem] truncate text-primary sm:max-w-xs">
            {listing.title}
          </span>
        </nav>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
              <MapPin className="size-3.5" />
              {listing.location}
            </p>
            <h1 className="mt-2 max-w-3xl text-4xl leading-tight sm:text-5xl">
              {listing.title}
            </h1>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge tone={listing.purpose === "RENT" ? "info" : "success"}>
                {purposeLabel}
              </Badge>
              {listing.featured ? <Badge tone="warning">Featured</Badge> : null}
              {listing.moderationStatus === "APPROVED" ? (
                <Badge tone="success">
                  <ShieldCheck className="size-3" />
                  Verified listing
                </Badge>
              ) : (
                <Badge tone="warning">
                  {titleCase(listing.moderationStatus ?? "DRAFT")}
                </Badge>
              )}
            </div>
          </div>

          {viewer?.role === "BUYER" ? (
            <form action={toggleSavedAction}>
              <input type="hidden" name="listingId" value={listing.id} />
              <Button
                type="submit"
                variant={listing.saved ? "subtle" : "gold"}
                size="sm"
              >
                <Heart
                  className={listing.saved ? "size-4 fill-current" : "size-4"}
                />
                {listing.saved ? "Saved" : "Save residence"}
              </Button>
            </form>
          ) : viewer ? null : (
            <Button href={loginHref} variant="ghost" size="sm">
              <Heart className="size-4" />
              Sign in to save
            </Button>
          )}
        </div>
      </div>

      <section className="mx-auto w-full max-w-[1400px] px-5 py-8 sm:px-8 lg:px-12">
        {listing.moderationStatus !== "APPROVED" ? (
          <Alert tone="info" className="mb-6">
            Preview mode — this listing is{" "}
            {titleCase(listing.moderationStatus ?? "DRAFT").toLowerCase()} and
            is not visible in the public catalogue.
          </Alert>
        ) : null}

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
          <div className="space-y-8">
            <Gallery images={listing.images} title={listing.title} />

            <section className="rounded-[22px] border border-outline-variant bg-white/80 p-6 shadow-soft sm:p-8">
              <h2 className="text-2xl leading-tight">The residence</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-secondary">
                {listing.description}
              </p>

              <div className="mt-6 grid gap-4 border-t border-outline-variant pt-6 sm:grid-cols-3">
                <div className="flex items-center gap-3">
                  <BedDouble
                    className="size-5 text-tertiary"
                    strokeWidth={1.6}
                  />
                  <div>
                    <p className="text-lg font-semibold leading-none">
                      {listing.beds ?? "—"}
                    </p>
                    <p className="mt-1 text-[0.62rem] uppercase tracking-[0.14em] text-secondary">
                      Bedrooms
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Bath className="size-5 text-tertiary" strokeWidth={1.6} />
                  <div>
                    <p className="text-lg font-semibold leading-none">
                      {listing.baths ?? "—"}
                    </p>
                    <p className="mt-1 text-[0.62rem] uppercase tracking-[0.14em] text-secondary">
                      Bathrooms
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Ruler className="size-5 text-tertiary" strokeWidth={1.6} />
                  <div>
                    <p className="text-lg font-semibold leading-none">
                      {listing.areaSqFt ? formatNumber(listing.areaSqFt) : "—"}
                    </p>
                    <p className="mt-1 text-[0.62rem] uppercase tracking-[0.14em] text-secondary">
                      Square feet
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-[22px] border border-outline-variant bg-white/80 p-6 shadow-soft sm:p-8">
              <h2 className="text-2xl leading-tight">Residence details</h2>
              <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="flex items-baseline justify-between gap-4 border-b border-outline-variant/70 pb-3"
                  >
                    <dt className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                      {spec.label}
                    </dt>
                    <dd className="text-sm text-on-surface">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {listing.amenities.length > 0 ? (
              <section className="rounded-[22px] border border-outline-variant bg-white/80 p-6 shadow-soft sm:p-8">
                <h2 className="text-2xl leading-tight">Amenities</h2>
                <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {listing.amenities.map((amenity) => (
                    <li
                      key={amenity}
                      className="flex items-center gap-2.5 text-sm text-secondary"
                    >
                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-tertiary-light text-tertiary">
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                      {amenity}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="rounded-[22px] border border-outline-variant bg-surface-container-low p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-surface">
                  <ShieldCheck className="size-5" strokeWidth={1.7} />
                </span>
                <div>
                  <h2 className="text-xl leading-tight">
                    Document-verified by EstateX
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-secondary">
                    Title deeds, municipal approvals and mutation records are
                    reviewed by our legal team before a residence is listed. Ask
                    your advisor for a copy of the verification summary during
                    your private tour.
                  </p>
                </div>
              </div>
            </section>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-[22px] bg-primary p-6 text-surface shadow-float">
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-white/50">
                {listing.purpose === "RENT" ? "Monthly rent" : "Guide price"}
              </p>
              <p className="mt-2 font-display text-3xl leading-none">
                {formatBDT(listing.price)}
              </p>
              <p className="mt-2 text-xs text-white/60">
                {listing.purpose === "RENT"
                  ? "Per month · excludes utilities"
                  : listing.hoa
                    ? `Plus service charge of ${formatBDT(listing.hoa)} / month`
                    : "Sale price · negotiation via advisor"}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/15 pt-5 text-center">
                <div>
                  <p className="text-lg font-semibold leading-none">
                    {listing.beds ?? "—"}
                  </p>
                  <p className="mt-1 text-[0.55rem] uppercase tracking-[0.14em] text-white/50">
                    Beds
                  </p>
                </div>
                <div>
                  <p className="text-lg font-semibold leading-none">
                    {listing.baths ?? "—"}
                  </p>
                  <p className="mt-1 text-[0.55rem] uppercase tracking-[0.14em] text-white/50">
                    Baths
                  </p>
                </div>
                <div>
                  <p className="text-lg font-semibold leading-none">
                    {listing.areaSqFt ? formatNumber(listing.areaSqFt) : "—"}
                  </p>
                  <p className="mt-1 text-[0.55rem] uppercase tracking-[0.14em] text-white/50">
                    Sq ft
                  </p>
                </div>
              </div>

              <Button href="#tour" variant="gold" className="mt-5 w-full">
                Book a private tour
              </Button>
            </div>

            {listing.advisor ? (
              <div className="rounded-[22px] border border-outline-variant bg-white/80 p-6 shadow-soft">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
                  Private advisory
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <Avatar
                    name={listing.advisor.name}
                    src={listing.advisor.photoUrl}
                    size={48}
                  />
                  <div>
                    <p className="font-display text-lg leading-tight">
                      {listing.advisor.name}
                    </p>
                    <p className="text-xs text-secondary">
                      {listing.advisor.title ?? "Property Advisor"}
                      {listing.advisor.region
                        ? ` · ${listing.advisor.region}`
                        : ""}
                    </p>
                  </div>
                </div>
                <div className="mt-5 grid gap-2">
                  {listing.advisor.phone ? (
                    <a
                      href={`tel:${listing.advisor.phone.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-2.5 text-sm text-secondary transition-colors hover:text-primary"
                    >
                      <Phone className="size-4 text-tertiary" />
                      {listing.advisor.phone}
                    </a>
                  ) : null}
                  {listing.advisor.email ? (
                    <a
                      href={`mailto:${listing.advisor.email}`}
                      className="inline-flex items-center gap-2.5 text-sm text-secondary transition-colors hover:text-primary"
                    >
                      <Mail className="size-4 text-tertiary" />
                      {listing.advisor.email}
                    </a>
                  ) : null}
                </div>
              </div>
            ) : null}

            <div
              id="tour"
              className="scroll-mt-28 rounded-[22px] border border-outline-variant bg-white/80 p-6 shadow-soft"
            >
              <h2 className="text-xl leading-tight">Schedule a private tour</h2>
              <p className="mt-1 text-xs leading-relaxed text-secondary">
                Security passes and concierge parking arranged on request.
              </p>
              <div className="mt-4">
                {viewer?.role === "BUYER" ? (
                  <TourForm listingId={listing.id} />
                ) : viewer ? (
                  <p className="text-xs leading-relaxed text-secondary">
                    Private tours are requested from a buyer account. The
                    assigned advisor can also arrange a viewing directly by
                    phone.
                  </p>
                ) : (
                  <>
                    <p className="text-xs leading-relaxed text-secondary">
                      Sign in to request a private tour. Your advisor will
                      confirm the slot and arrange access.
                    </p>
                    <Button href={loginHref} className="mt-4 w-full" size="sm">
                      Sign in to book
                    </Button>
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-outline-variant pt-6">
          <Link
            href="/properties"
            className="inline-flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-secondary transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-3.5" />
            Back to the catalogue
          </Link>
          <p className="text-xs text-secondary">
            Listed by {listing.sellerName ?? "EstateX"}
          </p>
        </div>
      </section>

      {similar.length > 0 ? (
        <section className="border-t border-outline-variant bg-surface-container-low py-14 sm:py-16">
          <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="eyebrow">Continue exploring</span>
                <h2 className="mt-3 text-3xl leading-tight sm:text-4xl">
                  More residences
                </h2>
              </div>
              <Button href="/properties" variant="ghost" size="sm">
                View all properties
              </Button>
            </div>
            <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {similar.map((item) => (
                <PropertyCard
                  key={item.id}
                  listing={item}
                  canSave={viewer?.role === "BUYER"}
                  saved={false}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
