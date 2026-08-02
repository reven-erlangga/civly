/// Simple HTML sanitizer to prevent stored XSS attacks.
/// Uses basic string operations - no regex dependency needed.

/// Sanitize a string by removing dangerous HTML content.
/// Returns the sanitized string.
pub fn sanitize_html(input: &str) -> String {
    let s = strip_dangerous_tags_and_content(input);
    let s = strip_event_handlers(&s);
    let s = strip_javascript_protocol(&s);
    s
}

/// Strips dangerous HTML tags AND their content between opening and closing tags.
fn strip_dangerous_tags_and_content(input: &str) -> String {
    // Tags where we remove both opening/closing tags AND content between them
    let dangerous_block_tags = ["script", "style", "iframe", "noscript", "applet", "frame", "frameset", "marquee"];

    let mut result = input.to_string();
    for tag in &dangerous_block_tags {
        // Remove <tag ...> ... </tag> blocks (including content)
        loop {
            let lower = result.to_lowercase();
            let open_start = lower.find(&format!("<{}", tag));
            let close = lower.find(&format!("</{}>", tag));

            match (open_start, close) {
                (Some(os), Some(ce)) if ce > os => {
                    let close_end = ce + tag.len() + 3; // length of </tag>
                    result = format!(
                        "{}{}",
                        &result[..os],
                        &result[close_end.min(result.len())..]
                    );
                }
                (Some(os), None) => {
                    // No closing tag found - just remove the opening tag
                    let tag_end = result[os..].find('>').map(|i| os + i + 1).unwrap_or(os + 1);
                    result = format!("{}{}", &result[..os], &result[tag_end..]);
                }
                _ => break,
            }
        }

        // Also remove self-closing variants like <tag />, <tag/>
        let self_closing_patterns = [
            format!("<{} ", tag),
            format!("<{}/>", tag),
            format!("<{} />", tag),
        ];
        for pattern in &self_closing_patterns {
            loop {
                let lower = result.to_lowercase();
                if let Some(pos) = lower.find(&pattern.to_lowercase()) {
                    // Find the end of this tag
                    if let Some(end) = result[pos..].find('>') {
                        result = format!("{}{}", &result[..pos], &result[pos + end + 1..]);
                    } else {
                        break;
                    }
                } else {
                    break;
                }
            }
        }
    }

    result
}

/// Remove event handler attributes from HTML tags.
fn strip_event_handlers(input: &str) -> String {
    let event_attrs = [
        "onload", "onerror", "onclick", "ondblclick", "onmousedown", "onmouseup",
        "onmouseover", "onmousemove", "onmouseout", "onkeydown", "onkeypress",
        "onkeyup", "onsubmit", "onreset", "onchange", "onfocus", "onblur",
        "onscroll", "onwheel", "ontouchstart", "ontouchend", "ontouchmove",
        "onunload", "onresize", "onabort", "onpageshow", "onpagehide",
        "onpointerdown", "onpointerup", "onpointermove", "onpointerenter",
        "onpointerleave", "onpointercancel",
        "ondrag", "ondragend", "ondragenter", "ondragleave", "ondragover",
        "ondragstart", "ondrop",
    ];

    let mut result = input.to_string();

    for attr in &event_attrs {
        // Pattern: onerror="something"
        let quoted_pattern = format!(" {}=\"", attr);
        loop {
            let lower = result.to_lowercase();
            if let Some(pos) = lower.find(&quoted_pattern) {
                // Find the closing quote
                let search_start = pos + quoted_pattern.len();
                if let Some(end_quote) = result[search_start..].find('"') {
                    let remove_end = search_start + end_quote + 1;
                    result = format!("{}{}", &result[..pos], &result[remove_end..]);
                } else {
                    break;
                }
            } else {
                break;
            }
        }

        // Pattern: onerror='something'
        let single_quote_pattern = format!(" {}='", attr);
        loop {
            let lower = result.to_lowercase();
            if let Some(pos) = lower.find(&single_quote_pattern) {
                let search_start = pos + single_quote_pattern.len();
                if let Some(end_quote) = result[search_start..].find('\'') {
                    let remove_end = search_start + end_quote + 1;
                    result = format!("{}{}", &result[..pos], &result[remove_end..]);
                } else {
                    break;
                }
            } else {
                break;
            }
        }
    }

    result
}

