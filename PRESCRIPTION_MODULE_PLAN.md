# ClinicFlow — Prescription Module Plan

> Detailed implementation plan for the digital prescription feature: drug autocomplete from 253,000 Indian medicines, structured prescription builder, branded PDF generation, and WhatsApp delivery.

---

## Context & Problem

Doctors currently complete appointments with only free-text `diagnosis` and `treatment` fields on the `Appointment` entity. There is:
- No structured medicine list
- No dosage / frequency / duration per drug
- No PDF prescription
- No way to send a prescription to the patient digitally

This module adds a full digital prescription system that plugs into the existing appointment completion flow.

---

## Drug Data Source

### Indian Medicine Dataset (Primary)
- **Repo:** `github.com/junioralive/Indian-Medicine-Dataset`
- **Size:** 253,973 Indian medicines (brand-wise)
- **Fields:** `product_id`, `name`, `price` (₹), `is_discontinued`, `manufacturer_name`, `type`, `pack_size`, `composition1`, `composition2`
- **Format:** JSON + CSV — directly importable into MongoDB

### Indian Medicine MCP Server (Reference)
- **Repo:** `github.com/nowitsidb/INDIAN_MEDICINE_MCP_SERVER`
- 15 endpoints: fuzzy search, composition search, alternative suggestions, price comparison
- Uses `SequenceMatcher` fuzzy matching (configurable 0.6 threshold)

### Strategy: Self-Host in MongoDB
Download dataset once → import 253k medicines into a global `drug_catalog` MongoDB collection → text index on `name` + `composition`.

**Why self-host:**
- No external API dependency or rate limits
- Fastest search (MongoDB native text index)
- Extendable (can add custom/generic drugs per clinic)
- Works offline / in air-gapped envs

---

## Complete Prescription Flow

```
Doctor opens appointment (CONFIRMED status)
      ↓
Clicks "Complete & Prescribe"
      ↓
Prescription Builder Dialog (tabbed):
  Tab 1 — Clinical Summary
    • Diagnosis (existing textarea)
    • Treatment provided (existing textarea)
  Tab 2 — Prescription (NEW)
    • [+ Add Medicine]:
        - Drug name (autocomplete → drug_catalog)
        - Dosage (e.g. "500mg", "1 tablet")
        - Frequency (Once/Twice/Thrice/4x daily / SOS / Other)
        - Duration (e.g. "5 days", "1 week")
        - Instructions (e.g. "After food")
    • General Advice (textarea)
    • Follow-up (existing: 3d / 7d / 15d / 30d)
  Footer:
    [Complete without Rx]    [Save & Send Prescription]
      ↓ (on Save)
Backend:
  1. Save Prescription document to MongoDB
  2. Update Appointment → COMPLETED
  3. Generate branded PDF (iText 7)
  4. Send PDF via WhatsApp to patient mobile
  5. Trigger existing follow-up WhatsApp sequence
      ↓
Patient WhatsApp:
  "Dear John, here is your prescription from Sunrise Dental.
   Download: [link]   — Sunrise Dental"
```

---

## Backend Implementation

### 1. New Global Collection: `drug_catalog`

```java
// module/drug/entity/DrugCatalog.java
@Document(collection = "drug_catalog")
public class DrugCatalog {
    @Id
    String id;

    @TextIndexed(weight = 3)
    String name;             // "Paracetamol 500mg Tablet"

    @TextIndexed(weight = 2)
    String composition;      // "Paracetamol (500 mg)"

    String manufacturer;
    String packSize;         // "10 tablets", "30 ml"
    Double priceInr;
    boolean discontinued;
    String type;             // "allopathy", "ayurveda"
}
```

MongoDB text index: `{ name: "text", composition: "text" }` with weights 3:2.

**Seeder (one-time on startup):**
```java
// module/drug/seeder/DrugCatalogSeeder.java
// Runs if drug_catalog collection is empty
// Reads medicines.json from classpath (src/main/resources/data/)
// Batch inserts in chunks of 5,000
// Elapsed: ~30 seconds first run, never again
```

