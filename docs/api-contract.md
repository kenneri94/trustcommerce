# TrustCommerce API Contract

## 1. Overview

This document defines the agreed data structures exchanged between the React frontend and Django REST Framework backend.

The API contract establishes consistent field names, data types, relationships and response formats.

## 2. Product Catalogue

### Category

- id: integer
- name: string
- slug: string
- description: string
- is_active: boolean
- created_at: datetime
- updated_at: datetime

### Product

- id: integer
- category: Category object
- name: string
- slug: string
- sku: string
- brand: optional string
- description: string
- price: decimal string
- currency: KES
- stock_quantity: integer (administrator-facing)
- is_active: boolean
- is_available: boolean (calculated)
- created_at: datetime
- updated_at: datetime

### ProductImage

- id: integer
- product: Product relationship
- image_url: string
- alt_text: string
- is_primary: boolean
- sort_order: integer
- created_at: datetime

## 3. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/categories/ | List categories |
| GET | /api/categories/{id}/ | Category details |
| GET | /api/products/ | List products |
| GET | /api/products/{id}/ | Product details |
| GET | /api/products/search/?q=phone | Search products |

## 4. Response Conventions

- API responses use JSON.
- Product prices are returned as decimal strings.
- The application currency is KES.
- Product images are returned as image URLs.
- Product listing responses use pagination.
- Customer-facing catalogue endpoints expose active products.
- Product availability is calculated from product status and stock.

## 5. Image Storage

Amazon S3 is the planned image-storage service.

Django manages uploaded files and the database stores their references.

## 6. Business Rules

1. Each product belongs to one category.
2. Each product SKU must be unique.
3. Product prices use decimal precision.
4. Stock quantities cannot be negative.
5. Inactive products are excluded from the customer catalogue.
6. A product can have multiple images.
7. A product can have only one primary image.
8. Customers cannot modify product prices or inventory.
9. Product availability is calculated by the backend.

## 7. Technology

- Frontend: React + TypeScript
- Backend: Django + Django REST Framework
- Database: SQLite initially, PostgreSQL later
- Media storage: Amazon S3
- Currency: KES