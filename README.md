# StartUpSphere 3.0

[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.5-brightgreen?logo=springboot)](https://spring.io/projects/spring-boot)
[![Java](https://img.shields.io/badge/Java-17%20LTS-orange?logo=openjdk)](https://openjdk.org/)
[![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-purple?logo=vite)](https://vitejs.dev/)
[![Mapbox](https://img.shields.io/badge/Mapbox%20GL%20JS-3D%20Engine-black?logo=mapbox)](https://www.mapbox.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-blue?logo=postgresql)](https://www.postgresql.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![AI Powered](https://img.shields.io/badge/AI-Groq%20%7C%20Grok%20%7C%20Gemini-red)](https://groq.com/)

> **An Interactive 3D Geospatial Ecosystem Mapping, Spatial Gap Analysis, Venture Ranking, and Decision-Support Platform for Regional Startups and Innovation Enablers.**

---

## Table of Contents
- [Overview](#overview)
- [Key Features](#key-features)
- [Ecosystem Metrics & Venture Ranking Formula](#ecosystem-metrics--venture-ranking-formula)
- [Architecture & Tech Stack](#architecture--tech-stack)
- [Repository Structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
  - [1. Backend Setup](#1-backend-setup)
  - [2. Frontend Setup](#2-frontend-setup)
- [Environment Variables](#environment-variables)
- [Core API Endpoints](#core-api-endpoints)
- [Dual-Mode Heatmap Engine](#dual-mode-heatmap-engine)
- [Authors & Acknowledgments](#authors--acknowledgments)

---

## Overview

Regional startup ecosystems—such as Cebu City and the wider Philippine innovation corridor—often suffer from **fragmented directories**, **low visibility for early-stage ventures**, **uneven geographic distribution of support services**, and **ambiguous metrics** that conflate social popularity with technological readiness.

**StartUpSphere 3.0** centralizes and visualizes the regional startup ecosystem inside an interactive 3D geospatial environment. By combining Mapbox GL JS 3D cartography with real-time PostgreSQL analytics, multi-pillar venture ranking, spatial gap indicators, investor deal pipelines, and AI-powered insights, StartUpSphere helps founders, SMEs, investors, Technology Business Incubators (TBIs), Higher Education Institutions (HEIs), research centers, and government agencies (DOST, DTI, DICT) discover, evaluate, and collaborate across the ecosystem.

---

## Key Features

### 1. Interactive 3D Geospatial Ecosystem Mapping
- **3D Mapbox GL JS Engine**: Extruded 3D buildings, camera pitch/bearing controls, geocoder search, and instant switching between Street and Satellite views.
- **Dynamic Venture & Enabler Popups**: Inspect live startup metrics, Technology Readiness Level (TRL 1–9), government compliance status (BIR, SEC, DTI), verified links, and AI executive summaries directly from map pins.
- **Stakeholder Connection Arcs**: Visualizes geographic linkages between startups and their supporting incubators, universities, and mentors.

### 2. Dual-Mode Analytical Heatmap Engine
*Clean separation between technological maturity and community engagement:*
- **Technology Readiness Level (TRL 1–9) Heatmap**:
  - **Green (TRL 1–3)**: Research & Concept Feasibility
  - **Yellow (TRL 4–6)**: Prototype & Relevant Environment Validation
  - **Red (TRL 7–9)**: Market-Ready & Commercially Deployed Systems
- **Business Engagement Heatmap**:
  - Unclustered individual markers pinned to registered coordinates with constant screen-space sizing (`18px` radius) and `60%` opacity to preserve street legibility.
  - **5-Tier Color Classification**: Blue (`0`), Cyan (`1–10`), Yellow (`11–20`), Orange (`21–30`), and Red (`31+`).

### 3. Spatial Gap Analysis & Ecosystem Dashboards
- **Founder Portfolio Dashboard (`StartupDashboard`)**: Focus on all portfolio ventures or switch to an individual startup to inspect Likes, Bookmarks, Views, side-by-side startup comparisons, and a 2×2 **Ecosystem Metrics** window (IDI, SI, EBS, EGS) with interactive explanation pop-up cards.
- **Admin Ecosystem Analytics (`AllStartupDashboard`)**: Tracks monthly onboarding velocity, geographical distribution, industry score benchmarks, startup category diversity, government compliance, and detailed funding/grant breakdowns.
- **PDF & Chart Exports**: Download ecosystem reports (Annual Ecosystem, Funding Landscape, Industry Analysis, Regional Performance, Top Performers, Government Support) via `jsPDF` + `jspdf-autotable` with dynamic generation timestamps.

### 4. Venture Leaderboard & Composite Ranking Engine
- Ranks approved startups on a normalized **0–100 scale** across four weighted pillars (Growth Velocity, Capital & Funding, Ecosystem Integration, Platform Engagement), cached server-side with **Caffeine**.
- Includes an interactive **Venture Leaderboard Ranking** dashboard with radar charts, weight donut breakdowns, industry filtering, and an Overall Leaderboard modal.

### 5. Investment Pipeline & Stakeholder Network
- **Deal Flow Tracking**: Investors can submit investment inquiries and progress deals across structured stages (`NEW_INQUIRY` → `INITIAL_REVIEW` → `PITCH_MEETING` → `DUE_DILIGENCE` → `TERM_SHEET` → `CLOSED_DEAL` / `PASSED`) with stage history and fund disbursement tracking.
- **Stakeholder Directory**: Browse and map incubators, accelerators, HEIs, research institutes, and public agencies linked to regional startups.

### 6. Complete Startup Lifecycle & Bulk Onboarding
- **Multi-Step Onboarding & Editing**: Guided forms for Philippine location hierarchy (Region, Province, City, Barangay + map pin), TRL stage, financials, grants, compliance, and stakeholder affiliations.
- **Draft Autosave**: Save and resume incomplete startup submissions at any time.
- **Bulk CSV / Excel Upload**: Fast batch ingestion powered by Apache POI for enablers and administrators.
- **Admin Review & Lifecycle Controls**: Approve, reject, archive, reactivate, and trigger inactivity reminder checks with in-app notifications and email updates.

### 7. AI Ecosystem Intelligence
- **Executive Summarizer & Ecosystem Advisors**: Integrated Groq (Llama 3), Grok, and Gemini AI chat interfaces that summarize business profiles and answer questions about local startups, sectors, and regional capabilities.

### 8. Authentication, RBAC & Method-Level Security
- **Stateless JWT Auth**: Issued via `HttpOnly` secure cookies and Bearer tokens, supporting role-based accounts (`ROLE_USER`, `ROLE_ADMIN`, `ROLE_SUPPORT`, `ROLE_HEI`, `ROLE_GOVERNMENT`, `ROLE_RESEARCH`, `ROLE_SME`).
- **Method-Level Security (`@EnableMethodSecurity`)**: Enforces `@PreAuthorize` authorization on administrative endpoints (startup approval/rejection, archiving, reactivation, inactivity lifecycle, and user directory access).
- **3-Step Password Recovery**: 6-digit OTP verification flow delivered via Brevo / SendGrid / Gmail SMTP.

---

## Ecosystem Metrics & Venture Ranking Formula

### Spatial Gap & Ecosystem Health Metrics (`/api/metrics/dashboard`)
| Metric | Formula | Purpose |
| :--- | :--- | :--- |
| **Innovation Density Index (IDI)** | `Total Startups + Total SMEs` | Measures regional concentration of active ventures |
| **Support Index (SI)** | `Support + HEI + Government + Research` | Measures total institutional enabler capacity |
| **Ecosystem Balance Score (EBS)** | `Total Startups ÷ Total Support Entities` | Load ratio of ventures per support organization (optimal: `1.0 – 4.0`) |
| **Ecosystem Gap Score (EGS)** | `Total Support Entities ÷ Total Startups` (`1 ÷ EBS`) | Support coverage per venture (healthy: `0.25 – 0.50`) |

### Venture Ranking Composite Score (`/api/rankings`)
Only `Approved` startups are ranked (`StartupRankingService`):

| Ranking Pillar | Weight | Calculation Basis |
| :--- | :---: | :--- |
| **Growth Velocity** | **30%** | TRL stage (`TRL 1–9`, with fallback to funding stage, revenue, or growth rate) |
| **Capital & Funding** | **30%** | Total startup funding + paid-up capital + government grants/subsidies (benchmark: ₱100M) |
| **Ecosystem Integration** | **20%** | Public-private partnerships (benchmark: 10) + funding rounds / foreign investment (benchmark: 10) |
| **Platform Engagement** | **20%** | Views (10,000), Likes (50), and Bookmarks (30) |
| **Total** | **100%** | Normalized to a **0–100** composite score |

---

## Architecture & Tech Stack

```text
+---------------------------------------------------------------------------------------+
|                                    CLIENT LAYER                                       |
|  React 19 + Vite 6 | Tailwind CSS 4 + DaisyUI 5 + MUI 7 | Mapbox GL JS 3 | Chart.js   |
|  Recharts | jsPDF + autotable | React Router 7 | Lucide & React Icons                 |
+-------------------------------------------+-------------------------------------------+
                                            | REST API (JSON / Multipart / JWT)
                                            v
+---------------------------------------------------------------------------------------+
|                                 APPLICATION BACKEND                                   |
|                       Spring Boot 3.4.5 (Java 17) on Port 8080                        |
|                                                                                       |
|  [Security & Auth]      ---> JWT Stateless Filter + @EnableMethodSecurity (@PreAuth)  |
|  [REST Controllers]     ---> Auth, Startups, Rankings, Metrics, Investments, Users,   |
|                              Stakeholders, Investors, Social, Search, Reports         |
|  [Services & Caching]   ---> StartupService, StartupRankingService (Caffeine Cache),  |
|                              InvestmentInterestService, EmailService, Apache POI      |
+------------------------+------------------------+-------------------------------------+
                         |                        |
                         v                        v
+----------------------------------+   +------------------------------------------------+
|          DATABASE LAYER          |   |           EXTERNAL & AI INTEGRATIONS           |
|  PostgreSQL + Spring Data JPA    |   |  Mapbox GL | Groq / Grok / Gemini AI           |
|  Hibernate (13 Core Entities)    |   |  Brevo / SendGrid / Gmail SMTP Relay           |
+----------------------------------+   +------------------------------------------------+
```

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, React Router 7, Tailwind CSS 4, DaisyUI 5, MUI 7, Flowbite, Chart.js, Recharts, jsPDF, Mapbox GL JS 3 |
| **Backend** | Java 17, Spring Boot 3.4.5, Spring Security 6, Spring Data JPA, Hibernate, Caffeine Cache, Apache POI, JJWT |
| **Database** | PostgreSQL |
| **Email Services** | Brevo (Sendinblue), SendGrid, Gmail SMTP |
| **AI Services** | Groq Cloud (Llama 3), Grok, Google Gemini |
| **Deployment** | Vercel (Frontend), Railway (Backend) |

---

## Repository Structure

```text
StartUpSphere3.0/
├── startupspherev2-backend/                  # Spring Boot 3.4.5 REST API
│   ├── src/main/java/com/startupsphere/capstone/
│   │   ├── configs/                          # SecurityConfiguration, JwtAuthenticationFilter, Cache, CORS
│   │   ├── controller/                       # 17 REST Controllers (Auth, Startup, Ranking, Metrics, Investments...)
│   │   ├── dtos/                             # Request & Response DTOs
│   │   ├── entity/                           # 13 JPA Entities (User, Startup, StartupDraft, Stakeholder, Investor,
│   │   │                                     #   InvestmentInterest, Like, Bookmarks, Views, Recents, Notifications, Report)
│   │   ├── repository/                       # Spring Data JPA Repositories
│   │   ├── responses/                        # Standardized API Responses
│   │   ├── security/                         # CurrentUser & security helpers
│   │   └── service/                          # Business Logic, Ranking, Email, Investment & Lifecycle Services
│   ├── src/main/resources/                   # application.properties & database configurations
│   ├── pom.xml                               # Maven dependencies
│   └── mvnw / mvnw.cmd                       # Maven wrapper
│
└── startupspherev2-frontend/                 # React 19 + Vite 6 Client
    ├── src/
    │   ├── 3dmap/                            # Startupmap.jsx, EditLocationMap.jsx (Mapbox GL JS 3D)
    │   ├── components/                       # TooltipInfo, EngagementChart, StartupCategoryDiversity, AI Chats, Export
    │   ├── config/                           # apiConfig.js (Backend URL & authFetch helper)
    │   ├── context/                          # SidebarContext.jsx
    │   ├── investments/                      # InvestmentInquiriesPage, InvestorPortfolioPage, StageHistoryBullets
    │   ├── modals/                           # Auth modals, Funding & Ecosystem Breakdown, Comparison, Export, Verification
    │   ├── Notifications/                    # Notification.jsx
    │   ├── pages/                            # PrivacyPolicy.jsx, TermsAndConditions.jsx
    │   ├── profile/                          # ProfilePage.jsx
    │   ├── security/                         # ProtectedRoute.jsx
    │   ├── services/                         # groqService, grokService, socialEngagementService
    │   ├── sidebar/                          # Sidebar.jsx, Bookmarks.jsx
    │   ├── startup/                          # Dashboards, VentureLeaderboardRanking, Onboarding, CSV Upload, Detail
    │   └── utils/                            # chartExportUtils.js, errorUtils.js
    ├── package.json                          # NPM dependencies
    └── vite.config.js                        # Vite build configuration
```

---

## Prerequisites

Ensure you have the following installed locally:
- **Java Development Kit (JDK)**: Version 17 or higher
- **Node.js**: Version 18.x or 20.x+
- **npm**
- **Git**
- **PostgreSQL Database** (local instance or cloud-hosted such as Railway / Supabase)

---

## Getting Started

### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd startupspherev2-backend
   ```

2. Create a `.env` file in `startupspherev2-backend/`:
   ```properties
   SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/startupsphere
   SPRING_DATASOURCE_USERNAME=postgres
   SPRING_DATASOURCE_PASSWORD=your_password
   SECURITY_JWT_SECRET_KEY=your_base64_encoded_jwt_secret_key_minimum_256_bits
   BREVO_API_KEY=your_brevo_api_key_here
   MAIL_USERNAME=your_email@gmail.com
   MAIL_PASSWORD=your_gmail_app_password
   ```

3. Build and compile the backend:
   ```bash
   ./mvnw clean test-compile
   ```

4. Run the Spring Boot application:
   ```bash
   ./mvnw spring-boot:run
   ```
   *The backend runs on `http://localhost:8080`.*

---

### 2. Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd startupspherev2-frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in `startupspherev2-frontend/`:
   ```properties
   VITE_BACKEND_URL=http://localhost:8080
   VITE_MAPBOX_TOKEN=your_mapbox_public_token_here
   VITE_GROQ_API_KEY=your_groq_api_key_here
   ```

4. Launch the Vite development server:
   ```bash
   npm run dev
   ```
   *Open your browser and navigate to `http://localhost:5173`.*

5. Build for production:
   ```bash
   npm run build
   ```

---

## Environment Variables

### Backend (`startupspherev2-backend/.env`)
| Variable | Description |
| :--- | :--- |
| `SPRING_DATASOURCE_URL` | PostgreSQL JDBC connection string |
| `SPRING_DATASOURCE_USERNAME` | Database username |
| `SPRING_DATASOURCE_PASSWORD` | Database password |
| `SECURITY_JWT_SECRET_KEY` | Base64-encoded secret key for signing JWT tokens |
| `BREVO_API_KEY` | Brevo (Sendinblue) API key for transactional emails |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | Gmail SMTP credentials for email delivery |

### Frontend (`startupspherev2-frontend/.env`)
| Variable | Description |
| :--- | :--- |
| `VITE_BACKEND_URL` | Base URL of the running Spring Boot backend (defaults to `http://localhost:8080` locally) |
| `VITE_MAPBOX_TOKEN` | Public Mapbox GL access token for 3D map tiles |
| `VITE_GROQ_API_KEY` | Groq Cloud API key for Llama 3 summarization and chat |

---

## Core API Endpoints

### Authentication (`/auth`)
- `POST /auth/signup` — Register a new user account
- `POST /auth/login` — Sign in and receive JWT token + `HttpOnly` cookie
- `POST /auth/logout` — Clear authentication cookie
- `GET /auth/check` — Verify current session authentication state
- `POST /auth/forgot-password` — Request a 6-digit password reset OTP
- `POST /auth/verify-reset-code` — Verify submitted reset code
- `POST /auth/reset-password` — Reset password after OTP verification

### Startups & Lifecycle (`/startups`)
- `GET /startups/approved` — Paginated list of approved startups
- `GET /startups/{id}` — Full startup profile details
- `POST /startups` — Submit a new startup profile for review
- `POST /startups/draft` — Save an in-progress startup draft
- `PUT /startups/{id}/approve` — Approve a pending startup *(ADMIN)*
- `PUT /startups/{id}/reject` — Reject a pending startup *(ADMIN)*
- `GET /startups/engagement-heatmap` — Coordinates, scores, and color tiers for approved ventures
- `GET /startups/{id}/engagement` — Engagement breakdown for a startup
- `PUT /startups/{id}/increment-views` — Increment profile impressions
- `GET /startups/{id}/photo` — Stream startup logo / profile image

### Ecosystem Metrics & Venture Rankings (`/api/metrics`, `/api/rankings`)
- `GET /api/metrics/dashboard` — Retrieve IDI, SI, EBS, EGS, and ecosystem actor counts
- `GET /api/rankings` — Full ranked list of approved startups with composite & pillar scores
- `GET /api/rankings/top` — Top-performing startups leaderboard
- `GET /api/rankings/{id}` — Detailed ranking breakdown for a specific startup
- `GET /api/rankings/dashboard-analytics` — Aggregated industry and ecosystem analytics

### Investment Pipeline (`/api/investments`)
- `POST /api/investments/create` — Submit an investment inquiry for a startup
- `GET /api/investments/received` — Inquiries received by the founder's startups
- `GET /api/investments/my-investments` — Active investment pipeline for the signed-in investor
- `GET /api/investments/startup/{startupId}` — Inquiries associated with a specific startup
- `PUT /api/investments/{id}/stage` — Advance or update deal stage and disbursement status

### Stakeholders, Users & Engagement
- `GET /stakeholders` & `GET /startup-stakeholders` — Support organizations and startup linkages
- `GET /investors` — Investor directory
- `GET /users` — Retrieve user directory *(ADMIN)*
- `POST /api/likes/toggle` & `GET /api/likes/count/startup/{id}` — Like/unlike and count likes
- `POST /api/bookmarks` & `GET /api/bookmarks` — Manage user bookmarks
- `GET /api/views`, `GET /api/social`, `GET /recents`, `GET /notifications`, `GET /reports`, `GET /api/search` — Views, social metrics, browsing history, alerts, reports, and global search

---

## Dual-Mode Heatmap Engine

```text
                  +-----------------------------------+
                  |      StartUpSphere 3D Map         |
                  +-----------------+-----------------+
                                    |
          +-------------------------+-------------------------+
          |                                                   |
          ▼                                                   ▼
[ Mode A: TRL Heatmap ]                             [ Mode B: Engagement Heatmap ]
• Focus: Technology Maturity                        • Focus: Attention & Interactions
• Metric: TRL Stages 1 to 9                         • Metric: Score (Likes + Views + Bookmarks)
• Rendering: Clustered Density Kernels              • Rendering: Unclustered Fixed Circles (18px)
• Colors: Green (1–3), Yellow (4–6), Red (7–9)      • Colors: Blue (0), Cyan (1–10), Yellow (11–20),
• Aggregation: Nearby clusters merge                  Orange (21–30), Red (31+)
                                                    • Opacity: Strictly 60% (Underlying map visible)
                                                    • Zoom: Constant screen-space size across zooms
```

---

## Authors & Acknowledgments

- **Development Team**: StartUpSphere Capstone Development Team
- **Academic Program**: Bachelor of Science in Information Technology / Computer Science
- **Special Thanks**: Regional Innovation Enablers, TBIs, HEIs, and Startups across Cebu City and Central Visayas.

---

<p align="center">
  <b>StartUpSphere 3.0 — Empowering Regional Innovation Through Geospatial Intelligence</b>
</p>
