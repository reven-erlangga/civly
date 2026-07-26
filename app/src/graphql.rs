use async_graphql::http::{playground_source, GraphQLPlaygroundConfig};
use async_graphql::{Context, MergedObject, MergedSubscription, Schema};
use async_graphql_rocket::{GraphQLRequest, GraphQLResponse};
use async_graphql_rocket_ws::GraphQLSubscription;
use rocket::response::content::RawHtml;
use rocket::State;
use rocket_ws::WebSocket;

use crate::features::activation::{ActivationMutation, ActivationQuery};
use crate::features::auth::TokenMutation;
use crate::features::backup::{BackupMutation, BackupQuery};
use crate::features::banner::{BannerMutation, BannerQuery, BannerSubscription};
use crate::features::chatbot::{ChatbotMutation, ChatbotQuery};
use crate::features::company::{CompanyMutation, CompanyQuery};
use crate::features::document::{DocumentMutation, DocumentQuery};
use crate::features::event::{EventMutation, EventQuery};
use crate::features::logs::LogsQuery;
use crate::features::metrics::MetricsQuery;
use crate::features::procurement::{ProcurementMutation, ProcurementQuery};
use crate::features::sticky_note::{StickyNoteMutation, StickyNoteQuery};
use crate::features::ticket::{TicketMutation, TicketQuery};
use crate::features::upload::{UploadMutation, UploadQuery};
use crate::idempotency::IdempotencyKey;
use crate::AppState;

#[derive(Default)]
pub struct SmartSearchQuery;

#[async_graphql::Object]
impl SmartSearchQuery {
    async fn smart_search(
        &self,
        ctx: &Context<'_>,
        _query: String,
    ) -> async_graphql::Result<Vec<String>> {
        let state = ctx.data::<AppState>()?;
        let tier = crate::features::activation::ActivationService::get_tier(state, None).await;
        if tier != crate::features::activation::Tier::Subscription {
            return Err(async_graphql::Error::new(
                "Smart search is not available in Basic Tier. Please activate subscription.",
            ));
        }
        Ok(vec![
            "Smart Search Result 1".to_string(),
            "Smart Search Result 2".to_string(),
        ])
    }
}

#[derive(Default)]
pub struct SyncMutation;

#[async_graphql::Object]
impl SyncMutation {
    async fn sync_online(&self, ctx: &Context<'_>) -> async_graphql::Result<bool> {
        let state = ctx.data::<AppState>()?;
        let tier = crate::features::activation::ActivationService::get_tier(state, None).await;
        if tier != crate::features::activation::Tier::Subscription {
            return Err(async_graphql::Error::new("Online synchronization is not available in Basic Tier. Please activate subscription."));
        }
        Ok(true)
    }
}

#[derive(MergedObject, Default)]
pub struct QueryRoot(
    CompanyQuery,
    LogsQuery,
    MetricsQuery,
    UploadQuery,
    ChatbotQuery,
    ProcurementQuery,
    TicketQuery,
    EventQuery,
    DocumentQuery,
    BackupQuery,
    ActivationQuery,
    SmartSearchQuery,
    BannerQuery,
    StickyNoteQuery,
);

#[derive(MergedObject, Default)]
pub struct MutationRoot(
    CompanyMutation,
    UploadMutation,
    ChatbotMutation,
    ProcurementMutation,
    TicketMutation,
    EventMutation,
    DocumentMutation,
    BackupMutation,
    ActivationMutation,
    TokenMutation,
    SyncMutation,
    BannerMutation,
    StickyNoteMutation,
);

#[derive(MergedSubscription, Default)]
pub struct SubscriptionRoot(BannerSubscription);

pub type AppSchema = Schema<QueryRoot, MutationRoot, SubscriptionRoot>;

#[post("/graphql", data = "<request>")]
pub async fn graphql_handler(
    schema: &State<AppSchema>,
    request: GraphQLRequest,
    idempotency: IdempotencyKey,
    pc_fingerprint: crate::features::activation::PcFingerprint,
    client_app_version: crate::features::activation::ClientAppVersion,
    client_ip: crate::features::activation::ClientIp,
    remote_addr: Option<std::net::SocketAddr>,
    auth_bearer: crate::features::auth::AuthBearer,
    auth_license: Option<crate::features::auth::AuthenticatedLicense>,
) -> GraphQLResponse {
    let mut req = request
        .data(idempotency)
        .data(pc_fingerprint)
        .data(client_app_version)
        .data(client_ip)
        .data(auth_bearer);
    if let Some(addr) = remote_addr {
        req = req.data(addr);
    }
    if let Some(license) = auth_license {
        req = req.data(license);
    }
    req.execute(schema.inner()).await
}

pub struct WebSocketProtocol(pub async_graphql_rocket_ws::Protocols);

#[rocket::async_trait]
impl<'r> rocket::request::FromRequest<'r> for WebSocketProtocol {
    type Error = std::convert::Infallible;

    async fn from_request(
        req: &'r rocket::Request<'_>,
    ) -> rocket::request::Outcome<Self, Self::Error> {
        let protocol = req
            .headers()
            .get_one("Sec-WebSocket-Protocol")
            .and_then(|p| {
                if p.contains("graphql-transport-ws") {
                    Some(async_graphql_rocket_ws::Protocols::GraphQLWS)
                } else if p.contains("graphql-ws") {
                    Some(async_graphql_rocket_ws::Protocols::SubscriptionsTransportWS)
                } else {
                    None
                }
            })
            .unwrap_or(async_graphql_rocket_ws::Protocols::GraphQLWS);
        rocket::request::Outcome::Success(WebSocketProtocol(protocol))
    }
}

pub struct WSResponse {
    channel: rocket_ws::Channel<'static>,
    protocol: String,
}

impl<'r> rocket::response::Responder<'r, 'static> for WSResponse {
    fn respond_to(self, request: &'r rocket::Request<'_>) -> rocket::response::Result<'static> {
        let mut response = self.channel.respond_to(request)?;
        response.set_raw_header("Sec-WebSocket-Protocol", self.protocol);
        Ok(response)
    }
}

#[get("/graphql", rank = 1)]
pub async fn graphql_ws(
    ws: WebSocket,
    schema: &State<AppSchema>,
    protocol: WebSocketProtocol,
) -> WSResponse {
    let protocol_str = match protocol.0 {
        async_graphql_rocket_ws::Protocols::GraphQLWS => "graphql-transport-ws",
        async_graphql_rocket_ws::Protocols::SubscriptionsTransportWS => "graphql-ws",
    }
    .to_string();

    let channel = GraphQLSubscription::new(schema.inner(), protocol.0).start(ws);
    WSResponse {
        channel,
        protocol: protocol_str,
    }
}

#[get("/graphql", rank = 2)]
pub fn graphql_playground() -> RawHtml<String> {
    RawHtml(playground_source(
        GraphQLPlaygroundConfig::new("/graphql").subscription_endpoint("/graphql"),
    ))
}
