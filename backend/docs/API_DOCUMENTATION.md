# EcoWare – API & Frontend Integration Documentation

## 1. Project Overview

**EcoWare** is a smart garbage collection and community waste management web application connecting **Citizens**, **Sanitation Staff**, **Supervisors**, and **Municipal Administrators**.

### Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS, Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB with Mongoose ODM |
| Authentication & Security | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit` |

### Local Development URLs

- **Backend Base Server:** `http://localhost:5000`
- **API Base Path:** `/api` (full local URL: `http://localhost:5000/api`)
- **Frontend Application:** `http://localhost:5173`

In local development, `frontend/vite.config.js` proxies all `/api/*` requests from `http://localhost:5173` to `http://localhost:5000`.

---

## 2. Authentication and Authorization

### Roles

The `User` schema (`backend/models/User.js`) supports four roles:

| Role | Portal Route | Primary Responsibilities |
|---|---|---|
| `CITIZEN` | `/citizen` | Register/log in, submit garbage complaints, view own complaints, view locality collection schedules, manage profile |
| `STAFF` | `/staff` | Log in, view assigned tasks (`GET /api/tasks/my`), start/complete tasks, manage staff profile |
| `SUPERVISOR` | `/admin` | Access Admin overview stats, view staff list, and register new staff (`POST /api/auth/staff`) |
| `ADMIN` | `/admin` | Full administrative access across overview stats, staff activation, complaints, task assignment, and collection schedules |

### Registration, Login, and JWT Lifecycle

1. **Public Citizen Registration (`POST /api/auth/register`)**: Validates `name`, `email`, `phone`, and `password` (minimum 8 characters with letters and numbers), hashes the password via Mongoose pre-save `bcryptjs` hook, creates a `CITIZEN` user with a generated `citizenId` (`ECW-CIT-XXXX`), and returns a signed JWT (`expiresIn: 30d` by default).
2. **Unified Login (`POST /api/auth/login`)**: Verifies email, active status (`isActive === true`), and hashed password for any role, updates `lastLogin`, and returns `{ success, message, token, user }`.
3. **Token Storage & Authorization Header**:
   - Frontend stores the JWT in `localStorage` under the key `ecoware_token`.
   - Every authenticated request sends:
     ```http
     Authorization: Bearer <token>
     ```
4. **Session Restoration**:
   - On application load, `AuthContext` (`frontend/src/context/AuthContext.jsx`) checks `getToken()`. If a non-empty token exists, it calls `GET /api/auth/me` (`authAPI.getMe()`), validates that the returned user has a `role` and `isActive !== false`, and restores `user`.
   - A `window` `storage` listener synchronizes session removal or updates across browser tabs if `ecoware_token` changes.
5. **Logout**:
   - `AuthContext.logout()` removes `ecoware_token` from `localStorage` and resets `user` to `null`.
   - `CitizenLayout`, `StaffLayout`, and `AdminLayout` all invoke `useAuth().logout()` when logging out.

### Backend Middleware (`backend/middleware/authMiddleware.js`)

- **`protect`**: Verifies the `Bearer` token in `Authorization`, loads the user from MongoDB (excluding `password`), rejects deleted users (`401`), deactivated users (`403`), or missing/invalid tokens (`401`), and attaches `req.user`.
- **`authorize(...roles)`**: Checks `roles.includes(req.user.role)` and returns `403 Forbidden` if the authenticated user's role is not permitted.
- **`validateRegisterInput`**: Validates registration input before `registerCitizen`.

### Frontend Route Protection (`frontend/src/components/auth/ProtectedRoute.jsx`)

In `frontend/src/router/AppRouter.jsx`, protected portals are wrapped in `<ProtectedRoute>`:
- `/citizen/*` → `allowedRoles={['CITIZEN']}`
- `/staff/*` → `allowedRoles={['STAFF']}`
- `/admin/*` → `allowedRoles={['ADMIN', 'SUPERVISOR']}`

While `AuthContext.loading` is `true`, `ProtectedRoute` renders a verification spinner so protected pages and API calls do not execute before session restoration completes. If there is no valid `ecoware_token`, no authenticated `user`, or `user.isActive === false`, the user is redirected to `/login`. If an authenticated user visits a portal outside their role, they are redirected to their own portal (`/citizen`, `/staff`, or `/admin`).

---

## 3. API Endpoint Summary

The Express server (`backend/server.js`) mounts `/api/auth` (rate-limited at 100 requests per 15 minutes), `/api/complaints`, `/api/schedules`, `/api/tasks`, `/api/admin`, plus `GET /` and `GET /api/health`.

