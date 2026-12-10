# MediGuide – Zero-Text Medication Assistant

**An accessible medication assistance platform designed for patients who cannot read or have difficulty understanding written medication instructions.**

MediGuide aims to make medication instructions easier to understand through visual guidance, multilingual audio instructions, and caregiver assistance.

The project is being developed as part of a HealthTech project initiative, with a focus on improving medication accessibility and patient safety.

---

## Project Overview

Medication instructions are commonly provided in written form. However, patients who cannot read may struggle to understand medicine names, dosage instructions, timing, and food-related restrictions.

MediGuide aims to address this problem by converting verified prescription information into simple, accessible medication instructions using visual symbols and audio guidance.

The system is designed around three main user groups:

- **Patients:** Receive accessible medication instructions and interact with their medication schedule.
- **Caregivers:** Connect to patients and monitor their medication-related activity.
- **Administrators and Pharmacists:** Manage patient information and verify prescription-related details.

The long-term goal is to provide patients with a medication interface that does not depend on reading text.

---

## Current Features

The current development version (v0.2) includes the following functionality:

### User Authentication
- User registration for patients and caregivers.
- Username and password-based login.
- Secure password hashing.
- Session-based authentication.
- Username and password updates.
- Logout functionality.

### Role-Based Access Control
- Separate access for administrators, patients, caregivers, and pharmacists.
- Role-based dashboard redirection.
- Restricted access to administrative pages.
- Backend authorization checks for protected routes.

### Admin Control Center
- Overview of registered patients.
- Total patient and caregiver counts.
- Total patient-caregiver connections.
- Registered pharmacist count.
- Patient registration details.

### Patient Dashboard
- Individual patient account access.
- Patient profile information.
- Unique patient invitation code for caregiver linking.

### Caregiver Dashboard
- Patient linking through invitation codes.
- Display of linked patients.
- Individual linked-patient overview.
- Backend checks to prevent access to unrelated patients.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Flask | Web application framework |
| MySQL | Relational database |
| HTML5 | Page structure |
| CSS3 | User interface styling |
| JavaScript | Frontend interactions |
| Werkzeug | Password hashing |
| python-dotenv | Environment configuration |

### Planned Technologies

| Technology | Planned Purpose |
|---|---|
| Tesseract OCR | Prescription text extraction |
| Google Gemini API | Assisted prescription information structuring |
| Text-to-Speech | Multilingual audio instructions |
| Chart.js | Medication activity visualization |
| Flask API | Backend communication with the frontend |

These planned integrations are not yet implemented in the current version.

---

## Project Structure

```text
MediGuide/
│
├── app.py
├── config.py
├── database.py
├── create_admin.py
│
├── requirements.txt
├── .env
├── .env.example
├── .gitignore
├── README.md
│
├── database/
│   ├── schema.sql
│   └── username_migration.sql
│
├── templates/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── caregiver_dashboard.html
│   └── caregiver_patient.html
│
└── static/
    └── css/
        ├── style.css
        └── auth.css
```

---

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd MediGuide
```

### 2. Create a Virtual Environment

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure MySQL

- Start your MySQL server.
- Open MySQL Workbench.
- Execute the SQL statements in `database/schema.sql`.
- Confirm that the `mediguide` database and required tables have been created.

For an existing database, use `database/username_migration.sql` only if the username migration is still required. Do not rerun migrations that have already been applied.

### 5. Configure Environment Variables

Create a local `.env` file using `.env.example` as a reference.

Example:

```env
FLASK_SECRET_KEY=your_generated_secret_key
FLASK_DEBUG=1

DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=mediguide
```

Make sure the variable names match those expected by `config.py` and `database.py`.

**Important:** Never upload your actual `.env` file or database credentials to GitHub.

### 6. Create an Administrator Account

Run the administrator creation utility:

```bash
python create_admin.py
```

Follow its prompts to create an administrator account.

This utility should be used only by an authorized administrator.

### 7. Run the Application

```bash
python app.py
```

Open the application in your browser:

```text
http://127.0.0.1:5000
```

---

## Application Routes

| Route | Description | Access |
|---|---|---|
| `/` | Role-based home redirection | All |
| `/login` | User login | Public |
| `/register` | Patient and caregiver registration | Public |
| `/dashboard` | Patient/pharmacist dashboard | Patient, Pharmacist |
| `/admin` | Admin Control Center | Admin |
| `/caregiver/dashboard` | Caregiver dashboard | Caregiver |
| `/caregiver/patient/<patient_id>` | Individual linked-patient overview | Authorized Caregiver |
| `/link_patient` | Link a patient using an invitation code | Caregiver |
| `/account_settings` | Update username and password | Authenticated users |
| `/logout` | Sign out | Authenticated users |

---

## Development Roadmap

MediGuide is being developed in multiple stages.

| Version | Development Stage | Status |
|---|---|---|
| v0.1 | Project foundation and MySQL connectivity | Completed |
| v0.2 | Authentication and role-based dashboards | Completed |
| v0.3 | Gemini API integration | Planned |
| v0.4 | Prescription upload and OCR processing | Planned |
| v0.5 | Pharmacist verification workflow | Planned |
| v0.6 | Zero-text medication instruction engine | Planned |
| v0.7 | Multilingual audio assistance | Planned |
| v0.8 | Medication confirmations and caregiver monitoring | Planned |
| v0.9 | Testing, deployment, and security improvements | Planned |

### Upcoming Major Features

**1. AI-Assisted Prescription Processing**

- Upload prescription images.
- Extract prescription text using OCR.
- Use Gemini to assist in structuring extracted information.
- Present extracted information for pharmacist verification.

**2. Zero-Text Medication Instructions**

- Visual medication schedules.
- Time-of-day symbols.
- Before-meal and after-meal indicators.
- Accessible visual interaction for patients.

**3. Multilingual Audio Assistance**

- Text-to-Speech instructions.
- Regional language support.
- Audio-based medication guidance.

**4. Caregiver Monitoring**

- Medication schedule monitoring.
- Patient dose confirmations.
- Missed-dose notifications.
- Patient activity overview.

---

## Safety and Verification

MediGuide is designed with patient safety as a primary consideration.

- OCR and AI-generated information will be treated as assistance, not as authoritative medical instructions.
- Medication names, dosage, frequency, and other prescription details must be verified by an authorized pharmacist or qualified healthcare professional before being presented as patient instructions.
- The system must not independently prescribe medicines or infer missing dosages.
- A patient confirmation should not be treated as proof that medication was actually consumed.

MediGuide is currently a development prototype and is not clinically validated. It should not be used as a replacement for professional medical advice or verified prescription instructions.

---

## Current Development Status

**Current Version: v0.2**

The authentication system, MySQL integration, administrator interface, patient dashboard structure, and caregiver-patient linking functionality form the current foundation.

Development is ongoing. AI-assisted prescription processing, medication instructions, audio guidance, and monitoring features are planned for future versions.

---

## Author

**MediGuide – Zero-Text Medication Assistant**

Developed as a HealthTech software project focused on making medication instructions more accessible to people who cannot read.

---

*Building a more accessible and understandable medication experience.*
