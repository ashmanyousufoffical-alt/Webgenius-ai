import type { UseFormRegister } from "react-hook-form";
import { z } from "zod";

import { SelectField } from "@/components/ui/SelectField";
import { TextField } from "@/components/ui/TextField";
import { BUSINESS_TYPES } from "@/lib/api";

const types = BUSINESS_TYPES.map((t) => t.value) as [string, ...string[]];

export const projectSchema = z.object({
  name: z.string().trim().min(1, "Give your website a name").max(100, "Name is too long"),
  business_type: z.enum(types),
  description: z.string().max(2000, "Description is too long"),
});
export type ProjectFormValues = z.infer<typeof projectSchema>;

export function ProjectFields({
  register,
  errors,
}: {
  register: UseFormRegister<ProjectFormValues>;
  errors: Partial<Record<keyof ProjectFormValues, { message?: string }>>;
}) {
  return (
    <div className="space-y-4">
      <TextField label="Website name" error={errors.name?.message} {...register("name")} />
      <SelectField
        label="Business type"
        options={BUSINESS_TYPES}
        error={errors.business_type?.message}
        {...register("business_type")}
      />
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-slate-700">
          Description <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <textarea
          id="description"
          rows={4}
          aria-invalid={errors.description ? true : undefined}
          className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          {...register("description")}
        />
        {errors.description && (
          <p role="alert" className="mt-1.5 text-sm text-red-600">
            {errors.description.message}
          </p>
        )}
      </div>
    </div>
  );
}