### Mounted Endpoints (29 Total)

| Module | Method | Complete Route | Auth Required | Allowed Roles | Purpose |
|---|---|---|---|---|---|
| System | `GET` | `/` | No | Public | API status and base endpoints |
| System | `GET` | `/api/health` | No | Public | Server health check |
| Auth | `POST` | `/api/auth/register` | No | Public (creates `CITIZEN`) | Register a citizen account |
| Auth | `POST` | `/api/auth/login` | No | Public | Log in and obtain JWT |
| Auth | `GET` | `/api/auth/me` | Yes | Any authenticated user | Fetch current user profile |
| Auth | `PUT` | `/api/auth/profile` | Yes | Any authenticated user | Update own profile details |
| Auth | `PUT` | `/api/auth/change-password` | Yes | Any authenticated user | Change own password |
| Auth | `POST` | `/api/auth/staff` | Yes | `ADMIN`, `SUPERVISOR` | Create a new `STAFF` account |
| Auth | `GET` | `/api/auth/citizen-only` | Yes | `CITIZEN` | Citizen role verification route |
| Auth | `GET` | `/api/auth/staff-only` | Yes | `STAFF`, `SUPERVISOR`, `ADMIN` | Staff portal role verification route |
| Auth | `GET` | `/api/auth/admin-only` | Yes | `ADMIN` | Admin role verification route |
| Citizen / Admin | `POST` | `/api/complaints` | Yes | Any authenticated user | Submit a garbage complaint |
| Citizen | `GET` | `/api/complaints/my` | Yes | Any authenticated user | Get logged-in user's complaints |
| Admin | `GET` | `/api/complaints` | Yes | `ADMIN` | Get all citizen complaints |
| Admin | `PATCH` | `/api/complaints/:id/review` | Yes | `ADMIN` | Move `Submitted` complaint to `Under Review` |
| Admin | `PATCH` | `/api/complaints/:id/status` | Yes | `ADMIN` | Update complaint `status` and/or `priority` |
| Admin | `POST` | `/api/schedules` | Yes | `ADMIN` | Create a collection schedule |
| Citizen | `GET` | `/api/schedules/my-locality` | Yes | `CITIZEN` | Get non-cancelled schedules for citizen's locality |
| Admin | `GET` | `/api/schedules` | Yes | `ADMIN` | Get all collection schedules |
| Admin | `PUT` | `/api/schedules/:id` | Yes | `ADMIN` | Update an existing schedule |
| Admin | `PATCH` | `/api/schedules/:id/cancel` | Yes | `ADMIN` | Cancel a collection schedule |
| Admin | `GET` | `/api/tasks` | Yes | `ADMIN` | Get all assigned tasks |
| Admin | `POST` | `/api/tasks/assign` | Yes | `ADMIN` | Assign a complaint to active staff |
| Admin | `PATCH` | `/api/tasks/:id/link-schedule` | Yes | `ADMIN` | Link an existing task to a schedule |
| Staff | `GET` | `/api/tasks/my` | Yes | `STAFF` | Get tasks assigned to logged-in staff |
| Staff | `PATCH` | `/api/tasks/:id/progress` | Yes | `STAFF` | Update task status (`In Progress` / `Completed`), notes, photo |
| Admin / Supv | `GET` | `/api/admin/stats` | Yes | `ADMIN`, `SUPERVISOR` | Get live overview metrics, recent complaints, upcoming schedules |
| Admin / Supv | `GET` | `/api/admin/staff` | Yes | `ADMIN`, `SUPERVISOR` | Get all `STAFF` accounts (passwords excluded) |
| Admin | `PATCH` | `/api/admin/staff/:id/status` | Yes | `ADMIN` | Activate or deactivate a `STAFF` account |

---

## 4. Detailed API Endpoint Documentation

### A. Authentication & Profile (`/api/auth`)

#### 1. Citizen Registration
- **Method & Route:** `POST /api/auth/register`
- **Authentication:** None (Public)
- **Request Body:**
  ```json
  {
    "name": "Priya Sharma",
    "email": "priya.sharma@example.com",
    "phone": "9876543210",
    "password": "Password123",
    "ward": "Ward 4",
    "locality": "MG Road",
    "city": "Bengaluru",
    "houseStreet": "14, Green Park",
    "pinCode": "560001"
  }
  ```
