import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export function ConfirmDeleteDialog({
  projectName,
  onCancel,
  onConfirm,
}: {
  /** null = dialog closed */
  projectName: string | null;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  return (
    <Modal open={projectName !== null} onClose={onCancel} title="Delete this website?">
      <Body projectName={projectName ?? ""} onCancel={onCancel} onConfirm={onConfirm} />
    </Modal>
  );
}

function Body({
  projectName,
  onCancel,
  onConfirm,
}: {
  projectName: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the website");
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <p className="text-slate-600">
        <strong className="text-slate-900">{projectName}</strong> and all of its pages will be
        permanently deleted. This cannot be undone.
      </p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button
          onClick={confirm}
          disabled={busy}
          className="!bg-red-600 hover:!bg-red-700 focus-visible:!ring-red-500"
        >
          {busy ? "Deleting…" : "Delete website"}
        </Button>
      </div>
    </div>
  );
}
