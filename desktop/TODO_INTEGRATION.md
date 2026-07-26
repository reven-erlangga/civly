# TODO - Integrasi Fitur Desktop Frontend

Berikut adalah daftar status integrasi fitur backend ke dalam aplikasi desktop klien:

| Fitur | Status di Desktop | Detail Teknis di Backend / Rencana |
|---|---|---|
| **Procurement** | `TERINTEGRASI` | Query/Mutation Projects, offline synchronization |
| **Backup & Restore** | `TERINTEGRASI` | Database backup & restore runner |
| **Banner Notification** | `TERINTEGRASI` | GraphQL Subscription (real-time push) |
| **Company Management** | `TERINTEGRASI` | Query/Mutation Perusahaan |
| **Event Calendar** | `TERINTEGRASI` | Event scheduler & tracker |
| **Sticky Note Canvas** | `TERINTEGRASI` | CRUD sticky notes in-memory & DB |
| **Ticket Management** | `TERINTEGRASI` | CRUD tiket bantuan & auto-priority clustering |
| **AI Chatbot (Assistant)**| `TERINTEGRASI` | Ollama NLP integration |
| **Upload & Compress** | `TERINTEGRASI` | ImageKit image compression |
| **Activity Log & Metrics**| `TERINTEGRASI` | Log viewer & Prometheus metrics |
| **Activation & License** | `TERINTEGRASI` | Heartbeat & license check |
| **Document Viewer** | `TERINTEGRASI` | Render PDF & xlsx (Excel) viewer |
| **User Authentication** | `TERINTEGRASI` (Fingerprint) | Validasi via PC Fingerprint headers, bukan login |
| **Contact Censoring** | `INTERNAL BACKEND` | Sensor data kontak berjalan internal di sisi server |

*Catatan: Fitur **Todo Management** telah sepenuhnya dihapus dari sistem.*
