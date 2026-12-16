# SOLX – Peer-to-Peer Solar Energy Marketplace

## 1. Project Overview

SOLX is a peer-to-peer surplus solar energy marketplace designed to connect solar energy producers (prosumers) with consumers who need electricity.

The platform provides a digital marketplace where prosumers can make surplus solar energy available for purchase, while consumers can browse available energy, submit purchase requests, and participate in energy transactions.

SOLX aims to encourage the productive use of surplus renewable energy by creating a structured marketplace with transparent pricing, energy listings, transaction management, and payment tracking.

The project is being developed using React and Vite for the frontend and Django REST Framework for the backend.

## 2. Problem Statement

Solar energy systems can sometimes generate more electricity than their owners immediately consume.

Without an effective way to distribute this surplus energy, some of the generated electricity may not be fully utilized.

At the same time, other electricity consumers may need additional energy.

SOLX addresses this problem by providing a digital platform that connects surplus energy producers with potential buyers.

The platform aims to:

- Improve the utilization of surplus solar energy.
- Connect energy producers with consumers.
- Provide a transparent marketplace for energy transactions.
- Simplify the process of listing, discovering, and purchasing surplus energy.
- Introduce a consistent pricing model for marketplace transactions.

## 3. Project Objectives

The main objectives of SOLX are:

1. Develop a marketplace for surplus solar energy.
2. Allow prosumers to create and manage energy listings.
3. Allow consumers to discover available energy.
4. Enable consumers to submit purchase requests.
5. Support the matching of purchase requests with available energy listings.
6. Maintain records of completed and pending transactions.
7. Implement a transparent Market Matching Rate (MMR) pricing model.
8. Provide payment initiation and transaction tracking.
9. Implement secure user authentication and access control.
10. Establish a foundation for future integration with real energy infrastructure and payment services.

## 4. Target Users

### 4.1 Prosumers

Prosumers are users who generate electricity, typically through solar installations, and have surplus energy available for sale.

Their platform activities include:

- Creating energy listings.
- Specifying the quantity of energy available.
- Setting a reserve price.
- Providing an expiry time for a listing.
- Monitoring listing status.
- Reviewing trading activity.

### 4.2 Consumers

Consumers are users who want to purchase available surplus energy.

Their activities include:

- Browsing available energy listings.
- Submitting purchase requests.
- Viewing purchase requests.
- Participating in energy transactions.
- Initiating payments where applicable.
- Reviewing trade and payment history.

## 5. Technology Stack

SOLX uses the following technologies:

| Component | Technology |
|---|---|
| Frontend | React |
| Frontend development server | Vite |
| Frontend language | JavaScript |
| Backend | Django |
| API framework | Django REST Framework |
| Authentication | JWT-based authentication |
| Database currently used | SQLite |
| Planned production database | PostgreSQL |
| HTTP communication | Axios |
| Frontend linting | Oxlint |
| Payment integration planned | M-Pesa Daraja API |

### Frontend

React is used to build the user interface and manage application state.

Vite provides the frontend development environment and build tooling.

Axios handles communication between the React application and the Django API.

### Backend

Django provides the backend application structure, while Django REST Framework handles API endpoints, serialization, authentication, and request processing.

### Database

SQLite is currently used during development.

PostgreSQL is intended for the production deployment environment.

## 6. System Architecture

SOLX follows a client-server architecture.

The frontend communicates with the backend through REST API endpoints.

The backend processes requests, applies application rules, interacts with the database, and returns responses to the frontend.

The general architecture is:

```text
+-----------------------------+
|        SOLX FRONTEND        |
|                             |
|       React + Vite          |
|                             |
| - User interface            |
| - Authentication screens    |
| - Energy marketplace        |
| - Purchase requests         |
| - Trade history             |
| - Payment details           |
+--------------+--------------+
               |
               | HTTP / REST API
               | Axios
               |
+--------------v--------------+
|        SOLX BACKEND         |
|                             |
|       Django REST           |
|                             |
| - Authentication            |
| - Energy listings           |
| - Purchase requests         |
| - Trade management          |
| - Payment management        |
| - Dashboard statistics      |
+--------------+--------------+
               |
               |
+--------------v--------------+
|          DATABASE           |
|                             |
|           SQLite            |
|                             |
|       PostgreSQL planned    |
+-----------------------------+
```

