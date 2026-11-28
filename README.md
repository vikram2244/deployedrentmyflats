# VTB Buildings — Multi-Page Property Marketplace & Admin CMS

**VTB Buildings** is a multi-page React + Vite + Firebase property marketplace for discovering, comparing, listing, and managing residential flats across admin-configured cities and localities.

## Core Architecture

- **Frontend**: React 19 + TypeScript + React Router v7 + Tailwind CSS v4.
- **Canonical Brand & CMS Configuration**: Stored in Cloud Firestore (`siteSettings/public`, `cities`, `localities`, `homepageSections`, `sitePages`, `forms`, `media`) and loaded via `SiteConfigContext`. Default canonical brand is **VTB Buildings**; an administrator can switch presets, accent colors, contact information, business scope toggles (`salesEnabled`, `rentalsEnabled`, `propertyManagementEnabled`, `comparisonEnabled`, `formsEnabled`, `mapsEnabled`, `servicesPageEnabled`), and navigation links from `/admin/settings` and `/admin/navigation`.
- **Dependent Location Filtering**: Localities are always bound to a parent city (`citySlug`) and filtered dynamically on `/`, `/properties`, `/cities/:citySlug`, `/areas/:citySlug/:areaSlug`, and the owner listing wizard (`/my-listings/new`).
- **Governed Forms**: Public `/forms` exposes only public client forms (`property-visiting`, `tenant-registration`, `owner-property-details`). Internal HR & operational templates (`employee-application`, `employee-joining`, `appointment-letter`, `employment-agreement`, `job-description`, `brokerage-receipt`, `property-inspection`) require `staff` or `admin` access by default and redirect signed-out visitors to `/login?returnTo=...`.
- **Server-Side Layer (`server.ts`)**: Express server running on port 3000 providing `/api/health`, `/api/validate/location`, `/api/validate/listing`, and optional Gemini-assisted listing summary generation (`/api/ai/listing-copy`) when `GEMINI_API_KEY` is configured. The app remains fully functional without Gemini.

## Routes Overview

### Public Routes
- `/` — Home page with hero, city-dependent search, featured flats, latest listings, active markets, and CMS sections
- `/properties` & `/properties/:listingId` — Searchable/filterable catalog and flat detail page
- `/cities`, `/cities/:citySlug`, `/areas/:citySlug/:areaSlug` — Active cities and locality landing pages
- `/services`, `/about`, `/contact`, `/faq`, `/privacy`, `/terms` — Admin-managed brand & CMS pages
- `/forms`, `/forms/:formType` — Governed client & staff/admin documents with dynamic active-brand letterhead
- `/login`, `/register`, `/forgot-password` — Firebase Auth flows

### Authenticated Member & Owner Routes
- `/dashboard`, `/saved`, `/compare`, `/enquiries`, `/profile`
- `/my-listings`, `/my-listings/new`, `/my-listings/:listingId/edit`

### Admin Console (14 Routes)
- `/admin` — Live overview dashboard
- `/admin/listings` — Listing moderation (approve, reject with owner note, feature, mark sold/rented, archive, bulk actions)
- `/admin/users` — Role management (`buyer`, `owner`, `staff`, `admin`) synced to Firestore allowlists (`admins`, `staff`)
- `/admin/enquiries` — Enquiries & contact messages triage (`new`, `contacted`, `closed`, `spam`) + admin-only private notes subcollection
- `/admin/cities` & `/admin/areas` — Active cities & localities CRUD + starter seed button
- `/admin/homepage` & `/admin/pages` & `/admin/navigation` — Homepage sections, CMS pages, and header/footer links
- `/admin/forms` & `/admin/submissions` — Form access governance, notices/disclaimers, and submission archive
- `/admin/media` — Firebase Storage media library with alt-text management
- `/admin/settings` — Canonical brand identity, business scope toggles, hero, SEO defaults, and seed tools
- `/admin/activity` — Append-only admin audit log (`adminAuditLogs`)

## Firebase Setup & Configuration

1. **Environment Variables**: Copy `.env.example` to `.env` and fill in any optional keys:
   - Firebase public web config is loaded from `firebase-applet-config.json` (or `VITE_FIREBASE_*` overrides). Never place service-account keys or secrets in `VITE_*` variables.
   - Optional `VITE_GOOGLE_MAPS_API_KEY` for embedded maps when Maps are enabled in Admin Settings.
   - Optional `GEMINI_API_KEY` (server-side only) for AI-assisted listing description drafting.

2. **Firebase Console Checklist**:
   - Enable **Email/Password** and **Google** sign-in under **Firebase Console -> Authentication -> Sign-in method**.
   - Add your live hosting domain (e.g., `vtb-buildings.ai.studio` and `localhost`) under **Authentication -> Settings -> Authorized domains**.
   - Deploy `firestore.rules`, `storage.rules`, and `firestore.indexes.json` using Firebase CLI:
     ```bash
     firebase deploy --only firestore:rules,firestore:indexes,storage
     ```
   - Configure **Firebase Hosting** SPA rewrites in `firebase.json` so all client routes rewrite to `/index.html`:
     ```json
     {
       "hosting": {
         "public": "dist",
         "rewrites": [{ "source": "**", "destination": "/index.html" }]
       }
     }
     ```

3. **First Admin & Seeding Data**:
   - The bootstrap admin email configured in `firestore.rules` (verified email required) can sign in and access `/admin`.
   - Additional admins and staff are managed safely from `/admin/users` (which writes to the Firestore `admins/{uid}` and `staff/{uid}` allowlists). For even stronger token-level claims in larger deployments, mirror `admins/{uid}` into Firebase Auth custom claims via Cloud Functions.
   - From `/admin/settings`, click **Seed CMS & Locations** and **Seed Sample Listings** to populate editable Firestore collections (`cities`, `localities`, `homepageSections`, `sitePages`, `forms`, `siteSettings/public`, `listings`).

## Local Development & Testing

```bash
npm install
npm run dev
```

Run unit tests (pure filtering, city/locality dependency, form access governance):
```bash
npx --yes tsx --test src/utils/listingLogic.test.ts src/utils/formHelpers.test.ts
```

Build for production:
```bash
npm run build
```
