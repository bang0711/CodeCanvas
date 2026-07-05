import { check } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { confirm } from "@tauri-apps/plugin-dialog";

/**
 * Check GitHub releases for a newer version; on confirm, download + install and
 * relaunch. `setStatus` receives short user-facing messages.
 */
export async function checkForUpdates(setStatus: (msg: string) => void): Promise<void> {
  setStatus("Checking for updates…");
  try {
    const update = await check();
    if (!update) {
      setStatus("You're up to date.");
      return;
    }
    const ok = await confirm(
      `Version ${update.version} is available. Download and restart now?`,
      { title: "Update Available" },
    );
    if (!ok) {
      setStatus(`Update ${update.version} available.`);
      return;
    }
    setStatus("Downloading update…");
    await update.downloadAndInstall();
    await relaunch();
  } catch (e) {
    setStatus(`Update check failed: ${String(e)}`);
  }
}
