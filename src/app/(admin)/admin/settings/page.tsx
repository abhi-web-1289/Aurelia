import type { Metadata } from "next";
import { ArrowLeft, Flag, ShieldCheck, SlidersHorizontal } from "lucide-react";
import {
  SettingsForm,
  type SystemSettingsValues,
} from "@/components/forms/settings-form";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdminPermission } from "@/server/auth/dal";
import { toggleFeatureFlagAction } from "@/server/actions/admin";
import { getFeatureFlags, getSystemConfig } from "@/server/queries/admin";
import { formatBDT, formatDateTimeBD, timeAgo, toNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Settings & Flags" };
export const dynamic = "force-dynamic";

const DEFAULT_SETTINGS: SystemSettingsValues = {
  platformName: "EstateX — Luxury Bangladesh Marketplace",
  defaultCurrency: "BDT (৳)",
  areaUnit: "Square Feet / Katha",
  timezone: "Asia/Dhaka (BST)",
  maintenanceMode: false,
  kycMandatoryForSellers: true,
  autoApproveVerifiedSellers: false,
  freeListingsLimit: 1,
  listingExpiryDays: 90,
  refundThreshold: 500_000,
  watermarkKYCDocuments: true,
  docAutoPurgeDays: 90,
};

export default async function SettingsPage() {
  await requireAdminPermission("system_settings");

  const [config, flags] = await Promise.all([
    getSystemConfig(),
    getFeatureFlags(),
  ]);

  const settings: SystemSettingsValues = {
    platformName: config?.platformName ?? DEFAULT_SETTINGS.platformName,
    defaultCurrency:
      config?.defaultCurrency ?? DEFAULT_SETTINGS.defaultCurrency,
    areaUnit: config?.areaUnit ?? DEFAULT_SETTINGS.areaUnit,
    timezone: config?.timezone ?? DEFAULT_SETTINGS.timezone,
    maintenanceMode:
      config?.maintenanceMode ?? DEFAULT_SETTINGS.maintenanceMode,
    kycMandatoryForSellers:
      config?.kycMandatoryForSellers ?? DEFAULT_SETTINGS.kycMandatoryForSellers,
    autoApproveVerifiedSellers:
      config?.autoApproveVerifiedSellers ??
      DEFAULT_SETTINGS.autoApproveVerifiedSellers,
    freeListingsLimit:
      config?.freeListingsLimit ?? DEFAULT_SETTINGS.freeListingsLimit,
    listingExpiryDays:
      config?.listingExpiryDays ?? DEFAULT_SETTINGS.listingExpiryDays,
    refundThreshold: toNumber(
      config?.refundThreshold ?? DEFAULT_SETTINGS.refundThreshold,
    ),
    watermarkKYCDocuments:
      config?.watermarkKYCDocuments ?? DEFAULT_SETTINGS.watermarkKYCDocuments,
    docAutoPurgeDays:
      config?.docAutoPurgeDays ?? DEFAULT_SETTINGS.docAutoPurgeDays,
  };

  const enabledFlags = flags.filter((flag) => flag.enabled).length;
  const updatedAt = config?.updatedAt ? config.updatedAt.toISOString() : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            System configuration
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">
            Settings &amp; feature flags
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Manage platform identity, marketplace guardrails and feature flags
            from one place. Settings are stored centrally in SystemConfig, and
            every save or flag change is written to the append-only audit trail.
          </p>
          {updatedAt ? (
            <p className="mt-2 text-[0.68rem] text-secondary">
              Last saved {formatDateTimeBD(updatedAt)} &middot;{" "}
              {timeAgo(updatedAt)}
            </p>
          ) : null}
        </div>
        <Button href="/admin" variant="ghost" size="sm">
          <ArrowLeft className="size-3.5" />
          Dashboard
        </Button>
      </header>

      <Alert tone="info">
        <span className="inline-flex items-start gap-2">
          <ShieldCheck className="mt-px size-4 shrink-0" />
          <span>
            <strong>Super Admin only.</strong> These controls change
            platform-wide behaviour and are restricted to the Super Admin role.
            Timestamps use Bangladesh Standard Time (GMT+6) and monetary
            thresholds are stored in BDT.
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Maintenance mode"
          value={settings.maintenanceMode ? "On" : "Off"}
          icon="shield"
          tone={settings.maintenanceMode ? "danger" : "success"}
          hint={
            settings.maintenanceMode
              ? "Maintenance mode is enabled in configuration."
              : "The marketplace is configured as available to public visitors."
          }
        />
        <StatCard
          label="Seller KYC"
          value={settings.kycMandatoryForSellers ? "Required" : "Optional"}
          icon="users"
          tone={settings.kycMandatoryForSellers ? "warning" : "neutral"}
          hint="Verification requirement stored for seller onboarding flows."
        />
        <StatCard
          label="Refund threshold"
          value={formatBDT(settings.refundThreshold)}
          icon="card"
          tone="gold"
          hint="Refunds above this amount require Super Admin approval."
        />
        <StatCard
          label="Feature flags"
          value={`${enabledFlags}/${flags.length}`}
          icon="flag"
          tone={flags.length === enabledFlags ? "success" : "neutral"}
          hint={`${flags.length} flag${flags.length === 1 ? "" : "s"} configured; ${enabledFlags} enabled.`}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader
            title="Global platform settings"
            description="Identity, safety, billing limits and document retention defaults."
            action={
              <Badge tone="info">
                <SlidersHorizontal className="size-3" />
                SystemConfig
              </Badge>
            }
          />
          <CardBody>
            <SettingsForm settings={settings} />
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Feature flags"
              description="Toggle capabilities stored in the FeatureFlag table and read by app routes and actions."
              action={
                <Badge tone={enabledFlags > 0 ? "success" : "neutral"}>
                  {enabledFlags}/{flags.length} enabled
                </Badge>
              }
            />
            {flags.length === 0 ? (
              <EmptyState
                title="No feature flags configured"
                description="Feature flags will appear here once they are added to the FeatureFlag table."
              />
            ) : (
              <ul className="divide-y divide-outline-variant">
                {flags.map((flag) => {
                  const updated = flag.updatedAt.toISOString();
                  return (
                    <li
                      key={flag.key}
                      className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 sm:px-6"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-[0.8rem] font-semibold">
                            {flag.label}
                          </p>
                          <Badge tone={flag.enabled ? "success" : "neutral"}>
                            {flag.enabled ? "Enabled" : "Disabled"}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate font-mono text-[0.62rem] text-secondary">
                          {flag.key}
                        </p>
                        <p className="mt-1 text-[0.62rem] text-secondary">
                          Updated {formatDateTimeBD(updated)} &middot;{" "}
                          {timeAgo(updated)}
                        </p>
                      </div>
                      <form action={toggleFeatureFlagAction}>
                        <input type="hidden" name="key" value={flag.key} />
                        <input
                          type="hidden"
                          name="enabled"
                          value={String(!flag.enabled)}
                        />
                        <Button
                          type="submit"
                          size="sm"
                          variant={flag.enabled ? "ghost" : "default"}
                        >
                          <Flag className="size-3.5" />
                          {flag.enabled ? "Disable" : "Enable"}
                        </Button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Configuration notes"
              description="What each group controls."
            />
            <CardBody className="space-y-3 text-[0.74rem] leading-relaxed text-secondary">
              <p>
                <strong className="text-on-surface">Marketplace safety.</strong>{" "}
                Maintenance mode, mandatory seller KYC and auto-approval are
                persisted here for public and seller flows to read.
              </p>
              <p>
                <strong className="text-on-surface">Billing.</strong> The refund
                threshold is enforced by the refund action; amounts are stored
                in BDT.
              </p>
              <p>
                <strong className="text-on-surface">Documents.</strong> KYC
                watermarking and purge retention apply to private verification
                files where implemented.
              </p>
              <p>
                <strong className="text-on-surface">Audit.</strong> Saving
                settings or toggling a flag records the acting administrator,
                target and details in the audit log.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
