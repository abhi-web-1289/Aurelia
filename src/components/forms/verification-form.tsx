"use client";

import { useActionState } from "react";
import { submitKycAction } from "@/server/actions/verification";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-field";

export function VerificationForm({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState(submitKycAction, idleState);

  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="ID type" htmlFor="id-type" error={state.fieldErrors?.idType?.[0]}>
          <Select id="id-type" name="idType" defaultValue="" disabled={disabled}>
            <option value="" disabled>
              Select document type
            </option>
            <option value="Smart National ID (NID)">Smart National ID (NID)</option>
            <option value="Bangladesh Passport">Bangladesh Passport</option>
            <option value="Dual citizenship certificate">Dual citizenship certificate</option>
            <option value="Company registration">Company registration</option>
          </Select>
        </FormField>
        <FormField
          label="ID number (masked)"
          htmlFor="id-number"
          hint="Only store the masked form, e.g. ••••9281-88."
          error={state.fieldErrors?.idNumberMasked?.[0]}
        >
          <Input
            id="id-number"
            name="idNumberMasked"
            placeholder="••••9281-88"
            defaultValue=""
            disabled={disabled}
            required
          />
        </FormField>
      </div>

      <FormField
        label="Ownership document type"
        htmlFor="ownership-type"
        error={state.fieldErrors?.ownershipDocType?.[0]}
      >
        <Input
          id="ownership-type"
          name="ownershipDocType"
          placeholder="Title deed & mutation khatian"
          disabled={disabled}
        />
      </FormField>

      <FormField
        label="Property address"
        htmlFor="property-address"
        error={state.fieldErrors?.propertyAddress?.[0]}
      >
        <Input
          id="property-address"
          name="propertyAddress"
          placeholder="Road 3, Gulshan 2, Dhaka"
          disabled={disabled}
        />
      </FormField>

      <FormField
        label="Supporting document"
        htmlFor="kyc-document"
        hint="PDF or image, up to 2 MB. Stored privately and only visible to verification officers."
        error={state.fieldErrors?.notes?.[0]}
      >
        <Input id="kyc-document" name="document" type="file" accept=".pdf,image/jpeg,image/png,image/webp" disabled={disabled} />
      </FormField>

      <FormField label="Notes" htmlFor="kyc-notes" error={state.fieldErrors?.notes?.[0]}>
        <Textarea
          id="kyc-notes"
          name="notes"
          rows={3}
          placeholder="Anything the compliance team should know."
          disabled={disabled}
        />
      </FormField>

      <Button type="submit" disabled={pending || disabled}>
        {pending ? "Submitting…" : "Submit for verification"}
      </Button>
    </form>
  );
}
