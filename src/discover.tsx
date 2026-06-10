import {
  Action,
  ActionPanel,
  Clipboard,
  Icon,
  List,
  openExtensionPreferences,
  showToast,
  Toast,
} from "@raycast/api";
import { useCallback, useEffect, useState } from "react";
import { discoverDenonDevices, DiscoveryCandidate } from "./lib/discovery";
import { formatDiscoverySubtitle } from "./lib/discovery-view";
import {
  clearSavedDiscoveredHost,
  saveDiscoveredHost,
} from "./lib/preferences";

export default function Command() {
  const [items, setItems] = useState<DiscoveryCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setItems(await discoverDenonDevices());
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Unknown error";
      setError(message);
      await showToast({
        style: Toast.Style.Failure,
        title: "Could not discover Denon devices",
        message,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const forgetSavedHost = useCallback(async () => {
    await clearSavedDiscoveredHost();
    await showToast({
      style: Toast.Style.Success,
      title: "Forgot saved Denon host",
    });
  }, []);

  return (
    <List
      isLoading={loading}
      searchBarPlaceholder="Search discovered Denon devices"
      actions={
        <ActionPanel>
          <Action
            title="Refresh Discovery"
            icon={Icon.ArrowClockwise}
            onAction={() => void load()}
          />
          <Action
            title="Forget Saved Host"
            icon={Icon.XMarkCircle}
            onAction={() => void forgetSavedHost()}
          />
          <Action
            title="Open Extension Preferences"
            icon={Icon.Gear}
            onAction={() => void openExtensionPreferences()}
          />
        </ActionPanel>
      }
    >
      {error ? (
        <List.EmptyView
          title="Discovery failed"
          description={error}
          icon={Icon.ExclamationMark}
        />
      ) : null}
      {!error && items.length === 0 && !loading ? (
        <List.EmptyView
          title="No Denon devices found"
          description="Try again or use the manual host preference."
        />
      ) : null}
      {items.map((candidate) => (
        <List.Item
          key={`${candidate.source}:${candidate.host}:${candidate.name}`}
          icon={Icon.Dot}
          title={candidate.name}
          subtitle={formatDiscoverySubtitle(candidate)}
          accessories={[{ text: candidate.host }]}
          actions={
            <ActionPanel>
              <Action
                title="Use as Host"
                icon={Icon.Checkmark}
                onAction={async () => {
                  await saveDiscoveredHost(candidate.host);
                  await showToast({
                    style: Toast.Style.Success,
                    title: "Saved Denon host",
                    message: candidate.host,
                  });
                }}
              />
              <Action
                title="Copy Host"
                icon={Icon.Clipboard}
                onAction={async () => {
                  await Clipboard.copy(candidate.host);
                  await showToast({
                    style: Toast.Style.Success,
                    title: "Copied Denon address",
                    message: candidate.host,
                  });
                }}
              />
              <Action
                title="Forget Saved Host"
                icon={Icon.XMarkCircle}
                onAction={() => void forgetSavedHost()}
              />
              <Action
                title="Refresh Discovery"
                icon={Icon.ArrowClockwise}
                onAction={() => void load()}
              />
              <Action
                title="Open Extension Preferences"
                icon={Icon.Gear}
                onAction={() => void openExtensionPreferences()}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
