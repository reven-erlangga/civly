#[cfg(test)]
mod tests {
    use crate::features::chatbot::service::{
        levenshtein, tokenize, detect_is_indonesian, vector_cosine_similarity,
        calculate_jaccard_similarity, calculate_normalized_levenshtein
    };

    #[test]
    fn test_jaccard_similarity() {
        let q = vec!["hello".to_string(), "world".to_string()];
        let t1 = vec!["hello".to_string(), "there".to_string(), "world".to_string()];
        let t2 = vec!["something".to_string(), "else".to_string()];
        
        let sim1 = calculate_jaccard_similarity(&q, &t1);
        let sim2 = calculate_jaccard_similarity(&q, &t2);
        
        assert!(sim1 > 0.0);
        assert_eq!(sim2, 0.0);
    }

    #[test]
    fn test_normalized_levenshtein() {
        let q = vec!["helo".to_string(), "world".to_string()];
        let t = vec!["hello".to_string(), "world".to_string()];
        let sim = calculate_normalized_levenshtein(&q, &t);
        assert!(sim > 0.8); // high similarity due to helo -> hello and exact match of world
    }
}