- **Required Fields:** `name` (min 2 chars), `email`, `phone` (min 10 digits), `password` (min 8 chars, letters + numbers).
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Citizen account created successfully.",
    "token": "<jwt-token>",
    "user": {
      "_id": "67...",
      "fullName": "Priya Sharma",
      "email": "priya.sharma@example.com",
      "phone": "9876543210",
      "role": "CITIZEN",
      "ward": "Ward 4",
      "isActive": true,
      "citizenId": "ECW-CIT-4821"
    }
  }
  ```
- **Error Status Codes:** `400` (validation error or duplicate email), `500`.

#### 2. User Login
- **Method & Route:** `POST /api/auth/login`
- **Authentication:** None (Public)
- **Request Body:**
  ```json
  {
    "email": "admin@ecoware.gov.in",
    "password": "Admin@123"
  }
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Login successful. Welcome EcoWare Administrator.",
    "token": "<jwt-token>",
    "user": {
      "_id": "67...",
      "fullName": "EcoWare Administrator",
      "email": "admin@ecoware.gov.in",
      "phone": "+91 99999 88888",
      "role": "ADMIN",
      "ward": "Ward 1",
      "isActive": true,
      "staffId": "ADM-001",
      "designation": "Municipal Operations Lead",
      "department": "Municipal Administration"
    }
  }
  ```
- **Error Status Codes:** `400` (missing email/password), `401` (invalid credentials), `403` (deactivated account), `500`.

#### 3. Get Current Authenticated User
- **Method & Route:** `GET /api/auth/me`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `CITIZEN`, `STAFF`, `SUPERVISOR`, `ADMIN`
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "user": {
      "_id": "67...",
      "fullName": "Rajesh Kumar",
      "email": "rajesh.kumar@ecoware.gov.in",
      "phone": "+91 98765 43210",
      "role": "STAFF",
      "ward": "Ward 02",
      "isActive": true,
      "staffId": "STF-001",
      "designation": "Waste Collection Staff",
      "department": "Sanitation & Solid Waste Management",
      "assignedVehicle": "WT-04 (Electric Compactor Truck)",
      "shiftTimings": "07:00 AM – 03:30 PM (Mon – Sat)",
      "depotBase": "Ward 2 Central Depot, Bay 4",
      "supervisor": "Vikram Patil (Field Operations Officer)"
    }
  }
  ```
- **Error Status Codes:** `401`, `403`, `404`, `500`.

#### 4. Update Own Profile
- **Method & Route:** `PUT /api/auth/profile`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `CITIZEN`, `STAFF`, `SUPERVISOR`, `ADMIN`
- **Accepted Request Body Fields:** `fullName`, `phone`, `gender` (`Male`, `Female`, `Other`, `Prefer not to say`), `houseStreet`, `locality`, `city`, `state`, `pinCode`, `ward`. (`email`, `role`, `staffId`, `citizenId`, `isActive` cannot be modified via this endpoint.)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Profile updated successfully.",
    "user": { "_id": "67...", "fullName": "Rajesh Kumar", "phone": "+91 98765 43210" }
  }
  ```
- **Error Status Codes:** `401`, `403`, `404`, `500`.

#### 5. Change Own Password
- **Method & Route:** `PUT /api/auth/change-password`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `CITIZEN`, `STAFF`, `SUPERVISOR`, `ADMIN`
- **Request Body:**
  ```json
  {
    "currentPassword": "OldPassword1",
    "newPassword": "NewPassword2"
  }
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Password changed successfully."
  }
  ```
- **Error Status Codes:** `400` (missing fields or weak `newPassword`), `401` (incorrect current password or invalid token), `403`, `500`.

#### 6. Create Staff Account
- **Method & Route:** `POST /api/auth/staff`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `ADMIN`, `SUPERVISOR`
- **Request Body:**
  ```json
  {
    "fullName": "Suresh Nair",
    "email": "suresh.nair@ecoware.gov.in",
    "phone": "9876543210",
    "password": "StaffUser123",
    "designation": "Waste Collection Staff",
    "ward": "Ward 02",
    "department": "Sanitation & Solid Waste Management",
    "assignedVehicle": "WT-01 (Compactor)",
    "shiftTimings": "07:00 AM – 03:30 PM (Mon – Sat)",
    "depotBase": "Central Depot",
    "supervisor": "Field Operations Officer"
  }
  ```
  (`fullName`, `email`, and `phone` are required; if `password` is omitted, defaults to `Staff@123`; if provided, must be at least 8 chars with letters and numbers.)
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Staff member created successfully.",
    "staff": {
      "_id": "67...",
      "fullName": "Suresh Nair",
      "email": "suresh.nair@ecoware.gov.in",
      "role": "STAFF",
      "staffId": "STF-4920",
      "ward": "Ward 02",
      "isActive": true
    }
  }
  ```
