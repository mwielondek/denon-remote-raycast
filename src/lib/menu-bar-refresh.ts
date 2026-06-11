import { LaunchType, launchCommand } from "@raycast/api";

export async function refreshMenuBarCommand(): Promise<void> {
  try {
    await launchCommand({ name: "menu-bar", type: LaunchType.Background });
  } catch (caught) {
    console.warn("Could not refresh menu bar command", caught);
  }
}
