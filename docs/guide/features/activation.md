# Activation Feature


The Activation and Licensing feature enforces node-locked subscription control. Unactivated instances run under the restricted **Basic Tier**, while valid license keys activate the **Subscription Tier**.

---

## Architecture Flow

The following diagram illustrates how the system determines tier status using client fingerprints and database states:

```mermaid
graph TD
    Req[GraphQL Client Request] --> Hdr{Hardware Headers Present?}
    Hdr -->|Present| Act[Query 'activations' Table]
    Hdr -->|Missing| DefId[Fallback to local Machine ID]
    
    DefId --> Basic[Basic Tier - Features Restricted]
    
    Act --> Found{Record Exists?}
    Found -->|No| Basic
    Found -->|Yes| DateCheck{settings.activation.up_to >= NOW}
    
    DateCheck -->|Yes| Sub[Subscription Tier - Unlocked]
    DateCheck -->|No| Basic
```

---

## Tiers & Feature Comparison

| Feature | Basic Tier | Subscription Tier |
| :--- | :---: | :---: |
| **Execution Mode** | Offline Only | Offline + Online Sync |
| **Company/Project CRUD** | ✅ Local only | ✅ Local + Sync |
| **Documents, Events, Calendar** | ✅ Local only | ✅ Local + Sync |
| **Backup & Restore** | ✅ Local only | ✅ Local + Sync |
| **Online Sync** | ❌ Blocked |  Enabled |

> **Online sync is the ONLY subscription benefit.** All features are otherwise
> identical between Basic and Subscription tiers.

> [!IMPORTANT]
> - **Node-Locking**: 1 license key maps to exactly 1 PC fingerprint.
> - **Header Requirement**: The client desktop application must supply hardware and identification headers that the backend uses to build the device fingerprint. Required headers:
>   - `X-Machine-UUID`
>   - `X-Motherboard-UUID`
>   - `X-CPU-ID`
>   - `X-System-UUID`
>   - `X-Disk-Serial`
>   - `X-MAC-Address`
>   - `X-App-Version`
>   - `X-IP`


