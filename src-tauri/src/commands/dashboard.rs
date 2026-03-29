use crate::models::consumables::{ConsumableInfo, ConsumablesData};
use crate::models::media::{MediaData, TrayInfo};
use crate::models::status::{PrinterAlert, PrinterStatus};
use crate::models::usage::UsageData;
use crate::printer_client;
use crate::xml_helpers::{local_tag, read_text};
use quick_xml::events::Event;
use quick_xml::Reader;

pub(crate) fn parse_printer_status(xml: &str) -> Result<PrinterStatus, String> {
    let mut reader = Reader::from_str(xml);
    let mut buf = Vec::new();

    let mut status = PrinterStatus::default();
    let mut alerts: Vec<PrinterAlert> = Vec::new();
    let mut in_alert = false;
    let mut current_alert = PrinterAlert {
        severity: String::new(),
        code: String::new(),
        description: String::new(),
    };

    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                match tag.as_str() {
                    "StatusCategory" => {
                        let t = read_text(&mut reader);
                        status.status_category = t.clone();
                        status.status = match t.as_str() {
                            "ready" | "idle" => "idle".to_string(),
                            "processing" => "processing".to_string(),
                            _ => t.to_lowercase(),
                        };
                    }
                    "Alert" | "AlertDetails" => {
                        in_alert = true;
                        current_alert = PrinterAlert {
                            severity: String::new(),
                            code: String::new(),
                            description: String::new(),
                        };
                    }
                    "Severity" if in_alert => {
                        current_alert.severity = read_text(&mut reader);
                    }
                    "AlertCode" | "ErrorCode" if in_alert => {
                        current_alert.code = read_text(&mut reader);
                    }
                    "AlertDescription" if in_alert => {
                        current_alert.description = read_text(&mut reader);
                    }
                    _ => {}
                }
            }
            Ok(Event::End(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                if (tag == "Alert" || tag == "AlertDetails") && in_alert {
                    if !current_alert.code.is_empty() || !current_alert.severity.is_empty() {
                        alerts.push(current_alert.clone());
                    }
                    in_alert = false;
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => return Err(format!("XML parse error: {}", e)),
            _ => {}
        }
        buf.clear();
    }

    status.alerts = alerts;
    Ok(status)
}

pub(crate) fn parse_consumables(xml: &str) -> Result<ConsumablesData, String> {
    let mut reader = Reader::from_str(xml);
    let mut buf = Vec::new();

    let mut consumables: Vec<ConsumableInfo> = Vec::new();
    let mut in_consumable = false;
    let mut current = ConsumableInfo {
        label: String::new(),
        consumable_type: String::new(),
        color: String::new(),
        level_pct: -1,
        state: "ok".to_string(),
    };

    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                match tag.as_str() {
                    "ConsumableInfo" => {
                        in_consumable = true;
                        current = ConsumableInfo {
                            label: String::new(),
                            consumable_type: String::new(),
                            color: String::new(),
                            level_pct: -1,
                            state: "ok".to_string(),
                        };
                    }
                    "ConsumableLabelCode" if in_consumable => {
                        current.label = read_text(&mut reader);
                    }
                    "ConsumableTypeEnum" if in_consumable => {
                        current.consumable_type = read_text(&mut reader);
                    }
                    "ConsumableSelectibilityColorCodeValue" if in_consumable => {
                        current.color = read_text(&mut reader);
                    }
                    "ConsumablePercentageLevelRemaining" if in_consumable => {
                        let t = read_text(&mut reader);
                        current.level_pct = t.parse().unwrap_or(-1);
                    }
                    "ConsumableStateEnum" if in_consumable => {
                        current.state = read_text(&mut reader);
                    }
                    _ => {}
                }
            }
            Ok(Event::End(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                if tag == "ConsumableInfo" && in_consumable {
                    consumables.push(current.clone());
                    in_consumable = false;
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => return Err(format!("XML parse error: {}", e)),
            _ => {}
        }
        buf.clear();
    }

    Ok(ConsumablesData { consumables })
}

