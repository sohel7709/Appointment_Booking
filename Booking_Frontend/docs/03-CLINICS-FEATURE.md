# Clinics Feature (Super Admin)

## Overview
The Clinics feature allows Super Admin users to manage all clinics in the system. This includes creating, viewing, editing, activating/suspending clinics, managing subscription plans, and onboarding new clinics with admin users.

## Pages
- `ClinicsListPage` (`/super-admin/clinics`) - List all clinics with search, filter, pagination
- `CreateClinicPage` (`/super-admin/clinics/new`) - Create a new clinic
- `EditClinicPage` (`/super-admin/clinics/:id/edit`) - Edit clinic details
- `ClinicDetailPage` (`/super-admin/clinics/:id`) - View clinic details and management
- `ClinicFormPage` - Shared form component for create/edit

## API Endpoints

### 1. Get All Clinics (Paginated)
**GET** `/clinics` or `/clinics/search` or `/clinics/status/{status}`

**Query Parameters:**
- `page` (number, 0-based) - Page number
- `size` (number) - Page size (default: 10)
- `name` (string, for search) - Filter by clinic name
- `status` (string, for status filter) - Filter by status (e.g., ACTIVE, TRIAL)

**Note:** The frontend converts 1-based page to 0-based for backend compatibility.

**Response (Spring Page format):**
```json
{
  "success": true,
  "message": "Clinics retrieved",
  "data": {
    "content": [
      {
        "id": "string",
        "name": "string",
        "email": "string",
        "phone": "string",
        "address": {
          "street": "string",
          "city": "string",
          "state": "string",
          "zipCode": "string",
          "country": "string"
        },
        "logo": "string (optional)",
        "banner": "string (optional)",
        "description": "string (optional)",
        "workingHours": [
          {
            "dayOfWeek": "number (0-6)",
            "startTime": "string",
            "endTime": "string",
            "isOpen": "boolean"
          }
        ],
        "isActive": "boolean",
        "subscriptionPlan": {
          "id": "string",
          "name": "string",
          "description": "string",
          "price": "number",
          "features": ["string"],
          "maxDoctors": "number",
          "maxAppointmentsPerMonth": "number",
          "isActive": "boolean"
        },
        "createdAt": "string (ISO 8601)",
        "updatedAt": "string (ISO 8601)"
      }
    ],
    "number": "number (0-based page)",
    "size": "number",
    "totalElements": "number",
    "totalPages": "number",
    "first": "boolean",
    "last": "boolean"
  }
}
```

### 2. Get Clinic By ID
**GET** `/clinics/{id}`

**Response:** Single Clinic object (same structure as above, wrapped in ApiResponse)

### 3. Create Clinic
**POST** `/clinics`

**Request Body:**
```json
{
  "clinicName": "string",
  "email": "string",
  "phone": "string",
  "address": "string | object (optional)",
  "description": "string (optional)",
  "logo": "string (optional)",
  "banner": "string (optional)",
  "subscriptionPlan": "string (optional)"
}
```

**Note:** The frontend transforms `name` → `clinicName` and `plan`/`subscriptionPlan` → `subscriptionPlan` before sending.

**Response:** Created Clinic object

### 4. Update Clinic
**PUT** `/clinics/{id}`

**Request Body:** Same as Create Clinic

**Response:** Updated Clinic object

### 5. Update Clinic Plan
**PATCH** `/clinics/{id}/plan?plan={planName}`

**Query Parameters:** `plan` (string)

**Response:** Updated Clinic object

### 6. Activate Clinic
**PATCH** `/clinics/{id}/activate`

**Response:** Updated Clinic object (isActive: true)

### 7. Suspend Clinic
**PATCH** `/clinics/{id}/suspend`

**Response:** Updated Clinic object (isActive: false)

### 8. Delete Clinic
**DELETE** `/clinics/{id}`

**Response:** No content (204)

### 9. Onboard Clinic
**POST** `/admin/clinics/onboard`

**Request Body:**
```json
{
  "firstName": "string",
  "lastName": "string",
  "adminEmail": "string",
  "adminPassword": "string"
}
```

**Response:** Created Clinic object

## Frontend Hooks

### Queries
| Hook | Type | Purpose |
|------|------|---------|
| `useClinics(params)` | Query | Get paginated clinic list with search/status filters |
| `useClinic(id)` | Query | Get single clinic by ID |

### Mutations
| Hook | Purpose | On Success |
|------|---------|------------|
| `useCreateClinic()` | Create new clinic | Invalidates clinics list |
| `useUpdateClinic()` | Update clinic | Invalidates clinics list + updates cache for clinic detail |
| `useUpdateClinicPlan()` | Update subscription plan | Invalidates clinics list + updates cache |
| `useActivateClinic()` | Activate clinic | Invalidates clinics list + updates cache |
| `useSuspendClinic()` | Suspend clinic | Invalidates clinics list + updates cache |
| `useDeleteClinic()` | Delete clinic | Invalidates clinics list |
| `useOnboardClinic()` | Create clinic + admin in one step | Invalidates clinics list + updates cache |

## Data Normalization

The frontend normalizes clinic data from the backend to handle various response shapes:

1. **Status/Active:** Derives `isActive` from `status` field if `isActive` is not present (ACTIVE or TRIAL = true)
2. **Subscription Plan:** If received as a string ID, wraps it into a full `SubscriptionPlan` object
3. **Address:** If received as a string, converts to structured `Address` object with street filled in

## Types

```typescript
interface Clinic {
  id: string
  name: string
  email: string
  phone: string
  address: Address
  logo?: string
  banner?: string
  description?: string
  workingHours: WorkingHours[]
  isActive: boolean
  subscriptionPlan?: SubscriptionPlan
  createdAt: string
  updatedAt: string
}

interface Address {
  street: string
  city: string
  state: string
  zipCode: string
  country: string
}

interface WorkingHours {
  dayOfWeek: number
  startTime: string
  endTime: string
  isOpen: boolean
}

interface SubscriptionPlan {
  id: string
  name: string
  description: string
  price: number
  features: string[]
  maxDoctors: number
  maxAppointmentsPerMonth: number
  isActive: boolean
}