- **Error Status Codes:** `400` (validation error or duplicate email), `401`, `403`, `500`.

---

### B. Citizen Operations (`/api/complaints`, `/api/schedules`, Profile & Feedback Notes)

#### 1. Submit Garbage Complaint
- **Method & Route:** `POST /api/complaints`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** Authenticated users (`protect`; used by `CITIZEN` in `ReportGarbagePage.jsx`)
- **Request Body:**
  ```json
  {
    "category": "Overflowing Garbage",
    "description": "Bins near school gate have been overflowing for two days.",
    "photo": "",
    "location": {
      "address": "12 MG Road",
      "locality": "Lotus Avenue",
      "ward": "Ward 8",
      "city": "Bengaluru",
      "coordinates": { "latitude": 12.9716, "longitude": 77.5946 }
    }
  }
  ```
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Complaint submitted successfully.",
    "complaint": {
      "_id": "67...",
      "complaintId": "ECW-CMP-20261203-A1B2C3",
      "category": "Overflowing Garbage",
      "status": "Submitted",
      "priority": "Medium"
    }
  }
  ```
- **Error Status Codes:** `400` (`category` or `description` missing), `401`, `403`, `500`.

#### 2. Get Logged-In Citizen's Complaints
- **Method & Route:** `GET /api/complaints/my`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** Authenticated users (`protect`)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "count": 1,
    "complaints": [
      {
        "_id": "67...",
        "complaintId": "ECW-CMP-20261203-A1B2C3",
        "category": "Overflowing Garbage",
        "description": "...",
        "location": { "locality": "Lotus Avenue", "ward": "Ward 8", "city": "Bengaluru" },
        "priority": "Medium",
        "status": "Submitted",
        "createdAt": "2026-12-03T06:00:00.000Z"
      }
    ]
  }
  ```
- **Error Status Codes:** `401`, `403`, `500`.

#### 3. Get Locality Collection Schedules (Citizen)
- **Method & Route:** `GET /api/schedules/my-locality`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `CITIZEN`
- **Behavior:** Queries schedules matching the logged-in citizen's `user.locality` where `status !== 'Cancelled'`, sorted by `collectionDate` ascending, populating `assignedStaff` (`fullName`, `staffId`).
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "count": 1,
    "schedules": [
      {
        "_id": "67...",
        "title": "Morning Wet Waste Pickup",
        "locality": "Lotus Avenue",
        "ward": "Ward 8",
        "city": "Bengaluru",
        "wasteType": "General Waste",
        "collectionDate": "2026-12-04T00:00:00.000Z",
        "startTime": "07:00",
        "endTime": "10:00",
        "status": "Scheduled",
        "assignedStaff": { "_id": "67...", "fullName": "Rajesh Kumar", "staffId": "STF-001" }
      }
    ]
  }
  ```
- **Error Status Codes:** `401`, `403`, `404`, `500`.

#### 4. Citizen Profile & Feedback Notes
- **Profile operations:** `ProfilePage.jsx` uses `GET /api/auth/me`, `PUT /api/auth/profile`, and `PUT /api/auth/change-password`.
- **Feedback (`FeedbackPage.jsx`):** Currently operates as a frontend-only demonstration using `frontend/src/data/feedbackMockData.js`; no backend feedback endpoint is implemented.

---

### C. Staff Operations (`/api/tasks`, Staff Profile)

#### 1. Get Assigned Tasks
- **Method & Route:** `GET /api/tasks/my`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `STAFF`
- **Behavior:** Returns tasks where `assignedTo === req.user._id`, populating `complaint` and `schedule`, sorted by `createdAt` descending.
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "count": 1,
    "tasks": [
      {
        "_id": "67...",
        "status": "Assigned",
        "staffNotes": "",
        "completionPhoto": "",
        "complaint": {
          "_id": "67...",
          "complaintId": "ECW-CMP-20261203-A1B2C3",
          "category": "Overflowing Garbage",
          "priority": "High",
          "location": { "address": "12 MG Road", "locality": "Lotus Avenue", "ward": "Ward 8" }
        },
        "schedule": null
      }
    ]
  }
  ```
- **Error Status Codes:** `401`, `403`, `500`.