pub(crate) fn parse_usage(xml: &str) -> Result<UsageData, String> {
    let mut reader = Reader::from_str(xml);
    let mut buf = Vec::new();
    let mut usage = UsageData::default();

    let mut context: Vec<String> = Vec::new();

    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                match tag.as_str() {
                    "TotalImpressions" => {
                        let t = read_text(&mut reader);
                        usage.total_impressions = t.parse().unwrap_or(0);
                    }
                    "ColorImpressions" => {
                        let t = read_text(&mut reader);
                        usage.color_impressions = t.parse().unwrap_or(0);
                    }
                    "MonochromeImpressions" => {
                        let t = read_text(&mut reader);
                        usage.mono_impressions = t.parse().unwrap_or(0);
                    }
                    "DuplexSheets" => {
                        let t = read_text(&mut reader);
                        usage.duplex_sheets = t.parse().unwrap_or(0);
                    }
                    "JamEvents" => {
                        let t = read_text(&mut reader);
                        usage.jam_events = t.parse().unwrap_or(0);
                    }
                    "MispickEvents" => {
                        let t = read_text(&mut reader);
                        usage.mispick_events = t.parse().unwrap_or(0);
                    }
                    "FrontPanelCancelCount" => {
                        let t = read_text(&mut reader);
                        usage.front_panel_cancel = t.parse().unwrap_or(0);
                    }
                    "ScanFlatbedCount" | "FlatbedImages" => {
                        let t = read_text(&mut reader);
                        let v: u64 = t.parse().unwrap_or(0);
                        if v > usage.scan_flatbed_count {
                            usage.scan_flatbed_count = v;
                        }
                    }
                    "ScanAdfCount" | "AdfImages" => {
                        let t = read_text(&mut reader);
                        let v: u64 = t.parse().unwrap_or(0);
                        if v > usage.scan_adf_count {
                            usage.scan_adf_count = v;
                        }
                    }
                    "CopyCount" if context.last().map(|s| s.as_str()) == Some("CopyApp") => {
                        let t = read_text(&mut reader);
                        usage.copy_count = t.parse().unwrap_or(0);
                    }
                    "FaxSendCount" | "SentCount" => {
                        let t = read_text(&mut reader);
                        let v: u64 = t.parse().unwrap_or(0);
                        if v > usage.fax_send_count {
                            usage.fax_send_count = v;
                        }
                    }
                    "FaxRecvCount" | "ReceivedCount" => {
                        let t = read_text(&mut reader);
                        let v: u64 = t.parse().unwrap_or(0);
                        if v > usage.fax_recv_count {
                            usage.fax_recv_count = v;
                        }
                    }
                    "MarkerUsed" | "InkUsed" => {
                        context.push(tag);
                    }
                    "CumulativeMarkingAgentUsed" => {
                        let t = read_text(&mut reader);
                        let _ml: f64 = t.parse().unwrap_or(0.0);
                    }
                    _ => {
                        context.push(tag);
                    }
                }
            }
            Ok(Event::End(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                if context.last().map(|s| s.as_str()) == Some(&tag) {
                    context.pop();
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => return Err(format!("XML parse error: {}", e)),
            _ => {}
        }
        buf.clear();
    }

    // If color + mono don't add up, derive
    if usage.color_impressions == 0 && usage.mono_impressions == 0 && usage.total_impressions > 0 {
        usage.mono_impressions = usage.total_impressions;
    }

    Ok(usage)
}

pub(crate) fn parse_media(xml: &str) -> Result<MediaData, String> {
    let mut reader = Reader::from_str(xml);
    let mut buf = Vec::new();

    let mut trays: Vec<TrayInfo> = Vec::new();
    let mut in_tray = false;
    let mut current = TrayInfo {
        tray_id: String::new(),
        media_size: String::new(),
        media_type: String::new(),
        state: "unknown".to_string(),
    };

    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                match tag.as_str() {
                    "InputTray" | "MediaHandlingTray" | "InputBin" => {
                        in_tray = true;
                        current = TrayInfo {
                            tray_id: String::new(),
                            media_size: String::new(),
                            media_type: String::new(),
                            state: "unknown".to_string(),
                        };
                    }
                    "InputTrayName" | "BinType" if in_tray => {
                        current.tray_id = read_text(&mut reader);
                    }
                    "MediaSizeName" | "MediaSize" if in_tray => {
                        current.media_size = read_text(&mut reader);
                    }
                    "MediaTypeName" | "MediaType" if in_tray => {
                        current.media_type = read_text(&mut reader);
                    }
                    "InputTrayState" | "MediaPresence" if in_tray => {
                        let t = read_text(&mut reader);
                        current.state = match t.as_str() {
                            "loaded" | "present" | "Loaded" => "loaded".to_string(),
                            "empty" | "notPresent" | "Empty" => "empty".to_string(),
                            _ => t.to_lowercase(),
                        };
                    }
                    _ => {}
                }
            }
            Ok(Event::End(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                if (tag == "InputTray" || tag == "MediaHandlingTray" || tag == "InputBin") && in_tray {
                    trays.push(current.clone());
                    in_tray = false;
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => return Err(format!("XML parse error: {}", e)),
            _ => {}
        }
        buf.clear();
    }

    Ok(MediaData { trays })
}

