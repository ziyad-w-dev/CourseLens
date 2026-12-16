# CourseLens

![CI](https://github.com/ziyad-w-dev/CourseLens/actions/workflows/ci.yml/badge.svg)

**Live:** [https://courselens.app](https://courselens.app)

**CourseLens shows students why each course matters for the career they want.**

Many students go through a course without knowing why it is in their degree or what to focus on. In CourseLens, a doctor uploads the course specification PDF. Gemini reads it, and the app builds a view of the course for every career track:

- **Why this course matters** for that track, with a real-life example.
- **Every topic ranked** for that track: `MASTER IT`, `APPLY IT` or `KNOW IT`.

A backend student and a data analyst open the same course and each see a version written for them.

> **Status:** Deployed and live on Microsoft Azure. The backend is my own work. The React frontend in `frontend/` was generated with AI so I could spend all my time on the backend.

---

## How it works

```
Doctor uploads course spec PDF
        │
        ▼
PDFBox extracts the text ──► Gemini (structured JSON output)
                                    │
                                    ▼
                 Validate: every track present exactly once,
                 at least one topic, no duplicate titles
                 (retry up to 3 times on failure)
                                    │
                                    ▼
          Course ─┬─ CourseFocus  (1 per track: why this course matters)
                  └─ Topic ── TopicFocus (1 per track: MASTER_IT / APPLY_IT / KNOW_IT)
                                    │
                                    ▼
     Student sees the courses of their program, personalized to their track
```

### Programs and tracks

When a student signs up, they choose:

- **Program (major):** Software Engineering · Computer Science · Data Analytics · Computer Engineering · Artificial Intelligence
- **Career track:** Backend Developer · Frontend Developer · Data Analyst

The program is sent to Gemini, so explanations are framed for that degree. The track decides which version of each course the student sees.

Students can switch their track or program at any time from the settings dialog (`PATCH /api/users/me/track`, `PATCH /api/users/me/program`), and their courses update straight away.

---

## Multi-tenant by university (the email domain is the key)

CourseLens is built so many universities can share one deployment while each university's data stays separate.

1. Each university is stored as an `Institution` with its official email domain, for example `uoh.edu.sa`.
2. At registration, the app reads the domain of the email and links the user to that institution. If no institution has that domain, registration is rejected.
3. The `institutionId` is signed into the JWT, so the client can't change it.
4. Every course query is scoped to the caller's institution (`findByIdAndInstitution`, `findByProgramAndInstitution`, …). Asking for another university's course returns **404, not 403**, so its data can't even be discovered.
5. A course is unique per institution, code and program. Uploading the same course twice returns **409**.

The tenant always comes from the server-signed token and the logged-in user, never from anything the client sends.

---

## Tech stack

| Layer | Tech |
|---|---|
| Language / Framework | Java 17, Spring Boot 3.5 |
| Persistence | MySQL, Spring Data JPA / Hibernate |
| Security | Spring Security, JWT (jjwt), BCrypt |
| Validation | Jakarta Bean Validation |
| Mapping | MapStruct |
| AI | Gemini API (REST, structured output) |
| PDF parsing | Apache PDFBox 3 |
| Logging | SLF4J |
| Testing | JUnit 5, Mockito, H2 (in-memory) |
| Frontend | React 18 + Vite (AI-generated) |
| Containers | Docker (multi-stage build) |
| CI | GitHub Actions (build + tests on every push) |
| Hosting | Azure VM (Ubuntu) + Azure Database for MySQL, Caddy for HTTPS |

---

## Features

### Authentication & authorization
- Register and login with BCrypt-hashed passwords and stateless JWT auth. Emails are trimmed and lowercased.
- The JWT subject is the **user ID**, not the email.
- Registration always creates a `STUDENT`. The role is not part of the request, so nobody can sign themselves up as a doctor. Doctor accounts are promoted by an admin in the database for now.
- Role checks happen in two places: `SecurityConfig` URL rules and method-level `@PreAuthorize`.
- Missing or invalid tokens get **401**. Rejected tokens are logged as warnings, and the token itself is never logged.

### AI pipeline
- **Structured output:** a JSON response schema is sent with every request, so Gemini can't drop required fields or invent enum values.
- **Completeness validation:** valid JSON isn't enough. Every course and every topic must have exactly one entry per track, there must be at least one topic, and topic titles can't repeat. Otherwise the response is rejected.
- **Retries:** up to 3 attempts (waiting 2s, then 4s) on 5xx errors or bad responses, then a clean **503** for the client.
- **Unreadable files:** scanned or image-only PDFs with no text are rejected with **400** before Gemini is called.
- **Two-step parsing:** `readTree` walks Gemini's envelope, then `readValue` maps the inner payload to typed DTOs.
- The API key goes in a request header, not the URL, so it never appears in logs.
- The track list comes from the `Track` enum, which feeds the prompt, the schema and the validation. Adding a track takes one line.

### Error handling
A `@RestControllerAdvice` returns one consistent `ErrorResponse` shape for every error:

| Case | Status |
|---|---|
| Validation failure / malformed body / unreadable PDF / file over 20 MB | 400 |
| Invalid credentials, missing or invalid token | 401 |
| Wrong role | 403 |
| Resource not found / university not registered | 404 |
| Email already registered / course already uploaded | 409 |
| AI unavailable after retries | 503 |
| Anything else | 500 (generic message, no internals leaked) |

---

## API

Interactive docs: run the app and open `/swagger-ui.html`. Use **Authorize** with a token from `/api/auth/login`.

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create a student account |
| POST | `/api/auth/login` | Public | Get a JWT |
| POST | `/api/courses/upload` | DOCTOR | Upload a course spec PDF (multipart, `file`, max 20 MB) |
| GET | `/api/courses/my` | DOCTOR | Courses I uploaded |
| GET | `/api/courses` | STUDENT | Courses in my program, with Master / Apply / Know counts for my track |
| GET | `/api/courses/{id}` | STUDENT | Full course, personalized to my track |
| PATCH | `/api/users/me/track` | STUDENT | Change my career track |
| PATCH | `/api/users/me/program` | STUDENT | Change my program |

---

## Design decisions

- **Normalized `Topic` / `TopicFocus`.** Topic facts are stored once, and the per-track focus lives in its own table.
- **Topics get a focus level, courses don't.** Course-level guidance is prose with no ranking, because a ranked course reads as "you can skip this."
- **Tenant comes from the token, never the request.** See the multi-tenant section above.
- **AI call outside the transaction.** The slow Gemini call happens first. Only the save runs inside `@Transactional` (`CoursePersistenceService`), so no database connection is held while the app waits on the network.
- **MapStruct over ModelMapper.** Mappers are generated at compile time: type-safe, no reflection, and mistakes show up as build errors.
- **Secrets only in environment variables.** The database credentials, JWT secret and API key are never committed.
- **Tests never touch real infrastructure.** CI runs against an in-memory H2 database with fake secrets.

---

## Tests

22 tests, run on every push by GitHub Actions:

- `AuthService`: duplicate email, unknown university domain, successful registration (password hashed, role forced to `STUDENT`), email normalization, and login failures (same message for wrong email and wrong password).
- `AiService`, `CourseService`, `CoursePersistenceService`: the AI and course logic with Gemini mocked.
- `SecurityConfig` and `GlobalExceptionHandler`: status codes and error shapes.
- `TopicFocusRepository`: a repository test on H2.

```
./mvnw test
```

---

## Deployment

```
Browser ──HTTPS──► Caddy (Let's Encrypt) ──► Docker container ──► Azure Database for MySQL
                     on an Azure VM          Spring Boot jar
                                             (React build served as static files)
```

- One multi-stage `Dockerfile` builds the React app, puts it inside the Spring Boot jar, and produces a small JRE image.
- The VM has 1 GB of RAM, so the JVM runs with `-Xmx450m`.
- The database firewall only allows the VM.

---

## Running locally

**Requirements:** Java 17, MySQL, a Gemini API key.

1. Create a MySQL database.
2. Set environment variables:
   ```
   DB_URL=jdbc:mysql://localhost:3306/courselens
   DB_USERNAME=...
   DB_PASSWORD=...
   JWT_SECRET=...        # at least 32 characters (HS256)
   GEMINI_API_KEY=...
   ```
3. Run:
   ```
   ./mvnw spring-boot:run
   ```
4. Hibernate creates the tables on first run. Then add an institution, because registration rejects email domains with no matching institution:
   ```sql
   INSERT INTO institutions (name, domain) VALUES ('University of Hail', 'uoh.edu.sa');
   ```
5. To test doctor endpoints, register a user, then promote them:
   ```sql
   UPDATE users SET role = 'DOCTOR', track = NULL WHERE email = 'doctor@uoh.edu.sa';
   ```

### Or run with Docker

1. Create a `.env` file in the project root with the same variables (no quotes). It's in `.gitignore`.
   > If MySQL runs on your own machine, use `host.docker.internal` instead of `localhost` in `DB_URL`.
2. Build and run:
   ```
   docker build -t courselens .
   docker run -p 8080:8080 --env-file .env courselens
   ```
3. Open `http://localhost:8080`.

---

## Roadmap

- [x] Docker image
- [x] CI with GitHub Actions
- [x] Swagger UI
- [x] SLF4J logging
- [x] 401 for missing or invalid tokens
- [x] Frontend (React)
- [x] Deployment on Azure with HTTPS and a custom domain
- [x] Students can change their track and program
- [ ] CD from GitHub Actions
- [ ] Tenant-isolation and controller tests
- [ ] Reject PDFs that aren't course specifications (for example lecture slides)
- [ ] Doctor sign-up request → admin approval flow
- [ ] Institution onboarding

---

## Author

**Ziyad Al-Qassim**, Software Engineering student at the University of Hail
- LinkedIn: www.linkedin.com/in/ziyad-alqassim-4956b1395