#### 2. Update Task Progress
- **Method & Route:** `PATCH /api/tasks/:id/progress`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `STAFF` (only tasks assigned to `req.user._id`)
- **Request Body:**
  ```json
  {
    "status": "In Progress",
    "staffNotes": "Arrived at site",
    "completionPhoto": "data:image/jpeg;base64,..."
  }
  ```
  - Allowed `status` transitions: `Assigned` → `In Progress` (also sets complaint and linked schedule to `In Progress` and sets `startedAt`), or `In Progress` → `Completed` (sets `completedAt` and updates linked schedule to `Completed`). Completed tasks cannot return to `In Progress`.
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Task progress updated successfully",
    "task": { "_id": "67...", "status": "In Progress", "startedAt": "2026-12-03T08:00:00.000Z" }
  }
  ```
- **Error Status Codes:** `400` (invalid task ID or status transition), `401`, `403`, `404` (task not found or not assigned to staff), `500`.

#### 3. Staff Profile, Schedule & Notification Notes
- **Staff Profile (`StaffProfilePage.jsx`):** Uses `AuthContext` (`GET /api/auth/me`), `PUT /api/auth/profile` (for `fullName`, `phone`, `gender`, `houseStreet`, `locality`, `city`, `state`, `pinCode`), and `PUT /api/auth/change-password`. Profile photo upload/removal is stored in `localStorage` (`ecoware_staff_profile_v1`) because backend photo upload is not implemented; unsupported fields (`dob`, `joiningDate`) display `Not provided`.
- **Staff Schedule (`StaffSchedulePage.jsx`):** Displays scheduled rounds derived from `useStaffTasks()` (`GET /api/tasks/my`).
- **Staff Notifications (`StaffNotificationContext.jsx`):** Uses local/mock notification state stored in `localStorage` (`ecoware_staff_notifications_v1`); no backend notification endpoint exists.

---

### D. Admin & Supervisor Operations (`/api/admin`, `/api/complaints`, `/api/tasks`, `/api/schedules`)

#### 1. Get Admin Overview Statistics
- **Method & Route:** `GET /api/admin/stats`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `ADMIN`, `SUPERVISOR`
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "stats": {
      "totalCitizens": 12,
      "totalStaff": 4,
      "activeStaff": 3,
      "totalComplaints": 18,
      "pendingComplaints": 7,
      "submittedComplaints": 3,
      "underReviewComplaints": 2,
      "inProgressComplaints": 2,
      "resolvedComplaints": 11,
      "totalTasks": 9,
      "assignedTasks": 2,
      "inProgressTasks": 1,
      "completedTasks": 6,
      "upcomingSchedules": 4,
      "totalSchedules": 10
    },
    "recentComplaints": [],
    "nextSchedules": []
  }
  ```
- **Error Status Codes:** `401`, `403`, `500`.

#### 2. Get All Staff Members
- **Method & Route:** `GET /api/admin/staff`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `ADMIN`, `SUPERVISOR`
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "count": 1,
    "staff": [
      {
        "_id": "67...",
        "fullName": "Rajesh Kumar",
        "email": "rajesh.kumar@ecoware.gov.in",
        "phone": "+91 98765 43210",
        "role": "STAFF",
        "staffId": "STF-001",
        "designation": "Waste Collection Staff",
        "department": "Sanitation & Solid Waste Management",
        "ward": "Ward 02",
        "isActive": true
      }
    ]
  }
  ```
- **Error Status Codes:** `401`, `403`, `500`.

#### 3. Activate or Deactivate Staff Account
- **Method & Route:** `PATCH /api/admin/staff/:id/status`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `ADMIN`
- **Request Body:** `{ "isActive": false }` (optional boolean; if omitted, toggles `!staff.isActive`)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Staff member deactivated successfully.",
    "staff": { "_id": "67...", "fullName": "Suresh Nair", "isActive": false }
  }
  ```
- **Error Status Codes:** `400` (invalid ObjectId or attempting to modify own status), `401`, `403`, `404` (staff not found), `500`.

#### 4. Get All Complaints (Admin)
- **Method & Route:** `GET /api/complaints`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `ADMIN`
- **Success Response (`200 OK`):** `{ "success": true, "count": 5, "complaints": [ ... ] }` (with `citizen` populated: `fullName`, `email`, `phone`).
- **Error Status Codes:** `401`, `403`, `500`.

#### 5. Review a Complaint
- **Method & Route:** `PATCH /api/complaints/:id/review`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `ADMIN`
- **Behavior:** Moves a complaint whose status is `Submitted` (or `Under Review`) to `Under Review`.
- **Success Response (`200 OK`):** `{ "success": true, "message": "Complaint moved to Under Review.", "complaint": { ... } }`
- **Error Status Codes:** `400` (not in `Submitted`/`Under Review`), `401`, `403`, `404`, `500`.

