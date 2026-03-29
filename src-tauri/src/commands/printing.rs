use crate::models::print_config::{PrintCapabilities, PrintOptions};
use crate::printer_client;
use crate::xml_helpers::{local_tag, read_text};
use quick_xml::events::Event;
use quick_xml::Reader;

pub(crate) fn parse_print_capabilities(xml: &str) -> PrintCapabilities {
    let mut reader = Reader::from_str(xml);
    let mut buf = Vec::new();
    let mut caps = PrintCapabilities::default();
    let mut qualities = Vec::new();
    let mut media_sizes = Vec::new();
    let mut media_types = Vec::new();

    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                match tag.as_str() {
                    "QualityMode" | "PrintQuality" => {
                        let t = read_text(&mut reader);
                        if !t.is_empty() && !qualities.contains(&t) {
                            qualities.push(t);
                        }
                    }
                    "MediaSizeName" => {
                        let t = read_text(&mut reader);
                        if !t.is_empty() && !media_sizes.contains(&t) {
                            media_sizes.push(t);
                        }
                    }
                    "MediaTypeName" | "MediaType" => {
                        let t = read_text(&mut reader);
                        if !t.is_empty() && !media_types.contains(&t) {
                            media_types.push(t);
                        }
                    }
                    "Duplex" => {
                        let t = read_text(&mut reader);
                        caps.duplex_supported = t != "false" && t != "0";
                    }
                    "Borderless" => {
                        let t = read_text(&mut reader);
                        caps.borderless_supported = t != "false" && t != "0";
                    }
                    _ => {}
                }
            }
            Ok(Event::Eof) => break,
            Err(_) => break,
            _ => {}
        }
        buf.clear();
    }

    if !qualities.is_empty() {
        caps.qualities = qualities;
    }
    if !media_sizes.is_empty() {
        caps.media_sizes = media_sizes;
    }
    if !media_types.is_empty() {
        caps.media_types = media_types;
    }

    caps
}

pub(crate) fn build_lp_args(options: &PrintOptions) -> Vec<String> {
    const CUPS_PRINTER: &str = "HP_Smart_Tank_7600_series_8A9450";

    let quality_value = match options.quality.as_str() {
        "Draft" => "3",
        "Normal" => "4",
        "Best" | "Marvelous" => "5",
        _ => "4",
    };

    let mut args = vec![
        "-d".to_string(),
        CUPS_PRINTER.to_string(),
        "-n".to_string(),
        options.copies.to_string(),
        "-o".to_string(),
        format!("print-quality={}", quality_value),
    ];

    if options.duplex {
        args.push("-o".to_string());
        args.push("sides=two-sided-long-edge".to_string());
    } else {
        args.push("-o".to_string());
        args.push("sides=one-sided".to_string());
    }

    match options.orientation.as_str() {
        "landscape" => {
            args.push("-o".to_string());
            args.push("orientation-requested=4".to_string());
        }
        _ => {
            args.push("-o".to_string());
            args.push("orientation-requested=3".to_string());
        }
    }

    if options.borderless {
        args.push("-o".to_string());
        args.push("fit-to-page".to_string());
    }

    if !options.color {
        args.push("-o".to_string());
        args.push("print-color-mode=monochrome".to_string());
    }

    if !options.media_size.is_empty() {
        args.push("-o".to_string());
        args.push(format!("media={}", options.media_size));
    }

    args.push("--".to_string());
    args.push(options.file_path.clone());

    args
}

#[tauri::command]
pub async fn get_print_capabilities() -> Result<PrintCapabilities, String> {
    let xml = printer_client::fetch_xml("/DevMgmt/PrintConfigCap.xml").await;

    let xml = match xml {
        Ok(x) => x,
        Err(_) => return Ok(PrintCapabilities::default()),
    };

    Ok(parse_print_capabilities(&xml))
}

