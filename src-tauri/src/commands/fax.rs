use crate::models::fax::{FaxConfig, FaxLogEntry};
use crate::printer_client;
use crate::xml_helpers::{local_tag, read_text};
use quick_xml::events::Event;
use quick_xml::Reader;

pub(crate) fn parse_fax_log(xml: &str) -> Result<Vec<FaxLogEntry>, String> {
    let mut reader = Reader::from_str(xml);
    let mut buf = Vec::new();

    let mut entries: Vec<FaxLogEntry> = Vec::new();
    let mut in_entry = false;
    let mut current = FaxLogEntry {
        caller_id: String::new(),
        fax_number: String::new(),
        timestamp: String::new(),
        direction: String::new(),
        result: String::new(),
        pages: 0,
        duration: String::new(),
    };

    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                match tag.as_str() {
                    "FaxActivityLogEntry" | "ActivityEntry" => {
                        in_entry = true;
                        current = FaxLogEntry {
                            caller_id: String::new(),
                            fax_number: String::new(),
                            timestamp: String::new(),
                            direction: String::new(),
                            result: String::new(),
                            pages: 0,
                            duration: String::new(),
                        };
                    }
                    "CallerID" | "CallerId" if in_entry => {
                        current.caller_id = read_text(&mut reader);
                    }
                    "FaxNumber" | "PhoneNumber" if in_entry => {
                        current.fax_number = read_text(&mut reader);
                    }
                    "DateTime" | "Timestamp" if in_entry => {
                        current.timestamp = read_text(&mut reader);
                    }
                    "Direction" | "Type" if in_entry => {
                        current.direction = read_text(&mut reader);
                    }
                    "Result" | "Status" if in_entry => {
                        current.result = read_text(&mut reader);
                    }
                    "Pages" | "PageCount" if in_entry => {
                        let t = read_text(&mut reader);
                        current.pages = t.parse().unwrap_or(0);
                    }
                    "Duration" if in_entry => {
                        current.duration = read_text(&mut reader);
                    }
                    _ => {}
                }
            }
            Ok(Event::End(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                if (tag == "FaxActivityLogEntry" || tag == "ActivityEntry") && in_entry {
                    entries.push(current.clone());
                    in_entry = false;
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => return Err(format!("XML parse error: {}", e)),
            _ => {}
        }
        buf.clear();
    }

    Ok(entries)
}

pub(crate) fn parse_fax_config(xml: &str) -> Result<FaxConfig, String> {
    let mut reader = Reader::from_str(xml);
    let mut buf = Vec::new();

    let mut config = FaxConfig {
        fax_number: String::new(),
        rings_to_answer: 5,
        auto_answer: false,
        header_name: String::new(),
        error_correction: true,
        speed: "Fast".to_string(),
    };

    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                match tag.as_str() {
                    "FaxNumber" | "PhoneNumber" => {
                        config.fax_number = read_text(&mut reader);
                    }
                    "RingsToAnswer" => {
                        let t = read_text(&mut reader);
                        config.rings_to_answer = t.parse().unwrap_or(5);
                    }
                    "AutoAnswer" => {
                        let t = read_text(&mut reader);
                        config.auto_answer = t == "true" || t == "on" || t == "1";
                    }
                    "HeaderName" | "CompanyName" => {
                        config.header_name = read_text(&mut reader);
                    }
                    "ErrorCorrection" | "ECM" => {
                        let t = read_text(&mut reader);
                        config.error_correction = t != "false" && t != "off" && t != "0";
                    }
                    "Speed" | "FaxSpeed" => {
                        config.speed = read_text(&mut reader);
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

    Ok(config)
}

#[tauri::command]
pub async fn get_fax_log() -> Result<Vec<FaxLogEntry>, String> {
    let xml = printer_client::fetch_xml("/DevMgmt/FaxActivityLogDyn.xml").await?;
    parse_fax_log(&xml)
}

#[tauri::command]
pub async fn get_fax_config() -> Result<FaxConfig, String> {
    let xml = printer_client::fetch_xml("/DevMgmt/FaxConfigDyn.xml").await?;
    parse_fax_config(&xml)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_fax_log_entries() {
        let xml = r#"<FaxActivityLog>
            <FaxActivityLogEntry>
                <CallerID>John Doe</CallerID>
                <FaxNumber>555-1234</FaxNumber>
                <DateTime>2024-01-15T10:30:00</DateTime>
                <Direction>sent</Direction>
                <Result>success</Result>
                <Pages>3</Pages>
                <Duration>2:30</Duration>
            </FaxActivityLogEntry>
            <FaxActivityLogEntry>
                <CallerId>Jane</CallerId>
                <PhoneNumber>555-5678</PhoneNumber>
                <Timestamp>2024-01-16T14:00:00</Timestamp>
                <Type>received</Type>
                <Status>success</Status>
                <PageCount>1</PageCount>
                <Duration>0:45</Duration>
            </FaxActivityLogEntry>
        </FaxActivityLog>"#;
        let entries = parse_fax_log(xml).unwrap();
        assert_eq!(entries.len(), 2);
        assert_eq!(entries[0].caller_id, "John Doe");
        assert_eq!(entries[0].fax_number, "555-1234");
        assert_eq!(entries[0].direction, "sent");
        assert_eq!(entries[0].pages, 3);
        assert_eq!(entries[1].fax_number, "555-5678");
        assert_eq!(entries[1].direction, "received");
    }

    #[test]
    fn parse_fax_log_empty() {
        let xml = "<FaxActivityLog></FaxActivityLog>";
        let entries = parse_fax_log(xml).unwrap();
        assert!(entries.is_empty());
    }

    #[test]
    fn parse_fax_config_full() {
        let xml = r#"<FaxConfigDyn>
            <FaxNumber>555-0000</FaxNumber>
            <RingsToAnswer>3</RingsToAnswer>
            <AutoAnswer>true</AutoAnswer>
            <HeaderName>ACME Corp</HeaderName>
            <ErrorCorrection>true</ErrorCorrection>
            <Speed>Medium</Speed>
        </FaxConfigDyn>"#;
        let cfg = parse_fax_config(xml).unwrap();
        assert_eq!(cfg.fax_number, "555-0000");
        assert_eq!(cfg.rings_to_answer, 3);
        assert!(cfg.auto_answer);
        assert_eq!(cfg.header_name, "ACME Corp");
        assert!(cfg.error_correction);
        assert_eq!(cfg.speed, "Medium");
    }

    #[test]
    fn parse_fax_config_defaults() {
        let xml = "<FaxConfigDyn></FaxConfigDyn>";
        let cfg = parse_fax_config(xml).unwrap();
        assert_eq!(cfg.rings_to_answer, 5);
        assert!(!cfg.auto_answer);
        assert!(cfg.error_correction);
        assert_eq!(cfg.speed, "Fast");
    }

    #[test]
    fn parse_fax_config_ecm_off() {
        let xml = r#"<FaxConfigDyn>
            <ECM>off</ECM>
            <AutoAnswer>on</AutoAnswer>
        </FaxConfigDyn>"#;
        let cfg = parse_fax_config(xml).unwrap();
        assert!(!cfg.error_correction);
        assert!(cfg.auto_answer);
    }
}
