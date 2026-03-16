# Kappa Australia B2B Apparel Dashboard — PRD

## Problem Statement
Build a B2B Apparel Dashboard for Kappa Australia that bridges client orders, Gary ERP, and Warehouse logistics with RBAC, Matrix Storefront ordering, Admin CRUD, Developer Schema Manager, and PDF exports.

## Architecture
- **Frontend**: React + Tailwind CSS + Shadcn UI (port 3000)
- **Backend**: FastAPI + MongoDB (port 8001, all routes prefixed /api)
- **Auth**: JWT-based RBAC (CLIENT / ADMIN / DEVELOPER)
- **Database**: MongoDB (products, orders, users, schema_keys collections)

## User Personas
1. **CLIENT** (e.g., Brunswick Zebras FC): Places bulk apparel orders via Matrix Storefront
2. **ADMIN** (e.g., Kappa staff): Manages products, processes orders, generates PDFs
3. **DEVELOPER**: Manages product schema metadata, system configuration

## Core Requirements (Static)
- Frictionless Matrix ordering with size inputs (XS–3XL)
- Review Order sidebar with PO Number
- Admin CRUD for products with Gary ID & Bin Location
- Developer Schema Manager for dynamic JSONB metadata
- Gary PO PDF/CSV export for ERP import
- Warehouse Pick Sheet PDF sorted by Bin Location

## What's Been Implemented (March 16, 2026)
- [x] JWT auth with 3 roles (CLIENT/ADMIN/DEVELOPER)
- [x] Login page with quick access demo buttons + seed functionality
- [x] Client Matrix Storefront with horizontal size inputs (desktop) / vertical stack (mobile)
- [x] Review Order sidebar with PO number & order submission
- [x] Client Order History with expandable details
- [x] Admin Products CRUD with dynamic metadata fields from Schema Manager
- [x] Admin Orders with status management (PENDING→COMPLETED)
- [x] PDF exports: Gary PO, Warehouse Pick Sheet, Gary CSV
- [x] Developer Schema Manager with key creation/deletion
- [x] Admin Dashboard with stats overview
- [x] Dark sporty UI with Barlow Condensed + Inter typography
- [x] 10 mock products seeded (Brunswick Zebras apparel)

## Prioritized Backlog
### P0 (Critical)
- All core features implemented ✓

### P1 (Important)
- Product image upload to storage (currently URL-based)
- Order notifications/email
- Search & filter improvements

### P2 (Nice to Have)
- Order PDF preview before download
- Bulk product import via CSV
- Client account management
- Analytics/reporting dashboard
- Multi-warehouse support

## Next Tasks
1. Add product image upload functionality
2. Implement order email notifications
3. Add advanced filtering/sorting on orders
4. Add pagination for large product lists
5. Implement user management for admins
