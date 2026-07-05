// Set the app version everywhere at once: `bun run update-version 2.0.0`
// Updates package.json, src-tauri/tauri.conf.json, and src-tauri/Cargo.toml.
import { readFileSync, writeFileSync } from "node:fs";

const version = process.argv[2];
if (!version || !/^\d+\.\d+\.\d+([.-].+)?$/.test(version)) {
  console.error("Usage: bun run update-version <x.y.z>");
  process.exit(1);
}

function patchJson(path, key) {
  const json = JSON.parse(readFileSync(path, "utf8"));
  json[key] = version;
  writeFileSync(path, JSON.stringify(json, null, 2) + "\n");
  console.log(`  ${path} -> ${version}`);
}

patchJson("package.json", "version");
patchJson("src-tauri/tauri.conf.json", "version");

// Cargo.toml: the first line-anchored `version = "..."` is the [package] version
const cargoPath = "src-tauri/Cargo.toml";
const cargo = readFileSync(cargoPath, "utf8").replace(
  /^version = ".*"/m,
  `version = "${version}"`,
);
writeFileSync(cargoPath, cargo);
console.log(`  ${cargoPath} -> ${version}`);

console.log(
  `\nVersion set to ${version}. To release:\n` +
    `  git commit -am "release v${version}"\n` +
    `  git tag v${version} && git push origin v${version}\n` +
    `(the tag triggers .github/workflows/release.yml)`,
);
