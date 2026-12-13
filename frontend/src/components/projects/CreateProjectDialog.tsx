import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { BusinessType } from "@/lib/api";
import { useProjectsStore } from "@/store/projectsStore";

import { ProjectFields, projectSchema, type ProjectFormValues } from "./ProjectFields";

function Form({ onClose }: { onClose: () => void }) {
  const create = useProjectsStore((s) => s.create);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: { name: "", business_type: "business", description: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const project = await create({
        ...values,
        business_type: values.business_type as BusinessType,
      });
      onClose();
      navigate(`/projects/${project.id}`);
    } catch (e) {
      setServerError(e instanceof Error ? e.message : "Could not create the website");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {serverError && <Alert>{serverError}</Alert>}
      <ProjectFields register={register} errors={errors} />
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating…" : "Create website"}
        </Button>
      </div>
    </form>
  );
}

export function CreateProjectDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Create a new website">
      <Form onClose={onClose} />
    </Modal>
  );
}
