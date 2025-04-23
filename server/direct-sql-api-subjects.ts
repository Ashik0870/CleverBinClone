import express, { Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { subjects } from "@shared/schema";

const router = express.Router();

// Get all subjects with optional instituteId filter
router.get('/direct-subjects', async (req: Request, res: Response) => {
  try {
    const instituteId = req.query.instituteId 
      ? parseInt(req.query.instituteId as string) 
      : undefined;
    
    let query = db.select().from(subjects);
    
    if (instituteId) {
      query = query.where(eq(subjects.instituteId, instituteId));
    }
    
    const result = await query;
    
    res.json({ subjects: result });
  } catch (error) {
    console.error('Error in direct-subjects GET:', error);
    res.status(500).json({ message: 'Error fetching subjects' });
  }
});

// Get subject by ID
router.get('/direct-subjects/:id', async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [result] = await db.select().from(subjects).where(eq(subjects.id, id));
    
    if (!result) {
      return res.status(404).json({ message: 'Subject not found' });
    }
    
    res.json({ subject: result });
  } catch (error) {
    console.error('Error in direct-subjects/:id GET:', error);
    res.status(500).json({ message: 'Error fetching subject' });
  }
});

export default router;