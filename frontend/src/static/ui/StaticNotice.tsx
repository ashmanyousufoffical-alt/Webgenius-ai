import { HardDrive } from "lucide-react";
import { Link } from "react-router-dom";

import { Alert } from "@/components/ui/Alert";

import { isPersistent } from "../local/store";

/** Tells people where their projects live in the online edition. Shown on the dashboard. */
export function StaticNotice() {
  return (
    <div className="space-y-3">
      <Alert kind="info">
        <p className="flex items-start gap-2">
          <HardDrive aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Your websites are saved <strong>only in this browser</strong> on this device. There are no accounts, so
            clearing site data or switching browser will lose them. Download a backup from{" "}
            <Link to="/account" className="font-semibold underline">Your data</Link> now and then.
          </span>
        </p>
      </Alert>
      {!isPersistent() && (
        <Alert kind="error">
          This browser is blocking storage (a private window, perhaps), so nothing you make will be kept after you close
          this tab. Export your websites before leaving.
        </Alert>
      )}
    </div>
  );
}
