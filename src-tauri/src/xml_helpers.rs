use quick_xml::events::Event;
use quick_xml::Reader;

/// Strip XML namespace prefix from a tag name.
/// e.g. "dd:StatusCategory" -> "StatusCategory"
pub fn local_tag(name: &[u8]) -> String {
    let s = String::from_utf8_lossy(name);
    match s.rfind(':') {
        Some(i) => s[i + 1..].to_string(),
        None => s.to_string(),
    }
}

/// Read the text content of the current XML element.
/// Consumes events until the matching End tag or EOF.
pub fn read_text(reader: &mut Reader<&[u8]>) -> String {
    let mut buf = Vec::new();
    let mut text = String::new();
    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Text(e)) => {
                text = e.unescape().unwrap_or_default().to_string();
            }
            Ok(Event::End(_)) | Ok(Event::Eof) => break,
            _ => {}
        }
        buf.clear();
    }
    text
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn local_tag_strips_namespace() {
        assert_eq!(local_tag(b"dd:StatusCategory"), "StatusCategory");
        assert_eq!(local_tag(b"StatusCategory"), "StatusCategory");
        assert_eq!(local_tag(b"ns1:ns2:Nested"), "Nested");
        assert_eq!(local_tag(b""), "");
    }

    #[test]
    fn read_text_extracts_content() {
        let xml = "<Root><Name>Hello World</Name></Root>";
        let mut reader = Reader::from_str(xml);
        let mut buf = Vec::new();
        // Advance past <Root> and <Name>
        loop {
            match reader.read_event_into(&mut buf) {
                Ok(Event::Start(ref e)) if local_tag(e.name().as_ref()) == "Name" => break,
                Ok(Event::Eof) => panic!("unexpected EOF"),
                _ => {}
            }
            buf.clear();
        }
        assert_eq!(read_text(&mut reader), "Hello World");
    }
}
