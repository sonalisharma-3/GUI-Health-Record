# GUI Health Record (GHR)

Website: https://gui-health-record.web.app

Built on FHIR R4/R5, HL7 v2, DICOMweb/DIMSE, C-CDA, CDS Hooks, SMART on FHIR, and IHE interoperability, the **GUI Health Record (GHR)** is a real, deployable clinical hospital platform spanning EHR, PACS, Digital Pathology, Pharmacy, LIS, Bed Management, Remote Patient Monitoring, Coding & Billing, Insurance/Payer, and Patient Portal workflows. Every application operates through full browser-based graphical user interfaces (GUIs) over a single shared longitudinal patient record with role-based access control, copy-on-write sandbox branching, and immutable FHIR `AuditEvent` logging.

## Components

| Component | Capabilities |
|---|---|
| **Standards and interoperability** | Built on FHIR R4/R5, HL7 v2, DICOMweb/DIMSE, C-CDA, CDS Hooks, SMART on FHIR, and IHE document sharing. |
| **Role-based access** | Fine-grained permissions for physicians, nurses, pharmacists, radiologists, pathologists, coders, patients, and insurers. |
| **EHR** | Longitudinal charts, problems, allergies, medications, vitals, clinical notes, orders, results, and inbox worklists. |
| **PACS** | Diagnostic DICOM viewer with 2D/MPR layouts, hanging protocols, calibrated measurements, structured reporting, and worklists. |
| **WSI Pathology Viewer** | Whole-slide digital pathology case accessioning, gigapixel pyramid tile viewer, tissue quantification, and sign-out reports. |
| **Pharmacy** | Verification queue with allergy, interaction, dose, and renal checks, controlled-substance dispensing, and ward views. |
| **Laboratory information system (LIS)** | Specimen collection, accessioning, delta checks, two-person verification, critical-value read-back, and HL7 logs. |
| **Bed management** | Real-time unit bed boards, admissions, transfers, discharges, isolation constraints, cleaning, and reservations. |
| **Central Station** | Remote patient monitoring (RPM) programs, connected devices, home readings, threshold alerts, and escalation actions. |
| **Scheduling and registration** | Front-desk patient registration, clinic scheduling, appointment requests, and encounter check-in workflows. |
| **Coding and billing** | ICD-10-CM/CPT coding workbenches, CMS-HCC risk adjustment, claims generation, and revenue-cycle auditing. |
| **Insurance (payer)** | Payer portal for X12 270/271 eligibility, prior authorization review, concurrent utilization management, and appeals. |
| **Patient portal** | Patient-facing record for released results, medications, imaging, appointments, refill requests, estimates, and messaging. |

## Quick Start

```bash
npm install
PORT=5200 DEMO_MODE=true node server/index.mjs
```

Open `http://localhost:5200/` in a browser and sign in with any clinical, operational, payer, or patient role.
