import { Request, Response, Router } from 'express';
import { pool } from './db';

const router = Router();

// Get all templates endpoint
router.get('/direct-templates', async (req: Request, res: Response) => {
  const instituteId = req.query.instituteId ? parseInt(req.query.instituteId as string) : null;
  console.log("[DIRECT SQL] Get templates request:", { instituteId });
  
  try {
    let query = "SELECT * FROM paper_templates";
    const params: any[] = [];
    
    if (instituteId) {
      query += " WHERE institute_id = $1";
      params.push(instituteId);
    }
    
    query += " ORDER BY updated_at DESC";
    
    const result = await pool.query(query, params);
    
    // Format the response
    const templates = result.rows.map(row => ({
      id: row.id,
      instituteId: row.institute_id,
      name: row.name,
      description: row.description,
      createdBy: row.created_by,
      subjectId: row.subject_id,
      duration: row.duration,
      totalMarks: row.total_marks,
      settings: JSON.parse(row.settings),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
    
    console.log("[DIRECT SQL] Found", templates.length, "templates");
    
    return res.json({
      success: true,
      templates
    });
    
  } catch (error) {
    console.error("[DIRECT SQL] Error getting templates:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to get templates"
    });
  }
});

// Get single template endpoint
router.get('/direct-templates/:id', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Get single template request for ID:", req.params.id);
  
  try {
    const templateId = parseInt(req.params.id);
    
    if (isNaN(templateId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid template ID"
      });
    }
    
    const result = await pool.query(
      "SELECT * FROM paper_templates WHERE id = $1",
      [templateId]
    );
    
    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: `Template with ID ${templateId} not found`
      });
    }
    
    // Format the response
    const row = result.rows[0];
    const template = {
      id: row.id,
      instituteId: row.institute_id,
      name: row.name,
      description: row.description,
      createdBy: row.created_by,
      subjectId: row.subject_id,
      duration: row.duration,
      totalMarks: row.total_marks,
      settings: JSON.parse(row.settings),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
    
    console.log("[DIRECT SQL] Found template:", template);
    
    return res.json({
      success: true,
      template
    });
    
  } catch (error) {
    console.error("[DIRECT SQL] Error getting template:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to get template"
    });
  }
});

