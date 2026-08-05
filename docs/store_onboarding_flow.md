# SmartStock ERP - Store Onboarding Flow & Governance Model

## 1. Overview

This specification details the enterprise store onboarding workflow for SmartStock ERP. To enforce governance and prevent unauthorized facility creation, Warehouse Managers cannot directly create stores. They submit formal requests that progress through an Admin approval gate before proceeding to operational provisioning.

---

## 2. Request Lifecycle (State Machine)

```
       [ Draft ]
           │
           ▼
     [ Submitted ] ◄─────────────────┐
           │                         │
           ▼                         │
    [ Under Review ]                 │
           │                         │
   ┌───────┼──────────────┐          │
   ▼       ▼              ▼          │
[Reject] [Approve] [Need More Info] ──┘
           │
           ▼
  [Pending Onboarding]
           │
           ▼
     [In Progress]
           │
           ▼
      [Completed]

```

---

## 3. Step-by-Step Operational Workflow

### Step 1: Identify Need & Initiate Request

* **Actor:** Warehouse Manager (`Role ID = 5`)
* **Action:** Navigates to dashboard and selects **Request New Store** instead of direct creation.
* **Context:** Used when operational boundaries expand (e.g., *Hyderabad WH requires a dedicated pickup point to cover a >25km radius*).

### Step 2: Form Submission

* **Data Fields Captured:**
* **Basic Info:** Store Name, Store Type, Business Type, Description.
* **Contact Details:** Contact Person, Phone, Email.
* **Location:** Address, City, State, Country, Pincode, Latitude, Longitude.
* **Planning:** Target Opening Date, Proposed Store Manager (Optional), Business Justification.


* **Database Target:** `t_store_onboarding_request`
* **Initial State:** `Submitted` (`Status ID: 2`)
* **Tracking:** Generates tracking ID (e.g., `SOR-000031`).

### Step 3: Admin Notification & Triage

* **Actor:** Admin / Master Admin
* **Dashboard View:** `Pending Approvals`
* **System Action:** Metric counter increments (`Submitted: +1`).

### Step 4 & 5: Review & Decision

* **Actor:** Admin
* **Verification Checks:** Store Name, Address validation, Duplicate Store check, Contact validity, Warehouse alignment, and Business Need.
* **Decision Paths:**
1. **Request Information:** Sets status to `Need More Info` (`Status ID: 4`). Prompts manager to attach docs/lease agreements. Manager resubmits $\rightarrow$ resets to `Submitted`.
2. **Reject:** Sets status to `Rejected` (`Status ID: 8`) with mandatory reason code (e.g., *Duplicate store exists*). Workflow ends.
3. **Approve:** Sets status to `Approved` (`Status ID: 5`). Automatically queues request to `Pending Onboarding`.



### Step 6 & 7: Operational Provisioning

* **Actor:** Admin / Master Admin
* **Action:** Selects request from `Pending Onboarding` queue and clicks **Start Onboarding**.
* **System Action:** Pre-fills request data automatically.
* **Admin Input:** Configures system parameters:
* Store Code (e.g., `STR-00012`)
* Operating Hours, GSTIN, Payment Gateways, Delivery Radius, System Credentials, Visibility Settings.



### Step 8 & 9: Entity Creation & Assignment

* **Action:** Admin selects **Complete Onboarding**.
* **Database Action:**
* Executes `INSERT INTO t_stores`
* Updates `t_store_onboarding_request` to `Completed` (`Status ID: 7`).
* Binds store via `warehouse_id`.


* **Outcome:** Store becomes globally active and linked to the designated parent warehouse.

### Step 10: Store Operations

* **Actor:** Warehouse Manager
* **Scope:** Gains management privileges (Staff, Inventory, Orders, Categories) strictly for the newly assigned child store(s).

---

## 4. Responsibility Matrix (RACI)

| Stage | Responsible Role | Key System Action |
| --- | --- | --- |
| **Raise Store Request** | Warehouse Manager | Insert into `t_store_onboarding_request` |
| **Edit Requested Info** | Warehouse Manager | Update request payload |
| **Review & Triage** | Admin | Inspect metrics & duplicates |
| **Approve / Reject** | Admin | State transition trigger |
| **Start Onboarding** | Admin | Pre-fill store setup form |
| **Create Store** | Admin | Execute `INSERT INTO t_stores` |
| **Store Assignment** | System | Bind entity via `warehouse_id` |
| **Operational Control** | Warehouse Manager | Scoped CRUD operations |

---
