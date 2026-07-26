use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "banner_views")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub banner_id: Uuid,
    #[sea_orm(primary_key, auto_increment = false)]
    pub device_fingerprint: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::banner::Entity",
        from = "Column::BannerId",
        to = "super::banner::Column::Id"
    )]
    Banner,
}

impl ActiveModelBehavior for ActiveModel {}
