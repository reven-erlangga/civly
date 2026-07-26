/// Redis cache service for set/get/delete operations.
///
/// Provides centralized caching with automatic key generation based on
/// entity type, operation, and query parameters.
use redis::AsyncCommands;

/// Redis cache client.
#[derive(Clone)]
pub struct CacheClient {
    client: redis::Client,
}

impl CacheClient {
    /// Create a new cache client from environment variable.
    ///
    /// Reads `REDIS_URL` from environment (default: `redis://127.0.0.1:6379`).
    pub fn from_env() -> Self {
        let url = std::env::var("REDIS_URL")
            .unwrap_or_else(|_| "redis://127.0.0.1:6379".to_string());
        let client = redis::Client::open(url).expect("Invalid Redis URL");
        Self { client }
    }

    /// Get a value from cache by key.
    ///
    /// Returns `None` if key doesn't exist or on error.
    pub async fn get<T: serde::de::DeserializeOwned>(&self, key: &str) -> Option<T> {
        let mut conn = self.client.get_multiplexed_async_connection().await.ok()?;
        let value: String = conn.get(key).await.ok()?;
        serde_json::from_str(&value).ok()
    }

    /// Set a value in cache with optional TTL (in seconds).
    ///
    /// If `ttl_secs` is `None`, the key persists indefinitely.
    pub async fn set<T: serde::Serialize>(
        &self,
        key: &str,
        value: &T,
        ttl_secs: Option<u64>,
    ) -> Result<(), CacheError> {
        let mut conn = self
            .client
            .get_multiplexed_async_connection()
            .await
            .map_err(|e| CacheError::Connection(e.to_string()))?;

        let json = serde_json::to_string(value)
            .map_err(|e| CacheError::Serialization(e.to_string()))?;

        if let Some(ttl) = ttl_secs {
            conn.set_ex::<_, _, ()>(key, json, ttl)
                .await
                .map_err(|e| CacheError::Redis(e.to_string()))?;
        } else {
            conn.set::<_, _, ()>(key, json)
                .await
                .map_err(|e| CacheError::Redis(e.to_string()))?;
        }

        Ok(())
    }

    /// Delete a key from cache.
    pub async fn delete(&self, key: &str) -> Result<(), CacheError> {
        let mut conn = self
            .client
            .get_multiplexed_async_connection()
            .await
            .map_err(|e| CacheError::Connection(e.to_string()))?;

        conn.del::<_, ()>(key)
            .await
            .map_err(|e| CacheError::Redis(e.to_string()))?;

        Ok(())
    }

    /// Delete multiple keys matching a pattern.
    ///
    /// Uses Redis SCAN to find keys matching the pattern.
    pub async fn delete_pattern(&self, pattern: &str) -> Result<usize, CacheError> {
        let mut conn = self
            .client
            .get_multiplexed_async_connection()
            .await
            .map_err(|e| CacheError::Connection(e.to_string()))?;

        let mut deleted = 0;
        let mut cursor: u64 = 0;

        loop {
            let (next_cursor, keys): (u64, Vec<String>) = redis::cmd("SCAN")
                .arg(cursor)
                .arg("MATCH")
                .arg(pattern)
                .arg("COUNT")
                .arg(100)
                .query_async(&mut conn)
                .await
                .map_err(|e| CacheError::Redis(e.to_string()))?;

            if !keys.is_empty() {
                let count: i64 = conn
                    .del(&keys)
                    .await
                    .map_err(|e| CacheError::Redis(e.to_string()))?;
                deleted += count as usize;
            }

            cursor = next_cursor;
            if cursor == 0 {
                break;
            }
        }

        Ok(deleted)
    }

    /// Generate a cache key for a list/query operation.
    ///
    /// Format: `{entity}:{operation}:{hash}`
    ///
    /// # Example
    /// ```ignore
    /// let key = CacheClient::key_for_query("ticket", &[("status", "open"), ("page", "1")]);
    /// // Returns: "ticket:list:status=open,page=1"
    /// ```
    pub fn key_for_query(entity: &str, params: &[(&str, &str)]) -> String {
        if params.is_empty() {
            format!("{}:list:all", entity)
        } else {
            let param_str: Vec<String> = params
                .iter()
                .map(|(k, v)| format!("{}={}", k, v))
                .collect();
            format!("{}:list:{}", entity, param_str.join(","))
        }
    }

    /// Generate a cache key for a single entity by ID.
    ///
    /// Format: `{entity}:id:{id}`
    pub fn key_for_id(entity: &str, id: &str) -> String {
        format!("{}:id:{}", entity, id)
    }

    /// Cache-aside pattern in one call.
    ///
    /// Checks Redis first; on miss, runs `fetcher`, caches the result, and returns it.
    /// Silently falls through on any cache error — DB is always the source of truth.
    ///
    /// # Example
    /// ```ignore
    /// let tickets = state.cache.get_or_set("ticket:list:all", 60, async {
    ///     TicketService::find_all(&state.db_pool).await
    /// }).await?;
    /// ```
    pub async fn get_or_set<T, F, Fut>(
        &self,
        key: &str,
        ttl_secs: u64,
        fetcher: F,
    ) -> async_graphql::Result<T>
    where
        T: serde::Serialize + serde::de::DeserializeOwned,
        F: FnOnce() -> Fut,
        Fut: std::future::Future<Output = async_graphql::Result<T>>,
    {
        // Cache hit — return immediately
        if let Some(cached) = self.get::<T>(key).await {
            return Ok(cached);
        }

        // Cache miss — fetch from source of truth
        let result = fetcher().await?;

        // Store (silently ignore cache write failures)
        let _ = self.set(key, &result, Some(ttl_secs)).await;

        Ok(result)
    }

    /// Invalidate all cached keys for an entity.
    ///
    /// Call this after any mutation to ensure stale data is purged.
    ///
    /// # Example
    /// ```ignore
    /// state.cache.invalidate("ticket").await;
    /// ```
    pub async fn invalidate(&self, entity: &str) {
        let _ = self.delete_pattern(&format!("{}:*", entity)).await;
    }
}

/// Cache operation errors.
#[derive(Debug)]
pub enum CacheError {
    Connection(String),
    Serialization(String),
    Redis(String),
}

impl std::fmt::Display for CacheError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Connection(e) => write!(f, "Connection error: {}", e),
            Self::Serialization(e) => write!(f, "Serialization error: {}", e),
            Self::Redis(e) => write!(f, "Redis error: {}", e),
        }
    }
}
