import { ArrowLeft, Download, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";

import { AppHeader } from "@/components/layout/AppHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { useProjectsStore } from "@/store/projectsStore";

import { createBackup, deleteEverything, restoreBackup } from "../local/server";
import { isPersistent, requestPersistence } from "../local/store";

const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

/** Replaces the Account page in the online edition: backup, restore and delete-all. */
export default function YourDataPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const reset = useProjectsStore((s) => s.reset);
  const [message, setMessage] = useState<{ kind: "success" | "error" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");

  const download = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const backup = await createBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `webgenius-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage({ kind: "success", text: `Backup downloaded (${backup.projects.length} website${backup.projects.length === 1 ? "" : "s"}).` });
      void requestPersistence();
    } catch {
      setMessage({ kind: "error", text: "Could not create the backup." });
    } finally {
      setBusy(false);
    }
  };

  const restore = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setMessage(null);
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error("This file is too large to be a backup.");
      let data: unknown;
      try {
        data = JSON.parse(await file.text());
      } catch {
        throw new Error("This file is not a WebGenius AI backup.");
      }
      const { added, skipped } = await restoreBackup(data);
      reset();
      const parts = [`${added} website${added === 1 ? "" : "s"} added from the backup. Your existing websites were not changed.`];
      if (skipped.length) parts.push(`Skipped: ${skipped.join("; ")}.`);
      setMessage({ kind: added ? "success" : "error", text: parts.join(" ") });
    } catch (e) {
      setMessage({ kind: "error", text: e instanceof Error ? e.message : "Could not read the backup." });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const wipe = async () => {
    setBusy(true);
    try {
      await deleteEverything();
      reset();
      setConfirming(false);
      setTyped("");
      setMessage({ kind: "success", text: "All websites were deleted from this browser." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main>
        <Container className="max-w-2xl py-10">
          <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
            <ArrowLeft aria-hidden className="h-4 w-4" /> Back to dashboard
          </Link>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">Your data</h1>
          <p className="mt-2 text-slate-600">
            This edition has no accounts and no server. Your websites are stored in this browser on this device only, and
            never uploaded anywhere.
          </p>

          <div className="mt-6 space-y-4">
            {!isPersistent() && (
              <Alert kind="error">This browser is blocking storage, so your websites are only kept until you close this tab.</Alert>
            )}
            {message && <Alert kind={message.kind}>{message.text}</Alert>}
          </div>

          <section aria-labelledby="backup-h" className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 id="backup-h" className="text-lg font-semibold text-slate-900">Backup</h2>
            <p className="mt-1 text-sm text-slate-600">
              Download all your websites as one file. Keep it somewhere safe; it is the only copy outside this browser.
            </p>
            <Button className="mt-4" onClick={download} disabled={busy}>
              <Download aria-hidden className="h-4 w-4" /> Download backup
            </Button>
          </section>

          <section aria-labelledby="restore-h" className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 id="restore-h" className="text-lg font-semibold text-slate-900">Restore</h2>
            <p className="mt-1 text-sm text-slate-600">
              Choose a backup file. Its websites are added as new websites; nothing you already have is changed or deleted.
            </p>
            <input
              ref={fileRef}
              id="backup-file"
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => void restore(e.target.files?.[0])}
            />
            <Button className="mt-4" variant="secondary" disabled={busy} onClick={() => fileRef.current?.click()}>
              <Upload aria-hidden className="h-4 w-4" /> Choose backup file
            </Button>
          </section>

          <section aria-labelledby="wipe-h" className="mt-6 rounded-2xl border border-red-200 bg-white p-6">
            <h2 id="wipe-h" className="text-lg font-semibold text-slate-900">Delete everything</h2>
            <p className="mt-1 text-sm text-slate-600">
              Removes every website from this browser. This cannot be undone, so download a backup first.
            </p>
            {!confirming ? (
              <Button className="mt-4" variant="secondary" onClick={() => setConfirming(true)}>
                <Trash2 aria-hidden className="h-4 w-4" /> Delete all my websites
              </Button>
            ) : (
              <div className="mt-4 space-y-3">
                <label htmlFor="confirm-wipe" className="block text-sm font-medium text-slate-700">
                  Type DELETE to confirm
                </label>
                <input
                  id="confirm-wipe"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                />
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => { setConfirming(false); setTyped(""); }}>Cancel</Button>
                  <Button onClick={wipe} disabled={busy || typed !== "DELETE"}>Delete everything</Button>
                </div>
              </div>
            )}
          </section>
        </Container>
      </main>
    </div>
  );
}
