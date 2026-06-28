# Services Feature

## Overview
The Services feature allows Clinic Admin users to manage services offered by their clinic. Services represent medical procedures or consultations with defined duration, price, and category. The feature supports CRUD operations, activation/deactivation, and category-based filtering.

## Pages
- `ServiceListPage` (`/clinic-admin/services`) - List all services with search, category filter, pagination
- `CreateServicePage` (`/clinic-admin/services/new`) - Create a new service
- `EditServicePage` (`/clinic-admin/services/:id/edit`) - Edit an existing service

## API Endpoints

### 1. Get All Services (Paginated)
**GET** `/services`

**Query Parameters:**
- `page` (number, 0-based) - Page number
- `size` (number) - Page size
- `search` (string) - Search by name
- `category` (string) - Filter by category
- `isActive` (boolean) - Filter by active status

**Response (Spring Page format):**
```json
{
  "success": true,
  "message": "Services retrieved",
  "data": {
    "content": [
      {
        "id": "string",
        "name": "string",
        "description": "string | null",
        "category": "string | null",
        "duration": "number (minutes)",
        "price": "number",
        "isActive": "boolean",
        "clinicId": "string | null",
        "createdAt": "string (ISO 8601)",
        "updatedAt": "string (ISO 8601)"
      }
    ],
    "number": "number",
    "size": "number",
    "totalElements": "number",
    "totalPages": "number",
    "first": "boolean",
    "last": "boolean"
  }
}
```

### 2. Get Service By ID
**GET** `/services/{id}`

**Response:** Single Service object

### 3. Create Service
**POST** `/services`

**Request Body:**
```json
{
  "name": "string",
  "description": "string (optional)",
  "category": "string (optional)",
  "duration": "number (minutes)",
  "price": "number"
}
```

**Response:** Created Service object

### 4. Update Service
**PUT** `/services/{id}`

**Request Body:**
```json
{
  "name": "string",
  "description": "string (optional)",
  "category": "string (optional)",
  "duration": "number (minutes)",
  "price": "number"
}
```

**Response:** Updated Service object

### 5. Activate/Deactivate Service
**PATCH** `/services/{id}`

**Request Body:**
```json
{
  "isActive": "boolean"
}
```

**Response:** Updated Service object

### 6. Delete Service
**DELETE** `/services/{id}`

**Response:** No content (204)

## Frontend Hooks

### Queries
| Hook | Type | Purpose |
|------|------|---------|
| `useServices(params)` | Query | Get paginated service list with filters |
| `useService(id)` | Query | Get single service by ID |

### Mutations
| Hook | Purpose | On Success |
|------|---------|------------|
| `useCreateService()` | Create new service | Invalidates services list |
| `useUpdateService()` | Update service | Invalidates services list + updates cache for service detail |
| `useActivateService()` | Activate a service | Invalidates services list + updates cache |
| `useDeactivateService()` | Deactivate a service | Invalidates services list + updates cache |
| `useDeleteService()` | Delete a service | Invalidates services list |

## Types

```typescript
interface Service {
  id: string
  name: string
  description?: string
  category?: string
  duration: number // in minutes
  price: number
  isActive: boolean
  clinicId?: string
  createdAt: string
  updatedAt: string
}

interface CreateServiceData {
  name: string
  description?: string
  category?: string
  duration: number
  price: number
}

interface UpdateServiceData extends CreateServiceData {
  id: string
}