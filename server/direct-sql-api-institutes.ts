import express, { Request, Response } from "express";
import { db } from "./db";
import { institutes } from "@shared/schema";
import { eq } from "drizzle-orm";

const router = express.Router();

// Get all institutes
router.get('/direct-institutes', async (req: Request, res: Response) => {
  try {
    const result = await db.select().from(institutes);
    return res.json({ institutes: result });
  } catch (error: any) {
    console.error("Error getting institutes:", error);
    return res.status(500).json({ message: error.message || "Internal server error" });
  }
});

// Get institute by ID
router.get('/direct-institutes/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [result] = await db.select().from(institutes).where(eq(institutes.id, parseInt(id)));
    
    if (!result) {
      return res.status(404).json({ message: "Institute not found" });
    }
    
    return res.json({ institute: result });
  } catch (error: any) {
    console.error("Error getting institute by ID:", error);
    return res.status(500).json({ message: error.message || "Internal server error" });
  }
});

export default router;