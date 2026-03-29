use tauri::{
    image::Image,
    menu::{MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager,
};

use crate::commands::dashboard::get_consumables;

pub fn setup_tray(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let open = MenuItemBuilder::with_id("open", "Open Smart Tank").build(app)?;
    let status = MenuItemBuilder::with_id("status", "Printer Status").build(app)?;
    let ink = MenuItemBuilder::with_id("ink", "Ink Levels").build(app)?;
    let quit = MenuItemBuilder::with_id("quit", "Quit").build(app)?;

    let menu = MenuBuilder::new(app)
        .items(&[&open, &status, &ink, &quit])
        .build()?;

    let icon = Image::from_path("icons/32x32.png")
        .unwrap_or_else(|_| Image::from_bytes(include_bytes!("../icons/32x32.png")).expect("icon"));

    let _tray = TrayIconBuilder::new()
        .icon(icon)
        .menu(&menu)
        .tooltip("Smart Tank — Loading...")
        .on_menu_event(move |app, event| match event.id().as_ref() {
            "open" => {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.show();
                    let _ = w.set_focus();
                }
            }
            "status" => {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.show();
                    let _ = w.set_focus();
                    let _ = w.eval("window.location.hash = '#/'");
                }
            }
            "ink" => {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.show();
                    let _ = w.set_focus();
                    let _ = w.eval("window.location.hash = '#/'");
                }
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.show();
                    let _ = w.set_focus();
                }
            }
        })
        .build(app)?;

    // Start background ink polling for tooltip
    let handle = app.clone();
    tauri::async_runtime::spawn(async move {
        loop {
            if let Ok(data) = get_consumables().await {
                let mut tooltip_parts: Vec<String> = Vec::new();
                tooltip_parts.push("Smart Tank 7600".to_string());

                for c in &data.consumables {
                    if c.level_pct >= 0 {
                        let label = if c.color.contains("Cyan") && c.color.contains("Magenta") {
                            "CMY Cart"
                        } else if c.color == "Black" && c.consumable_type.contains("cart") {
                            "K Cart"
                        } else {
                            &c.color
                        };
                        tooltip_parts.push(format!("{}: {}%", label, c.level_pct));
                    }
                }

                let tooltip = tooltip_parts.join(" | ");

                // Check for low ink
                let has_low = data
                    .consumables
                    .iter()
                    .any(|c| c.level_pct >= 0 && c.level_pct < 15);

                if has_low {
                    let _ = handle.emit("low-ink", &data.consumables);
                }

                // Update tray tooltip
                if let Some(tray) = handle.tray_by_id("main") {
                    let _ = tray.set_tooltip(Some(&tooltip));
                }
            }

            tokio::time::sleep(std::time::Duration::from_secs(60)).await;
        }
    });

    Ok(())
}
