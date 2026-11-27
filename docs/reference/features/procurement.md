# Procurement API Reference

Procurement is exposed by the `procurement` feature module. The generated schema
(including every field and input type) is always available in the GraphQL
playground at `http://localhost:8080/graphql`.

## Object model

| Type | Description |
|---|---|
| `Procurement` | Main procurement record |
| `ProcurementDocument` | Attached document metadata |
| `ProcurementMilestone` | Task / milestone on a procurement |
| `ProcurementAsset` | Asset item belonging to a procurement |
| `Officer` | Procurement officer contact |
| `Client` / `ClientType` | Client record and its classification |
| `ProcurementType` / `ProcurementForm` | Procurement category and form configuration |
| `Material` | Material line used by form inputs |
| `MLPWeights` | Scoring weights used by the procurement form |

## Queries

- `client_types`, `clients`
- `procurement_types`, `procurement_forms`
- `procurements`, `procurement_detail`
- `officers`, `officer_detail`
- `procurement_documents`, `procurement_milestones`, `procurement_assets`
- `procurement_activities`

## Mutations

- `create_client_type`, `create_client`
- `create_procurement_type`, `create_procurement_form`
- `create_officer`
- `create_procurement`, `update_procurement`, `delete_procurement`
- `add_procurement_document`, `delete_procurement_document`
- `add_procurement_milestone`, `update_procurement_milestone`, `delete_procurement_milestone`
- `add_procurement_asset`, `update_procurement_asset`, `delete_procurement_asset`

> Field-level schemas and filter/pagination arguments are visible in the
> playground; this page only tracks the public surface.
