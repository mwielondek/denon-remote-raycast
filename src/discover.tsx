import {
  Action,
  ActionPanel,
  Clipboard,
  Icon,
  List,
  showToast,
  Toast,
} from "@raycast/api";
import { useEffect, useState } from "react";
import { discoverDenonDevices, DiscoveryCandidate } from "./lib/discovery";

function candidateSubtitle(candidate: DiscoveryCandidate): string {
  const sourceLabel = candidate.source === "ssdp" ? "SSDP" : "Bonjour";
  return [candidate.manufacturer, candidate.modelName, sourceLabel]
    .filter(Boolean)
    .join(" • ");
}

export default function Command() {
  const [items, setItems] = useState<DiscoveryCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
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
    }

    void load();
  }, []);

  return (
    <List
      isLoading={loading}
      searchBarPlaceholder="Search discovered Denon devices"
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
          subtitle={candidateSubtitle(candidate)}
          accessories={[{ text: candidate.host }]}
          actions={
            <ActionPanel>
              <Action
                title="Copy Host or IP Address"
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
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
