# Logs Metrics Feature


These system features track application footprint and user activities:
- **System Metrics**: Reads system-level metrics such as container memory footprint by parsing Linux `/proc/self/statm` on startup.
- **Audit Logging**: Fetches temporary audit logs stored as a Redis list (`civly:actions`).

