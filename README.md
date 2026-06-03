# PrepStudio

<div align="center">
  <h3>The Ultimate Technical Interview Preparation Workspace</h3>
  <p>Track progress, write code in a Monaco IDE workspace with AI hints, and design scalable architectures on an interactive canvas.</p>
</div>

---

**PrepStudio** is a premium, monorepo-based development platform designed to streamline your technical interview preparation. Rather than scattered sheets and disjointed tools, PrepStudio consolidates the coding workspace, system design canvas, and progression tracker under a single unified dashboard.

---

## 🚀 Key Features

### 💻 Monaco Code Workspace & DSA Tracking
- **Interactive Code Editor**: Powered by the Monaco Editor (VS Code core) with full syntax highlighting, autocomplete, and theme support.
- **CodeSensei AI**: Your built-in coding assistant. CodeSensei sits inside the code workspace, providing diagnostic reviews, debugging guidelines, and complexity analysis. Importantly, it is designed to *guide you through hints* rather than spoiling the solution.
- **Execution Sandbox**: Runs and evaluates your code against customizable test cases inside a secure local sandbox.
- **Contribution Calendar**: Track your preparation consistency over time with a GitHub-style activity contribution calendar.

### 🎨 System Design Board & Notes
- **Interactive Canvas**: Sketch database diagrams, microservice connections, and data flows on an integrated canvas.
- **System Sage AI**: A dedicated system design architecture expert. Ask System Sage about trade-offs, scalability bottlenecks, caching strategies, or architectural patterns.
- **Quick-Save Integration**: Copy architectural suggestions or outlines from System Sage directly into your persistent design notes with a single click.

---

## 🏗️ Architecture & Stack

PrepStudio is structured as a monorepo containing three core services:

```mermaid
graph TD
    A[Frontend: React/Vite/TS] -->|API Requests| B[Backend: Spring Boot / Java]
    A -->|Run Code| C[Code Executor: Node.js]
    B -->|Persist Data| D[(MySQL Database)]
```

* **Frontend**: React 19, Vite, Tailwind CSS, Monaco Editor, Zustand (state management), and Lucide icons.
* **Backend**: Java 21, Spring Boot 3.3.x, JPA / Hibernate, MySQL.
* **Code Executor**: Node.js microservice running in Docker to safely sandbox and execute user-submitted solutions.

---

## 🛠️ Getting Started

### Prerequisites
* [Docker & Docker Compose](https://www.docker.com/products/docker-desktop/) (Recommended)
* [Node.js](https://nodejs.org/) (For direct local frontend execution)
* [Java 21](https://adoptium.net/) & Maven (For direct local backend execution)

---

### 🐳 Quick Start with Docker Compose (Recommended)

The easiest way to get the entire stack up and running is via Docker Compose:

1. **Clone the Repository**
2. **Configure Environment Variables**:
   Create a `.env` file in the root directory:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   # Optional: if using Judge0 external code runner
   RAPIDAPI_KEY=
   CODE_ENGINE=judge0
   ```
3. **Run the Application**:
   ```bash
   docker-compose up --build
   ```
4. **Access the Services**:
   * **Frontend**: [http://localhost:3000](http://localhost:3000)
   * **Spring Backend**: [http://localhost:8080](http://localhost:8080)
   * **Code Executor**: [http://localhost:2000](http://localhost:2000)

---

### 💻 Manual Local Development

If you prefer to run services individually for active development:

#### 1. Setup Backend
1. Navigate to `/backend-java`.
2. Configure a local MySQL instance with database `interviewprep`.
3. Add a `.env` file under `/backend-java` with database credentials:
   ```env
   MYSQL_HOST=localhost
   MYSQL_PORT=3306
   MYSQL_DATABASE=interviewprep
   MYSQL_USER=your_user
   MYSQL_PASSWORD=your_password
   GEMINI_API_KEY=your_gemini_api_key
   ```
4. Run the Spring Boot application:
   ```bash
   ./mvnw spring-boot:run
   ```

#### 2. Setup Code Executor
1. Navigate to `/code-executor`.
2. Install dependencies and start the Node service:
   ```bash
   npm install
   npm start
   ```

#### 3. Setup Frontend
1. Navigate to the root directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 📁 Repository Structure

```text
├── backend-java/       # Spring Boot application (REST API & MySQL persistence)
├── code-executor/      # Node.js service for code execution sandbox
├── playground/         # Local test scripts and playground configurations
├── src/                # Frontend source code (React, Tailwind, Zustand)
│   ├── components/     # Common UI components (drawings, calendars, modals)
│   ├── features/       # Feature-specific modules (Workspace, System Design)
│   └── store/          # Zustand global state definitions
├── Dockerfile          # Frontend production build Dockerfile
├── docker-compose.yml  # Monorepo container orchestration config
└── README.md           # This document
```

---

## 🔒 Security Specifications
For details on database security policies, client authorization, and Firestore rules, refer to [security_spec.md](security_spec.md).

---

## 📄 License
This project is licensed under the MIT License.
