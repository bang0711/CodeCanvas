use notify::{RecommendedWatcher, RecursiveMode, Watcher};
use std::path::Path;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, State};

#[derive(Default)]
pub struct WatchState(pub Mutex<Option<RecommendedWatcher>>);

/// Watch `path` recursively; emit "fs-change" with each changed path's parent
/// directory (forward-slash) so the frontend can reload just that folder.
/// Replaces any previous watcher (dropping it stops the old watch).
#[tauri::command]
pub fn watch_folder(
    app: AppHandle,
    state: State<'_, WatchState>,
    path: String,
) -> Result<(), String> {
    let handle = app.clone();
    let mut watcher = notify::recommended_watcher(move |res: notify::Result<notify::Event>| {
        if let Ok(event) = res {
            for p in event.paths {
                if let Some(parent) = p.parent() {
                    let dir = parent.to_string_lossy().replace('\\', "/");
                    let _ = handle.emit("fs-change", dir);
                }
            }
        }
    })
    .map_err(|e| e.to_string())?;

    watcher
        .watch(Path::new(&path), RecursiveMode::Recursive)
        .map_err(|e| e.to_string())?;

    *state.0.lock().unwrap() = Some(watcher);
    Ok(())
}
