import { showToast, Toast } from "@raycast/api";
import { useCallback, useEffect, useRef, useState } from "react";
import { sendControl } from "./control";
import { queryStatus } from "./denon";
import {
  DENON_COMMANDS,
  DenonCommand,
  DenonInput,
  DenonStatus,
} from "./format";
import { getFavoriteInputs } from "./input-favorites";
import { getControlPreferences } from "./preferences";

export function useReceiver() {
  const [status, setStatus] = useState<DenonStatus | null>(null);
  const [favorites, setFavorites] = useState<DenonInput[]>([]);
  const [limit, setLimit] = useState<number>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const busy = useRef(false);

  const update = useCallback(async (command?: DenonCommand) => {
    if (busy.current) {
      if (command)
        await showToast({
          style: Toast.Style.Failure,
          title: "Receiver busy",
          message: "Try again when the current request finishes.",
        });
      return;
    }
    busy.current = true;
    setLoading(true);
    let sent = false;
    try {
      const prefs = await getControlPreferences();
      setLimit(prefs.maxSetVolume);
      if (command) {
        await sendControl(prefs, command);
        sent = true;
        if (command === DENON_COMMANDS.powerOn)
          await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      setStatus(await queryStatus(prefs));
      setError(null);
    } catch (caught) {
      const message =
        caught instanceof Error
          ? caught.message
          : "Check the receiver and network.";
      if (!command || sent) {
        setStatus(null);
        setError(message);
      }
      await showToast({
        style: Toast.Style.Failure,
        title: sent
          ? "Sent, but status unavailable"
          : command
            ? "Could not run command"
            : "Receiver unavailable",
        message,
      });
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, []);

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
  };
}
