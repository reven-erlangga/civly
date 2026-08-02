use super::types::ContactType;

pub struct CensorService;

impl CensorService {
    pub fn censor(value: &str, contact_type: &ContactType) -> String {
        match contact_type {
            ContactType::Email => Self::censor_email(value),
            ContactType::Phone => Self::censor_phone(value),
            ContactType::Fax => Self::censor_phone(value),
        }
    }

    fn censor_email(email: &str) -> String {
        let at_pos = email.find('@').unwrap_or(email.len());
        if at_pos <= 1 {
            // Short local part — show first char + *** + domain
            let first = &email[..1];
            let rest = &email[at_pos.min(email.len())..];
            format!("{}***{}", first, rest)
        } else if at_pos <= 3 {
            // Show first 1-2 chars + *** + domain
            let visible = &email[..2.min(at_pos)];
            let rest = &email[at_pos..];
            format!("{}***{}", visible, rest)
        } else {
            // Show first 3 chars + *** + domain
            let visible = &email[..3];
            let rest = &email[at_pos..];
            format!("{}***{}", visible, rest)
        }
    }

    fn censor_phone(phone: &str) -> String {
        // Remove non-digit chars for counting
        let digits: String = phone.chars().filter(|c| c.is_ascii_digit()).collect();
        if digits.len() <= 4 {
            // Short number — show last 2 digits
            if digits.len() <= 2 {
                return digits;
            }
            let last2 = &digits[digits.len() - 2..];
            format!("****{}", last2)
        } else if digits.len() <= 7 {
            let last4 = &digits[digits.len() - 4..];
            format!("****{}", last4)
        } else {
            let last4 = &digits[digits.len() - 4..];
            format!("****{}", last4)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_censor_email_long() {
        let result = CensorService::censor("budisantoso@company.id", &ContactType::Email);
        assert_eq!(result, "bud***@company.id");
    }

    #[test]
    fn test_censor_email_short() {
        let result = CensorService::censor("ab@co.id", &ContactType::Email);
        assert_eq!(result, "ab***@co.id");
    }

    #[test]
    fn test_censor_email_one_char() {
        let result = CensorService::censor("a@b.id", &ContactType::Email);
        assert_eq!(result, "a***@b.id");
    }

    #[test]
    fn test_censor_phone_long() {
        let result = CensorService::censor("+6281234567890", &ContactType::Phone);
        assert_eq!(result, "****7890");
    }

    #[test]
    fn test_censor_phone_short() {
        let result = CensorService::censor("1234", &ContactType::Phone);
        assert_eq!(result, "****34");
    }

    #[test]
    fn test_censor_phone_very_short() {
        let result = CensorService::censor("12", &ContactType::Phone);
        assert_eq!(result, "12");
    }

    #[test]
    fn test_censor_fax() {
        let result = CensorService::censor("021-12345678", &ContactType::Fax);
        assert_eq!(result, "****5678");
    }
}
