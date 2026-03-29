use crate::models::scanner::{ScanOptions, ScannerCapabilities};
use crate::printer_client;

pub(crate) fn compute_scan_dimensions(source: &str, resolution: u32) -> (u32, u32) {
    let (width, height) = if source == "Flatbed" {
        (2550, 3508) // 8.5x11.7" at 300dpi base
    } else {
        (2550, 4200)
    };

    let scale = resolution as f64 / 300.0;
    let w = (width as f64 * scale) as u32;
    let h = (height as f64 * scale) as u32;
    (w, h)
}

pub(crate) fn build_scan_xml(options: &ScanOptions) -> String {
    let (w, h) = compute_scan_dimensions(&options.source, options.resolution);

    let input_source = if options.source == "Adf" {
        "Feeder"
    } else {
        "Platen"
    };

    format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<scan:ScanSettings xmlns:scan="http://schemas.hp.com/imaging/escl/2011/05/03"
                   xmlns:pwg="http://www.pwg.org/schemas/2010/12/sm">
    <pwg:Version>2.0</pwg:Version>
    <scan:Intent>Document</scan:Intent>
    <pwg:ScanRegions>
        <pwg:ScanRegion>
            <pwg:ContentRegionUnits>escl:ThreeHundredthsOfInches</pwg:ContentRegionUnits>
            <pwg:XOffset>0</pwg:XOffset>
            <pwg:YOffset>0</pwg:YOffset>
            <pwg:Width>{}</pwg:Width>
            <pwg:Height>{}</pwg:Height>
        </pwg:ScanRegion>
    </pwg:ScanRegions>
    <pwg:InputSource>{}</pwg:InputSource>
    <scan:ColorMode>{}</scan:ColorMode>
    <scan:XResolution>{}</scan:XResolution>
    <scan:YResolution>{}</scan:YResolution>
    <pwg:DocumentFormat>{}</pwg:DocumentFormat>
    <scan:Brightness>{}</scan:Brightness>
    <scan:Contrast>{}</scan:Contrast>
</scan:ScanSettings>"#,
        w, h, input_source, options.color_mode, options.resolution, options.resolution,
        options.format, options.brightness, options.contrast
    )
}

pub(crate) fn resolve_document_url(job_url: &str) -> String {
    let doc_url = if job_url.ends_with('/') {
        format!("{}NextDocument", job_url)
    } else {
        format!("{}/NextDocument", job_url)
    };

    if doc_url.starts_with("http") {
        doc_url
    } else {
        printer_client::url(&doc_url)
    }
}

#[tauri::command]
pub async fn get_scanner_capabilities() -> Result<ScannerCapabilities, String> {
    let _xml = printer_client::fetch_xml("/eSCL/ScannerCapabilities").await;
    Ok(ScannerCapabilities::default())
}

#[tauri::command]
pub async fn start_scan(options: ScanOptions) -> Result<String, String> {
    let scan_xml = build_scan_xml(&options);

    let (status, location, _body) =
        printer_client::post_xml("/eSCL/ScanJobs", &scan_xml).await?;

    if status == 201 || status == 200 {
        if let Some(loc) = location {
            Ok(loc)
        } else {
            Err("Scan job created but no location returned".to_string())
        }
    } else {
        Err(format!("Scan request failed with status {}", status))
    }
}

#[tauri::command]
pub async fn get_scan_document(job_url: String) -> Result<Vec<u8>, String> {
    let full_url = resolve_document_url(&job_url);

    for _ in 0..60 {
        match printer_client::fetch_bytes(&full_url).await {
            Ok(bytes) if !bytes.is_empty() => return Ok(bytes),
            Ok(_) => {}
            Err(e) if e.contains("404") || e.contains("503") => {}
            Err(e) => return Err(e),
        }
        tokio::time::sleep(std::time::Duration::from_secs(1)).await;
    }

    Err("Scan timed out waiting for document".to_string())
}

#[tauri::command]
pub async fn save_scan_file(path: String, data: Vec<u8>) -> Result<(), String> {
    std::fs::write(&path, &data).map_err(|e| format!("Failed to save file: {}", e))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compute_flatbed_300dpi() {
        let (w, h) = compute_scan_dimensions("Flatbed", 300);
        assert_eq!(w, 2550);
        assert_eq!(h, 3508);
    }

    #[test]
    fn compute_adf_600dpi() {
        let (w, h) = compute_scan_dimensions("Adf", 600);
        assert_eq!(w, 5100);
        assert_eq!(h, 8400);
    }

    #[test]
    fn compute_flatbed_150dpi() {
        let (w, h) = compute_scan_dimensions("Flatbed", 150);
        assert_eq!(w, 1275);
        assert_eq!(h, 1754);
    }

    #[test]
    fn build_scan_xml_flatbed() {
        let opts = ScanOptions {
            source: "Flatbed".to_string(),
            resolution: 300,
            color_mode: "Color".to_string(),
            format: "application/pdf".to_string(),
            brightness: 0,
            contrast: 0,
        };
        let xml = build_scan_xml(&opts);
        assert!(xml.contains("<pwg:InputSource>Platen</pwg:InputSource>"));
        assert!(xml.contains("<pwg:Width>2550</pwg:Width>"));
        assert!(xml.contains("<pwg:Height>3508</pwg:Height>"));
        assert!(xml.contains("<scan:ColorMode>Color</scan:ColorMode>"));
        assert!(xml.contains("<scan:XResolution>300</scan:XResolution>"));
    }

    #[test]
    fn resolve_document_url_absolute() {
        let url = resolve_document_url("https://192.168.1.93/eSCL/ScanJobs/1");
        assert_eq!(url, "https://192.168.1.93/eSCL/ScanJobs/1/NextDocument");
    }

    #[test]
    fn resolve_document_url_relative() {
        let url = resolve_document_url("/eSCL/ScanJobs/1");
        assert!(url.contains("/eSCL/ScanJobs/1/NextDocument"));
        assert!(url.starts_with("https://"));
    }
}
