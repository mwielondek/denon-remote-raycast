import { showToast, Toast } from "@raycast/api";
import { useCallback, useEffect, useState } from "react";
import {
  nextMuteCommand,
  readControlStatus,
  sendControl,
  sendVolumeSteps,
} from "./control";
import {
  DENON_COMMANDS,
  DenonCommand,
  DenonInput,
  DenonStatus,
} from "./format";
import { getFavoriteInputs } from "./input-favorites";
import { getControlPreferences } from "./preferences";

import { createReceiverQueue, createVolumeBatch } from "./volume-batch";

type Action = DenonCommand | "toggleMute" | number;

export function useReceiver() {
  const [status, setStatus] = useState<DenonStatus | null>(null);
  const [favorites, setFavorites] = useState<DenonInput[]>([]);
  const [limit, setLimit] = useState<number>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [enqueue] = useState(createReceiverQueue);

  const execute = useCallback(async (action?: Action) => {
    setLoading(true);
    let sent = false;
    try {
      const prefs = await getControlPreferences();
      setLimit(prefs.maxSetVolume);
      const command =
        typeof action === "number"
          ? undefined
          : action === "toggleMute"
            ? await nextMuteCommand(prefs)
            : action;
      if (typeof action === "number") {
        await sendVolumeSteps(prefs, action);
        sent = true;
      } else if (command) {
        await sendControl(prefs, command);
        sent = true;
        if (command === DENON_COMMANDS.powerOn)
          await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      const { status, muteConfirmed } = await readControlStatus(prefs, command);
      setStatus(status);
      if (!muteConfirmed) {
        await showToast({
          style: Toast.Style.Failure,
          title: "Receiver did not confirm the mute change",
          message:
            status.power === "standby"
              ? "Turn on the receiver first."
              : "Check the receiver and try again.",
        });
      }
      setError(null);
    } catch (caught) {
      const message =
        caught instanceof Error
          ? caught.message
          : "Check the receiver and network.";
      if (!action || sent) {
        setStatus(null);
        setError(message);
      }
      await showToast({
        style: Toast.Style.Failure,
        title: sent
          ? "Sent, but status unavailable"
          : action
            ? "Could not run command"
            : "Receiver unavailable",
        message,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const [batch] = useState(() =>
    createVolumeBatch((take) => {
      void enqueue(async () => {
        const steps = take();
        if (steps) await execute(steps);
      });
    }),
  );
  useEffect(() => batch.cancel, [batch]);

  const update = useCallback(
    (action?: DenonCommand | "toggleMute") => enqueue(() => execute(action)),
    [enqueue, execute],
  );

  const refresh = useCallback(async () => {
    await Promise.all([
      update(),
      getFavoriteInputs()
        .then(setFavorites)
        .catch(() =>
          showToast({
            style: Toast.Style.Failure,
            title: "Could not load favorites",
          }),
        ),
    ]);
  }, [update]);

  useEffect(() => {
    void refresh();
  }, [refresh]);
  return {
    status,
    favorites,
    setFavorites,
    loading,
    error,
    limit,
    refresh,
    run: update,
    stepVolume: batch.press,
  };
}
