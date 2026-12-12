# SP Solar Solutions – Phase 5A: Backend Architecture Audit & Implementation Plan

> **Document Status**: Phase 5A Planning & Architecture Audit (No backend code implemented yet)  
> **Scope**: Unified 4-Role Mobile Application (`Customer`, `Admin`, `Technician`, `Salesperson`) built with React Native, Expo SDK 57, Expo Router, and TypeScript.  
> **Important Note**: This document strictly distinguishes **Currently Implemented (Mock/Frontend)** behavior observed in the codebase from **Proposed Phase 5 Production Architecture**.

---

## 1. Current Architecture Audit

### 1.1 Tech Stack & Entry Flow (Implemented)
- **Framework**: React Native `0.86.3`, React `19.2.3`, Expo `~57.0.31`, Expo Router `~57.0.29` (`typedRoutes: true` in `app.json`), TypeScript `~6.0.3`.
- **Root Navigation (`app/_layout.tsx`)**: Wraps the app in `SafeAreaProvider` and `AuthProvider` (`store/AuthContext.tsx`) with five Stack groups: `index` (splash), `(customer)`, `(admin)`, `(technician)`, `(salesperson)`, and `(auth)`.
- **Startup & Auth Entry (`app/index.tsx`, `app/(auth)/_layout.tsx`, `app/(auth)/select-role.tsx`, `app/(auth)/login.tsx`)**:
  - Unauthenticated users route from splash (`app/index.tsx`) to `app/(auth)/select-role.tsx`, choose one of four roles (`CUSTOMER`, `ADMIN`, `TECHNICIAN`, `SALESPERSON`), and sign in with username/password on `app/(auth)/login.tsx`.
  - Authenticated users restore their session from `secureStorage` via `AuthProvider` and route directly to `getDefaultRouteForRole(role)` (`components/common/RoleGuard.tsx`).
  - Expired (`sessionExpiresAt`) or mismatched cached sessions are cleared via `authService.clearLocalSession()`.
- **Route Protection (`components/common/RoleGuard.tsx`)**:
  - Client-side guard wraps `app/(customer)/_layout.tsx`, `app/(admin)/_layout.tsx`, `app/(technician)/_layout.tsx`, and `app/(salesperson)/_layout.tsx`.
- **Environment & HTTP Client Scaffolding (`config/env.ts`, `config/index.ts`, `services/api/client.ts`)**:
  - `config/env.ts` exposes `env.apiBaseUrl`, `env.apiTimeoutMs` (15,000 ms), `env.useMockApi` (defaults to `true` when `EXPO_PUBLIC_USE_MOCK` is `'true'`/`undefined`, URL is empty, or URL contains `'example.com'`).
  - `services/api/client.ts` (`ApiClient`) implements `fetch` with `AbortController` timeout, automatic `Authorization: Bearer <token>` header injection from `secureStorage`, `{ success, data }` envelope unwrapping, and `ApiError` categorization (`utils/errors.ts`).
  - **Gap observed in `ApiClient`**: It forces `'Content-Type': 'application/json'` and `JSON.stringify(body)` on every request (no `FormData` multipart upload branch yet) and does not automatically intercept HTTP `401` responses to invoke `authService.refreshSession()`.

### 1.2 Domain Models & Overlapping Types (`types/`)
| File | Implemented Interfaces / Types | Observations |
|---|---|---|
| `types/auth.ts` | `UserRole`, `AdminProfile`, `LoginCredentials` (with `expectedRole`), `AuthSession`, `AuthState` | Separate optional profile objects per role (`customer`, `adminUser`, `technicianUser`, `salespersonUser`) instead of a single normalized `User` + role profile link. |
| `types/customer.ts` | `Customer`, `CustomerAddress` | Embeds `address` and optional `installations?: SolarInstallation[]`. |
| `types/solar.ts` | `InstallationStatus`, `SolarPanelInfo`, `InverterInfo`, `SolarInstallation` | Normalized `customerId` FK already present, though `panels` and `inverter` are nested objects. |
| `types/ticket.ts` | `TicketStatus` (`RAISED`, `ASSIGNED`, `IN_PROGRESS`, `AWAITING_ADMIN_REVIEW`, `RESOLVED`, `CLOSED`), `TicketCategory`, `TicketImageStage`, `TicketImage`, `TicketResolution`, `TicketStatusUpdate`, `Ticket`, `CreateTicketPayload`, `TicketFilterOptions` | Embeds `technician`, `images[]`, `updates[]`, `resolution`, and `feedback` inside `Ticket`. |
| `types/technician.ts` | `Technician`, `TechnicianAvailabilityStatus`, `TechnicianProfile`, `TechnicianActivityItem`, `TechnicianDashboardSummary`, `TechnicianReportStatus`, `TechnicianDailyReport`, `SubmitTechnicianDailyReportPayload`, `StagedRepairPhoto`, `SubmitForAdminReviewPayload` | `TechnicianProfile` extends `Technician`; `TechnicianDailyReport` duplicates/diverges from `DailyWorkReport` in `types/admin.ts`. |
| `types/admin.ts` | `TicketPriority`, `AdminTicket` (extends `Ticket`), `TechnicianAvailability`, `DailyWorkReport`, `AdminTechnician` (extends `Technician`), `AdminCustomer` (extends `Customer`), `LeadStatus`, `LeadSource`, `PropertyType`, `LeadActivity`, `LeadAdminFeedback`, `CustomerLead`, `Salesperson`, `AdminDashboardSummary`, `AdminReportsData` | `AdminTicket` denormalizes `customerName`, `customerPhone`, `customerEmail`, `customerCity`, `installationName`, `installationCapacityKw`. `AdminTechnician` and `TechnicianProfile` share identical fields under two types. |
| `types/salesperson.ts` | `SalespersonAccountStatus`, `SalespersonProfile` (extends `Salesperson`), `SalespersonDashboardSummary`, `CreateLeadPayload`, `AddLeadFollowUpPayload`, `UpdateLeadDetailsPayload` | Reuses `CustomerLead` and `Salesperson` from `types/admin.ts`. |
| `types/feedback.ts` | `TicketFeedback`, `SubmitFeedbackPayload` | Linked by `ticketId` and `customerId`. |
| `types/notification.ts` | `NotificationType`, `Notification` | Scoped only to `customerId`; no `userId` or non-customer role notification support yet. |
| `types/api.ts` | `ApiResponse<T>`, `PaginatedResponse<T>`, `ApiErrorResponse`, `HttpMethod`, `RequestOptions` | Ready for REST integration. |

### 1.3 Critical Audit Finding: Disconnected Data Stores & Duplicate Logic
Inspecting `services/` and `app/` revealed **five separate in-memory stores** that are only partially connected:

