# Assigning Ticket

When a ticket is created, it can be assigned to different levels of urgency (Low, Medium, High, Critical).

## Automated Priority Assignment (Clustering)
If you do not specify a priority when creating the ticket, the Civly backend automatically clusters priority based on terms found in the description:
- Outages, downtime, crashes, or security issues are automatically bumped to **Critical** or **High**.
- Ordinary tasks or minor glitches default to **Low** or **Medium**.
- This ensures critical incidents are resolved first.
