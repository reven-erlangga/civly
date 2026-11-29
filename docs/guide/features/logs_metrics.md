# Activity Logs & System Stats

Two review pages: a history of what changed, and a health check of your connection.

## Before you start
- **Activity Logs** shows activity recorded on this device even without a server; a server gives the full history.
- **System Stats** needs a server address in **Preferences → Server Configuration** to say anything useful.

## Steps
1. Open **Analytics → Activity Logs**.
2. Type in **Search activities...** or pick a tab: **All**, **Success**, **Info**, **Warning**, **Error**.
3. Open **Analytics → System Stats**.
4. Read **Server Connection Latency**, **Connection Security** (HTTPS or not), and **Network Bandwidth**, then press **Test Latency** to test the connection again.

## Result
**Activity Logs** shows a timeline of entries with date, project, and a short description. **System Stats** shows whether the connection is encrypted and how fast the server answers.

## Notes
- Newest entries are listed first; the search box filters by title, description, and related project.
- Your machine's name, operating system, cores, and client version are listed under the client specifications.
- Log entries are written by the app itself — you cannot edit or delete them here.

## Troubleshooting
- **Activity Logs** is empty → you have not changed anything yet, or no server is set; edit a procurement and reopen the page.
- Everything says **Server not configured** → save the server address in **Preferences** first.
- **Test Latency** fails → the server is unreachable; check the URL and your network.
