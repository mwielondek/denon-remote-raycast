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
import {
  getControlPreferences,
  isMissingReceiverHostError,
} from "./lib/preferences";
import { SetupRequiredView } from "./lib/setup-guidance";

function renderStatus(
  status: DenonStatus | null,
  error: string | null,
): string {
  if (error) {
    return [
      "# Denon CEOL Status",
      "",
      "## Could not read status",
      "",
      error,
    ].join("\n");
  }

  if (!status) {
    return ["# Denon CEOL Status", "", "Loading..."].join("\n");
  }

  return [
    "# Denon CEOL Status",
    "",
    "## Receiver",
    "",
    `**Power:** ${status.power}`,
    "",
    `**Volume:** ${status.volume ?? "unknown"}`,
    "",
    `**Mute:** ${status.muted === null ? "unknown" : status.muted ? "on" : "off"}`,
  ].join("\n");
}

export default function Command() {
  const [status, setStatus] = useState<DenonStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setSetupRequired(false);
      setStatus(await queryStatus(await getControlPreferences()));
    } catch (caught) {
      if (isMissingReceiverHostError(caught)) {
        setSetupRequired(true);
        setStatus(null);
        return;
      }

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

  if (setupRequired) {
    return <SetupRequiredView />;
  }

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
