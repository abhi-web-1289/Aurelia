"use client";

import { useActionState, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { saveNeighborhoodAction } from "@/server/actions/admin";
import { idleState, type ActionState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox, FormField, Input, Select } from "@/components/ui/form-field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

type NeighborhoodData = {
  id: string;
  name: string;
  region: string;
  avgPrice: number | null;
  isFeatured: boolean;
  status: string;
};

export function NeighborhoodForm({ neighborhood }: { neighborhood?: NeighborhoodData }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const editing = Boolean(neighborhood);
  const formId = neighborhood?.id ?? "new";

  const [state, action, pending] = useActionState<ActionState, FormData>(
    async (previous, formData) => {
      const result = await saveNeighborhoodAction(previous, formData);
      if (result.ok) {
        setOpen(false);
        if (result.message) toast(result.message, "success");
      }
      return result;
    },
    idleState,
  );

  return (
    <>
      <Button
        type="button"
        variant={editing ? "ghost" : "default"}
        size="sm"
        onClick={() => setOpen(true)}
      >
        {editing ? <Pencil className="size-3.5" /> : <Plus className="size-4" />}
        {editing ? "Edit" : "Add neighborhood"}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${neighborhood?.name}` : "Add a neighborhood"}
        description={
          editing
            ? "Published content is visible in public filters, the homepage and listing comps. Every change is written to the audit log."
            : "Create a new area for listings, public filters and homepage features. It starts as a draft until published."
        }
      >
        <form action={action} className="space-y-4">
          {state.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

          {editing ? <input type="hidden" name="id" value={neighborhood?.id} /> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Neighborhood name"
              htmlFor={`neighborhood-name-${formId}`}
              error={state.fieldErrors?.name?.[0]}
            >
              <Input
                id={`neighborhood-name-${formId}`}
                name="name"
                defaultValue={neighborhood?.name ?? ""}
                placeholder="e.g. Gulshan 2"
                required
              />
            </FormField>
            <FormField
              label="Region / city"
              htmlFor={`neighborhood-region-${formId}`}
              error={state.fieldErrors?.region?.[0]}
            >
              <Input
                id={`neighborhood-region-${formId}`}
                name="region"
                defaultValue={neighborhood?.region ?? ""}
                placeholder="e.g. Dhaka"
                required
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Average price (BDT)"
              htmlFor={`neighborhood-avg-price-${formId}`}
              hint="Optional. Used for price-vs-comps moderation flags and public averages."
              error={state.fieldErrors?.avgPrice?.[0]}
            >
              <Input
                id={`neighborhood-avg-price-${formId}`}
                name="avgPrice"
                type="number"
                min="0"
                step="1000"
                defaultValue={neighborhood?.avgPrice ?? ""}
                placeholder="e.g. 12500000"
              />
            </FormField>
            <FormField
              label="Publication status"
              htmlFor={`neighborhood-status-${formId}`}
              hint="Only published neighborhoods appear on the public site."
              error={state.fieldErrors?.status?.[0]}
            >
              <Select
                id={`neighborhood-status-${formId}`}
                name="status"
                defaultValue={neighborhood?.status ?? "DRAFT"}
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="ARCHIVED">Archived</option>
              </Select>
            </FormField>
          </div>

          <Checkbox
            name="isFeatured"
            label="Feature this neighborhood on the public homepage"
            defaultChecked={neighborhood?.isFeatured ?? false}
          />

          <div className="flex flex-wrap justify-end gap-2 border-t border-outline-variant pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Saving…" : editing ? "Save changes" : "Create neighborhood"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
