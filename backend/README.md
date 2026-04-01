# AUTO CARTAZ - Backend Architecture

## 1. Architecture Overview

The backend is built using a modern, scalable microservices-ready architecture:
- **Framework**: NestJS (Node.js/TypeScript)
- **Database**: PostgreSQL (managed via Prisma ORM)
- **Caching & Queues**: Redis + BullMQ
- **Storage**: MinIO (S3-compatible object storage)
- **PDF Engine**: Puppeteer (Headless Chrome)
- **Containerization**: Docker & Docker Compose

### System Flow
1. **Upload**: User uploads an Excel file via REST API.
2. **Storage**: File is saved to MinIO.
3. **Queue**: An `EXCEL_PROCESSING` job is pushed to BullMQ.
4. **Worker (Excel)**: A background worker picks up the job, parses the Excel file, maps columns, validates data, and saves rows to PostgreSQL.
5. **Generate**: User requests PDF generation for an upload using a specific Template.
6. **Queue**: A `PDF_GENERATION` job is pushed to BullMQ.
7. **Worker (PDF)**: A background worker fetches the validated rows and template, generates HTML, uses Puppeteer to render a PDF, saves it to MinIO, and updates the DB.
8. **Download**: User downloads the generated PDF via signed URLs.

---

## 2. Folder Structure

```text
src/
âââ common/
â   âââ decorators/
â   âââ filters/
â   âââ guards/          # JwtAuthGuard, RolesGuard
â   âââ middlewares/
â   âââ prisma/          # PrismaService
â   âââ utils/
âââ config/              # Environment & App config
âââ modules/
â   âââ admin/           # Admin analytics & management
â   âââ auth/            # JWT Login, Register, Refresh
â   âââ excel/           # Excel parsing logic
â   âââ jobs/            # Job status & triggering
â   âââ pdf/             # Puppeteer PDF generation
â   âââ storage/         # MinIO / S3 integration
â   âââ stores/          # Store management
â   âââ templates/       # Layouts & templates CRUD
â   âââ uploads/         # File upload handling
â   âââ users/           # User management
âââ workers/
â   âââ excel.processor.ts # BullMQ Worker for Excel
â   âââ pdf.processor.ts   # BullMQ Worker for PDF
âââ app.module.ts
âââ main.ts
```

---

## 3. Deployment Instructions

### Prerequisites
- Docker and Docker Compose installed.

### Local Development
1. Navigate to the backend folder.
2. Run `npm install` (optional, for local IDE support).
3. Start the infrastructure and services:
   ```bash
   docker-compose up -d
   ```
4. The API will be available at `http://localhost:3000`.
5. MinIO Console available at `http://localhost:9001` (minioadmin / minioadmin).

### Production Deployment
For production, it is recommended to deploy the services to a managed Kubernetes cluster (EKS/GKE) or AWS ECS.
1. **Database**: Use managed PostgreSQL (e.g., AWS RDS).
2. **Redis**: Use managed Redis (e.g., AWS ElastiCache).
3. **Storage**: Use AWS S3 instead of MinIO.
4. **API & Workers**: Deploy the Docker image built from the `Dockerfile`. Scale the `worker` containers horizontally based on queue length.

```bash
docker build -t autocartaz-backend --target production .
```

Ensure environment variables are securely injected in the production environment.
