import { Detail, showToast, Toast } from "@raycast/api";
import { useEffect, useState } from "react";
import { queryStatus } from "./lib/denon";
import { DenonStatus } from "./lib/format";
import { getControlPreferences } from "./lib/preferences";

function renderStatus(
  status: DenonStatus | null,
  error: string | null,
): string {
  if (error) {
    return `# Denon DRA-N5 Status\n\nCould not read status.\n\n${error}`;
  }

  if (!status) {
    return "# Denon DRA-N5 Status\n\nLoading...";
  }

  return [
    "# Denon DRA-N5 Status",
    "",
    `Power: ${status.power}`,
    `Volume: ${status.volume ?? "unknown"}`,
    `Mute: ${status.muted === null ? "unknown" : status.muted ? "on" : "off"}`,
  ].join("\n");
}

export default function Command() {
  const [status, setStatus] = useState<DenonStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStatus() {
      try {
        setError(null);
        setStatus(await queryStatus(await getControlPreferences()));
      } catch (caught) {
        const message =
          caught instanceof Error ? caught.message : "Unknown error";
        setError(message);
        await showToast({
          style: Toast.Style.Failure,
          title: "Could not read Denon status",
          message,
        });
      }
    }

    void loadStatus();
  }, []);

  return <Detail markdown={renderStatus(status, error)} />;
}