1. **Customer Tickets Store (`services/tickets/ticketService.ts` -> `MOCK_TICKETS`)**:
   - Holds 5 tickets (`tkt_1`..`tkt_5`, `customerId: 'cus_1'`) used exclusively by `hooks/useTickets.ts`, `hooks/useTicketDetails.ts`, `app/(customer)/index.tsx`, `app/(customer)/tickets/*`, and `services/feedback/feedbackService.ts`.
   - **Disconnected from Admin & Technician**: Tickets created in Customer (`ticketService.createTicket`) or feedback submitted in Customer (`feedbackService.submitFeedback`) are **never visible** in `app/(admin)/` or `app/(technician)/`, and vice versa.
   - `ticketService.createTicket` sets `customerId: 'cus_current'`, `installationId: 'inst_current'`, and `ticketService.getTicketSummaryStats()` / `getCategories()` still call `apiClient.get(...)` directly (unused by screens).
2. **Customer Dashboard Store (`services/mockDashboardService.ts`)**:
   - Returns hardcoded `cus_mock_999`, `inst_123`, `activeTicket`, `recentTickets`, and `energyOverview` strings (`12.6 kWh`, `3.9 kWh`, `3.1 kWh`) independently of `MOCK_TICKETS` and `authService`.
3. **Customer Notifications Store (`services/notifications/notificationService.ts` -> `MOCK_NOTIFICATIONS`)**:
   - Isolated module-level array hardcoded to `customerId: 'cus_1'`. Only `ticketService.createTicket()` pushes a new notification via dynamic `require('../notifications/notificationService')`. Admin assignments, Technician start/review submissions, and Admin approvals in `operationsStore` do not generate notifications.
4. **Shared Operations Store (`services/shared/operationsStore.ts`)**:
   - Used by `adminService`, `technicianService`, and `salespersonService`. Holds `tickets` (`tkt_adm_1`..`tkt_adm_12`), `technicians` (`tech_1`..`tech_5`), `customers` (`cus_1`..`cus_6`), `workReports` (`dwr_1`..`dwr_5`), `leads` (`lead_1`..`lead_9`), and `salespersons` (`sp_1`..`sp_3`).
   - Admin ↔ Technician ticket workflows and Admin ↔ Salesperson lead workflows **are** already synchronized through `operationsStore`.
5. **Technician Daily Reports Store (`services/technician/technicianService.ts` -> `dailyReports`)**:
   - Initialized from `INITIAL_TECHNICIAN_DAILY_REPORTS`. On submission (`submitDailyReport`), `technicianService` appends to its private `dailyReports` array and mirrors a simplified `DailyWorkReport` into `operationsStore.workReports`. However, initial `INITIAL_DAILY_WORK_REPORTS` and `INITIAL_TECHNICIAN_DAILY_REPORTS` are separate fixtures, and `DailyWorkReport` vs `TechnicianDailyReport` have mismatched schemas.
6. **Customer Identity Mismatch**:
   - `mockCredentials.ts` assigns logged-in customers IDs `cus_demo_001` (`spsolar`) and `cus_demo_002` (`customer`), whereas `MOCK_TICKETS` and `MOCK_NOTIFICATIONS` use `cus_1`, `mockDashboardService` uses `cus_mock_999`, and `operationsStore.customers` uses `cus_1`..`cus_6`.
7. **Outdated Existing Documentation (`docs/backend-api-contract.md`, `docs/backend-integration-guide.md`)**:
   - Both documents describe the pre-Phase-1 **Customer-only OTP** contract (`/auth/otp/request`, `/auth/otp/verify`) and omit Admin, Technician, Salesperson, `AWAITING_ADMIN_REVIEW`, and username/password authentication. Phase 5 must supersede those contracts with the unified 4-role specification below.

---

## 2. Existing Mock Service Inventory

| Service / Hook | Data Source | Operations Supported (Implemented) | Consuming Screens |
|---|---|---|---|
| `authService` (`services/auth/authService.ts`) & `AuthContext` (`store/AuthContext.tsx`) | `DEMO_USER_ACCOUNTS` (`services/auth/mockCredentials.ts`) + `secureStorage` | `login` (username/password + `expectedRole` check), `logout`, `clearLocalSession`, `isSessionExpired`, `getCurrentCustomer`, `updateProfile`, `refreshSession` (calls `apiClient`), `getStoredToken`, `getStoredRole`, cached profile getters | `app/index.tsx`, `app/(auth)/*`, `RoleGuard`, all 4 profile/logout screens |
| `mockDashboardService` (`services/mockDashboardService.ts`) | Static fixture inside `getDashboardData()` | `getDashboardData()` | `app/(customer)/index.tsx` |
| `ticketService` (`services/tickets/ticketService.ts`) & `useTickets` / `useTicketDetails` | Module array `MOCK_TICKETS` | `getTickets(filters)`, `getTicketById(id)`, `createTicket(payload)` (triggers `notificationService`), `getTicketSummaryStats()` (live API stub), `getCategories()` (live API stub) | `app/(customer)/index.tsx`, `app/(customer)/tickets/index.tsx`, `app/(customer)/tickets/new.tsx`, `app/(customer)/raise-issue.tsx`, `app/(customer)/tickets/[id]/index.tsx` |
| `feedbackService` (`services/feedback/feedbackService.ts`) | Mutates `MOCK_TICKETS` via `ticketService` | `submitFeedback(payload)`, `getFeedbackByTicketId(ticketId)` | `app/(customer)/tickets/[id]/feedback.tsx` |
| `notificationService` (`services/notifications/notificationService.ts`) & `useNotifications` | Module array `MOCK_NOTIFICATIONS` | `subscribe`, `getNotifications`, `getUnreadCount`, `markAsRead`, `markAllAsRead`, `addNotification`, `registerPushToken` (console stub) | `app/(customer)/_layout.tsx`, `app/(customer)/notifications.tsx` |
| `imageService` (`services/media/imageService.ts`) & `useImagePicker` | `expo-image-picker` local URIs | `pickImagesFromGallery`, `takePhotoWithCamera`, `validateImage` (10 MB check), `uploadTicketImage` (returns local URI placeholder) | `app/(customer)/tickets/new.tsx`, `components/technician/RepairPhotoStageSection.tsx` |
| `adminService` (`services/admin/adminService.ts`) | `operationsStore` | `getDashboardSummary`, `getTickets`, `getTicketById`, `assignTicket`, `updateTicketStatus`, `getTechnicians`, `getTechnicianById`, `getCustomers`, `getCustomerById`, `getLeads`, `getLeadById`, `updateLeadStatus` (creates unread `LeadAdminFeedback`), `getSalespersons`, `getSalespersonById`, `getReports(period)` | All screens under `app/(admin)/` |
| `technicianService` (`services/technician/technicianService.ts`) & `useTechnician` | `operationsStore` + private `dailyReports` | `getDashboardSummary`, `getAssignedTickets`, `getAssignedTicketById`, `acknowledgeAssignment`, `startRepair`, `addRepairNote`, `submitForAdminReview`, `getDailyReports`, `getDailyReportById`, `submitDailyReport`, `updateAvailability` | All screens under `app/(technician)/` |
| `salespersonService` (`services/salesperson/salespersonService.ts`) & `useSalesperson` | `operationsStore` + `mockSalespersonData.ts` | `getDashboardSummary`, `getMyLeads`, `getLeadById`, `createLead` (duplicate phone check), `transitionLeadStatus`, `addFollowUp`, `updateLeadDetails`, `markAdminFeedbackRead`, `replyToAdminFeedback` | All screens under `app/(salesperson)/` |