### 2. Drug Search Endpoint

```
GET /drugs/search?q=amoxici&limit=10
```

- MongoDB `$text` search on `drug_catalog`
- Falls back to prefix regex if text search returns < 3 results
- Returns only non-discontinued medicines
- No auth required (accessible to all clinic roles)

**Response:**
```json
[
  {
    "name": "Amoxicillin 500mg Capsule",
    "composition": "Amoxicillin (500 mg)",
    "packSize": "10 capsules",
    "priceInr": 45.50,
    "manufacturer": "Cipla Ltd"
  }
]
```

**Files:**
```
module/drug/controller/DrugSearchController.java
module/drug/service/DrugSearchService.java
module/drug/repository/DrugCatalogRepository.java
module/drug/entity/DrugCatalog.java
module/drug/seeder/DrugCatalogSeeder.java
```

### 3. New Collection: `prescriptions`

```java
// module/prescription/entity/Prescription.java
@Document(collection = "prescriptions")
@CompoundIndex(def = "{'clinicId': 1, 'patientId': 1}")
public class Prescription extends Auditable {
    @Id
    String id;

    @Indexed String clinicId;

    @Indexed(unique = true)
    String appointmentId;    // 1:1 with Appointment

    @Indexed String patientId;
    String doctorId;

    // Denormalized for PDF generation
    String doctorName;
    String patientName;
    String patientMobile;    // for WhatsApp delivery
    int    patientAge;       // computed from Patient.dob
    String patientGender;

    LocalDate prescriptionDate;

    String diagnosis;        // copied from CompleteAppointmentRequest
    List<PrescribedMedicine> medicines;
    String advice;           // general instructions
    LocalDate followUpDate;  // today + followUpDays

    // Delivery
    String pdfUrl;
    boolean sentViaWhatsApp;
    LocalDateTime whatsappSentAt;

    // Human-readable reference
    String rxReference;      // "RX-20260628-A1B2C3"
}
```

```java
// Embedded — no separate collection
public class PrescribedMedicine {
    String drugName;         // "Amoxicillin 500mg Capsule"
    String composition;      // "Amoxicillin (500 mg)"
    String dosage;           // "500mg", "1 tablet", "5ml"
    String frequency;        // "Twice daily", "3x/day", "SOS"
    String duration;         // "5 days", "1 week", "As needed"
    String instructions;     // "After food", "Before sleep", "With warm water"
}
```

### 4. Prescription API Endpoints

```
POST   /appointments/{id}/prescription     Create prescription + complete appointment
GET    /appointments/{id}/prescription     Get prescription for an appointment
GET    /patients/{id}/prescriptions        Patient prescription history (paginated)
GET    /prescriptions/{id}                 Get single prescription
GET    /prescriptions/{id}/pdf             Download PDF (streams response)
```

**Files:**
```
module/prescription/controller/PrescriptionController.java
module/prescription/service/PrescriptionService.java
module/prescription/service/PdfGenerationService.java
module/prescription/dto/PrescriptionRequest.java
module/prescription/dto/PrescriptionResponse.java
module/prescription/dto/PrescribedMedicineDto.java
module/prescription/mapper/PrescriptionMapper.java
module/prescription/repository/PrescriptionRepository.java
```

**`PrescriptionService.create()` flow:**
1. Validate appointment exists, belongs to `clinicId`, status is `CONFIRMED`
2. Fetch `Clinic` (for PDF branding: name, logo, phone, address)
3. Fetch `User` (doctor name, qualification, reg number)
4. Fetch `Patient` (name, mobile, age, gender)
5. Build `Prescription` document → save to MongoDB
6. Call `AppointmentService.complete()` → sets `status = COMPLETED`, `diagnosis`, `followUpDays`
7. Async: `PdfGenerationService.generate(prescription)` → returns PDF bytes / URL
8. Async: `WhatsAppNotificationService.onPrescriptionReady(prescription, pdfUrl)`

