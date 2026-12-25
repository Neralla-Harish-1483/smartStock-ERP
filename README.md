# SmartStock-ERP

## Overview

SmartStock-ERP is a full-stack application built using:

* **Frontend:** Angular
* **Backend:** FastAPI (Python)
* **Database:** PostgreSQL

---

# Project Structure

```text
SmartStock-ERP
│
├── frontend-angular
│
├── backend-fastapi
│
├── mobile-react-native
│
├── database
│
└── README.md
```

---

## Prerequisites

Ensure the following software is installed:

- Node.js (v20 or later recommended)
- npm
- Angular CLI
- Python 3.x
- PostgreSQL
- Git

---


# Initial Project Setup

After cloning the repository, install the frontend dependencies.

```bash
cd frontend-angular
npm install
```

The project uses **Husky** and **Commitlint** to enforce commit message conventions.

During `npm install`, Git hooks are installed automatically.

Verify the installation:

```bash
git config core.hooksPath
```

Expected output:

```text
.husky/_
```



# Running the Frontend (Angular)

### Step 1

Open the project folder in **Visual Studio Code**.

### Step 2

Open a new terminal.

### Step 3

Navigate to the Angular project.

```bash
cd frontend-angular
```

### Step 4

Start the Angular development server.

```bash
ng serve
```

or

```bash
ng s
```

### Application URL

```text
http://localhost:4200
```

---

# Running the Backend (FastAPI)

Open a **second terminal** inside VS Code.

Navigate to the backend folder.

```bash
cd backend-fastapi
```

---

## Activate Python Virtual Environment

### Ubuntu / Linux

```bash
source venv/bin/activate
```

After activation, the terminal will look similar to:

```text
(venv) user@ubuntu:~/SmartStock-ERP/backend-fastapi$
```

---

### Windows (Command Prompt)

```cmd
venv\Scripts\activate
```

---

### Windows (PowerShell)

```powershell
.\venv\Scripts\Activate.ps1
```

After activation, the terminal will look similar to:

```text
(venv) C:\Projects\SmartStock-ERP\backend-fastapi>
```

---

## Start the FastAPI Server

Run:

```bash
python -m uvicorn app.main:app --reload
```

Run this command from the `backend-fastapi` folder.

### API URL

```text
http://localhost:8000
```

### Swagger Documentation

```text
http://localhost:8000/docs
```

On backend startup, SQLAlchemy creates any missing tables defined by the backend
models in the `smartstock` PostgreSQL schema. The configured database must
already exist, and the database user needs permission to create the schema and
tables.

The backend initializes the approval-status rows at startup. Manufacturer
requests use the active `Pending` status, and onboarding uses `Approved`;
application code resolves these statuses by name rather than assuming fixed IDs.

The Master Data screen stores reusable dropdown lists in `t_mastertypes` and
their linked options in `t_masters`. Use `/mastertypes` to list or create types
and `/masters?master_type_id=<id>` to list options for a type; `POST /masters`
adds an option to that type. The Manufacturer Type dropdown uses active items
from the `Manufacturer Type` master, and manufacturer records reference those
items through `t_manufacturers.manufacturer_type_id`.

Category type options are maintained as items under the `Category Type` master
type. Existing category type values are copied from the legacy category type
table into this master type during backend startup. Category comments are saved
in the category remarks field.
Category GST options are maintained as items under the `GST Percentage` master
type. Existing rates are copied from the legacy GST-rates table and category
records during backend startup. To add common sample rates, run
[`seed_gst_percentage_master.sql`](./DataBase-Tables/tables/seed_gst_percentage_master.sql)
after the backend has initialized the `smartstock` schema and master tables. To add common sample rates, run

Category default units are maintained as items under the `Unit` master type.
Existing unit options and units used by categories are copied during backend
startup. To add common sample units, run
[`seed_unit_master.sql`](./DataBase-Tables/tables/seed_unit_master.sql) after
the backend has initialized the `smartstock` schema and master tables. To add common sample rates, run
[`seed_gst_percentage_master.sql`](./DataBase-Tables/tables/seed_gst_percentage_master.sql)
after the backend has initialized the `smartstock` schema and master tables.

To add sample Category Type values to the PostgreSQL database, run
[`seed_category_type_master.sql`](./DataBase-Tables/tables/seed_category_type_master.sql)
after the backend has initialized the `smartstock` schema and master tables.
The seed can be run repeatedly without duplicating its values.

