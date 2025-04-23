import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import directSqlApi from "./direct-sql-api";
import directSqlTemplatesApi from "./direct-sql-api-templates";
import directSqlInstitutesApi from "./direct-sql-api-institutes";
import directSqlSubjectsApi from "./direct-sql-api-subjects";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Important: Mount the direct SQL API routers before any other middleware
// This ensures they won't be affected by other middleware or Vite
app.use('/direct-sql-api', directSqlApi);
app.use('/direct-sql-api', directSqlTemplatesApi);
app.use('/direct-sql-api', directSqlInstitutesApi);
app.use('/direct-sql-api', directSqlSubjectsApi);
console.log("Direct SQL API endpoints registered at /direct-sql-api");

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Direct SQL API is now in its own file and mounted above

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