### 5. PDF Generation (iText 7)

**Maven dependency:**
```xml
<dependency>
  <groupId>com.itextpdf</groupId>
  <artifactId>itext7-core</artifactId>
  <version>7.2.7</version>
</dependency>
```

**PDF Layout:**
```
┌─────────────────────────────────────────────────────────┐
│  [Clinic Logo]      SUNRISE DENTAL CLINIC               │
│                     📞 +91-98765-43210                  │
│                     📍 123 MG Road, Mumbai 400001       │
├─────────────────────────────────────────────────────────┤
│  PRESCRIPTION                        Date: 28 Jun 2026  │
│  Ref: RX-20260628-A1B2C3                                │
├─────────────────────────────────────────────────────────┤
│  Patient: John Doe        Age: 34 yrs    Gender: M      │
│  Mobile: +91-98765-43210                                │
├─────────────────────────────────────────────────────────┤
│  Diagnosis:                                             │
│  Acute pulpitis on tooth #36                            │
├─────────────────────────────────────────────────────────┤
│  Rx                                                     │
│  ┌──────────────────┬────────┬──────────┬────────────┐  │
│  │ Medicine         │ Dose   │ Frequency│ Duration   │  │
│  ├──────────────────┼────────┼──────────┼────────────┤  │
│  │ Amoxicillin 500mg│ 1 cap  │ 3x daily │ 5 days     │  │
│  │ (after food)     │        │          │            │  │
│  ├──────────────────┼────────┼──────────┼────────────┤  │
│  │ Ibuprofen 400mg  │ 1 tab  │ Twice    │ 3 days     │  │
│  │ (with food, SOS) │        │ daily    │            │  │
│  └──────────────────┴────────┴──────────┴────────────┘  │
├─────────────────────────────────────────────────────────┤
│  Advice: Avoid cold water. Rinse with warm saline.      │
│  Follow-up: 7 days (05 Jul 2026)                        │
├─────────────────────────────────────────────────────────┤
│  Dr. Priya Sharma                                       │
│  BDS, MDS (Endodontics)  |  Reg. No: MH-12345          │
│                                                         │
│  [Signature placeholder / digital stamp]                │
└─────────────────────────────────────────────────────────┘
```

PDF is generated in memory → stored as file or served inline. For V1: serve from backend endpoint. For V2: upload to cloud storage (S3/GCS), store URL in `Prescription.pdfUrl`.

### 6. WhatsApp Delivery

Add to `WhatsAppNotificationType` enum:
```java
PRESCRIPTION_READY
```

Add to `WhatsAppNotificationService`:
```java
public void onPrescriptionReady(Prescription rx, String pdfDownloadUrl) {
    // Template variables: patientName, clinicName, pdfUrl
    // Sent to: rx.getPatientMobile()
    // Check: whatsappOptIn = true on Patient (existing guard)
}
```

---

## Frontend Implementation

### 1. Drug Search Input Component

**File:** `src/components/forms/DrugSearchInput.tsx`

- Text input with 300ms debounce
- Calls `GET /drugs/search?q={query}` via React Query
- Dropdown shows: medicine name (bold) + composition (muted) + price
- On select: auto-fills `drugName` + `composition` in the medicine row
- "Add as custom" option if drug not in DB (free-text fallback)

### 2. Medicine Row Component

**File:** `src/components/prescription/MedicineRow.tsx`

Fields per row:
```
[Drug Search Input          ] [Dosage   ] [Frequency ▼] [Duration  ] [Instructions  ] [×]
"Amoxicillin 500mg Capsule"   "1 capsule"  "3x daily"    "5 days"     "After food"
```

Frequency dropdown options:
- Once daily / Twice daily / Thrice daily / Four times daily / SOS / Every 8 hours / Every 12 hours / Other

### 3. Prescription Builder

**File:** `src/components/prescription/PrescriptionBuilder.tsx`