// Create template endpoint
router.post('/direct-templates', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Create template request:", req.body);
  
  try {
    // Validate required fields
    if (!req.body.name || !req.body.instituteId || !req.body.duration || !req.body.totalMarks) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: name, instituteId, duration, totalMarks"
      });
    }
    
    // Format the settings as JSON string
    const settings = req.body.settings ? JSON.stringify(req.body.settings) : JSON.stringify({});
    
    // Create the template
    const createQuery = `
      INSERT INTO paper_templates (
        institute_id,
        name,
        description,
        created_by,
        subject_id,
        duration,
        total_marks,
        settings,
        created_at,
        updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;
    
    const now = new Date();
    const createResult = await pool.query(
      createQuery,
      [
        req.body.instituteId,
        req.body.name,
        req.body.description || null,
        req.body.createdBy || 1, // Default to user ID 1 for direct API
        req.body.subjectId || null,
        req.body.duration,
        req.body.totalMarks,
        settings,
        now,
        now
      ]
    );
    
    if (createResult.rowCount === 0) {
      return res.status(500).json({
        success: false,
        message: "Failed to create template"
      });
    }
    
    // Format the response
    const row = createResult.rows[0];
    const template = {
      id: row.id,
      instituteId: row.institute_id,
      name: row.name,
      description: row.description,
      createdBy: row.created_by,
      subjectId: row.subject_id,
      duration: row.duration,
      totalMarks: row.total_marks,
      settings: JSON.parse(row.settings),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
    
    console.log("[DIRECT SQL] Created template successfully:", template);
    
    return res.json({
      success: true,
      message: "Template created successfully",
      template
    });
    
  } catch (error) {
    console.error("[DIRECT SQL] Error creating template:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to create template"
    });
  }
});

// Update template endpoint
router.patch('/direct-templates/:id', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Update template request for ID:", req.params.id, req.body);
  
  try {
    const templateId = parseInt(req.params.id);
    
    if (isNaN(templateId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid template ID"
      });
    }
    
    // First, get the original template
    const getResult = await pool.query(
      "SELECT * FROM paper_templates WHERE id = $1",
      [templateId]
    );
    
    if (getResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: `Template with ID ${templateId} not found`
      });
    }
    
    const original = getResult.rows[0];
    
    // Process settings - keep original if not provided
    let settings = original.settings;
    if (req.body.settings) {
      try {
        settings = JSON.stringify(req.body.settings);
      } catch (e) {
        console.error("[DIRECT SQL] Error stringifying settings:", e);
        return res.status(400).json({
          success: false,
          message: "Invalid settings format"
        });
      }
    }
    
    // Merge the updated data with the original
    const updatedData = {
      institute_id: req.body.instituteId !== undefined ? req.body.instituteId : original.institute_id,
      name: req.body.name !== undefined ? req.body.name : original.name,
      description: req.body.description !== undefined ? req.body.description : original.description,
      subject_id: req.body.subjectId !== undefined ? req.body.subjectId : original.subject_id,
      duration: req.body.duration !== undefined ? req.body.duration : original.duration,
      total_marks: req.body.totalMarks !== undefined ? req.body.totalMarks : original.total_marks,
      settings: settings,
      updated_at: new Date()
    };
    
    // Execute the update query
    const updateQuery = `
      UPDATE paper_templates 
      SET 
        institute_id = $1,
        name = $2,
        description = $3,
        subject_id = $4,
        duration = $5,
        total_marks = $6,
        settings = $7,
        updated_at = $8
      WHERE id = $9
      RETURNING *
    `;
    
    const updateResult = await pool.query(
      updateQuery,
      [
        updatedData.institute_id,
        updatedData.name,
        updatedData.description,
        updatedData.subject_id,
        updatedData.duration,
        updatedData.total_marks,
        updatedData.settings,
        updatedData.updated_at,
        templateId
      ]
    );
    
    if (updateResult.rowCount === 0) {
      return res.status(500).json({
        success: false,
        message: "Failed to update template"
      });
    }
    
    // Format the response
    const row = updateResult.rows[0];
    const template = {
      id: row.id,
      instituteId: row.institute_id,
      name: row.name,
      description: row.description,
      createdBy: row.created_by,
      subjectId: row.subject_id,
      duration: row.duration,
      totalMarks: row.total_marks,
      settings: JSON.parse(row.settings),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
    
    console.log("[DIRECT SQL] Updated template successfully:", template);
    
    return res.json({
      success: true,
      message: "Template updated successfully",
      template
    });
    
  } catch (error) {
    console.error("[DIRECT SQL] Error updating template:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to update template"
    });
  }
});

// Delete template endpoint
router.delete('/direct-templates/:id', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Delete template request for ID:", req.params.id);
  
  try {
    const templateId = parseInt(req.params.id);
    
    if (isNaN(templateId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid template ID"
      });
    }
    
    // First, check if the template exists
    const checkResult = await pool.query(
      "SELECT id FROM paper_templates WHERE id = $1",
      [templateId]
    );
    
    if (checkResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: `Template with ID ${templateId} not found`
      });
    }
    
    // Delete the template
    const deleteResult = await pool.query(
      "DELETE FROM paper_templates WHERE id = $1 RETURNING id",
      [templateId]
    );
    
    if (deleteResult.rowCount === 0) {
      return res.status(500).json({
        success: false,
        message: "Failed to delete template"
      });
    }
    
    return res.json({
      success: true,
      message: "Template deleted successfully",
      id: deleteResult.rows[0].id
    });
    
  } catch (error) {
    console.error("[DIRECT SQL] Error deleting template:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to delete template"
    });
  }
});

export default router;