---

## 3. Proposed Backend Architecture

```
+-------------------------------------------------------------------+
|        SP Solar Solutions Unified Expo Mobile App (4 Roles)       |
|   (Customer | Admin | Technician | Salesperson + Select Role)     |
|   - Services layer preserves existing TypeScript interfaces       |
|   - ApiClient injects Bearer JWT + handles 401 refresh rotation   |
+---------------------------------+---------------------------------+
                                  | HTTPS (REST JSON + Multipart / Presigned URLs)
                                  v
+-------------------------------------------------------------------+
|             Node.js + Express.js API Server (TypeScript)          |
|  - Auth & Session Middleware (JWT Access + Refresh Token Hash)    |
|  - RBAC Middleware (requireRole) + Ownership Policy Guards        |
|  - Zod / Request Schema Validation & State Machine Guards         |
|  - Domain Services: Auth, Tickets, Dispatch, Technicians,         |
|    Customers, Installations, Leads, Reports, Notifications, Media |
+----------------+----------------------------------+---------------+
                 |                                  |
                 v                                  v
+---------------------------------+  +------------------------------+
|     PostgreSQL Database         |  | Object Storage (S3 / R2 /    |
|  - Single normalized relational |  | GCS) for Issue & Repair      |
|    source of truth across all   |  | Photos (Before / After)      |
|    four roles                   |  +------------------------------+
|  - ACID transactions for ticket |
|    transitions, assignments,    |  +------------------------------+
|    and notification outbox      |  | Optional Expo Push Service   |
+---------------------------------+  | (FCM / APNs via expo-push)   |
                                     +------------------------------+
```

### Key Architectural Principles
1. **Single Source of Truth**: Customer, Admin, and Technician all query and mutate the same `tickets` and `customers` tables. Admin and Salesperson query and mutate the same `sales_leads` and `lead_admin_feedback` tables.
2. **Server-Side Authority**: All state transitions, role permissions, ownership checks, ticket/lead number generation (`SP-XXXX`, `LD-XXXX`), and duplicate checks execute on the backend inside database transactions.
3. **Zero UI Redesign Required**: Existing `services/*` classes retain their method signatures and TypeScript return types, switching from mock fixtures to `apiClient` calls based on `env.useMockApi`.

---

## 4. Backend Technology Comparison & Recommendation

### 4.1 Comparison Matrix

| Dimension | 1. Supabase (BaaS + Postgres + RLS) | 2. Firebase (Auth + Firestore + Cloud Functions) | 3. Custom Node.js + Express.js + PostgreSQL (Recommended) |
|---|---|---|---|
| **Authentication** | Email/phone auth built in; **username** login requires custom email-alias mapping or Edge Functions. | Email/phone auth; username login requires custom token endpoint via Cloud Functions. | Full native support for **username + password** (Argon2/bcrypt), custom JWT claims, refresh token rotation, and account status checks. |
| **Role-Based Access Control** | Postgres RLS policies + JWT custom claims; complex multi-table state-machine transitions often still require RPC/Edge Functions. | Firestore Security Rules + custom claims; deep cross-collection rules (`lead` + `feedback` + `status` transitions) get brittle fast. | Express middleware (`requireRole`) + centralized domain services enforce role, ownership, and exact state-machine transitions cleanly in TypeScript. |
| **Relational Data Management** | Native PostgreSQL (excellent). | NoSQL document store (poor fit for relational joins: Customer → Installation → Ticket → Assignment → Photos → Feedback, plus Reports). | Native PostgreSQL via Prisma or Drizzle ORM; clean foreign keys, joins, and aggregations. |
| **Database Transactions** | Supported in Postgres functions (`rpc`), awkward across client SDK calls. | Limited Firestore transactions; no multi-table relational integrity or foreign keys. | First-class ACID transactions (`BEGIN...COMMIT`) for atomic ticket status change + timeline log + technician load + notification creation. |
| **File / Photo Storage** | Supabase Storage buckets with signed URLs and RLS. | Firebase Storage with security rules. | S3-compatible object storage (AWS S3 / Cloudflare R2 / GCS) with backend-issued pre-signed URLs and strict MIME/size/ownership validation. |
| **Realtime Updates** | Built-in Postgres CDC (`Realtime`). | Built-in Firestore listeners. | Polling on screen focus (`useFocusEffect` already implemented in all 4 panels!) + optional WebSocket/SSE or Expo Push Notifications. |
| **Security** | High if RLS is flawless; misconfigured RLS policies expose table rows directly to clients. | High if rules are flawless; complex rules are hard to unit-test. | Zero direct DB exposure to client; strict server API boundary, easy automated integration tests for every permission rule. |
| **Scalability** | Scales well with Postgres; Edge Function cold starts / connection pooling needed at scale. | High read scale, costly/complex for analytical aggregations and reporting queries. | Horizontal stateless Express API instances behind load balancer + indexed Postgres read queries. |
| **Dev Complexity** | Low setup initially; higher complexity when mixing client SDK + Edge Functions for custom workflows. | Medium-high for relational reporting & state machines in NoSQL. | Moderate initial setup, **lowest long-term complexity** because 100% of business rules live in one TypeScript codebase matching the app's types. |
| **Maintenance** | Managed Postgres + Auth; tied to Supabase conventions. | Managed NoSQL; vendor lock-in. | Full ownership of schema, migrations, tests, and hosting; portable across any cloud/VPS. |
| **Cost Considerations** | Free/Pro tier predictable; per-MAU & egress costs grow with users. | Unpredictable read/write billing on list/report queries. | Predictable infrastructure cost (managed Postgres + lightweight Node container + low-cost object storage). |