- Manages list of `MedicineRow` components
- [+ Add Medicine] button adds empty row
- General Advice textarea at bottom
- Preview summary: "3 medicines prescribed"

### 4. Extended Complete Dialog in DoctorAppointmentsPage

**File:** `src/features/pages/doctor/DoctorAppointmentsPage.tsx` (modified)

Current "Complete" dialog has: `diagnosis`, `treatment`, `followUpDays`.

**New tabbed layout:**
```
┌─ Clinical Summary ──────────────────────────────────────┐
│  Diagnosis *                                            │
│  [                                              ]       │
│  Treatment provided                                     │
│  [                                              ]       │
└─────────────────────────────────────────────────────────┘
┌─ Prescription ──────────────────────────────────────────┐
│  Medicines                                              │
│  [DrugSearchInput] [Dose] [Freq] [Duration] [Instruct]  │
│  [+] Add Medicine                                       │
│                                                         │
│  General Advice                                         │
│  [                                              ]       │
│                                                         │
│  Follow-up:  ○ 3d  ○ 7d  ○ 15d  ○ 30d  ○ None         │
└─────────────────────────────────────────────────────────┘

  [Complete without Prescription]   [Save & Send Prescription]
```

### 5. New Pages

**`src/features/pages/prescription/PrescriptionViewPage.tsx`**
- Route: `/appointments/:id/prescription`
- Shows prescription in printable/shareable layout
- [Download PDF] button → calls `GET /prescriptions/{id}/pdf`
- [Print] button

**Patient Prescriptions Tab (inside `PatientProfilePage.tsx`)**
- New tab: "Prescriptions"
- Table: Date | Doctor | # Medicines | Diagnosis | [View] [Download]
- Calls `GET /patients/{id}/prescriptions`

### 6. New API Hooks

**File:** `src/services/queries/usePrescriptions.ts`

```typescript
useDrugSearch(query: string)
  → GET /drugs/search?q={query}  (enabled when query.length >= 2)

useCreatePrescription()
  → POST /appointments/{id}/prescription

useGetPrescription(appointmentId: string)
  → GET /appointments/{id}/prescription

usePatientPrescriptions(patientId: string)
  → GET /patients/{id}/prescriptions

usePrescriptionPdf(prescriptionId: string)
  → GET /prescriptions/{id}/pdf
```

### 7. New Routes

```typescript
// src/app/router/index.tsx — add:
{ path: '/appointments/:id/prescription', element: <PrescriptionViewPage /> }
```

### 8. New API Endpoint Constants

```typescript
// src/services/api/client.ts — add:
DRUGS: {
  SEARCH: '/drugs/search',
},
PRESCRIPTIONS: {
  BY_APPOINTMENT: (id: string) => `/appointments/${id}/prescription`,
  BY_PATIENT: (patientId: string) => `/patients/${patientId}/prescriptions`,
  BY_ID: (id: string) => `/prescriptions/${id}`,
  PDF: (id: string) => `/prescriptions/${id}/pdf`,
},
```

---

## Drug Data Seeding

```
Step 1: Download dataset
  URL: github.com/junioralive/Indian-Medicine-Dataset
  File: medicines.json (or CSV)
  Place in: Booking-SaaS/src/main/resources/data/medicines.json

Step 2: DrugCatalogSeeder.java runs on startup
  - Check: if drug_catalog.count() == 0 → seed
  - Read JSON with Jackson ObjectMapper
  - Map to DrugCatalog entities
  - Batch insertAll in chunks of 5,000 (53 batches for 253k records)
  - Create MongoDB text index on { name, composition }
  - Duration: ~30 seconds on first run

Step 3: Verify
  curl "http://localhost:8080/drugs/search?q=paracetamol"
  → Should return Paracetamol variants with compositions
```

---

## All Files to Create / Modify