#### 6. Update Complaint Status & Priority
- **Method & Route:** `PATCH /api/complaints/:id/status`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `ADMIN`
- **Request Body:** `{ "status": "Resolved", "priority": "High" }` (at least one required)
  - Allowed `status`: `Submitted`, `Under Review`, `Assigned`, `In Progress`, `Resolved`, `Reopened`, `Escalated`
  - Allowed `priority`: `Low`, `Medium`, `High`
- **Success Response (`200 OK`):** `{ "success": true, "message": "Complaint updated successfully.", "complaint": { ... } }`
- **Error Status Codes:** `400`, `401`, `403`, `404`, `500`.

#### 7. Get All Assigned Tasks (Admin)
- **Method & Route:** `GET /api/tasks`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `ADMIN`
- **Success Response (`200 OK`):** `{ "success": true, "count": 3, "tasks": [ ... ] }` (populates `complaint` + nested `citizen`, `assignedTo`, `assignedBy`, `schedule`).
- **Error Status Codes:** `401`, `403`, `500`.

#### 8. Assign Complaint to Staff
- **Method & Route:** `POST /api/tasks/assign`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `ADMIN`
- **Request Body:** `{ "complaintId": "<id>", "staffId": "<id>", "scheduleId": "<optional-id>" }`
- **Validation Rules:** `staffId` must be an active `STAFF` user; each complaint can have at most one task (`409` if already assigned); if `scheduleId` is provided, schedule cannot be `Cancelled`, `schedule.assignedStaff` must match `staffId`, and `complaint.location.locality` must match `schedule.locality`. Updates `complaint.status` to `Assigned`.
- **Success Response (`201 Created`):** `{ "success": true, "message": "Task assigned successfully", "task": { ... } }`
- **Error Status Codes:** `400`, `401`, `403`, `404`, `409`, `500`.

#### 9. Link Existing Task to Collection Schedule
- **Method & Route:** `PATCH /api/tasks/:id/link-schedule`
- **Authentication:** Required (`Bearer <token>`)
- **Allowed Roles:** `ADMIN`
- **Request Body:** `{ "scheduleId": "<id>" }`
- **Validation Rules:** Task must not already have a schedule (`409`); schedule must not be `Cancelled`; `schedule.assignedStaff` must equal `task.assignedTo`; complaint locality must match schedule locality.
- **Success Response (`200 OK`):** `{ "success": true, "message": "Task successfully linked to schedule", "task": { ... } }`
- **Error Status Codes:** `400`, `401`, `403`, `404`, `409`, `500`.

#### 10. Collection Schedule Management (`/api/schedules`)
- **`POST /api/schedules`** (`ADMIN`): Requires `title`, `locality`, `ward`, `city`, `collectionDate`, `startTime`, `endTime`; optional `wasteType`, `assignedStaff` (active `STAFF` ID or `null`), `instructions`. Returns `201`.
- **`GET /api/schedules`** (`ADMIN`): Lists all schedules populating `assignedStaff` and `createdBy`. Returns `200`.
- **`PUT /api/schedules/:id`** (`ADMIN`): Updates schedule fields (`createdBy` stripped; validates active `STAFF` if `assignedStaff` provided). Returns `200`.
- **`PATCH /api/schedules/:id/cancel`** (`ADMIN`): Sets `status: 'Cancelled'`. Returns `200`.
- **Error Status Codes:** `400`, `401`, `403`, `404`, `500`.

---

### Unmounted Backend Route Files (Defined in `backend/routes/`, Not Mounted in `server.js`)

The repository also contains three route/controller pairs from earlier backend modules that are **not currently mounted** in `backend/server.js`:
- `backend/routes/householdRoutes.js` (`POST /`, `POST /add-member`, `PUT /:id` — `ADMIN`)
- `backend/routes/communityVerificationRoutes.js` (`POST /submit` — `CITIZEN`, `PUT /threshold` — `ADMIN`, `GET /result/:scheduleId` — `ADMIN`, `SUPERVISOR`)
- `backend/routes/verificationReviewRoutes.js` (`POST /submit`, `GET /:scheduleId` — `ADMIN`)

They cannot be reached over HTTP unless mounted in `backend/server.js`.

---

## 5. Frontend API Integration

All backend HTTP communication is centralized in `frontend/src/services/api.js`:

