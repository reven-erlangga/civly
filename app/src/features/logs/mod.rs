use async_graphql::{Context, Object, Result as FieldResult};
use crate::AppState;
use redis::AsyncCommands;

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

