import {
  Action,
  ActionPanel,
  Icon,
  List,
  showToast,
  Toast,
} from "@raycast/api";
import { sendCommand } from "./lib/denon";
import { DENON_INPUT_OPTIONS, formatInputCommand } from "./lib/format";
import { getControlPreferences } from "./lib/preferences";

function getErrorMessage(caught: unknown): string {
  return caught instanceof Error ? caught.message : "Unknown error";
}

export default function Command() {
  async function setInput(input: (typeof DENON_INPUT_OPTIONS)[number]) {
    try {
      await sendCommand(
        await getControlPreferences(),
        formatInputCommand(input.value),
      );
      await showToast({
        style: Toast.Style.Success,
        title: `Input set to ${input.label}`,
      });
    } catch (caught) {
      await showToast({
        style: Toast.Style.Failure,
        title: `Could not set input to ${input.label}`,
        message: getErrorMessage(caught),
      });
    }
  }

  return (
    <List searchBarPlaceholder="Search Denon CEOL inputs">
      {DENON_INPUT_OPTIONS.map((input) => (
        <List.Item
          key={input.value}
          icon={Icon.Switch}
          title={input.label}
          subtitle={input.description}
          actions={
            <ActionPanel>
              <Action
                title="Set Input"
                icon={Icon.Switch}
                onAction={() => void setInput(input)}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
