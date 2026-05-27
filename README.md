# AITB - Automated Incident Timeline Builder

A real-time, clean-architecture Post-Mortem and Incident Timeline tool designed for engineering teams.

## Prerequisites
- **Node.js** (v18+)
- **PostgreSQL** running locally on port 5432.

## 1. Database Setup
First, ensure you have created an empty PostgreSQL database named `aitb`. You can do this via your terminal:
```bash
createdb -U postgres aitb
```
*(If your Postgres setup requires a different username or password, update the `DATABASE_URL` inside `server/.env`)*.

## 2. Server (Backend)
Open a terminal and navigate to the `server` directory:
```bash
cd server
npm install

# Initialize the schema (creates tables: users, incidents, timeline_events)
npm run init-db

# Seed the secure master Admin account (from .env)
npm run seed

# Start the real-time Express & Socket.io server
npm run dev
```
The backend will start running on **http://localhost:5000**.

## 3. Client (Frontend)
Open a *second* terminal window and navigate to the `client` directory:
```bash
cd client
npm install

# Start the Vite React development server
npm run dev
```
The frontend will start running (usually on **http://localhost:5173**).

## 4. Usage
1. Open your browser to the Client URL.
2. Log in using the seeded admin credentials from `server/.env`:
   - **Email:** `admin@company.com`
   - **Password:** `admin123`
3. Click "Report New Incident" to create a post-mortem workspace.
4. Click into the incident to view the timeline.

### Testing the Real-Time Webhook
While keeping your incident timeline open in the browser, open a new terminal and fire this `curl` command to simulate a monitoring system pushing an automated log. **Watch it appear on your screen instantly without refreshing:**

*(Replace `YOUR_INCIDENT_ID` with the UUID in your browser's URL bar)*
```bash
curl -X POST http://localhost:5000/api/webhook/incident/YOUR_INCIDENT_ID/event \
-H "Content-Type: application/json" \
-d '{
  "type": "log",
  "content": "[CRITICAL] Payment Gateway Service Timeout (504 Gateway Time-out)"
}'
```
