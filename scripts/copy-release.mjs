// Copies the built binary + installers into ./release (cross-platform).
import { cpSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const rel = join("src-tauri", "target", "release");
mkdirSync("release", { recursive: true });

const bin = process.platform === "win32" ? "codecanvas.exe" : "codecanvas";
if (existsSync(join(rel, bin))) cpSync(join(rel, bin), join("release", bin));

// installers: nsis/msi (win), dmg (mac), deb/rpm/appimage (linux)
const bundleRoot = join(rel, "bundle");
if (existsSync(bundleRoot)) {
  for (const dir of readdirSync(bundleRoot)) {
    const d = join(bundleRoot, dir);
    for (const f of readdirSync(d)) {
      if (/\.(exe|msi|dmg|AppImage|deb|rpm)$/i.test(f)) {
        cpSync(join(d, f), join("release", f));
      }
    }
  }
}
console.log("release/ updated");