## 7. Core System Functionality

### 7.1 User Authentication

The registration form creates accounts for either of two roles:

- PROSUMER
- CONSUMER

The form collects a username, email address, password, and role, then submits the account to the public registration endpoint. After successful registration, the user returns to sign-in. Passwords are hashed by Django's user manager; the registration serializer currently requires at least eight characters and validates the username and role.

Login and token refresh use the backend's JWT endpoints. The frontend stores access and refresh tokens in browser local storage, attaches the access token to API requests, and clears both tokens on logout.

Authenticated requests use access tokens to access protected resources.

The frontend uses Axios to communicate with the backend and handle API requests.

### 7.2 Energy Listings

Prosumers can create energy listings containing information such as:

- Energy quantity in kilowatt-hours (kWh).
- Remaining available energy.
- Reserve price.
- Listing expiry time.
- Listing status.

Listings are associated with the prosumer who created them.

The listing system supports tracking the availability and status of surplus energy.

### 7.3 Purchase Requests

Consumers can submit purchase requests indicating:

- Required energy quantity.
- Maximum acceptable price.
- Request status.

Purchase requests are associated with the consumer who created them.

### 7.4 Energy Matching

SOLX includes functionality for matching purchase requests with available energy listings.

The matching process connects consumer demand with available surplus energy.

Matched transactions are represented through trade records.

### 7.5 Trade Management

The backend maintains trade records containing information such as:

- Associated energy listing.
- Associated purchase request.
- Energy quantity traded.
- Price per kWh.
- Total transaction amount.
- Trade status.

Trade history allows users to review their marketplace transactions.

The trade history API also uses database prefetching to retrieve associated payment information efficiently.

### 7.6 Payment Management

SOLX includes payment initiation and payment tracking functionality.

The current development implementation includes simulated payment confirmation.

Payment records contain information such as:

- Associated trade.
- Payer.
- Recipient.
- Payment amount.
- Payment method.
- Payment status.
- Transaction reference.
- Creation timestamp.

The frontend includes a payment details panel in Trade History.

Users can select **View Details** to retrieve and display the information associated with a payment.

The payment details API restricts access to the payer and recipient of the payment.

**Important:** The current simulated payment functionality is not equivalent to a completed real-money payment integration.

M-Pesa Daraja integration is planned for a future development stage.

## 8. Market Matching Rate (MMR)

SOLX uses a Market Matching Rate (MMR) model to establish a reference price for energy transactions.

The MMR is calculated using the retail electricity tariff and the export credit rate.

### Formula

```text
MMR = (Retail Tariff + Export Credit Rate) / 2
```

### Current development example

The following values are temporary development assumptions:

| Parameter | Example value |
|---|---:|
| Retail tariff | KSh 25.00/kWh |
| Export credit rate | KSh 10.00/kWh |
| Market Matching Rate | KSh 17.50/kWh |

Calculation:

```text
MMR = (25 + 10) / 2

MMR = 17.50 KSh/kWh
```

### Transaction example

If a consumer purchases 6 kWh at an MMR of KSh 17.50/kWh:

```text
Total Amount = Energy Quantity × MMR

Total Amount = 6 × 17.50

Total Amount = KSh 105.00
```

The MMR provides a reference for marketplace pricing.

The example tariff values are not presented as current official electricity tariffs. They should be updated using appropriate verified tariff information when the pricing model is connected to real-world operations.

## 9. Project Structure

The current repository is organized around a React frontend and a Django backend.

The main directories and files include:

```text
Solx/
│
├── backend/
│   ├── config/
│   │   └── settings.py
│   │
│   ├── energy/
│   │   ├── migrations/
│   │   ├── serializers.py
│   │   ├── tests.py
│   │   ├── urls.py
│   │   ├── views.py
│   │   └── models.py
│   │
│   ├── users/
│   │
│   └── manage.py
│
├── src/
│   ├── api/
│   │   └── axios.js
│   │
│   └── App.jsx
│
├── public/
├── venv/
├── .env
├── .gitignore
├── index.html
├── package.json
├── README.md
└── vite.config.js
```

