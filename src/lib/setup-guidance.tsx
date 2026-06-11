import {
  Action,
  ActionPanel,
  Detail,
  Icon,
  LaunchType,
  Toast,
  launchCommand,
  openExtensionPreferences,
  showToast,
} from "@raycast/api";

export const SETUP_REQUIRED_TITLE = "No receiver selected";
export const SETUP_REQUIRED_MESSAGE =
  "Run Discover to select a Denon CEOL receiver, or set Manual Host Override in extension preferences.";

export async function openDiscoverCommand(): Promise<void> {
  await launchCommand({
    name: "discover",
    type: LaunchType.UserInitiated,
  });
}

export async function showSetupRequiredToast(): Promise<void> {
  await showToast({
    style: Toast.Style.Failure,
    title: SETUP_REQUIRED_TITLE,
    message: SETUP_REQUIRED_MESSAGE,
    primaryAction: {
      title: "Open Discover",
      onAction: () => {
        void openDiscoverCommand();
      },
    },
    secondaryAction: {
      title: "Open Preferences",
      onAction: () => {
        void openExtensionPreferences();
      },
    },
  });
}

export function SetupRequiredView() {
  return (
    <Detail
      markdown={[
        `# ${SETUP_REQUIRED_TITLE}`,
        "",
        "No receiver has been selected yet.",
        "",
        "## Recommended setup",
        "",
        "Run **Discover**, select your Denon CEOL receiver, then choose **Use This Receiver**.",
        "",
        "## Manual override",
        "",
        "Set **Manual Host Override** in extension preferences only if discovery is unreliable or you want to pin a fixed address.",
        "",
        "When Manual Host Override is set, it takes precedence over the receiver selected in Discover until you clear it.",
      ].join("\n")}
      actions={
        <ActionPanel>
          <Action
            title="Open Discover"
            icon={Icon.MagnifyingGlass}
            onAction={() => void openDiscoverCommand()}
          />
          <Action
            title="Open Extension Preferences"
            icon={Icon.Gear}
            onAction={() => void openExtensionPreferences()}
          />
        </ActionPanel>
      }
    />
  );
}
