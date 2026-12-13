# Fintal SaaS Migration Plan

## 1. Purpose
This guide tracks the migration of the legacy Windows-based Fintal product to a multi-tenant SaaS stack built with Next.js (React), .NET 8/10 Web APIs, and MySQL. The old application currently resides under `all-master/Fintal` and connects to the `current_fintal_mysql` schema by way of ODBC. The new solution lives in the `Fintal` workspace, uses the `mod_fintal_mysql` schema plus the `patients_info_db` schema, and relies on native ADO.NET MySQL providers.

## 2. Target Architecture
- **Frontend:** Next.js (App Router) hosted as a multi-tenant React SPA, deployed per environment with environment-scoped configs.
- **Backend:** .NET Web API (`fintal_api`) exposing REST/JSON endpoints, authenticated via hospital-level identity provider, built with minimal APIs or controllers.
- **Database:** MySQL with separate schemas per bounded context. `mod_fintal_mysql` holds operational data (billing, services, departments, catalogs). `patients_info_db` centralizes patient demographics and history across tenants.
- **Tenancy:** Logical tenant isolation via tenant_id across all tables plus tenant-aware services. Tenant metadata stored in `mod_fintal_mysql.tenants` (to be created) with per-tenant connection info, feature flags, and billing plans.

## 3. Database Change Strategy
1. **Schema Evolution**
   - Clone existing `current_fintal_mysql` schema to `mod_fintal_mysql` as a baseline.
   - Introduce tenancy columns (`tenant_id`, `facility_id`) on all shared tables with composite unique keys where applicable.
   - Normalize lookup tables (departments, services, categories) to include tenant scoping and version timestamps.
   - Replace legacy ODBC GUID usage with native MySQL `CHAR(36)` or `BINARY(16)` keys to simplify ORM handling.
2. **Connectivity**
   - Update .NET data layer to use `MySqlConnector` (preferred) or official Oracle `MySql.Data` with ADO.NET connection strings.
   - Store connection secrets in `appsettings.{Environment}.json` utilizing `ConnectionStrings:OperationalDb` and `ConnectionStrings:PatientDb` entries.
3. **Performance & Auditing**
   - Add history tables or triggers (if needed) to capture per-tenant data changes.
   - Enable row-level soft deletes with `is_deleted` + `deleted_at` fields for compliance.

## 4. Data Migration Steps
1. **Inventory** existing tables, columns, and stored procedures in `current_fintal_mysql`.
2. **Map** each artifact to `mod_fintal_mysql`, identifying:
   - renamed or split tables,
   - new tenancy columns,
   - dropped legacy columns.
3. **Extract** data using repeatable scripts (e.g., mysqldump with `--where` filters) to CSV/SQL files.
4. **Transform** using staging tables to populate tenant_id based on hospital/service mapping spreadsheets.
5. **Load** transformed data into `mod_fintal_mysql` using `LOAD DATA INFILE` or bulk insert scripts inside transactions.
6. **Validate** counts, constraints, and sample rows. Automate checks via migration unit tests.
7. **Synchronize** patient data by linking operational patient IDs to master records in `patients_info_db`.

## 5. UI Migration Guidelines
- Recreate legacy modules (billing, consultation, registration) as routes under `src/app` in the Next.js app. Example: `src/app/billing/consultation/page.tsx` already prototypes the consultation billing experience.
- Use server actions / API routes only for lightweight tasks; rely on the dedicated .NET API for core business logic.
- Centralize theming and hospital-specific branding via tenant-aware design tokens loaded at runtime.
- Implement state management with React Query or Zustand to cache API calls per tenant/session.
- Enforce accessibility (WCAG 2.1 AA) and responsive design to support tablets in clinical settings.

## 6. Backend Migration Guidelines
- Structure the Web API into bounded contexts (e.g., Billing, Inventory, PatientAccess) with dedicated controllers and service layers.
- Replace direct DB calls embedded in UI logic with repository/services inside the API, using dependency injection for tenant providers.
- Implement tenant resolution middleware that reads tenant ID from JWT claims, subdomains, or headers and scopes DI-registered DbContexts.
- Introduce integration tests that spin up containerized MySQL instances seeded with tenant-specific fixtures.
- Provide backward-compatible endpoints (if required) behind `/legacy` routes during transition.

## 7. SaaS Tenancy Considerations
- **Provisioning:** Automate tenant onboarding to create rows in `tenants`, seed default departments/services, and issue API keys.
- **Isolation:** Enforce tenant filters at DAL level (e.g., `ITenantContext` injected into repositories) and ensure no cross-tenant queries.
- **Billing:** Track usage metrics (encounters, SMS, storage) per tenant for invoicing.
- **Configuration:** Store department/service catalogs per tenant while allowing inheritance from global templates.

## 8. Prompt for Assisted Migration
Use the following prompt template when requesting AI assistance for specific migration tasks:
```
You are helping migrate the legacy Windows (ODBC) Fintal app to a SaaS stack.
Current schema: current_fintal_mysql (ODBC). Target schemas: mod_fintal_mysql (operational, multi-tenant) and patients_info_db (patient master).
Frontend: Next.js (App Router) inside Fintal workspace.
Backend: .NET Web API (fintal_api) using ADO.NET with MySQLConnector.
Goal: [describe the module/table/task here].
Constraints: preserve tenant isolation, update to SaaS-compliant naming, and avoid reverting any manual changes by the team.
Respond with concrete steps, code samples, and SQL needed.
```
Provide the task-specific module details, legacy file references, and acceptance criteria before running the prompt. Archive prompt/response pairs for audit.

## 9. Next Actions
- Stand up local instances: `mod_fintal_mysql`, `patients_info_db`, and run `fintal_api` against them.
- Prioritize migration by high-impact modules (consultation billing, patient registration).
- Document every schema change in versioned SQL migration scripts (e.g., `db/migrations/2025xxxx.sql`).
