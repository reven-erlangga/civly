# Project & Client Management

The Project Management module provides multi-tenant project organization, client associations, budget monitoring, and offline-first data management.

## Key Features

- **Project Tracking**: Manage projects with unique codes, budget allocation, timelines, and priority levels.
- **Client Association**: Link projects with clients, companies, and external service providers.
- **Status Lifecycles**: Track statuses across `Planning`, `In Progress`, `On Hold`, `Completed`, and `Cancelled`.
- **Modal Creation / Edit**: Streamlined modal workflows for creating and updating project parameters.
- **Offline-First Synchronization**: Changes persist immediately in the local SQLite cache and automatically synchronize with PostgreSQL via GraphQL when connected to the backend.

## User Flow

1. Navigate to **Proyek** in the desktop application navigation menu.
2. Click **Buat Proyek** to launch the project modal dialog.
3. Fill in the required details:
   - **Name & Code**: Identifier and name of the project.
   - **Budget & Currency**: Allocated funds for project execution.
   - **Timelines**: Start date and completion deadlines.
   - **Service Provider & Priority**: Vendor assignment and priority rating.
4. Click **Simpan** to record the project.

## Context Menu & Quick Actions

Right-clicking any project card provides options to:
- **Buka Detail**: View comprehensive project milestones and documents.
- **Edit**: Update parameters, timelines, or provider information.
- **Properti**: View creation metadata and sync status.
- **Hapus**: Move the project to Trash (soft delete with restore capability).
