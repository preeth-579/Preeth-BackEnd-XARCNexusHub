# XARC Nexus Hub

XARC Nexus Hub is an enterprise training management and XR simulation command dispatch system. It provides an instructor dashboard to control, launch, and monitor XR training modules on trainees' physical machines via a lightweight local agent.

## Project Structure

This monorepo contains three primary components:

*   **[Frontend](file:///c:/Users/Preeth/Documents/WORKS/XARC/BACKEND/XARC-testing-backend/frontend)**: A React application built with Vite, TypeScript, and TailwindCSS. It provides roles-based interfaces for Super Admins, Instructors, and Students/Trainees, including a real-time Command Dispatch Panel.
*   **[Backend](file:///c:/Users/Preeth/Documents/WORKS/XARC/BACKEND/XARC-testing-backend/backend)**: A NestJS application that handles authentication, user management, training session management, and coordinates real-time communications using WebSockets. Persisted with Prisma and PostgreSQL.
*   **[Agent](file:///c:/Users/Preeth/Documents/WORKS/XARC/BACKEND/XARC-testing-backend/agent)**: A lightweight TypeScript client running on trainee machines. It connects to the backend WebSocket server and launches local training modules when commanded.

---

## Architecture Overview

```mermaid
graph TD
    Instructor[Instructor Web App] -->|HTTP / Socket.io| Backend[NestJS Backend]
    Backend -->|Postgres| DB[(PostgreSQL DB)]
    Backend -->|Socket.io Agent Gateway| Agent[XARC Agent on Trainee PC]
    Agent -->|Executes| XR[XR Simulation Module]
```

---

## Getting Started

### Prerequisites

Ensure you have the following installed on your machine:
*   [Node.js](https://nodejs.org/) (v18 or higher recommended)
*   [npm](https://www.npmjs.com/) (v9 or higher)
*   [PostgreSQL](https://www.postgresql.org/) (running locally or remotely)

---

### Installation

1. Clone the repository and navigate into it:
   ```bash
   git clone https://github.com/preeth-579/Preeth-BackEnd-XARCNexusHub.git
   cd Preeth-BackEnd-XARCNexusHub
   ```

2. Install dependencies for all components:
   ```bash
   # From the root directory
   npm install
   npm --prefix backend install
   npm --prefix frontend install
   npm --prefix agent install
   ```

---

### Configuration

#### 1. Backend Configuration
Create a `.env` file in the [backend](file:///c:/Users/Preeth/Documents/WORKS/XARC/BACKEND/XARC-testing-backend/backend) directory:
```env
PORT=3001
DATABASE_URL="postgresql://<username>:<password>@localhost:5432/<database_name>?schema=public"

JWT_SECRET="your-jwt-secret-key"
JWT_EXPIRES_IN="1d"

# Firebase Admin SDK Credentials (JSON values mapped to variables)
FIREBASE_PROJECT_ID="your-firebase-project-id"
FIREBASE_CLIENT_EMAIL="your-firebase-client-email"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Agent authentication -- shared key used by Agent to authenticate with the backend
AGENT_API_KEY="your-shared-agent-secret-key"
```

Initialize Prisma and apply migrations:
```bash
cd backend
npx prisma migrate dev
```

#### 2. Frontend Configuration
Create a `.env.local` file in the [frontend](file:///c:/Users/Preeth/Documents/WORKS/XARC/BACKEND/XARC-testing-backend/frontend) directory:
```env
VITE_API_URL="http://localhost:3001"
VITE_FIREBASE_API_KEY="your-firebase-api-key"
VITE_FIREBASE_AUTH_DOMAIN="your-firebase-auth-domain"
VITE_FIREBASE_PROJECT_ID="your-firebase-project-id"
VITE_FIREBASE_STORAGE_BUCKET="your-firebase-storage-bucket"
VITE_FIREBASE_MESSAGING_SENDER_ID="your-firebase-messaging-sender-id"
VITE_FIREBASE_APP_ID="your-firebase-app-id"
```

#### 3. Agent Configuration
Configure the `agent.config.json` inside the [agent](file:///c:/Users/Preeth/Documents/WORKS/XARC/BACKEND/XARC-testing-backend/agent) directory:
```json
{
  "machineId": "DESKTOP-XARC01",
  "apiKey": "your-shared-agent-secret-key",
  "backendUrl": "http://localhost:3001",
  "statusReportUrl": "http://localhost:3001/commands"
}
```

---

## Running the Applications

### Dev Servers (Local Development)

You can run the Frontend and Backend concurrently from the root directory:
```bash
npm run dev
```

Alternatively, you can run them individually:

*   **Start Backend**: 
    ```bash
    npm run dev:backend
    ```
*   **Start Frontend**: 
    ```bash
    npm run dev:frontend
    ```
*   **Start Agent**: 
    Navigate to the [agent](file:///c:/Users/Preeth/Documents/WORKS/XARC/BACKEND/XARC-testing-backend/agent) folder and run:
    ```bash
    npm start
    ```

---

## Technologies Used

*   **Frontend**: React, TypeScript, Vite, TailwindCSS, Socket.io-client, Firebase Auth
*   **Backend**: NestJS, TypeScript, Socket.io, Prisma ORM, PostgreSQL, Passport JWT
*   **Agent**: Node.js, TypeScript, Socket.io-client