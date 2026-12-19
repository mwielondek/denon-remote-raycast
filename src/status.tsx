import {
  Action,
  ActionPanel,
  Detail,
  Icon,
  showToast,
  Toast,
} from "@raycast/api";
import { useCallback, useEffect, useState } from "react";
import { queryStatus } from "./lib/denon";
import { DenonStatus } from "./lib/format";
import { getControlPreferences } from "./lib/preferences";

function renderStatus(
  status: DenonStatus | null,
  error: string | null,
): string {
  if (error) {
    return `# Denon CEOL Status\n\nCould not read status.\n\n${error}`;
  }

  if (!status) {
    return "# Denon CEOL Status\n\nLoading...";
  }

  return [
    "# Denon CEOL Status",
    `**Power**  ·  ${status.power}`,
    `**Volume**  ·  ${status.volume ?? "unknown"}`,
    `**Mute**  ·  ${status.muted === null ? "unknown" : status.muted ? "on" : "off"}`,
  ].join("\n\n");
}

export default function Command() {
  const [status, setStatus] = useState<DenonStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStatus = useCallback(async () => {
    try {
      setLoading(true);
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
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  return (
    <Detail
      isLoading={loading}
      markdown={renderStatus(status, error)}
      actions={
        <ActionPanel>
          <Action
            title="Refresh Status"
            icon={Icon.ArrowClockwise}
            onAction={() => void loadStatus()}
          />
        </ActionPanel>
      }
    />
  );
}