To add sample parent categories and subcategories for manufacturer brand
selection, run
[`seed_category_hierarchy.sql`](./DataBase-Tables/tables/seed_category_hierarchy.sql)
after the backend has initialized the `smartstock` schema and category table.
The seed can be run repeatedly without duplicating its categories.

To create the initial master account and email it a generated temporary
password, run this once from `backend-fastapi` after configuring the database
and mail settings:

```powershell
python -m app.create_master_user nerallaharish18@gmail.com Harish Neralla
```

To email a fresh temporary password for an existing master account, append
`--reset-existing` to the same command.

When a master account is checked on the login screen, the backend generates a
new temporary password, updates its stored hash, and emails the password. Each
new email check replaces the previous temporary password. If delivery fails,
the existing password remains unchanged.

---

# Running Both Applications

## Terminal 1 (Angular)

```bash
cd frontend-angular

ng s
```

Runs at:

```text
http://localhost:4200
```

---

## Terminal 2 (FastAPI)

### Ubuntu

```bash
cd backend-fastapi

source venv/bin/activate

python -m uvicorn app.main:app --reload
```

### Windows

```cmd
cd backend-fastapi

venv\Scripts\activate

python -m uvicorn app.main:app --reload
```

Runs at:

```text
http://localhost:8000
```

---

# Default Development URLs

| Application      | URL                        |
| ---------------- | -------------------------- |
| Angular Frontend | http://localhost:4200      |
| FastAPI Backend  | http://localhost:8000      |
| FastAPI Swagger  | http://localhost:8000/docs |

---

# Development Workflow

1. Clone the repository.

```bash
git clone <repository-url>
```

2. Navigate to the project.

```bash
cd SmartStock-ERP
```

3. Install frontend dependencies.

```bash
cd frontend-angular
npm install
```

4. Open the project in Visual Studio Code.

5. Start the Angular application.

```bash
ng serve
```

6. Open a second terminal.

7. Navigate to the backend.

```bash
cd backend-fastapi
```

8. Activate the Python virtual environment.

Ubuntu:

```bash
source venv/bin/activate
```

Windows:

```cmd
venv\Scripts\activate
```

9. Start FastAPI.

```bash
python -m uvicorn app.main:app --reload
```

10. Open:

- Angular: http://localhost:4200
- FastAPI: http://localhost:8000
- Swagger: http://localhost:8000/docs

# Git Commit Convention

This project enforces commit message validation using **Husky** and **Commitlint**.

### Allowed

```bash
git commit -m "feat: add login page"
git commit -m "feat(auth): implement JWT authentication"
git commit -m "bug: fix logout issue"
git commit -m "bug(api): handle null response"
```

### Not Allowed

```bash
git commit -m "login changes"
git commit -m "fixed bug"
git commit -m "update code"
git commit -m "feature login"
```

Invalid commit messages will be rejected automatically.

> **Note:** Developers should always run `npm install` after cloning the repository so that Husky installs the Git hooks.

# Technology Stack

| Layer           | Technology   |
| --------------- | ------------ |
| Frontend        | Angular      |
| Backend         | FastAPI      |
| Database        | PostgreSQL   |
| Mobile          | React Native |
| Authentication  | JWT          |
| Version Control | Git          |

---

# Notes

* Ensure PostgreSQL is running before testing database-related APIs.
* Activate the Python virtual environment before starting the backend.
* Keep the frontend and backend running in separate terminals during development.
* Use the Swagger UI (`/docs`) to test and verify backend APIs.

## Additional Notes

- Run `npm install` after cloning the repository.
- Husky Git hooks are installed automatically during dependency installation.
- Commit messages must follow the configured convention (`feat:` or `bug:`).
- PostgreSQL must be running before testing database APIs.
- Keep frontend and backend running in separate terminals.
- Use Swagger (`/docs`) to test backend APIs.


## GitHub Pages deployment

The Angular frontend can be published at:

https://neralla-harish-1483.github.io/smartStock-ERP/

The workflow in .github/workflows/pages.yml builds and deploys the frontend when changes reach main. In repository Settings > Pages, select GitHub Actions as the build and deployment source.

GitHub Pages hosts static files only. The FastAPI service and PostgreSQL database must be hosted separately for sign-in, store data, POS billing, and orders to work. Add a repository variable named SMARTSTOCK_API_URL containing the public HTTPS base URL of the FastAPI service. Configure the backend CORS settings to allow the GitHub Pages origin. If the variable is unset, the deployed frontend uses the local development URL http://localhost:8000.