#[tauri::command]
pub async fn print_file(options: PrintOptions) -> Result<String, String> {
    if !std::path::Path::new(&options.file_path).exists() {
        return Err(format!("File not found: {}", options.file_path));
    }

    let args = build_lp_args(&options);

    let output = std::process::Command::new("lp")
        .args(&args)
        .output()
        .map_err(|e| format!("Failed to execute lp: {}", e))?;

    if output.status.success() {
        let stdout = String::from_utf8_lossy(&output.stdout);
        Ok(format!("Print job submitted: {}", stdout.trim()))
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        Err(format!("Print failed: {}", stderr.trim()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_capabilities_from_xml() {
        let xml = r#"<PrintConfigCap>
            <QualityMode>Draft</QualityMode>
            <QualityMode>Normal</QualityMode>
            <QualityMode>Best</QualityMode>
            <MediaSizeName>Letter</MediaSizeName>
            <MediaSizeName>A4</MediaSizeName>
            <MediaTypeName>Plain</MediaTypeName>
            <MediaTypeName>Photo</MediaTypeName>
            <Duplex>true</Duplex>
            <Borderless>true</Borderless>
        </PrintConfigCap>"#;
        let caps = parse_print_capabilities(xml);
        assert_eq!(caps.qualities, vec!["Draft", "Normal", "Best"]);
        assert_eq!(caps.media_sizes, vec!["Letter", "A4"]);
        assert_eq!(caps.media_types, vec!["Plain", "Photo"]);
        assert!(caps.duplex_supported);
        assert!(caps.borderless_supported);
    }

    #[test]
    fn parse_capabilities_dedup() {
        let xml = r#"<PrintConfigCap>
            <QualityMode>Normal</QualityMode>
            <QualityMode>Normal</QualityMode>
        </PrintConfigCap>"#;
        let caps = parse_print_capabilities(xml);
        assert_eq!(caps.qualities, vec!["Normal"]);
    }

    #[test]
    fn parse_capabilities_empty_uses_defaults() {
        let xml = "<PrintConfigCap></PrintConfigCap>";
        let caps = parse_print_capabilities(xml);
        assert!(caps.qualities.contains(&"Draft".to_string()));
        assert!(caps.media_sizes.contains(&"Letter".to_string()));
    }

    #[test]
    fn build_lp_args_basic() {
        let opts = PrintOptions {
            file_path: "/tmp/test.pdf".to_string(),
            copies: 2,
            quality: "Normal".to_string(),
            duplex: false,
            orientation: "portrait".to_string(),
            borderless: false,
            color: true,
            media_size: "Letter".to_string(),
        };
        let args = build_lp_args(&opts);
        assert!(args.contains(&"-d".to_string()));
        assert!(args.contains(&"HP_Smart_Tank_7600_series_8A9450".to_string()));
        assert!(args.contains(&"2".to_string()));
        assert!(args.contains(&"print-quality=4".to_string()));
        assert!(args.contains(&"sides=one-sided".to_string()));
        assert!(args.contains(&"orientation-requested=3".to_string()));
        assert!(args.contains(&"media=Letter".to_string()));
        assert!(args.contains(&"/tmp/test.pdf".to_string()));
        assert!(!args.contains(&"fit-to-page".to_string()));
        assert!(!args.contains(&"print-color-mode=monochrome".to_string()));
    }

    #[test]
    fn build_lp_args_duplex_landscape_borderless_mono() {
        let opts = PrintOptions {
            file_path: "/tmp/photo.jpg".to_string(),
            copies: 1,
            quality: "Best".to_string(),
            duplex: true,
            orientation: "landscape".to_string(),
            borderless: true,
            color: false,
            media_size: "4x6".to_string(),
        };
        let args = build_lp_args(&opts);
        assert!(args.contains(&"print-quality=5".to_string()));
        assert!(args.contains(&"sides=two-sided-long-edge".to_string()));
        assert!(args.contains(&"orientation-requested=4".to_string()));
        assert!(args.contains(&"fit-to-page".to_string()));
        assert!(args.contains(&"print-color-mode=monochrome".to_string()));
    }

    #[test]
    fn build_lp_args_quality_mapping() {
        let make_opts = |q: &str| PrintOptions {
            file_path: "/tmp/f".to_string(),
            copies: 1,
            quality: q.to_string(),
            duplex: false,
            orientation: "portrait".to_string(),
            borderless: false,
            color: true,
            media_size: String::new(),
        };
        let draft_args = build_lp_args(&make_opts("Draft"));
        assert!(draft_args.contains(&"print-quality=3".to_string()));

        let marvelous_args = build_lp_args(&make_opts("Marvelous"));
        assert!(marvelous_args.contains(&"print-quality=5".to_string()));

        let unknown_args = build_lp_args(&make_opts("Unknown"));
        assert!(unknown_args.contains(&"print-quality=4".to_string()));
    }
}
