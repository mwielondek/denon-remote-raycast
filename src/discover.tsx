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
  ReceiverHostConfiguration,
  clearDiscoveredHost,
  getReceiverHostConfiguration,
  setDiscoveredHost,
} from "./lib/preferences";

export default function Command() {
  const [items, setItems] = useState<DiscoveryCandidate[]>([]);
  const [hostConfiguration, setHostConfiguration] =
    useState<ReceiverHostConfiguration>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [nextItems, nextHostConfiguration] = await Promise.all([
        discoverDenonDevices(),
        getReceiverHostConfiguration(),
      ]);
      setItems(nextItems);
      setHostConfiguration(nextHostConfiguration);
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

  async function useReceiver(candidate: DiscoveryCandidate) {
    await setDiscoveredHost(candidate.host);
    setHostConfiguration({
      manualHost: hostConfiguration.manualHost,
      discoveredHost: candidate.host,
      effectiveHost: hostConfiguration.manualHost ?? candidate.host,
      source: hostConfiguration.manualHost ? "manual" : "discovered",
    });

    await showToast({
      style: Toast.Style.Success,
      title: "Saved discovered receiver",
      message: hostConfiguration.manualHost
        ? "Manual Host Override still takes precedence until you clear it."
        : candidate.host,
    });
  }

  async function clearReceiver() {
    await clearDiscoveredHost();
    setHostConfiguration({
      manualHost: hostConfiguration.manualHost,
      effectiveHost: hostConfiguration.manualHost,
      source: hostConfiguration.manualHost ? "manual" : undefined,
    });

    await showToast({
      style: Toast.Style.Success,
      title: "Cleared discovered receiver",
      message: hostConfiguration.manualHost
        ? "Manual Host Override is still active and takes precedence."
        : "Run Discover again before using receiver commands.",
    });
  }

  useEffect(() => {
    void load();
  }, [load]);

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
            title="Open Extension Preferences"
            icon={Icon.Gear}
            onAction={() => void openExtensionPreferences()}
          />
          {hostConfiguration.discoveredHost ? (
            <Action
              title="Clear Discovered Receiver"
              icon={Icon.Trash}
              style={Action.Style.Destructive}
              onAction={() => void clearReceiver()}
            />
          ) : null}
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
          description="Try again or set Manual Host Override in extension preferences."
        />
      ) : null}
      {items.map((candidate) => (
        <List.Item
          key={`${candidate.source}:${candidate.host}:${candidate.name}`}
          icon={Icon.Dot}
          title={candidate.name}
          subtitle={formatDiscoverySubtitle(candidate)}
          accessories={[
            { text: candidate.host },
            ...(hostConfiguration.discoveredHost === candidate.host
              ? [{ icon: Icon.CheckCircle, tooltip: "Selected by Discover" }]
              : []),
          ]}
          actions={
            <ActionPanel>
              <Action
                title="Use This Receiver"
                icon={Icon.CheckCircle}
                onAction={() => void useReceiver(candidate)}
              />
              <Action
                title="Copy Host and Open Preferences"
                icon={Icon.Clipboard}
                onAction={async () => {
                  await Clipboard.copy(candidate.host);
                  await showToast({
                    style: Toast.Style.Success,
                    title: "Copied Denon address",
                    message: candidate.host,
                  });
                  await openExtensionPreferences();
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
                title="Refresh Discovery"
                icon={Icon.ArrowClockwise}
                onAction={() => void load()}
              />
              <Action
                title="Open Extension Preferences"
                icon={Icon.Gear}
                onAction={() => void openExtensionPreferences()}
              />
              {hostConfiguration.discoveredHost ? (
                <Action
                  title="Clear Discovered Receiver"
                  icon={Icon.Trash}
                  style={Action.Style.Destructive}
                  onAction={() => void clearReceiver()}
                />
              ) : null}
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