- **Base URL & Proxy:** `API_BASE_URL = '/api'`. In development, `frontend/vite.config.js` forwards `/api` requests to `http://localhost:5000` (`changeOrigin: true`).
- **Token Attachment:** `apiRequest()` reads `localStorage.getItem('ecoware_token')` via `getToken()` and sets `Authorization: Bearer ${token}` on every request when present.
- **401 Handling & Error Propagation:**
  - Non-OK HTTP responses parse JSON `{ message }` and throw an `Error` with `error.status` and `error.data`.
  - When `response.status === 401` (excluding `/auth/login`, `/auth/register`, and `/auth/change-password`), `apiRequest` dispatches `window.dispatchEvent(new CustomEvent('ecoware:unauthorized'))`. `AuthContext` listens for this event, clears `ecoware_token`, and sets `user` to `null`, causing `ProtectedRoute` to redirect to `/login`.
- **Portal API Usage:**
  - **Authentication:** `LoginPage.jsx`, `RegisterPage.jsx`, and `AuthContext.jsx` use `authAPI` (`login`, `register`, `getMe`).
  - **Citizen Portal:** `CitizenDashboard.jsx` & `MyComplaintsPage.jsx` (`complaintAPI.getMyComplaints`), `ReportGarbagePage.jsx` (`complaintAPI.createComplaint`), `CollectionSchedulePage.jsx` (`scheduleAPI.getMyLocalitySchedules`), `ProfilePage.jsx` (`authAPI.getMe`, `updateProfile`, `changePassword`).
  - **Staff Portal:** `StaffDashboard.jsx` (`useAuth()`, `useStaffTasks()`, `useStaffNotifications()`), `StaffTaskContext.jsx` (`taskAPI.getMyTasks`, `taskAPI.updateProgress`), `MyTasksPage.jsx` (`updateTaskStatus`), `TaskHistoryPage.jsx` & `StaffSchedulePage.jsx` (`useStaffTasks()`), `StaffProfilePage.jsx` (`useAuth()`, `authAPI.updateProfile`, `authAPI.changePassword`).
  - **Admin Portal:** `AdminLayout.jsx` & `AdminDashboard.jsx` (`adminAPI.getStats`), `StaffManagement.jsx` (`adminAPI.getAllStaff`, `authAPI.createStaff`, `adminAPI.toggleStaffStatus`), `ComplaintManagement.jsx` (`complaintAPI.getAllComplaints`, `reviewComplaint`, `updateComplaintStatus`), `TaskAssignment.jsx` (`complaintAPI.getAllComplaints`, `adminAPI.getAllStaff`, `taskAPI.getAllTasks`, `scheduleAPI.getAllSchedules`, `taskAPI.assignTask`, `taskAPI.linkSchedule`), `ScheduleManagement.jsx` (`scheduleAPI.getAllSchedules`, `createSchedule`, `updateSchedule`, `cancelSchedule`, `adminAPI.getAllStaff`), `AdminProfile.jsx` (`authAPI.getMe`, `updateProfile`, `changePassword`).

---

## 6. Database Integration

Express controllers interact with MongoDB through Mongoose models in `backend/models/`:

- **`User`**: Stores citizens, staff, supervisors, and admins (`role`, `isActive`, `citizenId`, `staffId`, `ward`, address fields, staff metadata, hashed `password`).
- **`Complaint`**: References `User` (`citizen`), auto-generates `complaintId` (`ECW-CMP-YYYYMMDD-XXXXXX`), and stores `category`, `description`, `photo`, `location`, `priority`, and `status`.
- **`Schedule`**: Stores collection schedule windows (`title`, `locality`, `ward`, `city`, `wasteType`, `collectionDate`, `startTime`, `endTime`, `instructions`, `status`) and references `User` via `assignedStaff` and `createdBy`.
- **`Task`**: Links one `Complaint` (`unique: true` on `complaint`) to an assigned `User` (`assignedTo`), assigning admin (`assignedBy`), and optional `Schedule` (`schedule`), tracking `status`, `staffNotes`, `completionPhoto`, `assignedAt`, `startedAt`, and `completedAt`.
- Additional schemas defined in `backend/models/` for the unmounted modules: `Household`, `HouseholdMember`, `CommunityVerification`, `VerificationReview`, and `VerificationSettings`.

---

## 7. Testing Documentation

### A. Automated Backend API & Auth Tests

1. **Auth RBAC Suite (`backend/tests/auth.test.js` via `npm run test:auth`)**:
   - Covers server health, citizen registration, citizen/staff login, `/api/auth/me`, missing token `401`, cross-role `403` rejections, and invalid password `401`.
