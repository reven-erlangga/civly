# Procurement API Reference

# Procurement Feature Types

## Objects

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

## Inputs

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


# Procurement Feature Queries

## `projects`
Lists all procurement projects sorted by creation date.

### Request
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
Fetches a single project's complete profile details.

### Request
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
Fetches lists of sub-entities connected to a specific project.

### Request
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


# Procurement Feature Mutations

## `createProject`
Creates a new project.

### Request
```graphql
mutation NewProject($input: CreateProject!) {
  createProject(projectData: $input) {
    id
    name
  }
}
```

### Variables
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
Updates project properties.

### Request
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
Creates sub-records associated with a project.

### Request
```graphql
mutation NewMilestone($projectId: UUID!, $data: CreateProjectMilestone!) {
  createProjectMilestone(projectId: $projectId, milestoneData: $data) {
    id
    name
    status
  }
}
```