### 4.2 Recommendation: **Custom Node.js + Express.js + PostgreSQL (with TypeScript + Prisma/Drizzle + S3-compatible Storage)**
- **Why this fits SP Solar Solutions best**:
  1. **Username/Password without OTP**: The client explicitly chose username/password login across 4 roles (no OTP). Supabase and Firebase Auth are email/OAuth/phone-first and require awkward workarounds for pure username login.
  2. **Strict Relational Integrity & State Machines**: Tickets (`RAISED → ASSIGNED → IN_PROGRESS → AWAITING_ADMIN_REVIEW → RESOLVED → CLOSED`), assignments, before/after photos, customer feedback (1 per resolved ticket), daily reports, and sales leads (`NEW → CONTACTED → FOLLOW_UP → QUALIFIED → CONVERTED | LOST | REJECTED`) require atomic multi-table transactions and strict server-side state guards.
  3. **Analytics & Reporting**: Admin reports (`getReports(period)`, SLA compliance, technician performance, sales pipeline value) are natural SQL aggregations in PostgreSQL, whereas Firestore requires costly denormalization or Cloud Function aggregation pipelines.
  4. **Existing Frontend Scaffolding**: `services/api/client.ts` and `docs/` are already designed around a REST Bearer-token API (`EXPO_PUBLIC_API_BASE_URL`, `{ success, data }` envelopes).
- **Trade-offs**:
  - Requires setting up and maintaining the Express API server, database migrations, and object storage configuration (unlike a BaaS).
  - Does not include out-of-the-box WebSocket database subscriptions; however, all four frontend panels already refresh on focus (`useFocusEffect`) and pull-to-refresh, and push notifications + optional SSE/WebSocket can be added cleanly if live streaming is needed later.

---

## 5. Unified Relational Database Schema & Relationships

To eliminate the current mock duplication (`Customer` vs `AdminCustomer`, `Technician` vs `AdminTechnician` vs `TechnicianProfile`, `DailyWorkReport` vs `TechnicianDailyReport`), all four roles share a single normalized PostgreSQL schema:

### 5.1 Core Tables & Foreign Keys
1. **`users`** (Single identity & auth table for all 4 roles)
   - `id` (UUID PK), `username` (UNIQUE), `password_hash`, `role` (`CUSTOMER | ADMIN | TECHNICIAN | SALESPERSON`), `name`, `email` (UNIQUE nullable), `phone_number`, `avatar_url`, `account_status` (`ACTIVE | ON_LEAVE | INACTIVE`), `created_at`, `updated_at`.
2. **`refresh_tokens`** (Session management & revocation)
   - `id` (UUID PK), `user_id` (FK → `users.id`), `token_hash`, `device_info`, `expires_at`, `revoked_at` (nullable), `created_at`.
3. **`customer_profiles`** (1:1 extension for `role = CUSTOMER`)
   - `user_id` (UUID PK, FK → `users.id`), `street`, `city`, `state`, `postal_code`, `country`, `created_at`.
4. **`technician_profiles`** (1:1 extension for `role = TECHNICIAN`)
   - `user_id` (UUID PK, FK → `users.id`), `specialization`, `service_zone`, `availability` (`AVAILABLE | ON_SITE | BUSY | OFF_DUTY`), `max_capacity`, `avg_resolution_hours`, `joined_at`.
5. **`salesperson_profiles`** (1:1 extension for `role = SALESPERSON`)
   - `user_id` (UUID PK, FK → `users.id`), `territory`, `monthly_target_inr`, `joined_at`.
6. **`solar_installations`**
   - `id` (UUID PK), `customer_id` (FK → `users.id`), `system_name`, `capacity_kw`, `installation_date`, `status`, `street`, `city`, `state`, `postal_code`, `country`, `panel_model`, `panel_count`, `inverter_model`, `inverter_serial`, `inverter_capacity_kw`, `inverter_status`, `warranty_expiry_date`.
7. **`tickets`** (Single source of truth for Customer, Admin, Technician)
   - `id` (UUID PK), `ticket_number` (UNIQUE, e.g., `SP-1028`), `customer_id` (FK → `users.id`), `installation_id` (FK → `solar_installations.id` nullable), `assigned_technician_id` (FK → `users.id` nullable), `category`, `category_label`, `description`, `status` (`RAISED | ASSIGNED | IN_PROGRESS | AWAITING_ADMIN_REVIEW | RESOLVED | CLOSED`), `priority` (`LOW | MEDIUM | HIGH | URGENT`), `assigned_at`, `acknowledged_at`, `in_progress_at`, `submitted_for_review_at`, `resolved_at`, `closed_at`, `created_at`, `updated_at`.
8. **`ticket_assignments`** (Full audit history of assign/reassign events)
   - `id` (UUID PK), `ticket_id` (FK → `tickets.id`), `technician_id` (FK → `users.id`), `assigned_by_admin_id` (FK → `users.id`), `note`, `is_active` (boolean), `assigned_at`, `unassigned_at`.
9. **`ticket_status_history`** (Replaces embedded `Ticket.updates[]` + timeline)
   - `id` (UUID PK), `ticket_id` (FK → `tickets.id`), `actor_user_id` (FK → `users.id`), `from_status` (nullable), `to_status`, `title`, `message`, `created_at`.
10. **`ticket_repair_notes`** (Field notes + completion resolution details)
    - `id` (UUID PK), `ticket_id` (FK → `tickets.id`), `technician_id` (FK → `users.id`), `note_type` (`PROGRESS | RESOLUTION`), `content`, `root_cause` (nullable), `parts_replaced` (TEXT[] / JSONB nullable), `created_at`.
11. **`ticket_photos`** (Covers `CUSTOMER_ISSUE`, `BEFORE_REPAIR`, `AFTER_REPAIR`)
    - `id` (UUID PK), `ticket_id` (FK → `tickets.id`), `uploaded_by_user_id` (FK → `users.id`), `stage` (`CUSTOMER_ISSUE | BEFORE_REPAIR | AFTER_REPAIR`), `storage_key`, `url`, `thumbnail_url`, `caption`, `mime_type`, `size_bytes`, `created_at`.
12. **`ticket_feedback`** (1:1 with `tickets` once `RESOLVED` or `CLOSED`)
    - `id` (UUID PK), `ticket_id` (UNIQUE FK → `tickets.id`), `customer_id` (FK → `users.id`), `rating` (1–5), `categories` (TEXT[] / JSONB), `comment`, `created_at`.
13. **`technician_daily_reports`** & **`technician_daily_report_tickets`** (Unifies `DailyWorkReport` and `TechnicianDailyReport`)
    - `technician_daily_reports`: `id` (UUID PK), `technician_id` (FK → `users.id`), `report_date`, `work_completed`, `pending_work`, `problems_encountered`, `additional_notes`, `total_jobs_completed`, `hours_spent`, `status` (`COMPLETED | IN_PROGRESS | FOLLOW_UP_REQUIRED`), `submitted_at`.
    - `technician_daily_report_tickets`: `report_id` (FK → `technician_daily_reports.id`), `ticket_id` (FK → `tickets.id`), composite PK `(report_id, ticket_id)`.
