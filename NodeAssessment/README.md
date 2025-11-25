# Policy Ingestion & Monitoring Assessment

## Overview
Implements:
* Worker-thread ingestion of uploaded CSV/XLSX policy dataset into MongoDB (collections: Agent, User, Account, PolicyCategory, Carrier, Policy).
* Search API to fetch policies by user first name or email.
* Aggregation API listing policy counts plus distinct category & carrier NAMES per user.
* CPU utilization monitor (cluster + `pidusage` fallback) restarting worker at configurable threshold.
* Scheduled message service supporting date+time or weekday+time insertion into DB.

## Tech Stack
Node.js, Express, Mongoose, Worker Threads, Multer, XLSX, csv-parse, node-cron, pidusage.

## Environment
Create `.env` from `.env.example`:
```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/policydb
CPU_THRESHOLD=70
CPU_CHECK_INTERVAL_MS=5000
```
Use local MongoDB or Atlas URI.

## Installation
```powershell
npm install
npm start
```
Visit `http://localhost:3000/health`.

## File Upload Ingestion
Endpoint: `POST /api/upload` form-data with field `file` (.csv or .xlsx)
Response: stats per collection.

## Search Policies
`GET /api/policies/search?firstName=John` or `?email=john@example.com`

## Aggregate Policies
`GET /api/policies/aggregate`
Returns array with: userId, firstName, email, policyCount, categories (names), carriers (names).

## Schedule Message
`POST /api/schedule/message`
Two body options:
1. Specific date:
```json
{ "message": "Follow up call", "date": "2025-11-30", "time": "14:30" }
```
2. Next occurrence of weekday:
```json
{ "message": "Weekly team sync", "day": "Monday", "time": "09:00" }
```
List messages: `GET /api/schedule/message?executed=false`

## CPU Auto-Restart
Master monitors worker CPU. Uses `pidusage` (accurate per-core normalized) if installed; otherwise falls back to heuristic with `process.cpuUsage()`. If threshold (default 70%) exceeded at sampling interval, worker is restarted.

## Mongo Collections
* Agent(name)
* User(firstName, dob, address, phone, state, zip, email, gender, userType, agent)
* Account(name, user)
* PolicyCategory(name)
* Carrier(name)
* Policy(policyNumber, startDate, endDate, user, agent, account, category, carrier)
* ScheduledMessage(message, scheduledAt, executed, executedAt)

## GitHub
1. Initialize git: `git init`
2. Create repo on GitHub.
3. Add remote: `git remote add origin <repo_url>`
4. Commit & push:
```powershell
git add .
git commit -m "Initial assessment implementation"
git branch -M main
git push -u origin main
```
Share repository link.

## Notes
Adjust column header mappings in `src/workers/ingestWorker.js` if sheet differs.
