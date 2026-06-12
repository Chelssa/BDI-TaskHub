# Scalability & Production Readiness Guide

This document outlines the architectural plan for scaling the BDI TaskHub application under high load, detailing how the current monolithic codebase can transition into a highly available, fault-tolerant enterprise system.

---

## 1. Database Scaling & Management

Currently, the application uses MySQL via Prisma ORM, which is ideal for single-instance developer testing because it is serverless and self-contained. For production, we would scale the database layer as follows:

### A. Transition to PostgreSQL or MySQL
Thanks to **Prisma ORM**, migration requires updating only the provider and database URL in `prisma/schema.prisma`:
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```
No API code modifications are needed.

### B. Read/Write Replication
To handle heavy read traffic (e.g., loading dashboards):
* **Write Database (Primary)**: A single master instance handles all writes (inserts, updates, deletes).
* **Read Databases (Replicas)**: Multiple read-only replica instances sync asynchronously with the master. The application routes read queries (e.g. `getTasks`) to replicas and write queries (`createTask`) to the primary master.

### C. Connection Pooling
Database connections are heavy. To prevent exhaustion:
* **PgBouncer**: Deploy a connection pooler in front of PostgreSQL to reuse connections.
* **Prisma Accelerate**: Integrate Prisma's cloud-based connection pooler and cache.

### D. Indexing Strategies
To ensure search and filter queries remain fast (sub-millisecond) as tasks scale to millions of rows:
* Create composite indexes on `(userId, status, createdAt)` to optimize dashboard filtering.
* Index foreign keys such as `userId` on the `Task` table to accelerate join queries.

---

## 2. In-Memory Caching (Redis)

Introducing a **Redis** caching layer dramatically reduces database load and response times:

```
                  ┌───────────────┐
                  │  Vite Client  │
                  └───────┬───────┘
                          │ HTTP Request
                          ▼
                  ┌───────────────┐
                  │  Express API  │
                  └───────┬───────┘
                          │
            ┌─────────────┴─────────────┐
            ▼                           ▼
    ┌───────────────┐           ┌───────────────┐
    │  Redis Cache  │           │ PostgreSQL DB │
    │ (Cache Hit)   │           │ (Cache Miss)  │
    └───────────────┘           └───────────────┘
```

### A. Task Data Caching
* Cache user task lists using keys like `user:{userId}:tasks?status={status}` with a Time-To-Live (TTL) of 10-15 minutes.
* Invalidate the cache whenever a user creates, updates, or deletes a task (write-through/write-around caching).

### B. Session and Rate Limiting
* Store rate limit counters in Redis (instead of in-memory Express memory) so rate limits persist across multiple API server nodes.
* Manage blacklist tokens in Redis for immediate token revocation on logout.

---

## 3. Load Balancing & Clustering

### A. Node.js Clustering (PM2)
Node.js runs on a single thread. In production, we use **PM2** in cluster mode to spawn one process instance per CPU core, sharing the same port:
```bash
pm2 start dist/server.js -i max
```

### B. Layer 7 Load Balancing
Deploy an **Nginx** or **AWS Application Load Balancer (ALB)** in front of the API nodes:
* Distributes incoming HTTP requests across a pool of Express servers.
* Handles SSL/TLS termination, freeing CPU cycles on Node.js nodes.
* Performs health checks (`GET /`) and routes traffic away from unhealthy servers.

---

## 4. Microservices Decomposition

As the organization grows, the monolithic backend can be split into three microservices:

1. **Authentication Service**: Handles user registration, JWT generation, credentials verification, and roles lookup.
2. **Task Service**: Manages task creation, deletion, status toggling, and queries.
3. **Admin Service**: Aggregates platform statistics and handles administrative user lookups.

### Communication Architecture
* **API Gateway (e.g., Kong, AWS API Gateway)**: Single entrance point routing client requests to correct services, validating JWTs at the gateway level.
* **Event Broker (RabbitMQ / Apache Kafka)**: Handles asynchronous events (e.g., when a user registers, the Auth service publishes a `user.created` event, which a Notification service consumes to send a welcome email).

---

## 5. Security Hardening

* **Helmet.js**: Implemented to hide header footprints (`X-Powered-By`) and enforce CSP policies.
* **Rate Limiting**: Configured with `express-rate-limit` to prevent brute force login attempts.
* **JWT Storage**: In production, tokens should be served in **HttpOnly, Secure, SameSite=Strict cookies** rather than `localStorage` to eliminate Cross-Site Scripting (XSS) extraction risks.
* **CORS**: In production, restrict the `origin` array from `*` to verified domains (e.g. `https://taskhub.bdi.com`).