#[tauri::command]
pub async fn get_printer_status() -> Result<PrinterStatus, String> {
    let xml = printer_client::fetch_xml("/DevMgmt/ProductStatusDyn.xml").await?;
    parse_printer_status(&xml)
}

#[tauri::command]
pub async fn get_consumables() -> Result<ConsumablesData, String> {
    let xml = printer_client::fetch_xml("/DevMgmt/ConsumableConfigDyn.xml").await?;
    parse_consumables(&xml)
}

#[tauri::command]
pub async fn get_usage() -> Result<UsageData, String> {
    let xml = printer_client::fetch_xml("/DevMgmt/ProductUsageDyn.xml").await?;
    parse_usage(&xml)
}

#[tauri::command]
pub async fn get_media() -> Result<MediaData, String> {
    let xml = printer_client::fetch_xml("/DevMgmt/MediaHandlingDyn.xml").await?;
    parse_media(&xml)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_printer_status_ready() {
        let xml = r#"<ProductStatusDyn>
            <StatusCategory>ready</StatusCategory>
        </ProductStatusDyn>"#;
        let s = parse_printer_status(xml).unwrap();
        assert_eq!(s.status, "idle");
        assert_eq!(s.status_category, "ready");
        assert!(s.alerts.is_empty());
    }

    #[test]
    fn parse_printer_status_processing() {
        let xml = r#"<ProductStatusDyn>
            <StatusCategory>processing</StatusCategory>
        </ProductStatusDyn>"#;
        let s = parse_printer_status(xml).unwrap();
        assert_eq!(s.status, "processing");
    }

    #[test]
    fn parse_printer_status_with_alerts() {
        let xml = r#"<ProductStatusDyn>
            <dd:StatusCategory>ready</dd:StatusCategory>
            <Alert>
                <Severity>warning</Severity>
                <AlertCode>LowInk</AlertCode>
                <AlertDescription>Cyan ink low</AlertDescription>
            </Alert>
            <Alert>
                <Severity>critical</Severity>
                <ErrorCode>PaperJam</ErrorCode>
            </Alert>
        </ProductStatusDyn>"#;
        let s = parse_printer_status(xml).unwrap();
        assert_eq!(s.alerts.len(), 2);
        assert_eq!(s.alerts[0].severity, "warning");
        assert_eq!(s.alerts[0].code, "LowInk");
        assert_eq!(s.alerts[0].description, "Cyan ink low");
        assert_eq!(s.alerts[1].code, "PaperJam");
    }

    #[test]
    fn parse_consumables_multiple() {
        let xml = r#"<ConsumableConfigDyn>
            <ConsumableInfo>
                <ConsumableLabelCode>Black</ConsumableLabelCode>
                <ConsumableTypeEnum>ink</ConsumableTypeEnum>
                <ConsumableSelectibilityColorCodeValue>Black</ConsumableSelectibilityColorCodeValue>
                <ConsumablePercentageLevelRemaining>75</ConsumablePercentageLevelRemaining>
                <ConsumableStateEnum>ok</ConsumableStateEnum>
            </ConsumableInfo>
            <ConsumableInfo>
                <ConsumableLabelCode>Cyan</ConsumableLabelCode>
                <ConsumableTypeEnum>ink</ConsumableTypeEnum>
                <ConsumableSelectibilityColorCodeValue>Cyan</ConsumableSelectibilityColorCodeValue>
                <ConsumablePercentageLevelRemaining>30</ConsumablePercentageLevelRemaining>
                <ConsumableStateEnum>ok</ConsumableStateEnum>
            </ConsumableInfo>
        </ConsumableConfigDyn>"#;
        let data = parse_consumables(xml).unwrap();
        assert_eq!(data.consumables.len(), 2);
        assert_eq!(data.consumables[0].label, "Black");
        assert_eq!(data.consumables[0].level_pct, 75);
        assert_eq!(data.consumables[1].color, "Cyan");
        assert_eq!(data.consumables[1].level_pct, 30);
    }

    #[test]
    fn parse_consumables_empty() {
        let xml = "<ConsumableConfigDyn></ConsumableConfigDyn>";
        let data = parse_consumables(xml).unwrap();
        assert!(data.consumables.is_empty());
    }

    #[test]
    fn parse_consumables_missing_level() {
        let xml = r#"<ConsumableConfigDyn>
            <ConsumableInfo>
                <ConsumableLabelCode>Printhead</ConsumableLabelCode>
                <ConsumableTypeEnum>printhead</ConsumableTypeEnum>
            </ConsumableInfo>
        </ConsumableConfigDyn>"#;
        let data = parse_consumables(xml).unwrap();
        assert_eq!(data.consumables[0].level_pct, -1);
    }

    #[test]
    fn parse_usage_basic() {
        let xml = r#"<ProductUsageDyn>
            <TotalImpressions>1500</TotalImpressions>
            <ColorImpressions>500</ColorImpressions>
            <MonochromeImpressions>1000</MonochromeImpressions>
            <DuplexSheets>200</DuplexSheets>
            <JamEvents>3</JamEvents>
            <ScanFlatbedCount>42</ScanFlatbedCount>
            <CopyApp><CopyCount>10</CopyCount></CopyApp>
        </ProductUsageDyn>"#;
        let u = parse_usage(xml).unwrap();
        assert_eq!(u.total_impressions, 1500);
        assert_eq!(u.color_impressions, 500);
        assert_eq!(u.mono_impressions, 1000);
        assert_eq!(u.duplex_sheets, 200);
        assert_eq!(u.jam_events, 3);
        assert_eq!(u.scan_flatbed_count, 42);
        assert_eq!(u.copy_count, 10);
    }

    #[test]
    fn parse_usage_derives_mono_from_total() {
        let xml = r#"<ProductUsageDyn>
            <TotalImpressions>300</TotalImpressions>
        </ProductUsageDyn>"#;
        let u = parse_usage(xml).unwrap();
        assert_eq!(u.total_impressions, 300);
        assert_eq!(u.mono_impressions, 300);
    }

    #[test]
    fn parse_usage_alt_tag_names() {
        let xml = r#"<ProductUsageDyn>
            <FlatbedImages>55</FlatbedImages>
            <AdfImages>20</AdfImages>
            <SentCount>7</SentCount>
            <ReceivedCount>3</ReceivedCount>
        </ProductUsageDyn>"#;
        let u = parse_usage(xml).unwrap();
        assert_eq!(u.scan_flatbed_count, 55);
        assert_eq!(u.scan_adf_count, 20);
        assert_eq!(u.fax_send_count, 7);
        assert_eq!(u.fax_recv_count, 3);
    }

    #[test]
    fn parse_media_two_trays() {
        let xml = r#"<MediaHandlingDyn>
            <InputTray>
                <InputTrayName>Tray 1</InputTrayName>
                <MediaSizeName>Letter</MediaSizeName>
                <MediaTypeName>Plain</MediaTypeName>
                <InputTrayState>loaded</InputTrayState>
            </InputTray>
            <InputTray>
                <InputTrayName>Photo Tray</InputTrayName>
                <MediaSizeName>4x6</MediaSizeName>
                <MediaTypeName>Photo</MediaTypeName>
                <InputTrayState>empty</InputTrayState>
            </InputTray>
        </MediaHandlingDyn>"#;
        let m = parse_media(xml).unwrap();
        assert_eq!(m.trays.len(), 2);
        assert_eq!(m.trays[0].tray_id, "Tray 1");
        assert_eq!(m.trays[0].media_size, "Letter");
        assert_eq!(m.trays[0].state, "loaded");
        assert_eq!(m.trays[1].state, "empty");
    }

    #[test]
    fn parse_media_state_normalization() {
        let xml = r#"<MediaHandlingDyn>
            <InputBin>
                <BinType>Main</BinType>
                <MediaPresence>present</MediaPresence>
            </InputBin>
            <InputBin>
                <BinType>Photo</BinType>
                <MediaPresence>notPresent</MediaPresence>
            </InputBin>
        </MediaHandlingDyn>"#;
        let m = parse_media(xml).unwrap();
        assert_eq!(m.trays[0].state, "loaded");
        assert_eq!(m.trays[1].state, "empty");
    }
}
