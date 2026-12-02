import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PasswordForm, ProfileForm } from "@/components/forms/profile-forms";
import { requireRole } from "@/server/auth/dal";
import { getBuyerProfile } from "@/server/queries/buyer";
import { KYC_STATUS_LABELS, statusTone } from "@/lib/constants";
import { titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Profile & Settings" };
export const dynamic = "force-dynamic";

export default async function BuyerProfilePage() {
  const user = await requireRole("BUYER");
  const record = await getBuyerProfile(user.id);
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

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
          Client settings
        </p>
        <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Profile &amp; settings</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
          Keep your contact details and acquisition preferences current so your advisor can tailor
          the collection to you.
        </p>
      </header>

      <Card>
        <CardBody className="flex flex-wrap items-center gap-5">
          <Avatar name={record.name} src={profile?.avatarUrl ?? null} size={72} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl leading-tight">{record.name}</h2>
              <Badge tone={statusTone(record.kycStatus)}>
                KYC {KYC_STATUS_LABELS[record.kycStatus as keyof typeof KYC_STATUS_LABELS] ??
                  titleCase(record.kycStatus)}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-secondary">{record.email}</p>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.74rem] text-secondary">
              <span>{profile?.phone ?? "No phone on file"}</span>
              <span>{profile?.location ?? "No location on file"}</span>
              <span>{profile?.budgetRange ?? "No budget range on file"}</span>
            </div>
          </div>
          <Button href="/buyer/messages" variant="ghost" size="sm">
            Message your advisor
          </Button>
        </CardBody>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHeader
            title="Personal details"
            description="Your name, contact information and acquisition criteria."
          />
          <CardBody>
            <ProfileForm
              name={record.name}
              email={record.email}
              profile={formProfile}
              showBudget
            />
          </CardBody>
        </Card>

        <Card className="self-start">
          <CardHeader
            title="Password"
            description="Changing your password signs out every other session."
          />
          <CardBody>
            <PasswordForm />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
