use super::types::ContactType;

pub struct CensorService;

impl CensorService {
    pub fn censor(value: &str, contact_type: &ContactType) -> String {
        match contact_type {
            ContactType::Email => Self::censor_email(value),
            ContactType::Phone | ContactType::Fax => Self::censor_phone(value),
        }
    }

    fn censor_email(email: &str) -> String {
        if let Some(at_pos) = email.find('@') {
            let local = &email[..at_pos];
            let domain = &email[at_pos..];
            if local.len() > 1 {
                format!("{}***{}", &local[..1], domain)
            } else {
                format!("***{}", domain)
            }
        } else {
            Self::censor_generic(email)
        }
    }

    fn censor_phone(phone: &str) -> String {
        let digits: String = phone.chars().filter(|c| c.is_ascii_digit()).collect();
        if digits.len() > 8 {
            let first4 = &digits[..4];
            let last4 = &digits[digits.len() - 4..];
            format!("{}****{}", first4, last4)
        } else if digits.len() > 4 {
            let first2 = &digits[..2];
            let last2 = &digits[digits.len() - 2..];
            format!("{}****{}", first2, last2)
        } else {
            "*".repeat(digits.len().max(1))
        }
    }

    fn censor_generic(value: &str) -> String {
        if value.len() > 2 {
            format!("{}***{}", &value[..1], &value[value.len() - 1..])
        } else if value.len() > 0 {
            format!("***{}", &value[value.len() - 1..])
        } else {
            "***".to_string()
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_censor_email() {
        assert_eq!(CensorService::censor_email("test@gmail.com"), "t***@gmail.com");
        assert_eq!(CensorService::censor_email("a@company.id"), "***@company.id");
        assert_eq!(CensorService::censor_email("longemail@domain.org"), "l***@domain.org");
    }

    #[test]
    fn test_censor_phone() {
        assert_eq!(CensorService::censor_phone("+62812345678"), "6281****5678");
        assert_eq!(CensorService::censor_phone("+62-21-8934567"), "6221****4567");
        assert_eq!(CensorService::censor_phone("1234"), "****");
        assert_eq!(CensorService::censor_phone("12345678"), "12****78");
    }
}
