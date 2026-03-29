use crate::models::jobs::PrintJob;
use crate::printer_client;
use crate::xml_helpers::{local_tag, read_text};
use quick_xml::events::Event;
use quick_xml::Reader;

pub(crate) fn parse_jobs(xml: &str) -> Result<Vec<PrintJob>, String> {
    let mut reader = Reader::from_str(xml);
    let mut buf = Vec::new();

    let mut jobs: Vec<PrintJob> = Vec::new();
    let mut in_job = false;
    let mut current = PrintJob {
        job_url: String::new(),
        job_name: String::new(),
        job_state: String::new(),
        pages_completed: 0,
        pages_total: 0,
        job_source: String::new(),
        impressions: 0,
    };

    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                match tag.as_str() {
                    "Job" => {
                        in_job = true;
                        current = PrintJob {
                            job_url: String::new(),
                            job_name: String::new(),
                            job_state: String::new(),
                            pages_completed: 0,
                            pages_total: 0,
                            job_source: String::new(),
                            impressions: 0,
                        };
                    }
                    "JobUrl" | "ResourceURI" if in_job => {
                        current.job_url = read_text(&mut reader);
                    }
                    "JobName" | "DocumentName" if in_job => {
                        current.job_name = read_text(&mut reader);
                    }
                    "JobState" if in_job => {
                        current.job_state = read_text(&mut reader);
                    }
                    "PagesCompleted" if in_job => {
                        let t = read_text(&mut reader);
                        current.pages_completed = t.parse().unwrap_or(0);
                    }
                    "PagesTotal" | "TotalPages" if in_job => {
                        let t = read_text(&mut reader);
                        current.pages_total = t.parse().unwrap_or(0);
                    }
                    "JobSource" if in_job => {
                        current.job_source = read_text(&mut reader);
                    }
                    "Impressions" | "TotalImpressions" if in_job => {
                        let t = read_text(&mut reader);
                        current.impressions = t.parse().unwrap_or(0);
                    }
                    _ => {}
                }
            }
            Ok(Event::End(ref e)) => {
                let tag = local_tag(e.name().as_ref());
                if tag == "Job" && in_job {
                    jobs.push(current.clone());
                    in_job = false;
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => return Err(format!("XML parse error: {}", e)),
            _ => {}
        }
        buf.clear();
    }

    Ok(jobs)
}

pub(crate) fn normalize_cancel_path(job_url: &str) -> String {
    if job_url.starts_with('/') {
        job_url.to_string()
    } else {
        format!("/{}", job_url)
    }
}

#[tauri::command]
pub async fn get_jobs() -> Result<Vec<PrintJob>, String> {
    let xml = printer_client::fetch_xml("/Jobs/JobList").await?;
    parse_jobs(&xml)
}

#[tauri::command]
pub async fn cancel_job(job_url: String) -> Result<String, String> {
    let cancel_xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<j:Job xmlns:j="http://www.hp.com/schemas/imaging/con/ledm/jobs/2009/04/30">
    <j:JobState>Canceled</j:JobState>
</j:Job>"#;

    let path = normalize_cancel_path(&job_url);
    let status = printer_client::put_xml(&path, cancel_xml).await?;

    if status == 200 || status == 204 {
        Ok("Job canceled".to_string())
    } else {
        Err(format!("Cancel failed with status {}", status))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_jobs_multiple() {
        let xml = r#"<JobList>
            <Job>
                <JobUrl>/Jobs/1</JobUrl>
                <JobName>report.pdf</JobName>
                <JobState>processing</JobState>
                <PagesCompleted>2</PagesCompleted>
                <PagesTotal>5</PagesTotal>
                <JobSource>usb</JobSource>
                <Impressions>2</Impressions>
            </Job>
            <Job>
                <JobUrl>/Jobs/2</JobUrl>
                <DocumentName>photo.jpg</DocumentName>
                <JobState>completed</JobState>
                <PagesCompleted>1</PagesCompleted>
                <TotalPages>1</TotalPages>
            </Job>
        </JobList>"#;
        let jobs = parse_jobs(xml).unwrap();
        assert_eq!(jobs.len(), 2);
        assert_eq!(jobs[0].job_url, "/Jobs/1");
        assert_eq!(jobs[0].job_name, "report.pdf");
        assert_eq!(jobs[0].job_state, "processing");
        assert_eq!(jobs[0].pages_completed, 2);
        assert_eq!(jobs[0].pages_total, 5);
        assert_eq!(jobs[0].impressions, 2);
        assert_eq!(jobs[1].job_name, "photo.jpg");
        assert_eq!(jobs[1].pages_total, 1);
    }

    #[test]
    fn parse_jobs_empty() {
        let xml = "<JobList></JobList>";
        let jobs = parse_jobs(xml).unwrap();
        assert!(jobs.is_empty());
    }

    #[test]
    fn normalize_cancel_path_with_slash() {
        assert_eq!(normalize_cancel_path("/Jobs/1"), "/Jobs/1");
    }

    #[test]
    fn normalize_cancel_path_without_slash() {
        assert_eq!(normalize_cancel_path("Jobs/1"), "/Jobs/1");
    }
}
