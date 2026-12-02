import type { NavSection } from "@/lib/types";

export const buyerNav: NavSection[] = [
  {
    title: "Buyer / Renter Portal",
    items: [
      { label: "Dashboard", href: "/buyer", icon: "LayoutDashboard" },
      { label: "Favorites & Compare", href: "/buyer/favorites", icon: "Heart" },
      { label: "Messages", href: "/buyer/messages", icon: "MessageSquare" },
      { label: "Viewings & Tours", href: "/buyer/viewings", icon: "Calendar" },
      { label: "Offers & Applications", href: "/buyer/offers", icon: "FileText" },
      { label: "Profile & Settings", href: "/buyer/profile", icon: "User" },
    ],
  },
  {
    title: "Quick Explore",
    items: [{ label: "Browse Properties", href: "/properties", icon: "Search" }],
  },
];

export const sellerNav: NavSection[] = [
  {
    title: "Seller / Landowner Portal",
    items: [
      { label: "Dashboard", href: "/seller", icon: "LayoutDashboard" },
      { label: "My Properties", href: "/seller/listings", icon: "Building2" },
      { label: "Inquiries & Leads", href: "/seller/inquiries", icon: "Inbox" },
      { label: "Viewings", href: "/seller/viewings", icon: "Calendar" },
      { label: "Offers & Negotiations", href: "/seller/offers", icon: "FileText" },
      { label: "KYC & Deed Verification", href: "/seller/verification", icon: "ShieldCheck" },
      { label: "Owner Profile & Payout", href: "/seller/profile", icon: "User" },
    ],
  },
  {
    title: "Quick Explore",
    items: [{ label: "Browse Properties", href: "/properties", icon: "Search" }],
  },
];

export const adminNav: NavSection[] = [
  {
    title: "Operations",
    items: [
      { label: "Dashboard & SLAs", href: "/admin", icon: "LayoutDashboard" },
      { label: "Listing Moderation", href: "/admin/moderation", icon: "Building2", permission: "moderate_listings" },
      { label: "KYC Review", href: "/admin/kyc", icon: "ShieldCheck", permission: "verify_kyc" },
      { label: "Fraud Reports", href: "/admin/reports", icon: "Flag", permission: "handle_reports" },
      { label: "Disputes", href: "/admin/disputes", icon: "Scale", permission: "resolve_disputes" },
    ],
  },
  {
    title: "People",
    items: [
      { label: "Users", href: "/admin/users", icon: "Users", permission: "view_users" },
      { label: "Support Tools", href: "/admin/support", icon: "Headphones", permission: "support_actions" },
    ],
  },
  {
    title: "Commerce & Content",
    items: [
      { label: "Billing & Refunds", href: "/admin/billing", icon: "CreditCard", permission: "manage_finance" },
      { label: "CMS Neighborhoods", href: "/admin/cms", icon: "Map", permission: "manage_cms" },
      { label: "Communications", href: "/admin/communications", icon: "Megaphone", permission: "send_broadcasts" },
      { label: "Analytics", href: "/admin/analytics", icon: "BarChart3", permission: "view_analytics" },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Settings & Flags", href: "/admin/settings", icon: "Settings", permission: "system_settings" },
      { label: "Audit Log", href: "/admin/audit", icon: "ScrollText", permission: "view_audit_log" },
    ],
  },
];
