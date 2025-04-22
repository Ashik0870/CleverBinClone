import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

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

// Add direct SQL API endpoints that completely bypass middleware issues
import { pool } from "./db";
import { USER_ROLES } from "@shared/schema";

// Create a router for direct database operations with explicit content type
const directSqlRouter = express.Router();

// Middleware to ensure proper JSON responses
directSqlRouter.use((req: Request, res: Response, next: NextFunction) => {
  // Force JSON content type for all responses from this router
  res.contentType('application/json');
  next();
});

// Authentication middleware
const requireAuthForSql = (req: Request, res: Response, next: NextFunction) => {
  if (!req.session?.passport?.user) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }
  next();
};

// Role check middleware
const requireRoleForSql = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const userRole = req.session?.passport?.user?.role;
    if (!userRole || !roles.includes(userRole)) {
      return res.status(403).json({ success: false, message: "Insufficient permissions" });
    }
    next();
  };
};

// Test database connection
directSqlRouter.get('/test-connection', async (req: Request, res: Response) => {
  try {
    console.log("[DIRECT SQL] Testing database connection");
    const result = await pool.query("SELECT 1 as connection_test");
    console.log("[DIRECT SQL] Connection test result:", result.rows[0]);
    return res.json({
      success: true,
      message: "Database connection is working",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("[DIRECT SQL] Database connection error:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to connect to database"
    });
  }
});

// Update topic endpoint
directSqlRouter.post('/update-topic', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Update topic request:", req.body);
  
  try {
    const id = parseInt(req.body.id);
    const chapterId = parseInt(req.body.chapterId);
    const name = req.body.name;
    const description = req.body.description || "";
    const now = new Date();
    
    // Verify database connection
    const connTest = await pool.query("SELECT 1");
    console.log("[DIRECT SQL] Connection verified:", connTest.rows);
    
    // Find topic to update
    const findResult = await pool.query(
      "SELECT * FROM topics WHERE id = $1",
      [id]
    );
    
    if (findResult.rowCount === 0) {
      console.log("[DIRECT SQL] Topic not found:", id);
      return res.json({
        success: false,
        message: `Topic with ID ${id} not found`
      });
    }
    
    console.log("[DIRECT SQL] Found topic to update:", findResult.rows[0]);
    
    // Execute update query
    const updateQuery = `
      UPDATE topics 
      SET chapter_id = $1, name = $2, description = $3, updated_at = $4
      WHERE id = $5
      RETURNING *
    `;
    
    console.log("[DIRECT SQL] Executing update with params:", chapterId, name, description, now, id);
    
    const updateResult = await pool.query(
      updateQuery,
      [chapterId, name, description, now, id]
    );
    
    console.log("[DIRECT SQL] Update result:", updateResult.rows[0]);
    
    if (updateResult.rowCount === 0) {
      return res.json({
        success: false,
        message: "Update failed - no rows affected"
      });
    }
    
    // Format data for response
    const updatedTopic = {
      id: updateResult.rows[0].id,
      chapterId: updateResult.rows[0].chapter_id,
      name: updateResult.rows[0].name,
      description: updateResult.rows[0].description,
      createdAt: updateResult.rows[0].created_at,
      updatedAt: updateResult.rows[0].updated_at
    };
    
    return res.json({
      success: true,
      message: "Topic updated successfully",
      topic: updatedTopic
    });
  
  } catch (error) {
    console.error("[DIRECT SQL] Error updating topic:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to update topic"
    });
  }
});

// Delete topic endpoint
directSqlRouter.post('/delete-topic', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Delete topic request:", req.body);
  
  try {
    const id = parseInt(req.body.id);
    
    // Verify database connection
    const connTest = await pool.query("SELECT 1");
    console.log("[DIRECT SQL] Connection verified:", connTest.rows);
    
    // Find topic to delete
    const findResult = await pool.query(
      "SELECT * FROM topics WHERE id = $1",
      [id]
    );
    
    if (findResult.rowCount === 0) {
      console.log("[DIRECT SQL] Topic not found:", id);
      return res.json({
        success: false,
        message: `Topic with ID ${id} not found`
      });
    }
    
    console.log("[DIRECT SQL] Found topic to delete:", findResult.rows[0]);
    
    // Execute delete query
    const deleteResult = await pool.query(
      "DELETE FROM topics WHERE id = $1 RETURNING id",
      [id]
    );
    
    console.log("[DIRECT SQL] Delete result:", deleteResult.rows);
    
    if (deleteResult.rowCount === 0) {
      return res.json({
        success: false,
        message: "Delete failed - no rows affected"
      });
    }
    
    return res.json({
      success: true,
      message: "Topic deleted successfully"
    });
  
  } catch (error) {
    console.error("[DIRECT SQL] Error deleting topic:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to delete topic"
    });
  }
});

// Mount the direct SQL router at a special path
app.use('/direct-sql-api', directSqlRouter);
console.log("Direct SQL API endpoints registered at /direct-sql-api");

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
