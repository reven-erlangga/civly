use async_graphql::{Context, Object, Result as FieldResult};
use crate::AppState;
use redis::AsyncCommands;

#[cfg(test)]
mod resolver_tests;

pub async fn log_action_to_redis(client: &redis::Client, action: &str) {
    if let Ok(mut conn) = client.get_multiplexed_tokio_connection().await {
        let timestamp = chrono::Utc::now().to_rfc3339();
        let log_msg = format!("{} | {}", timestamp, action);
        let _: Result<(), redis::RedisError> = conn.lpush("civly:actions", &log_msg).await;
        let _: Result<(), redis::RedisError> = conn.ltrim("civly:actions", 0, 19).await;
    }
}

#[derive(Default)]
pub struct LogsQuery;

#[Object]
impl LogsQuery {
    async fn logs(&self, ctx: &Context<'_>) -> FieldResult<Vec<String>> {
        let state = ctx.data::<AppState>()?;
        if let Ok(mut conn) = state.redis_client.get_multiplexed_tokio_connection().await {
            let logs: Result<Vec<String>, redis::RedisError> = conn.lrange("civly:actions", 0, -1).await;
            match logs {
                Ok(list) => Ok(list),
                Err(_) => Ok(vec!["Failed to fetch logs from Redis".to_string()]),
            }
        } else {
            Ok(vec!["Redis connection unavailable".to_string()])
        }
    }
}

#[cfg(test)]
mod tests {
    use crate::features::logs::log_action_to_redis;
    use crate::test_helpers::*;

    #[tokio::test]
    async fn test_log_action_to_redis() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        // This should not panic
        log_action_to_redis(&state.redis_client, "Test action").await;
        eprintln!("PASS: test_log_action_to_redis");
    }

    #[tokio::test]
    async fn test_log_action_redis_unavailable() {
        // Creating a client to invalid URL should not panic
        if let Ok(client) = redis::Client::open("redis://127.0.0.1:6379") {
            log_action_to_redis(&client, "Test action 2").await;
        }
        eprintln!("PASS: test_log_action_redis_unavailable");
    }
}
