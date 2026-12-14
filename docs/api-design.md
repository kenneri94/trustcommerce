# TrustCommerce API Design

frontend/src/types/product.ts

## Overview

The TrustCommerce backend uses Django REST Framework
to provide APIs consumed by the React frontend.

## Base URL

http://127.0.0.1:8000/api/

## Initial Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Check backend status |

## Response Format

The API returns JSON responses.

## Future API Modules

- Accounts API
- Products API
- Categories API
- Shopping Cart API
- Orders API
- Payments API
- Reviews API
- AI Assistant API

## Image and Media Storage

TrustCommerce will use **Amazon S3 (Simple Storage Service)** for product image and media-file storage.

### Storage responsibilities

- Django handles image uploads and validation.
- Amazon S3 stores the actual image files.
- The database stores image references associated with product records.
- React displays images using URLs provided by the backend API.

### Image upload workflow

1. Administrator selects a product image.
2. React sends the image to the Django API.
3. Django validates the uploaded file.
4. Django uploads the file to Amazon S3.
5. Django stores the image reference in the database.
6. The API returns the image URL to React.

### Planned technologies

- Amazon S3: Image storage.
- Django: Upload processing.
- `django-storages`: Django integration with cloud storage.
- `boto3`: AWS SDK for Python.

### Security considerations

- AWS credentials must be stored in environment variables, never committed to Git.
- Uploaded files must be validated.
- Bucket access should follow least-privilege principles.
- Public product images and private customer files must have appropriate access controls.

### Development approach

Local media storage may be used temporarily during early development. Amazon S3 will be integrated before deployment.