### New Backend Files
```
module/drug/
├── entity/DrugCatalog.java
├── repository/DrugCatalogRepository.java
├── service/DrugSearchService.java
├── controller/DrugSearchController.java
└── seeder/DrugCatalogSeeder.java

module/prescription/
├── entity/Prescription.java
├── entity/PrescribedMedicine.java        (embedded in Prescription)
├── dto/PrescriptionRequest.java
├── dto/PrescriptionResponse.java
├── dto/PrescribedMedicineDto.java
├── mapper/PrescriptionMapper.java
├── repository/PrescriptionRepository.java
├── service/PrescriptionService.java
├── service/PdfGenerationService.java
└── controller/PrescriptionController.java
```

### Modified Backend Files
```
pom.xml                                   → add iText 7 dependency
common/enums/WhatsAppNotificationType.java → add PRESCRIPTION_READY
module/whatsapp/service/WhatsAppNotificationService.java → add onPrescriptionReady()
src/main/resources/data/medicines.json    → new data file (drug dataset)
```

### New Frontend Files
```
src/components/forms/DrugSearchInput.tsx
src/components/prescription/MedicineRow.tsx
src/components/prescription/PrescriptionBuilder.tsx
src/features/pages/prescription/PrescriptionViewPage.tsx
src/services/queries/usePrescriptions.ts
src/types/prescription.ts
```

### Modified Frontend Files
```
src/features/pages/doctor/DoctorAppointmentsPage.tsx   → extended Complete dialog
src/features/pages/receptionist/PatientProfilePage.tsx  → add Prescriptions tab
src/app/router/index.tsx                                → new prescription route
src/services/api/client.ts                              → DRUGS + PRESCRIPTIONS endpoints
src/types/index.ts                                      → export prescription types
```

---

## Estimated Build Time

| Phase | Work | Days |
|---|---|---|
| A | Drug data — entity, seeder, search API | 1 day |
| B | Prescription backend — entity, service, PDF, controller | 2 days |
| C | Frontend — DrugSearchInput, MedicineRow, Builder, dialog extension | 2 days |
| D | Patient history tab, PrescriptionViewPage, routes | 1 day |
| **Total** | | **~6 developer days** |

---

## Testing Checklist

- [ ] `GET /drugs/search?q=paracetamol` → returns Paracetamol variants with composition + price
- [ ] `GET /drugs/search?q=amox` → fuzzy match returns Amoxicillin products
- [ ] Drug search input shows autocomplete dropdown in UI within 300ms
- [ ] Doctor fills prescription in Complete dialog → POST creates Prescription document in MongoDB
- [ ] Appointment status changes to `COMPLETED` on prescription save
- [ ] PDF generates correctly: clinic logo, doctor name, patient details, medicines table, follow-up date
- [ ] `GET /prescriptions/{id}/pdf` streams the PDF file
- [ ] Patient with `whatsappOptIn=true` receives WhatsApp message within 60s
- [ ] Patient with `whatsappOptIn=false` does NOT receive WhatsApp (prescription still saved)
- [ ] Patient profile → Prescriptions tab shows all past prescriptions
- [ ] "Complete without Rx" button still works (existing flow unaffected)
- [ ] Free-text drug name works if drug not found in catalog
- [ ] Prescription PDF prints cleanly on A4

---

## Sources

- Indian Medicine Dataset: [github.com/junioralive/Indian-Medicine-Dataset](https://github.com/junioralive/Indian-Medicine-Dataset) (253,973 medicines, JSON/CSV)
- Indian Medicine MCP Server: [github.com/nowitsidb/INDIAN_MEDICINE_MCP_SERVER](https://github.com/nowitsidb/INDIAN_MEDICINE_MCP_SERVER) (15 search endpoints, fuzzy matching)
- iText 7: [itextpdf.com](https://itextpdf.com) (Java PDF library, Community edition)
- E-prescription best practices: [tateeda.com](https://tateeda.com/blog/e-prescription-software-development-the-complete-guide)
- 92% of prescribers use e-prescription by 2025: [drlogy.com](https://www.drlogy.com/plus/emr-software-electronic-prescriptions)
