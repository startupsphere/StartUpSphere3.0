# StartUpSphere 3.0 — Completed Revisions & Actions Taken (GO 1 – GO 4)

**Date:** December 5, 2026  
**Repository:** `StartUpSphere3.0`  
**Status:** Implemented & Build-Verified (Backend Maven `BUILD SUCCESS`, Frontend Vite `0 errors`)

---

## 1. Database & Ecosystem Data Updates (PostgreSQL / Supabase)

- **Extended Actor Schema (`startups` & `stakeholders`)**:
  - Added `website_url` (`VARCHAR`), `last_verified_at` (`TIMESTAMP`), `support_sub_category` (`VARCHAR`: `Grants/Capital`, `Mentorship/Incubation`, `Creative/Workshop Space`), `sector_focus` (`VARCHAR`: `Tech`, `Tourism/MSME`, `Multi-Sector`), and `district_barangay` (`VARCHAR`).
  - Files updated: `Startup.java`, `Stakeholder.java`, `StartupDTO.java`, `StakeholderDTO.java`, `DataInitializer.java`, and standalone SQL script `startupspherev2-backend/src/main/resources/db/migration_ecosystem_v3_enhancements.sql`.
- **Audited & Fixed Offset Pins (Downtown Cebu & Lahug)**:
  - Automated SQL coordinate checks in `migration_ecosystem_v3_enhancements.sql` and `DataInitializer.java` realign drifted pins labeled `Lahug` / `Cebu IT Park` (`10.3304, 123.9064`) and `Downtown Cebu` / `Colon` (`10.2955, 123.8986`).
- **Inserted Missing Verified Cebu Ecosystem Entities**:
  - Idempotently seeded 10 verified Cebu City entities with complete `email`, `phone_number`, `website_url`, `district_barangay`, `support_sub_category`, `sector_focus`, and accurate coordinates, including HEI TBIs (`UP Cebu InIT`, `USC-DTI ITSO`, `CIT-U Wildcat Innovation Labs`), government grant offices (`DOST-VII`, `DTI Cebu Negosyo Center`), ICT enabler (`Cebu IT-BPM Organization`), creative hubs (`Cebu Creative & Design Hub`), and Mabolo/Fuente co-working spaces (`The Company Cebu`, `From Here`, `Workplace Cafe Fuente`).
- **Automated `last_verified_at` Timestamp Updates**:
  - Backfilled `last_verified_at` for all existing approved records.
  - Updated `StartupService.approveStartup()` and `StartupService.updateStartup()` as well as `StakeholderService.verifyStakeholder()` (`PUT /stakeholders/{id}/verify`) to automatically stamp `lastVerifiedAt = LocalDateTime.now()` whenever an Admin verifies or approves a listing.

---

## 2. Backend API & Spatial Gap Engine (Java Spring Boot)

- **District / Barangay Count Aggregation (`GET /api/metrics/district-counts` & `/api/rankings/dashboard-analytics`)**:
  - Added `districtCounts` aggregation returning active startup counts, support organization counts, total counts, gap ratio, and underserved flag grouped by Cebu City district/barangay.
- **Nearest Support & Zone Summary Endpoint (`GET /api/metrics/spatial-gap`)**:
  - Calculates Startup-to-Support ratio per district/barangay, flags underserved areas exceeding the `> 2:1` threshold (or `0` local support offices), computes top 3 nearest support offices/funding programs via Haversine distance (km), and outputs a plain-language summary string per zone.
- **Filter-Sync Metadata**:
  - Returns explicit `filterSync` metadata (`isFiltered`, `scopeLabel`, `activeFilters`, `matchedStartups`, `totalStartupsInEcosystem`, `matchedSupportOrgs`, `totalSupportOrgsInEcosystem`) so the UI clearly indicates whether gap calculations reflect the entire dataset or a filtered subset.

---

## 3. Map Interaction & Directory UI (React + Mapbox)

- **Low-Zoom Marker Clustering (`Startupmap.jsx`)**:
  - Enabled `cluster: true`, `clusterMaxZoom: 14`, `clusterRadius: 50`, and `clusterProperties` on `startups-src` so overlapping pins group cleanly when zoomed out and expand smoothly on click.
- **Draggable Pinning & Address Auto-Sync**:
  - Enabled `draggable: true` with reverse-geocoding `dragend` handlers in `EditLocationMap.jsx` and `StakeholderLocationPicker.jsx`.
  - Added street-address geocoding auto-sync (biased to Cebu City) in `Startupadd.jsx` and `UpdateStartupAlternative.jsx`.
- **Enhanced Pin Pop-ups, Directory Cards & Admin Review View**:
  - Updated `Startupmap.jsx` (startup & stakeholder popups), `Sidebar.jsx`, `StakeholderBrowser.jsx`, and `StartupReviewSelection.jsx` to display full readable street address, email/phone contacts, clickable official website links, taxonomy badges, and `"Last Verified: MMM DD, YYYY"` badges.

---

## 4. Forms, Analytics & Gap Analysis UI (React)

- **Upgraded Registration & Classification Forms (`Startupadd.jsx`, `UpdateStartupAlternative.jsx`)**:
  - Added `supportSubCategory` (`Grants/Capital`, `Mentorship/Incubation`, `Creative/Workshop Space`) and `sectorFocus` (`Tech`, `Tourism/MSME`, `Multi-Sector`) selectors.
  - Embedded inline helper definitions, real-world Cebu examples, and Startup vs. Support Organization eligibility guidance.
  - Added `"Not Applicable / Pre-Funding"` options and plain-language tips to TRL and Funding Stage dropdowns.
- **District Entity Counts & Spatial Gap Analysis Panel (`SpatialGapAnalysisPanel.jsx` in `AllStartupDashboard.jsx`)**:
  - Grouped bar chart with explicit numerical count labels for Active Startups vs. Support Organizations per district/barangay.
  - Explanatory `> 2:1` underserved threshold legend + live Filter-Sync badge.
  - Interactive Zone Summary Card with plain-language status and clickable top 3 nearest support recommendations.
  - Side-by-Side Area Comparison modal comparing any two districts on startup density, support counts, gap ratios, and nearest hubs.
  - Export Summary buttons for both **CSV** and **PDF** downloads.

---

## 5. RTM / SDD / STD Reference Summary (New Columns & Endpoints)

| Artifact | Additions |
|---|---|
| **Database (SDD)** | `startups` & `stakeholders`: `website_url`, `last_verified_at`, `support_sub_category`, `sector_focus`, `district_barangay` |
| **REST API (SDD / RTM)** | `GET /api/metrics/district-counts`, `GET /api/metrics/spatial-gap`, `PUT /stakeholders/{id}/verify`, plus `districtCounts` in `GET /api/rankings/dashboard-analytics` |
| **Test Cases (STD)** | Cluster expand at zoom ≤ 14; draggable pin reverse geocode; street-address auto-sync; `> 2:1` underserved ratio flag; filter-sync badge toggle; side-by-side comparison; CSV/PDF gap export |