The backend contains the Django configuration, energy marketplace functionality, user management, API views, serializers, models, and tests.

The frontend contains the React application and API communication configuration.

## 10. Installation and Setup

### 10.1 Prerequisites

Ensure the following tools are installed:

- Python
- Node.js and npm
- Git
- Visual Studio Code or another suitable code editor

### 10.2 Clone the Repository

```bash
git clone https://github.com/Elvasrotich/Solx.git
cd Solx
```

### 10.3 Backend Setup

Create and activate a Python virtual environment if one does not already exist.

On Windows using Git Bash:

```bash
python -m venv venv
source venv/Scripts/activate
```

Install the backend dependencies.

If the project includes a backend requirements file:

```bash
pip install -r backend/requirements.txt
```

If the requirements file is stored elsewhere, use its actual location.

Navigate to the backend:

```bash
cd backend
```

Apply database migrations:

```bash
python manage.py migrate
```

Create an administrator account if needed:

```bash
python manage.py createsuperuser
```

Start the Django development server:

```bash
python manage.py runserver
```

The backend will normally be available at:

```text
http://127.0.0.1:8000/
```

The Django administration interface is available at:

```text
http://127.0.0.1:8000/admin/
```

### 10.4 Frontend Setup

Open another terminal and navigate to the project root.

Install the frontend dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

The frontend will normally be available at:

```text
http://localhost:5173/
```

The frontend and backend should both be running during local development.

## 11. Environment Configuration

SOLX uses environment variables to separate application configuration from source code.

### 11.1 Backend Configuration

The backend reads configuration values from the project-root `.env` file.

Example:

```env
DJANGO_SECRET_KEY=replace-with-a-private-secret
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

For a production deployment, configure appropriate values:

```env
DJANGO_SECRET_KEY=your-private-production-secret
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=api.example.com
CORS_ALLOWED_ORIGINS=https://app.example.com
```

Never commit real secret keys or credentials to GitHub.

### 11.2 Frontend Configuration

The frontend uses:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api/
```

For another environment, the value can be changed:

```env
VITE_API_BASE_URL=https://api.example.com/api/
```

The URL should include the `/api/` prefix expected by the application.

Vite exposes variables prefixed with `VITE_` to frontend code. Therefore, sensitive credentials must never be stored in frontend environment variables.

## 12. API Functionality

The Django backend exposes REST API endpoints for the marketplace.

The energy application is mounted under:

```text
/api/energy/
```

The main implemented endpoint groups include:

| Endpoint | Purpose |
|---|---|
| `/api/energy/listings/` | Energy listing operations |
| `/api/energy/purchase-requests/` | Purchase request operations |
| `/api/energy/trades/` | Trade history |
| `/api/energy/payments/` | Payment-related operations |
| `/api/energy/payments/<id>/details/` | Retrieve payment details |
| `/api/energy/payments/<id>/confirm/` | Simulated payment confirmation |
| `/api/energy/dashboard-stats/` | Dashboard statistics |

Authentication and user-related endpoints are provided through the users application.

| Endpoint | Purpose | Authentication |
|---|---|---|
| `/api/users/register/` | Create a Consumer or Prosumer account | Public |
| `/api/users/login/` | Obtain access and refresh tokens | Public |
| `/api/users/token/refresh/` | Obtain a new access token | Refresh token required |
| `/api/users/profile/` | Retrieve the current user's profile and role | JWT required |

Protected endpoints require appropriate authentication.

The payment details endpoint requires an authenticated user who is either the payer or the recipient of the requested payment.

## 13. Security and Access Control

Security is an important part of the SOLX development process.

Current security-related implementation includes:

- JWT-based authentication.
- Role-based user identification.
- Authenticated API access.
- Payment details restricted to the payer or recipient.
- Backend environment-based configuration.
- Configurable allowed hosts.
- Configurable CORS origins.
- Secret key configuration through environment variables.
- Exclusion of local environment files from version control.

