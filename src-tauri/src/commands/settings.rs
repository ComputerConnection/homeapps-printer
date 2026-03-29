use crate::models::device_info::{DeviceInfo, PowerSettings};
use crate::printer_client;
use crate::xml_helpers::{local_tag, read_text};
use quick_xml::events::Event;
use quick_xml::Reader;

pub(crate) fn parse_device_info(xml: &str) -> Result<DeviceInfo, String> {
    let mut reader = Reader::from_str(xml);
    let mut buf = Vec::new();
    let mut info = DeviceInfo::default();

    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                match tag.as_str() {
                    "ProductName" | "MakeAndModel" => {
                        let t = read_text(&mut reader);
                        if !t.is_empty() {
                            info.model = t;
                        }
                    }
                    "SerialNumber" | "ProductSerialNumber" => {
                        let t = read_text(&mut reader);
                        if !t.is_empty() {
                            info.serial = t;
                        }
                    }
                    "FirmwareDateCode" | "Date" => {
                        let t = read_text(&mut reader);
                        if !t.is_empty() && info.firmware_date.is_empty() {
                            info.firmware_date = t;
                        }
                    }
                    "FirmwareVersion" | "Revision" => {
                        let t = read_text(&mut reader);
                        if !t.is_empty() && info.firmware_version.is_empty() {
                            info.firmware_version = t;
                        }
                    }
                    "TotalMemory" => {
                        let t = read_text(&mut reader);
                        info.memory_mb = t.parse().unwrap_or(256);
                    }
                    "MacAddress" | "HardwareAddress" => {
                        let t = read_text(&mut reader);
                        if !t.is_empty() {
                            info.mac_address = t;
                        }
                    }
                    "Hostname" | "HostName" => {
                        let t = read_text(&mut reader);
                        if !t.is_empty() {
                            info.hostname = t;
                        }
                    }
                    "UUID" | "DeviceUUID" => {
                        let t = read_text(&mut reader);
                        if !t.is_empty() {
                            info.uuid = t;
                        }
                    }
                    _ => {}
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => return Err(format!("XML parse error: {}", e)),
            _ => {}
        }
        buf.clear();
    }

    Ok(info)
}

pub(crate) fn parse_power_settings(xml: &str) -> Result<PowerSettings, String> {
    let mut reader = Reader::from_str(xml);
    let mut buf = Vec::new();

    let mut settings = PowerSettings {
        quiet_mode: false,
        auto_off_minutes: 480,
        sleep_delay_minutes: 5,
    };

    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                match tag.as_str() {
                    "QuietMode" => {
                        let t = read_text(&mut reader);
                        settings.quiet_mode = t == "true" || t == "on" || t == "1";
                    }
                    "AutoOffDelayMinutes" | "AutoOff" => {
                        let t = read_text(&mut reader);
                        settings.auto_off_minutes = t.parse().unwrap_or(480);
                    }
                    "SleepDelayMinutes" | "SleepDelay" => {
                        let t = read_text(&mut reader);
                        settings.sleep_delay_minutes = t.parse().unwrap_or(5);
                    }
                    _ => {}
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => return Err(format!("XML parse error: {}", e)),
            _ => {}
        }
        buf.clear();
    }

    Ok(settings)
}

#[tauri::command]
pub async fn get_device_info() -> Result<DeviceInfo, String> {
    let xml = printer_client::fetch_xml("/DevMgmt/ProductConfigDyn.xml").await?;
    parse_device_info(&xml)
}

#[tauri::command]
pub async fn get_power_settings() -> Result<PowerSettings, String> {
    let xml = printer_client::fetch_xml("/DevMgmt/ProductConfigDyn.xml").await?;
    parse_power_settings(&xml)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_device_info_full() {
        let xml = r#"<ProductConfigDyn>
            <ProductName>HP Smart Tank 7602</ProductName>
            <SerialNumber>ABC123</SerialNumber>
            <FirmwareDateCode>2024-01-01</FirmwareDateCode>
            <FirmwareVersion>2.0.1</FirmwareVersion>
            <TotalMemory>512</TotalMemory>
            <MacAddress>AA:BB:CC:DD:EE:FF</MacAddress>
            <Hostname>printer-local</Hostname>
            <UUID>12345-abcde</UUID>
        </ProductConfigDyn>"#;
        let info = parse_device_info(xml).unwrap();
        assert_eq!(info.model, "HP Smart Tank 7602");
        assert_eq!(info.serial, "ABC123");
        assert_eq!(info.firmware_date, "2024-01-01");
        assert_eq!(info.firmware_version, "2.0.1");
        assert_eq!(info.memory_mb, 512);
        assert_eq!(info.mac_address, "AA:BB:CC:DD:EE:FF");
        assert_eq!(info.hostname, "printer-local");
        assert_eq!(info.uuid, "12345-abcde");
    }

    #[test]
    fn parse_device_info_defaults() {
        let xml = "<ProductConfigDyn></ProductConfigDyn>";
        let info = parse_device_info(xml).unwrap();
        assert_eq!(info.model, "HP Smart Tank 7600 series");
        assert_eq!(info.memory_mb, 256);
    }

    #[test]
    fn parse_device_info_alt_tags() {
        let xml = r#"<ProductConfigDyn>
            <MakeAndModel>HP DeskJet</MakeAndModel>
            <ProductSerialNumber>XYZ789</ProductSerialNumber>
            <Revision>3.1.0</Revision>
            <HardwareAddress>11:22:33:44:55:66</HardwareAddress>
            <HostName>my-printer</HostName>
            <DeviceUUID>uuid-alt</DeviceUUID>
        </ProductConfigDyn>"#;
        let info = parse_device_info(xml).unwrap();
        assert_eq!(info.model, "HP DeskJet");
        assert_eq!(info.serial, "XYZ789");
        assert_eq!(info.firmware_version, "3.1.0");
        assert_eq!(info.mac_address, "11:22:33:44:55:66");
        assert_eq!(info.hostname, "my-printer");
        assert_eq!(info.uuid, "uuid-alt");
    }

    #[test]
    fn parse_power_settings_custom() {
        let xml = r#"<ProductConfigDyn>
            <QuietMode>true</QuietMode>
            <AutoOffDelayMinutes>120</AutoOffDelayMinutes>
            <SleepDelayMinutes>10</SleepDelayMinutes>
        </ProductConfigDyn>"#;
        let ps = parse_power_settings(xml).unwrap();
        assert!(ps.quiet_mode);
        assert_eq!(ps.auto_off_minutes, 120);
        assert_eq!(ps.sleep_delay_minutes, 10);
    }

    #[test]
    fn parse_power_settings_defaults() {
        let xml = "<ProductConfigDyn></ProductConfigDyn>";
        let ps = parse_power_settings(xml).unwrap();
        assert!(!ps.quiet_mode);
        assert_eq!(ps.auto_off_minutes, 480);
        assert_eq!(ps.sleep_delay_minutes, 5);
    }

    #[test]
    fn parse_power_settings_alt_tags() {
        let xml = r#"<ProductConfigDyn>
            <QuietMode>on</QuietMode>
            <AutoOff>240</AutoOff>
            <SleepDelay>15</SleepDelay>
        </ProductConfigDyn>"#;
        let ps = parse_power_settings(xml).unwrap();
        assert!(ps.quiet_mode);
        assert_eq!(ps.auto_off_minutes, 240);
        assert_eq!(ps.sleep_delay_minutes, 15);
    }
}
