"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import { updateSettingsAction } from "@/server/actions/admin";
import { idleState, type ActionState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox, FormField, Input } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";

export type SystemSettingsValues = {
  platformName: string;
  defaultCurrency: string;
  areaUnit: string;
  timezone: string;
  maintenanceMode: boolean;
  kycMandatoryForSellers: boolean;
  autoApproveVerifiedSellers: boolean;
  freeListingsLimit: number;
  listingExpiryDays: number;
  refundThreshold: number;
  watermarkKYCDocuments: boolean;
  docAutoPurgeDays: number;
};

export function SettingsForm({ settings }: { settings: SystemSettingsValues }) {
  const { toast } = useToast();
  const [state, action, pending] = useActionState<ActionState, FormData>(
    async (previous, formData) => {
      const result = await updateSettingsAction(previous, formData);
      if (result.ok && result.message) toast(result.message, "success");
      return result;
    },
    idleState,
  );

  return (
    <form action={action} className="space-y-7">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}

      <section className="space-y-4">
        <div>
          <h3 className="text-lg leading-tight">Platform identity</h3>
          <p className="mt-1 text-xs leading-relaxed text-secondary">
            Branding and locale defaults shown across the marketplace and admin console.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Platform name"
            htmlFor="settings-platform-name"
            error={state.fieldErrors?.platformName?.[0]}
            className="sm:col-span-2"
          >
            <Input
              id="settings-platform-name"
              name="platformName"
              defaultValue={settings.platformName}
              required
            />
          </FormField>
          <FormField
            label="Default currency"
            htmlFor="settings-currency"
            error={state.fieldErrors?.defaultCurrency?.[0]}
          >
            <Input
              id="settings-currency"
              name="defaultCurrency"
              defaultValue={settings.defaultCurrency}
              required
            />
          </FormField>
          <FormField
            label="Area unit"
            htmlFor="settings-area-unit"
            error={state.fieldErrors?.areaUnit?.[0]}
          >
            <Input
              id="settings-area-unit"
              name="areaUnit"
              defaultValue={settings.areaUnit}
              required
            />
          </FormField>
          <FormField
            label="Timezone"
            htmlFor="settings-timezone"
            hint="Displayed timestamps use Asia/Dhaka (BST) regardless of this label."
            error={state.fieldErrors?.timezone?.[0]}
            className="sm:col-span-2"
          >
            <Input
              id="settings-timezone"
              name="timezone"
              defaultValue={settings.timezone}
              required
            />
          </FormField>
        </div>
      </section>

      <section className="space-y-4 border-t border-outline-variant pt-6">
        <div>
          <h3 className="text-lg leading-tight">Marketplace safety</h3>
          <p className="mt-1 text-xs leading-relaxed text-secondary">
            Controls read by seller onboarding, listing moderation and document handling.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Checkbox
            name="maintenanceMode"
            label="Maintenance mode — pause public marketplace access"
            defaultChecked={settings.maintenanceMode}
          />
          <Checkbox
            name="kycMandatoryForSellers"
            label="Require KYC before sellers can publish listings"
            defaultChecked={settings.kycMandatoryForSellers}
          />
          <Checkbox
            name="autoApproveVerifiedSellers"
            label="Auto-approve listings from verified sellers"
            defaultChecked={settings.autoApproveVerifiedSellers}
          />
          <Checkbox
            name="watermarkKYCDocuments"
            label="Watermark private KYC documents in the viewer"
            defaultChecked={settings.watermarkKYCDocuments}
          />
        </div>
      </section>

      <section className="space-y-4 border-t border-outline-variant pt-6">
        <div>
          <h3 className="text-lg leading-tight">Limits, billing &amp; retention</h3>
          <p className="mt-1 text-xs leading-relaxed text-secondary">
            Thresholds are stored in BDT and enforced by the corresponding admin actions.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Free listings per seller"
            htmlFor="settings-free-listings"
            error={state.fieldErrors?.freeListingsLimit?.[0]}
          >
            <Input
              id="settings-free-listings"
              name="freeListingsLimit"
              type="number"
              min="0"
              max="100"
              defaultValue={settings.freeListingsLimit}
              required
            />
          </FormField>
          <FormField
            label="Listing expiry (days)"
            htmlFor="settings-expiry-days"
            error={state.fieldErrors?.listingExpiryDays?.[0]}
          >
            <Input
              id="settings-expiry-days"
              name="listingExpiryDays"
              type="number"
              min="1"
              max="3650"
              defaultValue={settings.listingExpiryDays}
              required
            />
          </FormField>
          <FormField
            label="Refund approval threshold (BDT)"
            htmlFor="settings-refund-threshold"
            hint="Refunds above this amount require Super Admin approval."
            error={state.fieldErrors?.refundThreshold?.[0]}
          >
            <Input
              id="settings-refund-threshold"
              name="refundThreshold"
              type="number"
              min="0"
              step="1000"
              defaultValue={settings.refundThreshold}
              required
            />
          </FormField>
          <FormField
            label="KYC document retention (days)"
            htmlFor="settings-doc-purge-days"
            hint="Private verification documents are purged after this period where policy allows."
            error={state.fieldErrors?.docAutoPurgeDays?.[0]}
          >
            <Input
              id="settings-doc-purge-days"
              name="docAutoPurgeDays"
              type="number"
              min="1"
              max="3650"
              defaultValue={settings.docAutoPurgeDays}
              required
            />
          </FormField>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-5">
        <p className="text-[0.7rem] leading-relaxed text-secondary">
          Changes apply immediately and are written to the append-only audit trail.
        </p>
        <Button type="submit" disabled={pending}>
          <Save className="size-3.5" />
          {pending ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