2. **Backend API Integration & Security Checks (executed via Node `fetch` against `http://localhost:5000/api` with MongoDB)**:
   - **Admin Security (`401` / `403` / `200`)**: Verified `GET /api/admin/stats`, `GET /api/admin/staff`, `PATCH /api/admin/staff/:id/status`, `GET /api/complaints`, `GET /api/tasks`, and `GET /api/schedules` return `401` with no token or invalid token, `403` with `CITIZEN` and `STAFF` tokens, and `200` (for `GET` endpoints) with an `ADMIN` token.
   - **Admin Staff Management & Stats Persistence (14/14 checks passed)**: Verified `GET /api/admin/stats`, `GET /api/admin/staff` (no `password` field), `POST /api/auth/staff`, `PATCH /api/admin/staff/:id/status` deactivate (`isActive: false`, persisted in fresh `GET`, login blocked with `403`) and reactivate (`isActive: true`, persisted in fresh `GET`, login restored with `200`). Temporary test staff record was removed afterwards.
   - **Admin Full Flow (25/25 checks passed)**: Verified Citizen complaint creation & retrieval, Admin complaint review/status updates, schedule create/update/cancel, task assignment (`POST /api/tasks/assign`), task listing (`GET /api/tasks`), and task-schedule linking (`PATCH /api/tasks/:id/link-schedule`).
   - **Citizen Auth & Data Endpoints**: Verified `GET /api/complaints/my` and `GET /api/schedules/my-locality` return `401` without/with invalid token, `200` with `CITIZEN` token, and `403` on `/schedules/my-locality` with `STAFF`/`ADMIN` tokens.
   - **Staff Auth, Tasks & Profile Update**: Verified `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/tasks/my` (`200`, returned assigned tasks), and `PUT /api/auth/profile` round-trip (`200`, restored original fields afterwards).
   - **Password Change Endpoint (`PUT /api/auth/change-password`)**: Verified via backend/frontend code inspection (`authController.js`, `api.js`, `ProfilePage.jsx`, `StaffProfilePage.jsx`, `AdminProfile.jsx`); not executed live against seeded demo accounts to avoid mutating demo credentials.

### B. Frontend Lint and Production Build Checks

- **`npm run lint` (`oxlint` in `frontend/`)**: Passed with exit code `0` (`0` errors, `18` warnings across `71` files).
- **`npm run build` (`vite build` in `frontend/`)**: Passed with exit code `0` (`dist/` bundle generated; `2128` modules transformed).

### C. Browser Testing Status

- **Automated Chrome DevTools verification**: Could not be executed in this environment because Chrome remote debugging was not active (`DevToolsActivePort` missing).
- **Manual browser verification checklist** (recommended in Chrome at `http://localhost:5173`):
  1. Clear `ecoware_token` in DevTools and visit `/citizen`, `/staff`, and `/admin` → confirm redirect to `/login` with no unauthorized dashboard render.
  2. Log in as `CITIZEN`, `STAFF`, and `ADMIN` → confirm each role redirects to its portal and is redirected away when attempting to visit another role's portal.
  3. Refresh `/citizen`, `/staff`, and `/admin` while logged in → confirm session restoration keeps the user signed in and DevTools Network requests include `Authorization: Bearer <token>`.
  4. Test Citizen complaint submission, Staff task start/completion and profile save, and Admin staff creation/toggle, complaint updates, task assignment, and schedule management.

---

## 8. Common Error Handling

`backend/middleware/authMiddleware.js`, controllers, and `backend/server.js` return JSON error payloads in the standard shape:

```json
{
  "success": false,
  "message": "Descriptive error message"
}
```

| HTTP Status | Meaning | Example Backend Response |
|---|---|---|
| `200` | Successful request | `{ "success": true, ... }` |
| `201` | Resource created | `{ "success": true, "message": "Staff member created successfully.", "staff": { ... } }` |
| `400` | Bad request / validation failure | `{ "success": false, "message": "Category and description are required." }` |
| `401` | Missing, expired, or invalid JWT / bad credentials | `{ "success": false, "message": "Not authorized, no token provided in Authorization header." }` |
| `403` | Authenticated user lacks required role or account is inactive | `{ "success": false, "message": "Access denied. Role 'CITIZEN' is not authorized to access this resource..." }` |
| `404` | Resource or route not found | `{ "success": false, "message": "Complaint not found." }` |
| `409` | Duplicate or conflicting operation | `{ "success": false, "message": "A task is already assigned to this complaint" }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

## 9. Running the Project Locally

1. **Backend (`Ecoware/backend`):**
   ```powershell
   npm install
   npm run seed   # Optional: creates demo Citizen, Staff, and Admin accounts
   npm run dev    # Runs Express on http://localhost:5000
   ```
2. **Frontend (`Ecoware/frontend`):**
   ```powershell
   npm install
   npm run dev    # Runs Vite on http://localhost:5173 with /api proxy to :5000
   ```