14. **`sales_leads`** (Single source of truth for Salesperson & Admin)
    - `id` (UUID PK), `lead_number` (UNIQUE, e.g., `LD-409`), `salesperson_id` (FK → `users.id`), `customer_name`, `phone_number`, `normalized_phone` (indexed for duplicate prevention), `email`, `city`, `address`, `property_type`, `inquiry_type`, `estimated_capacity_kw`, `estimated_value_inr`, `status` (`NEW | CONTACTED | FOLLOW_UP | QUALIFIED | SITE_SURVEY | QUOTED | CONVERTED | LOST | REJECTED`), `source`, `notes`, `additional_remarks`, `next_follow_up_date`, `last_follow_up_at`, `created_at`, `updated_at`.
15. **`lead_activities`** (Follow-ups & status transition history)
    - `id` (UUID PK), `lead_id` (FK → `sales_leads.id`), `actor_user_id` (FK → `users.id`), `activity_type` (`CALL | VISIT | EMAIL | MEETING | STATUS_CHANGE | SYSTEM`), `title`, `note`, `next_follow_up_date` (nullable), `created_at`.
16. **`lead_admin_feedback`** (Contextual Admin feedback & Salesperson reply)
    - `id` (UUID PK), `lead_id` (FK → `sales_leads.id`), `admin_user_id` (FK → `users.id`), `message`, `is_read`, `salesperson_reply` (nullable), `replied_at` (nullable), `created_at`.
17. **`notifications`** (Unified role-aware notifications)
    - `id` (UUID PK), `recipient_user_id` (FK → `users.id`), `type`, `title`, `body`, `category`, `ticket_id` (FK nullable), `lead_id` (FK nullable), `is_read`, `created_at`.

---

