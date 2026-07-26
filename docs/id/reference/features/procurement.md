# Procurement API Reference

# Tipe Data Fitur Pengadaan

## Objek

### Project
```graphql
type Project {
  id: UUID!
  companyId: UUID!
  name: String!
  description: String
  serviceProvider: String
  budget: Float!
  procurementOfficer: String
  procurementEmail: String
  procurementPhone: String
  contractDeadline: Date
  status: String!
  createdAt: DateTime
  updatedAt: DateTime
}
```

### ProjectItem
```graphql
type ProjectItem {
  id: UUID!
  projectId: UUID!
  itemName: String!
  specification: String
  quantity: Int!
  unit: String!
  unitPrice: Float!
  subtotal: Float!
  createdAt: DateTime
  updatedAt: DateTime
}
```

### ProjectDocument
```graphql
type ProjectDocument {
  id: UUID!
  projectId: UUID!
  documentName: String!
  documentType: String!
  fileName: String!
  filePath: String!
  fileSize: Int!
  mimeType: String!
  uploadedBy: String!
  uploadedAt: DateTime
  createdAt: DateTime
  updatedAt: DateTime
}
```

### ProjectMilestone
```graphql
type ProjectMilestone {
  id: UUID!
  projectId: UUID!
  name: String!
  description: String
  targetDate: Date!
  actualDate: Date
  progress: Int!
  status: String!
  createdAt: DateTime
  updatedAt: DateTime
}
```

### ProjectEvent
```graphql
type ProjectEvent {
  id: UUID!
  projectId: UUID!
  eventId: UUID
  eventType: String!
  title: String!
  description: String
  actorName: String!
  actorRole: String!
  metadata: JSON
  eventDate: DateTime
  createdAt: DateTime
}
```

## Input

### CreateProject
```graphql
input CreateProject {
  companyId: UUID!
  name: String!
  description: String
  serviceProvider: String
  budget: Float!
  procurementOfficer: String
  procurementEmail: String
  procurementPhone: String
  contractDeadline: Date
  status: String
}
```

### CreateProjectItem
```graphql
input CreateProjectItem {
  itemName: String!
  specification: String
  quantity: Int!
  unit: String!
  unitPrice: Float!
}
```

### CreateProjectDocument
```graphql
input CreateProjectDocument {
  documentName: String!
  documentType: String!
  fileName: String!
  filePath: String!
  fileSize: Int!
  mimeType: String!
  uploadedBy: String!
}
```

### CreateProjectMilestone
```graphql
input CreateProjectMilestone {
  name: String!
  description: String
  targetDate: Date!
  actualDate: Date
  progress: Int!
  status: String!
}
```

### CreateProjectEvent
```graphql
input CreateProjectEvent {
  eventType: String!
  title: String!
  description: String
  actorName: String!
  actorRole: String!
  metadata: JSON
}
```


# Query Fitur Pengadaan

## `projects`
Mengambil daftar semua proyek pengadaan, diurutkan berdasarkan tanggal pembuatan terbaru.

### Permintaan (Request)
```graphql
query GetProjects {
  projects {
    id
    name
    budget
    status
  }
}
```

---

## `projectDetail`
Mengambil profil lengkap untuk satu proyek pengadaan.

### Permintaan (Request)
```graphql
query GetProject($id: UUID!) {
  projectDetail(id: $id) {
    id
    name
    budget
    description
    procurementOfficer
  }
}
```

---

## `projectItems`, `projectDocuments`, `projectMilestones`, `projectEvents`
Mengambil daftar sub-entitas yang terikat pada proyek tertentu.

### Permintaan (Request)
```graphql
query GetProjectDetails($id: UUID!) {
  projectItems(projectId: $id) {
    itemName
    quantity
    subtotal
  }
  projectMilestones(projectId: $id) {
    name
    progress
    status
  }
}
```


# Mutasi Fitur Pengadaan

## `createProject`
Membuat proyek pengadaan baru.

### Permintaan (Request)
```graphql
mutation NewProject($input: CreateProject!) {
  createProject(projectData: $input) {
    id
    name
  }
}
```

### Variabel (Variables)
```json
{
  "input": {
    "companyId": "e963eeab-9378-4395-88fb-97594957e8be",
    "name": "Phase 2 HQ Build",
    "budget": 250000.0,
    "procurementOfficer": "Alice Smith"
  }
}
```

---

## `updateProject`
Mengubah data proyek pengadaan.

### Permintaan (Request)
```graphql
mutation EditProject($id: UUID!, $input: CreateProject!) {
  updateProject(id: $id, projectData: $input) {
    id
    name
    status
  }
}
```

---

## `createProjectItem`, `createProjectDocument`, `createProjectMilestone`, `createProjectEvent`
Membuat sub-rekaman yang terkait dengan proyek pengadaan.

### Permintaan (Request)
```graphql
mutation NewMilestone($projectId: UUID!, $data: CreateProjectMilestone!) {
  createProjectMilestone(projectId: $projectId, milestoneData: $data) {
    id
    name
    status
  }
}
```


