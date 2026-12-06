# ---------- Stage 1: build the frontend ----------
FROM node:20-alpine AS frontend
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# Same server in production, so the frontend calls /api (no localhost)
ENV VITE_API_URL=/api
RUN npm run build

# ---------- Stage 2: build the backend jar ----------
FROM maven:3.9-eclipse-temurin-17 AS backend
WORKDIR /app
COPY pom.xml ./
RUN mvn -B -q dependency:go-offline
COPY src ./src
# Put the built frontend inside Spring Boot's static folder
COPY --from=frontend /app/dist ./src/main/resources/static
# Tests already run in GitHub CI
RUN mvn -B -q -DskipTests package

# ---------- Stage 3: final small image ----------
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=backend /app/target/*.jar app.jar
EXPOSE 8080
# Memory limit so it fits on the 1 GB VM
ENTRYPOINT ["java", "-Xmx450m", "-jar", "app.jar"]
