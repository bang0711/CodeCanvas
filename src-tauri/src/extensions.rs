// Open VSX-backed extension marketplace: search/detail proxy (avoids CORS) plus
// .vsix download + unzip into the app's extensions dir. Enable/disable and the
// applying of declarative contributions (themes, grammars, snippets) live on the
// frontend — installed == present on disk here.
use std::fs;
use std::io::Cursor;
use std::path::PathBuf;
use tauri::Manager;

const API: &str = "https://open-vsx.org/api";

fn ext_root(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| e.to_string())?
        .join("extensions");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

async fn get_text(url: &str) -> Result<String, String> {
    let res = reqwest::get(url).await.map_err(|e| e.to_string())?;
    if !res.status().is_success() {
        return Err(format!("HTTP {}", res.status()));
    }
    res.text().await.map_err(|e| e.to_string())
}

/// Raw Open VSX search JSON (frontend parses it).
#[tauri::command]
pub async fn ext_search(query: String, size: u32) -> Result<String, String> {
    let url = format!(
        "{API}/-/search?query={}&size={}&sortBy=relevance&sortOrder=desc&includeAllVersions=false",
        urlencoding::encode(&query),
        size,
    );
    get_text(&url).await
}

/// Raw Open VSX extension detail JSON.
#[tauri::command]
pub async fn ext_get(namespace: String, name: String) -> Result<String, String> {
    get_text(&format!("{API}/{namespace}/{name}")).await
}

/// Fetch readme/markdown (or any text asset) by URL.
#[tauri::command]
pub async fn ext_fetch(url: String) -> Result<String, String> {
    get_text(&url).await
}

/// Download a .vsix and unzip it into extensions/<namespace>.<name>/.
/// Returns the extension's package.json as a string.
#[tauri::command]
pub async fn ext_install(
    app: tauri::AppHandle,
    namespace: String,
    name: String,
    download_url: String,
) -> Result<String, String> {
    let bytes = reqwest::get(&download_url)
        .await
        .map_err(|e| e.to_string())?
        .bytes()
        .await
        .map_err(|e| e.to_string())?;

    let dir = ext_root(&app)?.join(format!("{namespace}.{name}"));
    if dir.exists() {
        fs::remove_dir_all(&dir).map_err(|e| e.to_string())?;
    }
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;

    let mut zip = zip::ZipArchive::new(Cursor::new(bytes)).map_err(|e| e.to_string())?;
    for i in 0..zip.len() {
        let mut entry = zip.by_index(i).map_err(|e| e.to_string())?;
        let entry_name = entry.name().to_string();
        // vsix payload lives under "extension/"; ignore [Content_Types].xml etc
        let rel = match entry_name.strip_prefix("extension/") {
            Some(r) if !r.is_empty() => r,
            _ => continue,
        };
        let out = dir.join(rel);
        if entry.is_dir() {
            fs::create_dir_all(&out).map_err(|e| e.to_string())?;
            continue;
        }
        if let Some(parent) = out.parent() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        let mut file = fs::File::create(&out).map_err(|e| e.to_string())?;
        std::io::copy(&mut entry, &mut file).map_err(|e| e.to_string())?;
    }

    fs::read_to_string(dir.join("package.json")).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn ext_uninstall(app: tauri::AppHandle, id: String) -> Result<(), String> {
    let dir = ext_root(&app)?.join(&id);
    if dir.exists() {
        fs::remove_dir_all(&dir).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// One installed extension: dir path + its package.json (frontend reads
/// contributes/displayName/etc from the manifest).
#[derive(serde::Serialize)]
pub struct InstalledExt {
    id: String,
    dir: String,
    manifest: String,
}

#[tauri::command]
pub fn ext_list_installed(app: tauri::AppHandle) -> Result<Vec<InstalledExt>, String> {
    let root = ext_root(&app)?;
    let mut out = Vec::new();
    for entry in fs::read_dir(&root).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        if !entry.path().is_dir() {
            continue;
        }
        let manifest_path = entry.path().join("package.json");
        let manifest = match fs::read_to_string(&manifest_path) {
            Ok(m) => m,
            Err(_) => continue,
        };
        out.push(InstalledExt {
            id: entry.file_name().to_string_lossy().to_string(),
            dir: entry.path().to_string_lossy().replace('\\', "/"),
            manifest,
        });
    }
    Ok(out)
}

/// Read any file (e.g. an icon-theme .woff) as base64 for a data: URL.
#[tauri::command]
pub fn read_file_base64(path: String) -> Result<String, String> {
    use base64::Engine as _;
    let bytes = std::fs::read(&path).map_err(|e| e.to_string())?;
    Ok(base64::engine::general_purpose::STANDARD.encode(bytes))
}
