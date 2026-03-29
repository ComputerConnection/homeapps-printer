mod commands;
mod models;
mod printer_client;
mod tray;
pub mod xml_helpers;


#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            let handle = app.handle().clone();
            tray::setup_tray(&handle)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Dashboard
            commands::dashboard::get_printer_status,
            commands::dashboard::get_consumables,
            commands::dashboard::get_usage,
            commands::dashboard::get_media,
            // Printing
            commands::printing::get_print_capabilities,
            commands::printing::print_file,
            // Scanning
            commands::scanning::get_scanner_capabilities,
            commands::scanning::start_scan,
            commands::scanning::get_scan_document,
            commands::scanning::save_scan_file,
            // Jobs
            commands::jobs::get_jobs,
            commands::jobs::cancel_job,
            // Fax
            commands::fax::get_fax_log,
            commands::fax::get_fax_config,
            // Settings
            commands::settings::get_device_info,
            commands::settings::get_power_settings,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
