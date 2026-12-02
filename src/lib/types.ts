type NavItem = {
  label: string;
  href: string;
  icon: string;
  badge?: number;
  permission?: string;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "BUYER" | "SELLER" | "ADMIN";
  adminRole: string | null;
  avatarUrl: string | null;
  roleTitle: string | null;
};

export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  data?: Record<string, string>;
};

export const idleState: ActionState = { ok: false };

export type ListingCardData = {
  id: string;
  title: string;
  location: string;
  purpose: string;
  type: string;
  price: number;
  beds: number | null;
  baths: number | null;
  areaSqFt: number | null;
  imageUrl: string | null;
  featured: boolean;
  moderationStatus?: string;
  sellerId?: string;
  sellerName?: string;
  createdAt?: string;
  viewsCount?: number;
  saved?: boolean;
};

export type ListingDetailData = ListingCardData & {
  description: string;
  lotSize: string | null;
  estYear: number | null;
  hoa: number | null;
  view: string | null;
  pool: boolean;
  neighborhood: string | null;
  region: string | null;
  images: { id: string; url: string; alt: string | null }[];
  amenities: string[];
  advisor: {
    id: string;
    name: string;
    title: string | null;
    photoUrl: string | null;
    phone: string | null;
    email: string | null;
    region: string | null;
  } | null;
  seller: { id: string; name: string } | null;
};

export type Option = { value: string; label: string };

export type HeroCardData = {
  listingId: string;
  title: string;
  imageUrl: string;
};
