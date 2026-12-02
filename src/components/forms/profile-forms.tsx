"use client";

import { useActionState } from "react";
import {
  changePasswordAction,
  updatePayoutAction,
  updateProfileAction,
} from "@/server/actions/profile";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox, FormField, Input, Textarea } from "@/components/ui/form-field";

type ProfileValues = {
  phone: string | null;
  location: string | null;
  bio: string | null;
  roleTitle: string | null;
  budgetRange: string | null;
  preferredTypes: string[];
  avatarUrl: string | null;
  notifyInApp: boolean;
  notifyEmail: boolean;
  notifySms: boolean;
};

export function ProfileForm({
  name,
  email,
  profile,
  showBudget,
}: {
  name: string;
  email: string;
  profile: ProfileValues | null;
  showBudget: boolean;
}) {
  const [state, action, pending] = useActionState(updateProfileAction, idleState);

  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Full name" htmlFor="profile-name" error={state.fieldErrors?.name?.[0]}>
          <Input id="profile-name" name="name" defaultValue={name} required />
        </FormField>
        <FormField label="Email" htmlFor="profile-email" hint="Contact support to change your email.">
          <Input id="profile-email" value={email} disabled />
        </FormField>
        <FormField label="Phone" htmlFor="profile-phone" error={state.fieldErrors?.phone?.[0]}>
          <Input id="profile-phone" name="phone" defaultValue={profile?.phone ?? ""} />
        </FormField>
        <FormField label="Location" htmlFor="profile-location" error={state.fieldErrors?.location?.[0]}>
          <Input id="profile-location" name="location" defaultValue={profile?.location ?? ""} />
        </FormField>
      </div>

      <FormField label="Role / title" htmlFor="profile-title" error={state.fieldErrors?.roleTitle?.[0]}>
        <Input
          id="profile-title"
          name="roleTitle"
          defaultValue={profile?.roleTitle ?? ""}
          placeholder="Verified Prime Buyer / Landowner"
        />
      </FormField>

      {showBudget ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Budget range" htmlFor="profile-budget" error={state.fieldErrors?.budgetRange?.[0]}>
            <Input
              id="profile-budget"
              name="budgetRange"
              defaultValue={profile?.budgetRange ?? ""}
              placeholder="৳15 – 45 Crore BDT"
            />
          </FormField>
          <FormField
            label="Preferred property types"
            htmlFor="profile-types"
            hint="Comma separated, e.g. Penthouse, Villa"
            error={state.fieldErrors?.preferredTypes?.[0]}
          >
            <Input
              id="profile-types"
              name="preferredTypes"
              defaultValue={profile?.preferredTypes.join(", ") ?? ""}
            />
          </FormField>
        </div>
      ) : (
        <input type="hidden" name="preferredTypes" value={(profile?.preferredTypes ?? []).join(", ")} />
      )}

      <FormField label="Bio" htmlFor="profile-bio" error={state.fieldErrors?.bio?.[0]}>
        <Textarea id="profile-bio" name="bio" rows={4} defaultValue={profile?.bio ?? ""} />
      </FormField>

      <FormField
        label="Avatar image URL"
        htmlFor="profile-avatar"
        hint="Paste a hosted image URL. File uploads for avatars arrive in a later phase."
        error={state.fieldErrors?.avatarUrl?.[0]}
      >
        <Input id="profile-avatar" name="avatarUrl" type="url" defaultValue={profile?.avatarUrl ?? ""} />
      </FormField>

      <fieldset className="space-y-2.5 rounded-2xl border border-outline-variant bg-surface-container-low/60 p-4">
        <legend className="px-1 text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-secondary">
          Notification preferences
        </legend>
        <Checkbox name="notifyInApp" label="In-app notifications" defaultChecked={profile?.notifyInApp ?? true} />
        <Checkbox name="notifyEmail" label="Email updates" defaultChecked={profile?.notifyEmail ?? true} />
        <Checkbox name="notifySms" label="SMS alerts" defaultChecked={profile?.notifySms ?? false} />
      </fieldset>

      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, idleState);

  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}
      <FormField
        label="Current password"
        htmlFor="current-password"
        error={state.fieldErrors?.currentPassword?.[0]}
      >
        <Input id="current-password" name="currentPassword" type="password" autoComplete="current-password" required />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="New password" htmlFor="new-password" error={state.fieldErrors?.password?.[0]}>
          <Input id="new-password" name="password" type="password" autoComplete="new-password" required />
        </FormField>
        <FormField
          label="Confirm new password"
          htmlFor="confirm-new-password"
          error={state.fieldErrors?.confirmPassword?.[0]}
        >
          <Input
            id="confirm-new-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
          />
        </FormField>
      </div>
      <Button type="submit" variant="ghost" disabled={pending}>
        {pending ? "Updating…" : "Change password"}
      </Button>
    </form>
  );
}

type PayoutValues = {
  bankName?: string | null;
  accountName?: string | null;
  accountLast4?: string | null;
  bkashNumber?: string | null;
};

export function PayoutForm({ payout }: { payout: PayoutValues | null }) {
  const [state, action, pending] = useActionState(updatePayoutAction, idleState);

  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Bank name" htmlFor="bank-name" error={state.fieldErrors?.bankName?.[0]}>
          <Input id="bank-name" name="bankName" defaultValue={payout?.bankName ?? ""} />
        </FormField>
        <FormField label="Account holder" htmlFor="account-name" error={state.fieldErrors?.accountName?.[0]}>
          <Input id="account-name" name="accountName" defaultValue={payout?.accountName ?? ""} />
        </FormField>
        <FormField
          label="Account number (last 4 digits)"
          htmlFor="account-last4"
          hint="We never store full bank or card numbers."
          error={state.fieldErrors?.accountLast4?.[0]}
        >
          <Input
            id="account-last4"
            name="accountLast4"
            inputMode="numeric"
            maxLength={4}
            defaultValue={payout?.accountLast4 ?? ""}
            placeholder="4821"
          />
        </FormField>
        <FormField label="bKash number" htmlFor="bkash" error={state.fieldErrors?.bkashNumber?.[0]}>
          <Input id="bkash" name="bkashNumber" defaultValue={payout?.bkashNumber ?? ""} placeholder="+880 17…" />
        </FormField>
      </div>
      <Button type="submit" variant="ghost" disabled={pending}>
        {pending ? "Saving…" : "Save payout details"}
      </Button>
    </form>
  );
}