## 6. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| CUSTOMER_PROFILES : "has customer profile"
    USERS ||--o| TECHNICIAN_PROFILES : "has technician profile"
    USERS ||--o| SALESPERSON_PROFILES : "has salesperson profile"
    USERS ||--o{ REFRESH_TOKENS : "owns sessions"
    USERS ||--o{ SOLAR_INSTALLATIONS : "owns installations"
    USERS ||--o{ NOTIFICATIONS : "receives"

    SOLAR_INSTALLATIONS ||--o{ TICKETS : "serviced by"
    USERS ||--o{ TICKETS : "raises (customer)"
    USERS ||--o{ TICKETS : "assigned to (technician)"

    TICKETS ||--o{ TICKET_ASSIGNMENTS : "has assignment history"
    TICKETS ||--o{ TICKET_STATUS_HISTORY : "logs transitions"
    TICKETS ||--o{ TICKET_REPAIR_NOTES : "has repair notes"
    TICKETS ||--o{ TICKET_PHOTOS : "has issue/before/after photos"
    TICKETS ||--o| TICKET_FEEDBACK : "receives rating"

    USERS ||--o{ TECHNICIAN_DAILY_REPORTS : "submits"
    TECHNICIAN_DAILY_REPORTS ||--o{ TECHNICIAN_DAILY_REPORT_TICKETS : "references"
    TICKETS ||--o{ TECHNICIAN_DAILY_REPORT_TICKETS : "included in"

    USERS ||--o{ SALES_LEADS : "owns (salesperson)"
    SALES_LEADS ||--o{ LEAD_ACTIVITIES : "logs follow-ups"
    SALES_LEADS ||--o{ LEAD_ADMIN_FEEDBACK : "receives admin feedback"
```

---

## 7. Four Role-Based Workflows (Shared Data Propagation)

All four panels read from the same PostgreSQL tables, so changes propagate immediately without record copying:

### A. Customer Ticket Workflow
1. Customer submits issue (`POST /tickets`) with optional `CUSTOMER_ISSUE` photos → creates row in `tickets` (`status = RAISED`), `ticket_status_history`, `ticket_photos`, and Admin notification.
2. Admin sees the new ticket in `GET /admin/tickets` and assigns a technician (`POST /admin/tickets/:id/assign`) → updates `tickets.assigned_technician_id`, sets `status = ASSIGNED`, inserts `ticket_assignments`, logs `ticket_status_history`, notifies Technician & Customer.
3. Technician sees the ticket in `GET /technician/jobs` (`WHERE assigned_technician_id = currentUserId`) → acknowledges (`POST /technician/jobs/:id/acknowledge`) → starts repair (`POST /technician/jobs/:id/start`, `status = IN_PROGRESS`) → uploads `BEFORE_REPAIR` / `AFTER_REPAIR` photos + completion notes → submits for Admin review (`POST /technician/jobs/:id/submit-review`, `status = AWAITING_ADMIN_REVIEW`).
4. Admin reviews photos & `ticket_repair_notes` → approves (`POST /admin/tickets/:id/review` with `APPROVED` → `status = RESOLVED`) or returns work (`RETURNED` → `status = IN_PROGRESS` with return reason).
5. Customer sees `RESOLVED` in `GET /tickets/:id`, inspects `BEFORE_REPAIR` / `AFTER_REPAIR` images, and submits rating (`POST /tickets/:id/feedback`) → optionally transitions ticket to `CLOSED` or stores `ticket_feedback` (one per ticket).

### B. Technician Workflow
- Logs in as `TECHNICIAN` → views strictly their own assigned jobs → acknowledges assignment → starts repair (`ASSIGNED → IN_PROGRESS`) → adds field progress notes → captures/selects `BEFORE_REPAIR` and `AFTER_REPAIR` photos → submits for Admin review (`IN_PROGRESS → AWAITING_ADMIN_REVIEW`) → submits daily work reports (`POST /technician/reports`) linking worked tickets.
- **Server-enforced restrictions**: Technicians receive `403 Forbidden` if requesting another technician's ticket, calling `/admin/*` assignment endpoints, or attempting to set `status = RESOLVED` or `CLOSED`.

### C. Admin Workflow
- Logs in as `ADMIN` → views dashboard KPIs (`GET /admin/dashboard` aggregated via SQL) → filters/searches all tickets → assigns/reassigns technicians → monitors progress & reviews `AWAITING_ADMIN_REVIEW` submissions (approve to `RESOLVED` or return to `IN_PROGRESS`) → views technicians, daily work reports, customers + installation history, salespersons + leads, and posts `lead_admin_feedback` → views period analytics (`GET /admin/reports`).

### D. Salesperson Workflow
- Logs in as `SALESPERSON` → views own dashboard & leads (`WHERE salesperson_id = currentUserId`) → creates lead (`POST /salesperson/leads`, duplicate phone checked per active pipeline) → new lead appears immediately in Admin's `GET /admin/leads`.
- Admin updates lead status or posts feedback (`PATCH /admin/leads/:id/status` / `POST /admin/leads/:id/feedback`) → inserts `lead_admin_feedback` (`is_read = false`) and notifies Salesperson.
- Salesperson sees unread feedback badge on `GET /salesperson/leads/:id`, marks read (`PATCH .../read`), replies contextually (`POST .../reply`), logs follow-ups (`POST /salesperson/leads/:id/follow-ups`), and progresses lead strictly along `NEW → CONTACTED → FOLLOW_UP → QUALIFIED → CONVERTED` (or `LOST` / `REJECTED`).

---

## 8. Authentication & Authorization Design

- **Username & Password Only (No OTP)**:
  - Passwords stored using **Argon2id** (or bcrypt cost >= 12); never stored or logged in plaintext.
  - Password reset handled via Admin-initiated temporary password reset or verified email reset link (Phase 5B/5C operational decision; no OTP SMS flow).
- **Server-Side Role Verification**:
  - Client sends `{ username, password, expectedRole }` to `POST /auth/login`.
  - Backend verifies password hash against `users.password_hash`, checks `users.account_status === 'ACTIVE'`, and verifies `user.role === expectedRole` (when `expectedRole` is provided). Mismatches return `403 ROLE_MISMATCH` without issuing tokens.
  - Backend signs short-lived **JWT Access Token** (e.g., 15 minutes) containing `{ sub: user.id, role: user.role }` and issues an opaque **Refresh Token** (e.g., 14–30 days), storing only its SHA-256 hash in `refresh_tokens`.
- **Refresh Rotation & Logout Invalidation**:
  - `POST /auth/refresh` validates the refresh token hash, checks `revoked_at IS NULL` and `expires_at > NOW()`, revokes the old token, and issues a rotated pair (reuse of a revoked refresh token revokes the user's token family).
  - `POST /auth/logout` revokes the refresh token in DB and clears client `secureStorage` keys.
- **Independent Backend Guards**:
  - Frontend `RoleGuard` is strictly UX routing. Every protected API route requires `authenticateJWT` + `requireRole(...)` + resource ownership checks (`customer_id = req.user.id`, `assigned_technician_id = req.user.id`, `salesperson_id = req.user.id`).

---

## 9. Role-Permission Matrix

| Capability / Resource | Customer | Admin | Technician | Salesperson |
|---|---|---|---|---|
| Select role & sign in with matching credentials | Own role | Own role | Own role | Own role |
| View/edit own profile & availability | Own profile (no phone edit) | Own profile | Own profile + availability | Own profile |
| Create service ticket | Own installation only | Optional/No | No | No |
| View tickets | Own tickets only | All tickets | Assigned to self only | No (`403`) |
| Assign / reassign technician to ticket | No (`403`) | Yes | No (`403`) | No (`403`) |
| Acknowledge & start repair (`ASSIGNED → IN_PROGRESS`) | No (`403`) | Status override | Own assigned tickets only | No (`403`) |
| Upload `CUSTOMER_ISSUE` photos | Own `RAISED` tickets | Optional | No (`403`) | No (`403`) |
| Upload `BEFORE_REPAIR` / `AFTER_REPAIR` photos & submit for review | No (`403`) | View all | Own `IN_PROGRESS` tickets only | No (`403`) |
| Approve review / mark `RESOLVED` or `CLOSED` | No (`403`) | Yes | No (`403` enforced) | No (`403`) |
| Submit ticket rating & feedback | Own `RESOLVED`/`CLOSED` ticket (1x) | View all | View on own jobs | No (`403`) |
| Submit & view technician daily work reports | No (`403`) | View all | Own reports only | No (`403`) |
| View customer directory & installations | Own only | All customers | Assigned ticket customer info only | No (`403`) |
| Create & follow up on sales leads | No (`403`) | View/manage all | No (`403`) | Own leads only |
| Progress lead status | No (`403`) | Yes | No (`403`) | Own leads (workflow-guarded) |
| Post Admin lead feedback / reply to feedback | No (`403`) | Post feedback | No (`403`) | Mark read & reply on own leads |
| View Admin dashboard & analytics reports | No (`403`) | Yes | No (`403`) | No (`403`) |
| View/mark notifications read | Own notifications | Own notifications | Own notifications | Own notifications |

---

## 10. Proposed API Endpoint Specification (v1: `/api/v1`)

### 10.1 Authentication & Profile
- `POST /auth/login` | Public | Verify username/password & `expectedRole` | Req: `{ username, password, expectedRole? }` | Res `200`: `{ accessToken, refreshToken, expiresIn, role, user, profile }`. Errors: `401`, `403 ROLE_MISMATCH`.
- `POST /auth/refresh` | Public (refresh token) | Rotate refresh & access tokens | Req: `{ refreshToken }` | Res `200`: `{ accessToken, refreshToken, expiresIn }`.
- `POST /auth/logout` | Any authenticated | Revoke refresh token | Req: `{ refreshToken? }` | Res `200`: `{ loggedOut: true }`.
- `GET /me` | Any authenticated | Get current user & role profile | Res `200`: `{ role, profile }`.
- `PATCH /me` | `CUSTOMER` (name, email, address — reject phone edit), `TECHNICIAN` (availability) | Update allowed profile fields | Res `200`: updated profile.

### 10.2 Customer Tickets, Feedback & Dashboard
- `GET /customer/dashboard` | `CUSTOMER` | Return customer's active installation, active ticket, recent tickets, and telemetry summary (or `null` if unavailable) | Res `200`: `DashboardData`.
- `GET /tickets` | `CUSTOMER` | List customer's own tickets (`status`, `search`, `page`, `pageSize`) | Res `200`: `PaginatedResponse<Ticket>`.
- `POST /tickets` | `CUSTOMER` | Raise new ticket (`category`, `description`, `installationId?`, `imageIds?`) | Forces `customer_id = req.user.id`, `status = RAISED`; Res `201`: `Ticket`.
- `GET /tickets/:id` | `CUSTOMER` | Ticket details with timeline, photos, technician info, resolution, feedback | Ownership enforced (`403` if not owner); Res `200`: `Ticket`.
- `POST /tickets/:id/feedback` | `CUSTOMER` | Submit rating (1–5), categories, comment | Requires `status IN (RESOLVED, CLOSED)` (`422`) and no duplicate (`409`); Res `201`: `TicketFeedback`.
- `GET /tickets/:id/feedback` | `CUSTOMER`, `ADMIN` | Retrieve ticket feedback | Ownership enforced for customer; Res `200`: `TicketFeedback | null`.

### 10.3 Admin Operations
- `GET /admin/dashboard` | `ADMIN` | Aggregated ticket counts, technician availability counts, new leads count, daily summary, recent activity | Res `200`: `AdminDashboardSummary`.
- `GET /admin/tickets` | `ADMIN` | List all tickets (`status`, `priority`, `technicianId`, `customerId`, `search`, `page`, `pageSize`) | Res `200`: `PaginatedResponse<AdminTicket>`.
- `GET /admin/tickets/:id` | `ADMIN` | Full ticket detail across all customers | Res `200`: `AdminTicket`.
- `POST /admin/tickets/:id/assign` | `ADMIN` | Assign or reassign technician (`technicianId`, `note?`) | Validates technician exists & ticket not `CLOSED`; Res `200`: `AdminTicket`.
- `PATCH /admin/tickets/:id/status` | `ADMIN` | Approve `AWAITING_ADMIN_REVIEW` → `RESOLVED`, return to `IN_PROGRESS`, or close (`status`, `note?`) | Enforces valid state transitions; Res `200`: `AdminTicket`.
- `GET /admin/technicians` & `GET /admin/technicians/:id` | `ADMIN` | List technicians (`availability`, `search`) & view profile + assigned tickets + daily reports | Res `200`.
- `GET /admin/customers` & `GET /admin/customers/:id` | `ADMIN` | List customers (`search`) & view details + installations + ticket history | Res `200`.
- `GET /admin/salespersons` & `GET /admin/salespersons/:id` | `ADMIN` | List salespersons & view quota/leads | Res `200`.
- `GET /admin/leads` & `GET /admin/leads/:id` | `ADMIN` | List all leads (`status`, `salespersonId`, `search`) & view lead detail | Res `200`.
- `PATCH /admin/leads/:id/status` | `ADMIN` | Update lead status & optionally create unread `LeadAdminFeedback` (`status`, `note?`) | Res `200`: `CustomerLead`.
- `GET /admin/reports` | `ADMIN` | Operational, daily service, ticket breakdown, technician performance, and sales lead analytics (`period=TODAY|7D|30D`) | Res `200`: `AdminReportsData`.

### 10.4 Technician Jobs, Photos & Daily Reports
- `GET /technician/dashboard` | `TECHNICIAN` | Scoped counts (`totalAssigned`, `newAssignments`, `inProgressCount`, `awaitingReviewCount`, `completedCount`) & recent activity | Res `200`: `TechnicianDashboardSummary`.
- `GET /technician/jobs` | `TECHNICIAN` | List tickets where `assigned_technician_id = req.user.id` (`status`, `priority`, `search`) | Res `200`: `AdminTicket[]`.
- `GET /technician/jobs/:id` | `TECHNICIAN` | Job detail + customer address/contact + installation specs | `403` if not assigned to `req.user.id`; Res `200`: `{ ticket, customer }`.
- `POST /technician/jobs/:id/acknowledge` | `TECHNICIAN` | Acknowledge assignment | Requires `status === 'ASSIGNED'` and ownership; Res `200`: `AdminTicket`.
- `POST /technician/jobs/:id/start` | `TECHNICIAN` | Start repair (`ASSIGNED → IN_PROGRESS`) | Requires ownership; sets `inProgressAt`; Res `200`: `AdminTicket`.
- `POST /technician/jobs/:id/notes` | `TECHNICIAN` | Add field progress note (`note`) | Requires `status IN (ASSIGNED, IN_PROGRESS)` and ownership; Res `200`: `AdminTicket`.
- `POST /technician/jobs/:id/submit-review` | `TECHNICIAN` | Submit repair completion (`IN_PROGRESS → AWAITING_ADMIN_REVIEW`) with `repairNotes`, `rootCause?`, `partsReplaced?`, `beforePhotoIds[]`, `afterPhotoIds[]` | **Never allows setting `RESOLVED`/`CLOSED`**; requires `repairNotes`; Res `200`: `AdminTicket`.
- `GET /technician/reports`, `GET /technician/reports/:id`, `POST /technician/reports` | `TECHNICIAN` | List, view, and submit technician daily work reports (`date`, `ticketIds[]`, `workCompleted`, `pendingWork?`, `problemsEncountered?`, `additionalNotes?`, `totalJobsCompleted`, `hoursSpent?`, `status?`) | Ownership enforced (`technician_id = req.user.id`); verifies linked `ticketIds` belong to technician.

### 10.5 Media Uploads
- `POST /media/presign` (or `POST /media/upload` multipart) | `CUSTOMER`, `TECHNICIAN`, `ADMIN` | Upload `CUSTOMER_ISSUE`, `BEFORE_REPAIR`, or `AFTER_REPAIR` photo | Validates role vs stage (`CUSTOMER` only `CUSTOMER_ISSUE`; `TECHNICIAN` only `BEFORE_REPAIR`/`AFTER_REPAIR`), MIME (`image/jpeg`, `image/png`, `image/webp`), and size <= 10 MB; Res `201`: `{ mediaId, url, thumbnailUrl }`.

### 10.6 Salesperson Leads & Follow-Ups
- `GET /salesperson/dashboard` | `SALESPERSON` | Scoped lead funnel counts, unread feedback count, and recent activity | Res `200`: `SalespersonDashboardSummary`.
- `GET /salesperson/leads` | `SALESPERSON` | List leads where `salesperson_id = req.user.id` (`status`, `search`) | Res `200`: `CustomerLead[]`.
- `POST /salesperson/leads` | `SALESPERSON` | Create new lead (`customerName`, `phoneNumber`, `email?`, `address`, `city?`, `inquiryType`, `estimatedCapacityKw?`, `propertyType?`, `requirements`, `additionalNotes?`, `source`, `nextFollowUpDate?`, `additionalRemarks?`) | Server checks duplicate active phone (`409`); generates `LD-XXXX`; forces `salesperson_id = req.user.id`, `status = NEW`; Res `201`: `CustomerLead`.
- `GET /salesperson/leads/:id` | `SALESPERSON` | Lead detail | `403` if not owner; Res `200`: `CustomerLead`.
- `PATCH /salesperson/leads/:id` | `SALESPERSON` | Update authorized details (`address`, `phoneNumber`, `email`, `inquiryType`, `estimatedCapacityKw`, `notes`, `nextFollowUpDate`, `additionalRemarks`) | `403` if not owner; Res `200`: `CustomerLead`.
- `PATCH /salesperson/leads/:id/status` | `SALESPERSON` | Transition status (`nextStatus`, `note?`) | Enforces `ALLOWED_LEAD_TRANSITIONS` server-side; Res `200`: `CustomerLead`.
- `POST /salesperson/leads/:id/follow-ups` | `SALESPERSON` | Log interaction (`note`, `interactionType`, `nextFollowUpDate?`) | `403` if not owner; Res `200`: `CustomerLead`.
- `PATCH /salesperson/leads/:id/feedback/:feedbackId/read` & `POST /salesperson/leads/:id/feedback/:feedbackId/reply` | `SALESPERSON` | Mark Admin feedback read and submit contextual reply (`reply`) | `403` if not lead owner; Res `200`: `CustomerLead`.

### 10.7 Notifications
- `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `POST /notifications/mark-all-read` | All authenticated roles | Scoped strictly to `recipient_user_id = req.user.id` | Res `200`.

---

## 11. Phased Migration Strategy (Preserving Existing Frontend)

To migrate from mocks to production without rewriting UI screens:

1. **Backend Project Setup & Env Configuration**: Initialize `backend/` (or sibling repo) with Express, TypeScript, Prisma/Drizzle, Zod, and PostgreSQL. Add `ApiClient` 401 refresh interceptor and `uploadMultipart` helper. Keep `EXPO_PUBLIC_USE_MOCK=true` until each slice is ready.
2. **Database Schema, Migrations & Seed Data**: Create all 17 tables and run Prisma/SQL migrations. Convert existing fixtures from `services/auth/mockCredentials.ts`, `services/admin/mockAdminData.ts`, and `services/technician/mockTechnicianData.ts` into an idempotent `seed.ts` (unifying customer IDs so Sunita Sharma is one `users` row owning her installation and tickets).
3. **Authentication & Role Authorization**: Implement `/auth/login`, `/auth/refresh`, `/auth/logout`, `/me`. Update `authService.ts` to call `apiClient` when `!env.useMockApi`.
4. **Shared Ticket & Assignment APIs**: Implement Customer + Admin ticket endpoints. Switch `ticketService.ts` and `adminService.ts` ticket methods to `apiClient` so Customer and Admin finally share real DB rows.
5. **Media Storage & Technician Workflows**: Implement S3/R2 upload + `/technician/*` endpoints. Switch `imageService.ts` (upload staged local URIs before `createTicket`/`submitForAdminReview`) and `technicianService.ts` to `apiClient`. Unify `DailyWorkReport` and `TechnicianDailyReport` behind `/technician/reports` and `/admin/technicians/:id`.
6. **Salesperson Lead & Admin Feedback Workflows**: Implement `/salesperson/*` and Admin lead endpoints. Switch `salespersonService.ts` and `adminService.ts` lead methods to `apiClient`.
7. **Customer Feedback, Notifications & Dashboard**: Implement `/tickets/:id/feedback`, `/notifications/*`, and `/customer/dashboard`. Wire backend event triggers so ticket assignments, review submissions, approvals, and lead feedback automatically insert `notifications`.
8. **Admin Analytics & Reports**: Implement SQL-aggregated `/admin/dashboard` and `/admin/reports`.
9. **Remove Obsolete Mock Stores**: Remove `MOCK_TICKETS`, `MOCK_NOTIFICATIONS`, `mockDashboardService`, `operationsStore`, and `mockCredentials.ts` once `EXPO_PUBLIC_USE_MOCK=false` is verified end-to-end (or retain strictly behind `__DEV__` test harnesses).
10. **End-to-End Integration Testing**: Automated API tests for all RBAC/ownership/state-machine boundaries + manual 4-role mobile device walkthroughs.

---

## 12. Security & Reliability Considerations

| Risk | Mitigation Strategy |
|---|---|
| Customer accessing another customer's tickets | Always derive `customerId` from `req.user.id` in JWT; filter `WHERE customer_id = req.user.id` and return `403`/`404` on mismatch. |
| Technician viewing/updating unassigned or another tech's jobs | Enforce `WHERE assigned_technician_id = req.user.id` on list and detail queries. |
| Salesperson accessing other salespersons' leads | Enforce `WHERE salesperson_id = req.user.id` on all `/salesperson/leads*` endpoints. |
| Client-side role tampering | Never trust client route params or stored role strings for API authorization; verify `req.user.role` from signed server JWT and re-check `account_status` in DB. |
| Unauthorized ticket or lead status jumps | Enforce transition matrices in backend services inside DB transactions (`SELECT ... FOR UPDATE` or optimistic `updated_at` / status precondition). |
| Oversized/malicious image uploads | Validate MIME magic bytes + allowlist (`jpeg`, `png`, `webp`) + <= 10 MB limit server-side; store outside webroot in private object storage with signed URLs. |
| Duplicate tickets / duplicate leads | Support idempotency key header (`Idempotency-Key`) on `POST /tickets` and `POST /salesperson/leads`; enforce normalized phone uniqueness check among active leads in DB transaction. |
| Race conditions / inconsistent status updates | Wrap status update + `ticket_status_history` + `notifications` in a single PostgreSQL transaction. |
| Sensitive data on device | Store only access/refresh tokens and non-sensitive display profile in `expo-secure-store` (native encrypted keychain/keystore); never store passwords or secrets on device. |
| Exposed secrets in Expo bundle | **Public client vars only** in `EXPO_PUBLIC_*` (`EXPO_PUBLIC_API_BASE_URL`, `EXPO_PUBLIC_APP_ENV`, support contact). **Private server secrets** (`DATABASE_URL`, `JWT_SECRET`, `REFRESH_SECRET`, S3 keys, Argon2 pepper) MUST live exclusively on the backend server environment and never in `.env` variables prefixed with `EXPO_PUBLIC_`. |

---

## 13. Open Questions & Decisions Requiring Client Approval

1. **Password Reset Policy**: Should Technician, Salesperson, and Admin password resets be Admin-initiated, or self-service via email reset links? What about Customer password reset?
2. **Customer Solar Telemetry Source**: `mockDashboardService.ts` currently displays `Used at Home`, `Stored Energy`, and `Exported to Grid`. Will Phase 5 connect to a real inverter telemetry provider API (e.g., SolarEdge/Growatt/Sungrow), or display static/installed capacity metrics until telemetry hardware integration?
3. **Ticket Closure Policy**: When Admin approves `AWAITING_ADMIN_REVIEW → RESOLVED`, does the ticket auto-close after customer feedback, after N days, or manually by Admin?
4. **Media Hosting Provider**: Does the client prefer AWS S3, Cloudflare R2, or Google Cloud Storage for repair photos, and what retention period is required?
5. **Push Notifications**: Should Phase 5 include Expo Push Notifications (FCM/APNs) in addition to the in-app notifications feed?

---

## Concise Implementation Recommendation & Phase 5B Starting Point

- **Architecture Recommendation**: Build a **TypeScript + Node.js + Express.js + PostgreSQL** backend with **Prisma/Drizzle ORM** and **S3-compatible object storage**, exposing `/api/v1` REST endpoints with JWT access/refresh rotation and strict server-side RBAC + ownership guards.
- **Exact First Implementation Task for Phase 5B**:
  1. Initialize the backend TypeScript/Express/PostgreSQL project with Prisma/Drizzle schema migrations for the core identity (`users`, `refresh_tokens`, role profiles), `solar_installations`, and `tickets` tables, plus `seed.ts` migrating the existing unified mock fixtures.
  2. Implement `POST /auth/login` (Argon2/bcrypt + `expectedRole` verification), `POST /auth/refresh`, `POST /auth/logout`, and `GET /me`, and wire `ApiClient` 401 refresh handling and `authService.ts` live API mode.
