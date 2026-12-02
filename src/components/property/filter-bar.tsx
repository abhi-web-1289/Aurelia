import Link from "next/link";
import { Search } from "lucide-react";
import { Input, Select } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { LISTING_TYPES } from "@/lib/constants";
import type { Option } from "@/lib/types";

export function FilterBar({
  neighborhoods,
  defaults,
}: {
  neighborhoods: Option[];
  defaults: {
    q?: string;
    purpose?: string;
    type?: string;
    neighborhood?: string;
    beds?: string;
    price?: string;
    sort?: string;
  };
}) {
  return (
    <form
      action="/properties"
      method="get"
      className="rounded-[22px] border border-outline-variant bg-white/85 p-4 shadow-soft backdrop-blur sm:p-5"
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="relative xl:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-outline" />
          <Input
            name="q"
            defaultValue={defaults.q}
            placeholder="Search by name, area or keyword"
            className="pl-10"
            aria-label="Search properties"
          />
        </div>
        <Select name="purpose" defaultValue={defaults.purpose ?? ""} aria-label="Purpose">
          <option value="">Any purpose</option>
          <option value="SALE">For sale</option>
          <option value="RENT">For rent</option>
          <option value="NEW">New development</option>
        </Select>
        <Select name="type" defaultValue={defaults.type ?? ""} aria-label="Property type">
          <option value="">Any type</option>
          {LISTING_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
        <Select name="neighborhood" defaultValue={defaults.neighborhood ?? ""} aria-label="Neighborhood">
          <option value="">All neighborhoods</option>
          {neighborhoods.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <Select name="beds" defaultValue={defaults.beds ?? ""} aria-label="Bedrooms">
          <option value="">Any bedrooms</option>
          <option value="1">1+</option>
          <option value="2">2+</option>
          <option value="3">3+</option>
          <option value="4">4+</option>
          <option value="5">5+</option>
        </Select>
        <Select name="price" defaultValue={defaults.price ?? ""} aria-label="Price range">
          <option value="">Any price</option>
          <option value="under-1">Under ৳1 Crore</option>
          <option value="1-3">৳1 – 3 Crore</option>
          <option value="3-10">৳3 – 10 Crore</option>
          <option value="10-plus">৳10 Crore+</option>
        </Select>
        <Select name="sort" defaultValue={defaults.sort ?? ""} aria-label="Sort by">
          <option value="">Featured first</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="popular">Most viewed</option>
        </Select>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/properties"
          className="text-[0.68rem] font-medium uppercase tracking-[0.14em] text-secondary hover:text-primary"
        >
          Reset filters
        </Link>
        <Button type="submit" size="sm">
          Apply filters
        </Button>
      </div>
    </form>
  );
}
