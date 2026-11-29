# Restaurant Microservices App

A full-stack restaurant ordering and table booking system built with **Spring Boot microservices** and a **React (Vite)** frontend. Customers browse the menu, order, pay and book tables; the kitchen manages incoming orders; admins manage menu, users, bookings and payments.

## Features

- **Customer:** register/login, browse menu, cart and checkout, order history, table booking
- **Kitchen:** live dashboard to view and update order status
- **Admin:** dashboard, menu management, orders, bookings, payments, users
- **Payments:** UPI QR payment flow with a Razorpay integration (mock mode available for testing)
- **Security:** JWT authentication and role-based access (customer / kitchen / admin)

## Architecture

```
React (Vite) frontend
        |
 API Gateway :8080 ---- Eureka Server :8761 (service discovery)
        |
 +------+---------+--------------+----------------+----------------+
 |                |              |                |                |
user-service   menu-service  order-service  booking-service  payment-service
   :8081          :8082         :8083           :8085            :8086
```

| Service | Port | Database |
|---|---|---|
| eureka-server | 8761 | none |
| api-gateway-service | 8080 | none |
| user-service | 8081 | restaurant_users |
| menu-service | 8082 | restaurant_menu |
| order-service | 8083 | order_db |
| booking-service | 8085 | booking_db |
| payment-service | 8086 | payment_db |

## Tech Stack

- **Backend:** Java, Spring Boot, Spring Cloud Gateway, Eureka, Spring Security, JWT, Spring Data JPA
- **Database:** MySQL
- **Frontend:** React, Vite, React Router, Context API
- **Payments:** Razorpay, UPI

## Getting Started

### Prerequisites

- JDK 17+
- Maven (or use the included `mvnw`)
- MySQL running on `localhost:3306`
- Node.js 18+

### 1. Database

`user-service`, `menu-service` and `booking-service` create their databases automatically. Create the other two manually:

```sql
CREATE DATABASE order_db;
CREATE DATABASE payment_db;
```

### 2. Configuration

Secrets are **not** stored in this repo. Each service reads them from environment variables and falls back to a placeholder (`change-me`). Set these before starting the services:

| Variable | Used by | Purpose |
|---|---|---|
| `DB_PASSWORD` | all DB services | MySQL password |
| `JWT_SECRET` | user, order, booking, payment | Must be the **same** value in every service |
| `INTERNAL_API_KEY` | order, payment | Shared key for internal service calls |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | payment | Razorpay test keys (optional in mock mode) |
| `UPI_ID` / `UPI_PAYEE_NAME` | payment | UPI details shown on the payment QR |

Example (Windows Command Prompt):

```bash
set DB_PASSWORD=your_mysql_password
set JWT_SECRET=a-long-random-secret-string
set INTERNAL_API_KEY=another-random-string
```

If your MySQL username is not the default in the config files, update `spring.datasource.username` in each service.

### 3. Start the backend (in this order)

```bash
cd backend/eureka-server && mvnw spring-boot:run
cd backend/user-service && mvnw spring-boot:run
cd backend/menu-service && mvnw spring-boot:run
cd backend/order-service && mvnw spring-boot:run
cd backend/booking-service && mvnw spring-boot:run
cd backend/payment-service && mvnw spring-boot:run
cd backend/api-gateway-service && mvnw spring-boot:run
```

Open a separate terminal for each. Check that all services are registered at http://localhost:8761.

### 4. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at http://localhost:5173 and talks to the API Gateway on port 8080.

## Project Structure

```
restaurant-app/
├── backend/
│   ├── eureka-server/
│   ├── api-gateway-service/
│   ├── user-service/
│   ├── menu-service/
│   ├── order-service/
│   ├── booking-service/
│   └── payment-service/
└── frontend/
    └── src/
        ├── components/   pages/   layouts/   routes/
        ├── context/      hooks/   services/  utils/
```

## Screenshots

_Add screenshots here: customer menu, checkout/payment, kitchen dashboard, admin dashboard._

## Roadmap

- Email OTP verification on registration
- Automated tests for each service
- Docker Compose setup for one-command startup

## Author

**Guduru Lokesh** — [GitHub](https://github.com/gudurulokesh46-dev)
