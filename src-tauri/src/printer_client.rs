use reqwest::Client;
use std::sync::OnceLock;

const PRINTER_BASE: &str = "https://192.168.1.93";

static CLIENT: OnceLock<Client> = OnceLock::new();

pub fn client() -> &'static Client {
    CLIENT.get_or_init(|| {
        Client::builder()
            .danger_accept_invalid_certs(true)
            .timeout(std::time::Duration::from_secs(10))
            .build()
            .expect("Failed to create HTTP client")
    })
}

pub fn url(path: &str) -> String {
    format!("{}{}", PRINTER_BASE, path)
}

/// Fetch XML from a printer endpoint
pub async fn fetch_xml(path: &str) -> Result<String, String> {
    let resp = client()
        .get(url(path))
        .send()
        .await
        .map_err(|e| format!("HTTP request failed: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("HTTP {}: {}", resp.status(), path));
    }

    resp.text()
        .await
        .map_err(|e| format!("Failed to read response: {}", e))
}

/// POST XML to a printer endpoint, returns (status, location_header, body)
pub async fn post_xml(path: &str, body: &str) -> Result<(u16, Option<String>, String), String> {
    let resp = client()
        .post(url(path))
        .header("Content-Type", "text/xml")
        .body(body.to_string())
        .send()
        .await
        .map_err(|e| format!("HTTP POST failed: {}", e))?;

    let status = resp.status().as_u16();
    let location = resp
        .headers()
        .get("location")
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string());
    let text = resp
        .text()
        .await
        .map_err(|e| format!("Failed to read response: {}", e))?;

    Ok((status, location, text))
}

/// PUT to a printer endpoint
pub async fn put_xml(path: &str, body: &str) -> Result<u16, String> {
    let resp = client()
        .put(url(path))
        .header("Content-Type", "text/xml")
        .body(body.to_string())
        .send()
        .await
        .map_err(|e| format!("HTTP PUT failed: {}", e))?;

    Ok(resp.status().as_u16())
}

/// GET raw bytes (for scan documents)
pub async fn fetch_bytes(full_url: &str) -> Result<Vec<u8>, String> {
    let resp = client()
        .get(full_url)
        .send()
        .await
        .map_err(|e| format!("HTTP request failed: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("HTTP {}", resp.status()));
    }

    resp.bytes()
        .await
        .map(|b| b.to_vec())
        .map_err(|e| format!("Failed to read bytes: {}", e))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn url_constructs_full_path() {
        assert_eq!(url("/DevMgmt/ProductStatusDyn.xml"), "https://192.168.1.93/DevMgmt/ProductStatusDyn.xml");
    }

    #[test]
    fn url_handles_empty_path() {
        assert_eq!(url(""), "https://192.168.1.93");
    }
}
