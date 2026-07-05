mod extensions;
mod fs_cmds;
mod pty;
mod watcher;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(pty::PtyState::default())
        .manage(watcher::WatchState::default())
        .invoke_handler(tauri::generate_handler![
            fs_cmds::read_dir,
            fs_cmds::read_file,
            fs_cmds::write_file,
            fs_cmds::create_file,
            fs_cmds::list_files_recursive,
            fs_cmds::rename_path,
            fs_cmds::delete_path,
            fs_cmds::create_dir,
            fs_cmds::copy_path,
            fs_cmds::search_in_files,
            fs_cmds::home_dir,
            fs_cmds::list_drives,
            watcher::watch_folder,
            extensions::ext_search,
            extensions::ext_get,
            extensions::ext_fetch,
            extensions::ext_install,
            extensions::ext_uninstall,
            extensions::ext_list_installed,
            extensions::read_file_base64,
            pty::pty_spawn,
            pty::pty_write,
            pty::pty_resize,
            pty::pty_kill
        ])
        .on_window_event(|window, event| {
            // ConPTY children outlive the app otherwise (orphaned conhost.exe)
            if let tauri::WindowEvent::CloseRequested { .. } = event {
                pty::kill_all(&window.state::<pty::PtyState>());
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
