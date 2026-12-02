import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PasswordForm, PayoutForm, ProfileForm } from "@/components/forms/profile-forms";
import { requireRole } from "@/server/auth/dal";
import { getSellerProfile } from "@/server/queries/seller";
import { KYC_STATUS_LABELS, statusTone } from "@/lib/constants";
import { formatDate, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Owner Profile & Payout" };
export const dynamic = "force-dynamic";

type PayoutValues = {
  bankName?: string | null;
  accountName?: string | null;
  accountLast4?: string | null;
  bkashNumber?: string | null;
};

export default async function SellerProfilePage() {
  const user = await requireRole("SELLER");
  const record = await getSellerProfile(user.id);
  if (!record) notFound();

  const profile = record.profile;
  const formProfile = profile
    ? {
        phone: profile.phone,
        location: profile.location,
        bio: profile.bio,
        roleTitle: profile.roleTitle,
        budgetRange: profile.budgetRange,
        preferredTypes: profile.preferredTypes,
        avatarUrl: profile.avatarUrl,
        notifyInApp: profile.notifyInApp,
        notifyEmail: profile.notifyEmail,
        notifySms: profile.notifySms,
      }
    : null;

  const payout =
    profile?.payoutDetails &&
    typeof profile.payoutDetails === "object" &&
    !Array.isArray(profile.payoutDetails)
      ? (profile.payoutDetails as PayoutValues)
      : null;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
          Owner settings
        </p>
        <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Owner profile &amp; payout</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
          Keep your contact details, notification preferences and payout information current so
          settlements and buyer communication run smoothly.
        </p>
      </header>

      <Card>
        <CardBody className="flex flex-wrap items-center gap-5">
          <Avatar name={record.name} src={profile?.avatarUrl ?? null} size={72} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl leading-tight">{record.name}</h2>
              <Badge tone={statusTone(record.kycStatus)}>
                KYC{" "}
                {KYC_STATUS_LABELS[record.kycStatus as keyof typeof KYC_STATUS_LABELS] ??
                  titleCase(record.kycStatus)}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-secondary">{record.email}</p>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.74rem] text-secondary">
              <span>{profile?.phone ?? "No phone on file"}</span>
              <span>{profile?.location ?? "No location on file"}</span>
              <span>Member since {formatDate(record.createdAt)}</span>
            </div>
          </div>
          <Button href="/seller/verification" variant="ghost" size="sm">
            <ShieldCheck className="size-3.5" />
            Verification
          </Button>
        </CardBody>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Owner details"
              description="Your public identity and how buyers and advisors reach you."
            />
            <CardBody>
              <ProfileForm
                name={record.name}
                email={record.email}
                profile={formProfile}
                showBudget={false}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Payout details"
              description="Used for sale proceeds and rental settlements. Only the last four digits of your account number are stored."
            />
            <CardBody>
              <PayoutForm payout={payout} />
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Password"
              description="Changing your password signs out every other session."
            />
            <CardBody>
              <PasswordForm />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Account security" />
            <CardBody>
              <ul className="space-y-2 text-[0.8rem] leading-relaxed text-secondary">
                <li>Keep your KYC record up to date to retain verified status.</li>
                <li>Payout changes take effect on the next settlement cycle.</li>
                <li>Contact support if you need to change your account email.</li>
              </ul>
              <Button href="/seller/verification" variant="ghost" size="sm" className="mt-4">
                Review verification status
              </Button>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
