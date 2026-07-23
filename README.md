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

# Prerequisites

Ensure the following software is installed:

* Node.js
* Angular CLI
* Python 3.x
* PostgreSQL
* Git

---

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
uvicorn main:app --reload
```

If your FastAPI application is located inside an `app` folder (for example, `backend-fastapi/app/main.py`), use:

```bash
uvicorn app.main:app --reload
```

Use the command that matches your project structure.

### API URL

```text
http://localhost:8000
```

### Swagger Documentation

```text
http://localhost:8000/docs
```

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

uvicorn main:app --reload
```

### Windows

```cmd
cd backend-fastapi

venv\Scripts\activate

uvicorn main:app --reload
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

1. Open **SmartStock-ERP** in Visual Studio Code.
2. Open **Terminal 1**.
3. Start the Angular application.
4. Open **Terminal 2**.
5. Activate the Python virtual environment.
6. Start the FastAPI backend.
7. Open the Angular application in your browser.
8. Verify the backend using the Swagger documentation.

---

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
