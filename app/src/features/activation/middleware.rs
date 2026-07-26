use rocket::request::{FromRequest, Outcome, Request};

#[derive(Debug, Clone)]
pub struct PcFingerprint(pub Option<String>);

#[rocket::async_trait]
impl<'r> FromRequest<'r> for PcFingerprint {
    type Error = std::convert::Infallible;

    async fn from_request(req: &'r Request<'_>) -> Outcome<Self, Self::Error> {
        let machine_uuid = req.headers().get_one("X-Machine-UUID").filter(|s| !s.trim().is_empty());
        let mobo_uuid = req.headers().get_one("X-Motherboard-UUID").filter(|s| !s.trim().is_empty());
        let cpu_id = req.headers().get_one("X-CPU-ID").filter(|s| !s.trim().is_empty());
        let sys_uuid = req.headers().get_one("X-System-UUID").filter(|s| !s.trim().is_empty());
        let disk_serial = req.headers().get_one("X-Disk-Serial").filter(|s| !s.trim().is_empty());
        let mac_addr = req.headers().get_one("X-MAC-Address").filter(|s| !s.trim().is_empty());

        let parts: Vec<&str> = vec![machine_uuid, mobo_uuid, cpu_id, sys_uuid, disk_serial, mac_addr]
            .into_iter()
            .flatten()
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .collect();

        let fingerprint = if parts.is_empty() {
            None
        } else {
            Some(parts.join(":"))
        };

        Outcome::Success(PcFingerprint(fingerprint))
    }
}

#[derive(Debug, Clone)]
pub struct ClientAppVersion(pub Option<String>);

#[rocket::async_trait]
impl<'r> FromRequest<'r> for ClientAppVersion {
    type Error = std::convert::Infallible;

    async fn from_request(req: &'r Request<'_>) -> Outcome<Self, Self::Error> {
        let version = req.headers().get_one("X-App-Version")
            .filter(|s| !s.trim().is_empty())
            .map(|s| s.to_string());
        Outcome::Success(ClientAppVersion(version))
    }
}

#[derive(Debug, Clone)]
pub struct ClientIp(pub Option<String>);

#[rocket::async_trait]
impl<'r> FromRequest<'r> for ClientIp {
    type Error = std::convert::Infallible;

    async fn from_request(req: &'r Request<'_>) -> Outcome<Self, Self::Error> {
        let ip = req.headers().get_one("X-IP")
            .filter(|s| !s.trim().is_empty())
            .map(|s| s.to_string());
        Outcome::Success(ClientIp(ip))
    }
}
