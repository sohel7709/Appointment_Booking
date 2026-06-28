# Invoice Management

## Overview
Invoice and payment management system. Handles creation, issuance, payment recording, cancellation, and soft-deletion of invoices.

## Base URL
- All endpoints are prefixed with `/invoices`
- Requires authentication with SUPER_ADMIN, CLINIC_ADMIN, or RECEPTIONIST role
- **Headers:** `Authorization: Bearer <accessToken>`

## Invoice Status Lifecycle

```
DRAFT ──► ISSUED ──► PAID
  │                    │
  ├──► CANCELLED       │
  └──► VOID ───────────┘
```

| Status | Description |
|--------|-------------|
| `DRAFT` | Initial state — editable |
| `ISSUED` | Finalized and sent to patient |
| `PAID` | Payment received in full |
| `CANCELLED` | Invoice cancelled (terminal) |
| `VOID` | Invoice voided (terminal) |

## Endpoints

### POST `/invoices`
Create a new draft invoice.

**Request Body:**
```json
{
  "clinicId": "clinic-uuid",
  "patientId": "patient-uuid",
  "appointmentId": "appointment-uuid",
  "items": [
    {
      "description": "General Consultation",
      "quantity": 1,
      "unitPrice": 500.00,
      "total": 500.00
    },
    {
      "description": "X-Ray",
      "quantity": 2,
      "unitPrice": 300.00,
      "total": 600.00
    }
  ],
  "discount": 100.00,
  "tax": 50.00,
  "notes": "Follow-up visit"
}
```

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "Invoice created successfully",
  "data": {
    "id": "invoice-uuid",
    "clinicId": "clinic-uuid",
    "patientId": "patient-uuid",
    "appointmentId": "appointment-uuid",
    "invoiceNumber": "INV-2024-0001",
    "items": [
      {
        "description": "General Consultation",
        "quantity": 1,
        "unitPrice": 500.00,
        "total": 500.00
      }
    ],
    "subtotal": 1100.00,
    "discount": 100.00,
    "tax": 50.00,
    "totalAmount": 1050.00,
    "status": "DRAFT",
    "createdAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/invoices/{id}`
Get invoice by ID.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Invoice retrieved successfully",
  "data": {
    "id": "invoice-uuid",
    "clinicId": "clinic-uuid",
    "patientId": "patient-uuid",
    "patientName": "Jane Doe",
    "appointmentId": "appointment-uuid",
    "invoiceNumber": "INV-2024-0001",
    "items": [
      {
        "description": "General Consultation",
        "quantity": 1,
        "unitPrice": 500.00,
        "total": 500.00
      }
    ],
    "subtotal": 1100.00,
    "discount": 100.00,
    "tax": 50.00,
    "totalAmount": 1050.00,
    "amountPaid": 0,
    "balanceDue": 1050.00,
    "status": "DRAFT",
    "paymentMethod": null,
    "paymentReference": null,
    "paidAt": null,
    "createdAt": "2024-06-12T10:00:00",
    "updatedAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/invoices/clinic/{clinicId}`
List invoices by clinic (paginated).

**Query Parameters:**
| Param | Default | Description |
|-------|---------|-------------|
| `page` | 0 | Page number |
| `size` | 20 | Page size |
| `sort` | createdAt,desc | Sort field and direction |

### GET `/invoices/clinic/{clinicId}/patient/{patientId}`
List invoices by patient (paginated).

### GET `/invoices/clinic/{clinicId}/status/{status}`
List invoices by status (paginated).

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `status` | InvoiceStatus enum (DRAFT, ISSUED, PAID, CANCELLED, VOID) |

### PUT `/invoices/{id}`
Update a draft invoice (only DRAFT invoices can be modified).

**Request Body:** Same as POST

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Invoice updated successfully",
  "data": { "...updated invoice object..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/invoices/{id}/issue`
Issue a draft invoice — changes status from DRAFT to ISSUED.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Invoice issued successfully",
  "data": { "...invoice with status ISSUED..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/invoices/{id}/payment`
Record a payment against an invoice.

**Request Body:**
```json
{
  "amount": 1050.00,
  "paymentMethod": "CASH",
  "paymentReference": "TXN-123456"
}
```

**Payment Methods:** CASH, CARD, UPI, BANK_TRANSFER, CHEQUE, OTHER

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Payment recorded successfully",
  "data": {
    "...invoice with status PAID...",
    "amountPaid": 1050.00,
    "balanceDue": 0,
    "paymentMethod": "CASH",
    "paymentReference": "TXN-123456",
    "paidAt": "2024-06-12T10:30:00"
  },
  "timestamp": "2024-06-12T10:30:00"
}
```

### PATCH `/invoices/{id}/cancel`
Cancel an invoice.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Invoice cancelled successfully",
  "data": { "...invoice with status CANCELLED..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### DELETE `/invoices/{id}`
Soft-delete an invoice.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Invoice deleted successfully",
  "data": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

## Internal Implementation (InvoiceService)

### create(request)
1. Validate clinic, patient, appointment exist
2. Calculate subtotal from line items (quantity × unitPrice)
3. Apply discount and tax
4. Calculate totalAmount = subtotal - discount + tax
5. Generate sequential invoice number (INV-YYYY-XXXX)
6. Create Invoice entity with DRAFT status
7. Save and return InvoiceResponse

### issueInvoice(id)
1. Find invoice by ID (throw if not found)
2. Verify status is DRAFT (throw BadRequestException otherwise)
3. Set status to ISSUED
4. Save and return

### recordPayment(id, amount, method, reference)
1. Find invoice by ID (throw if not found)
2. Verify status is ISSUED (throw BadRequestException otherwise)
3. Set amountPaid, paymentMethod, paymentReference, paidAt
4. Set status to PAID
5. Save and return

### cancel(id)
1. Find invoice by ID (throw if not found)
2. Verify not already in terminal state
3. Set status to CANCELLED
4. Save and return

## Key Files
| File | Description |
|------|-------------|
| `InvoiceController.java` | REST endpoints |
| `InvoiceService.java` | Business logic |
| `InvoiceRepository.java` | MongoDB data access |
| `InvoiceRequest.java` | Request DTO with items |
| `InvoiceResponse.java` | Response DTO |
| `InvoiceMapper.java` | Entity ↔ DTO mapping |
| `Invoice.java` | MongoDB entity/document |
| `InvoiceItem.java` | Embedded line item |
| `InvoiceStatus.java` | Status enum |