The application should use HTTPS, secure production secrets, appropriate database permissions, and production-ready deployment settings before handling real transactions.

## 14. Performance Improvements

The backend includes an optimization for trade history retrieval.

Payment information associated with trades is prefetched using Django's `Prefetch` functionality.

This reduces repeated database queries when retrieving payment information for multiple trades.

The trade serializer uses the prefetched payment records where available and falls back to querying the payment relationship when necessary.

This improves query efficiency when displaying trade and payment information.

## 15. Testing and Verification

Testing is used to verify the correctness of the backend and frontend.

### Backend Tests

Run the registration tests from the `backend/` directory:

```bash
python manage.py test users
```

These tests verify that both roles can register and that the API response does not expose a password.

Run the energy application tests separately:

```bash
python manage.py test energy
```

The current test suite includes four tests covering:

1. The payer can access payment details.
2. The recipient can access payment details.
3. An unrelated user cannot access payment details.
4. Trade history includes the latest payment ID while avoiding repeated per-trade database queries.

### Migration Check

Check whether model changes require new migrations:

```bash
python manage.py makemigrations --check --dry-run
```

### Frontend Lint

Run the frontend code-quality checks from the project root:

```bash
npm run lint
```

### Latest Development Verification

The latest reviewed changes passed the following checks:

| Check | Result |
|---|---|
| Backend tests | 2 registration tests and 4 energy tests passed |
| Django system check | No issues |
| Migration check | No changes detected |
| Frontend lint | 0 warnings and 0 errors |
| Git whitespace check | No whitespace errors |

These results describe the verification of the reviewed development changes, not a guarantee of production readiness.

## 16. Current Development Status

SOLX is under active development.

The current implementation provides the foundation of a peer-to-peer surplus solar energy marketplace.

### Implemented functionality

- React-based frontend.
- Django REST Framework backend.
- User registration for Consumer and Prosumer roles.
- JWT login and token refresh endpoints.
- Role-aware platform navigation.
- Energy listing management.
- Purchase request management.
- Energy matching functionality.
- Trade record management.
- Trade history.
- Payment initiation and simulated confirmation.
- Payment details retrieval.
- Payment access restrictions.
- Dashboard statistics.
- MMR pricing model.
- Configurable frontend API URL.
- Environment-based backend configuration.
- Backend tests and frontend linting.

### Planned functionality

The following are future development objectives and should not be considered fully implemented:

- Real M-Pesa Daraja payment integration.
- PostgreSQL production database configuration.
- Deployment of the frontend and backend.
- Integration with physical smart meters.
- Real-time energy monitoring.
- Integration with actual solar energy infrastructure.
- More comprehensive transaction and security testing.
- Production-ready payment reconciliation.

## 17. Future Improvements

Future SOLX development will focus on extending the marketplace beyond its current simulated environment.

Potential improvements include:

1. Integrating M-Pesa Daraja for real payment processing.
2. Migrating from SQLite to PostgreSQL for production.
3. Deploying the application to a secure hosting environment.
4. Integrating smart meters to support energy measurement.
5. Introducing real-time monitoring of available surplus energy.
6. Improving energy matching and transaction processing.
7. Introducing notifications for purchase requests and transactions.
8. Expanding transaction reporting and analytics.
9. Strengthening automated testing and application security.
10. Exploring integration with physical solar installations.

## 18. Project Repository

GitHub repository:

https://github.com/Elvasrotich/Solx

The repository contains the frontend, backend, configuration, and documentation for the SOLX project.

## 19. Conclusion

SOLX aims to make surplus solar energy more accessible by connecting energy producers with consumers through a digital marketplace.

By combining user authentication, energy listings, purchase requests, transaction management, payment tracking, and a transparent pricing model, the project establishes a foundation for peer-to-peer renewable energy exchange.

The current development focuses on building a functional software marketplace, with real payment integration, production deployment, and physical energy infrastructure identified as future development stages.
