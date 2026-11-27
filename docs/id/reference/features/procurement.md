# Referensi API Pengadaan

Pengadaan disediakan oleh modul fitur `procurement`. Skema lengkap (termasuk
setiap field dan input type) selalu tersedia di GraphQL playground pada
`http://localhost:8080/graphql`.

## Model objek

| Tipe | Deskripsi |
|---|---|
| `Procurement` | Record pengadaan utama |
| `ProcurementDocument` | Metadata dokumen terlampir |
| `ProcurementMilestone` | Task / milestone pada pengadaan |
| `ProcurementAsset` | Item aset milik pengadaan |
| `Officer` | Kontak officer pengadaan |
| `Client` / `ClientType` | Data klien dan klasifikasinya |
| `ProcurementType` / `ProcurementForm` | Kategori pengadaan dan konfigurasi form |
| `Material` | Baris material untuk input form |
| `MLPWeights` | Bobot penilaian pada form pengadaan |

## Query

- `client_types`, `clients`
- `procurement_types`, `procurement_forms`
- `procurements`, `procurement_detail`
- `officers`, `officer_detail`
- `procurement_documents`, `procurement_milestones`, `procurement_assets`
- `procurement_activities`

## Mutation

- `create_client_type`, `create_client`
- `create_procurement_type`, `create_procurement_form`
- `create_officer`
- `create_procurement`, `update_procurement`, `delete_procurement`
- `add_procurement_document`, `delete_procurement_document`
- `add_procurement_milestone`, `update_procurement_milestone`, `delete_procurement_milestone`
- `add_procurement_asset`, `update_procurement_asset`, `delete_procurement_asset`

> Skema field-level dan argumen filter/pagination terlihat di playground;
> halaman ini hanya mencatat permukaan publiknya.