/// Strip `javascript:` protocol from href/src attributes.
fn strip_javascript_protocol(input: &str) -> String {
    // Case insensitive search/replace for javascript: in href and src
    let patterns = [
        ("href=\"javascript:", "href=\"#"),
        ("href='javascript:", "href='#"),
        ("src=\"javascript:", "src=\"#"),
        ("src='javascript:", "src='#"),
        ("href=javascript:", "href=#"),
        ("src=javascript:", "src=#"),
    ];

    let mut result = input.to_string();
    for (pattern, replacement) in &patterns {
        loop {
            let lower = result.to_lowercase();
            if let Some(pos) = lower.find(&pattern.to_lowercase()) {
                let after_prefix = pattern.len();
                let remaining = &result[pos + after_prefix..];
                if let Some(end_quote) = remaining.find(|c: char| c == '"' || c == '\'' || c == ' ' || c == '>') {
                    result = format!(
                        "{}{}{}",
                        &result[..pos],
                        replacement,
                        &result[pos + after_prefix + end_quote..]
                    );
                } else {
                    result = format!(
                        "{}{}",
                        &result[..pos],
                        replacement
                    );
                    break;
                }
            } else {
                break;
            }
        }
    }

    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_strip_script_tag() {
        let result = sanitize_html("<script>alert('xss')</script>");
        assert!(!result.contains("script"), "Script tags should be removed");
        assert!(!result.contains("alert"), "Script content should be removed");
    }

    #[test]
    fn test_strip_event_handler() {
        let result = sanitize_html("<img src=x onerror=\"alert(1)\">");
        assert!(!result.contains("onerror"), "Event handler should be removed");
        assert!(result.contains("<img"), "Image tag should remain");
    }

    #[test]
    fn test_strip_event_handler_single_quote() {
        let result = sanitize_html("<img src=x onerror='alert(1)'>");
        assert!(!result.contains("onerror"), "Event handler should be removed");
    }

    #[test]
    fn test_safe_html_preserved() {
        let result = sanitize_html("<p>Hello <b>World</b></p>");
        assert!(result.contains("Hello"), "Text content should be preserved");
        assert!(result.contains("World"), "Text content should be preserved");
    }

    #[test]
    fn test_javascript_protocol() {
        let result = sanitize_html("<a href=\"javascript:alert(1)\">click</a>");
        assert!(!result.contains("javascript:"), "javascript: protocol should be removed");
    }

    #[test]
    fn test_style_tag_stripped() {
        let result = sanitize_html("<style>body{background:red}</style>");
        assert!(!result.contains("<style>"), "Style tags should be removed");
        assert!(!result.contains("background"), "Style content should be removed");
    }

    #[test]
    fn test_iframe_stripped() {
        let result = sanitize_html("<iframe src=\"http://evil.com\"></iframe>");
        assert!(!result.contains("iframe"), "Iframe tags should be removed");
    }

    #[test]
    fn test_multiple_scripts() {
        let result = sanitize_html("a<script>x()</script>b<script>y()</script>c");
        assert_eq!(result, "abc", "Multiple script blocks should be removed");
    }

    #[test]
    fn test_no_false_positives() {
        let result = sanitize_html("<p>onerror is not an event here</p>");
        assert!(result.contains("onerror"), "onerror in text should be preserved");
    }

    #[test]
    fn test_empty_input() {
        let result = sanitize_html("");
        assert_eq!(result, "");
    }

    #[test]
    fn test_no_html() {
        let result = sanitize_html("Hello, World!");
        assert_eq!(result, "Hello, World!");
    }
}
