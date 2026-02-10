# GeniusUp Ecosystem

A synchronized, multi-role platform for student wellness and academic support.

## 📡 Real-Time Communication & Sync
- **Messaging**: Integrated direct chat between Students, Partners, and Coordinators.
- **Cross-Dashboard Status**: Instant status updates (Available, Busy, Offline) reflected across all dashboards.
- **Synced Transitions**: Data changes (Logs, Requests, Invoices) synchronize instantly between tabs using a custom persistence layer.

## 🔔 Intelligent Notifications
- **Role-Based Targeting**: Notifications are intelligently routed to specific roles. Partners get billing alerts, Students get request updates, and Coordinators get platform-wide oversights.
- **Sidebar Indicators**: Visual red dots and badges highlight new activity on messaging and financial tabs.

## 🔒 Message Privacy
- **Filtered Streams**: Privacy rules ensure that sensitive chats (e.g., Coordinator-Partner) are never leaked to the student dashboard.
- **Notification Isolation**: Role-filtered notification panels ensure users only see content relevant to their permissions.

## 📝 Support Logging
- **Manual Logging**: Quick entry for support sessions with customizable amounts and rate types.
- **Financial Flow**: Streamlined path from session log to invoice submission and coordinator approval.

## 🛠 Technical Backend Integration (SQL)

The frontend is built with a decoupled architecture, ready to be connected to a SQL-based backend.

### Architecture Overview
The application uses a **Manager/Subscriber Pattern** centered in `utils/globalState.ts`. All UI components react to data updates via these managers, meaning no complex UI refactoring is needed when switching from mock data to a real database.

### Integration Strategy for SQL Developers
To connect a backend, follow these steps in `utils/globalState.ts`:

1.  **Replace Mock Persistence**: Currently, data is stored in `localStorage` via `DataManager`. Replace these implementations with `async` fetch/axios calls to your API endpoints.
2.  **API Bridge**:
    - **Init**: In each manager's `subscribe` logic, implement an initial `GET` request to populate state from the database.
    - **Updates**: Modify functions like `updateGlobalRequests`, `markMessageRead`, and `addNotification` to perform `POST/PUT/DELETE` requests to your SQL server before calling `manager.update()`.
3.  **Data Models**:
    - Ensure your SQL tables align with the interfaces defined in `types.ts` (e.g., `SupportRequest`, `Message`, `GeniusNotification`).
    - Use ISO 8601 strings for dates to ensure compatibility with the frontend's formatting logic.
4.  **Identity Management**:
    - Replace the hardcoded user IDs in `data.ts` and `StudentApp.tsx` with IDs retrieved from your authentication layer (JWT/Sessions).

### 📎 Simple File Sharing (Base64)
To maintain architectural simplicity, the chat system is designed to support file attachments (PDF, XLSX, Images, Media) via **Base64 encoding** rather than external blob storage:
- **Encoding**: Frontend converts files to Base64 strings using `FileReader`.
- **SQL Storage**: Use a `LONGTEXT` or `BLOB` column for the `attachmentData` field in your Messages table.
- **Constraints**: Enforce a **5MB file size limit** on the frontend to protect database performance and avoid large string processing overhead.

---
*Built for speed, privacy, and seamless coordination.*
