import { Router, Request, Response } from 'express';
import { db } from './db';
import { paperTemplates } from '@shared/schema';
import { sql, eq } from 'drizzle-orm';

const router = Router();

router.get('/direct-templates', async (req: Request, res: Response) => {
  try {
    const { instituteId } = req.query;
    let templatesQuery = db.select().from(paperTemplates);
    
    if (instituteId) {
      templatesQuery = templatesQuery.where(eq(paperTemplates.instituteId, parseInt(instituteId as string)));
    }
    
    const allTemplates = await templatesQuery;
    
    // Parse the settings JSON for each template
    const formattedTemplates = allTemplates.map(template => ({
      ...template,
      settings: typeof template.settings === 'string' 
        ? JSON.parse(template.settings) 
        : template.settings
    }));
    
    res.json({ templates: formattedTemplates });
  } catch (error) {
    console.error("Error fetching templates:", error);
    res.status(500).json({
      message: "Error fetching templates"
    });
  }
});

router.get('/direct-templates/:id', async (req: Request, res: Response) => {
  try {
    const templateId = parseInt(req.params.id);
    
    if (isNaN(templateId)) {
      return res.status(400).json({
        message: "Invalid template ID"
      });
    }
    
    const [template] = await db
      .select()
      .from(paperTemplates)
      .where(eq(paperTemplates.id, templateId));
    
    if (!template) {
      return res.status(404).json({
        message: "Template not found"
      });
    }
    
    // Parse the settings JSON
    const formattedTemplate = {
      ...template,
      settings: typeof template.settings === 'string' 
        ? JSON.parse(template.settings) 
        : template.settings
    };
    
    res.json({ template: formattedTemplate });
  } catch (error) {
    console.error("Error fetching template:", error);
    res.status(500).json({
      message: "Error fetching template"
    });
  }
});

router.post('/direct-templates', async (req: Request, res: Response) => {
  try {
    const templateData = req.body;
    
    // Add fallback for createdBy if missing (use 1 as default for admin user)
    if (!templateData.createdBy) {
      console.log("Warning: createdBy field was missing - using fallback value of 1");
      templateData.createdBy = 1;
    }
    
    // Convert settings to JSON string if it's an object
    const settings = typeof templateData.settings === 'object' 
      ? JSON.stringify(templateData.settings) 
      : templateData.settings;
    
    // Create the template
    const [newTemplate] = await db
      .insert(paperTemplates)
      .values({
        ...templateData,
        settings
      })
      .returning();
    
    // Format the response
    const formattedTemplate = {
      ...newTemplate,
      settings: typeof newTemplate.settings === 'string' 
        ? JSON.parse(newTemplate.settings) 
        : newTemplate.settings
    };
    
    res.status(201).json({ 
      message: "Template created successfully",
      template: formattedTemplate
    });
  } catch (error) {
    console.error("Error creating template:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    res.status(500).json({
      message: "Error creating template",
      error: errorMessage,
      details: error
    });
  }
});

router.patch('/direct-templates/:id', async (req: Request, res: Response) => {
  try {
    const templateId = parseInt(req.params.id);
    
    if (isNaN(templateId)) {
      return res.status(400).json({
        message: "Invalid template ID"
      });
    }
    
    // Get the existing template
    const [existingTemplate] = await db
      .select()
      .from(paperTemplates)
      .where(eq(paperTemplates.id, templateId));
    
    if (!existingTemplate) {
      return res.status(404).json({
        message: "Template not found"
      });
    }
    
    // Process settings - keep original if not provided
    let settings = existingTemplate.settings;
    if (req.body.settings) {
      settings = typeof req.body.settings === 'object' 
        ? JSON.stringify(req.body.settings) 
        : req.body.settings;
    }
    
    // Add fallback for createdBy if missing
    if (!req.body.createdBy) {
      console.log("Warning: createdBy field was missing in update - using fallback value of 1");
      req.body.createdBy = 1;
    }
    
    // Update the template
    const [updatedTemplate] = await db
      .update(paperTemplates)
      .set({
        name: req.body.name || existingTemplate.name,
        description: req.body.description !== undefined ? req.body.description : existingTemplate.description,
        subjectId: req.body.subjectId !== undefined ? req.body.subjectId : existingTemplate.subjectId,
        duration: req.body.duration || existingTemplate.duration,
        totalMarks: req.body.totalMarks || existingTemplate.totalMarks,
        settings,
        updatedAt: new Date()
      })
      .where(eq(paperTemplates.id, templateId))
      .returning();
    
    // Format the response
    const formattedTemplate = {
      ...updatedTemplate,
      settings: typeof updatedTemplate.settings === 'string' 
        ? JSON.parse(updatedTemplate.settings) 
        : updatedTemplate.settings
    };
    
    res.json({ 
      message: "Template updated successfully",
      template: formattedTemplate
    });
  } catch (error) {
    console.error("Error updating template:", error);
    res.status(500).json({
      message: "Error updating template"
    });
  }
});

router.delete('/direct-templates/:id', async (req: Request, res: Response) => {
  try {
    const templateId = parseInt(req.params.id);
    
    if (isNaN(templateId)) {
      return res.status(400).json({
        message: "Invalid template ID"
      });
    }
    
    // Get the existing template
    const [existingTemplate] = await db
      .select()
      .from(paperTemplates)
      .where(eq(paperTemplates.id, templateId));
    
    if (!existingTemplate) {
      return res.status(404).json({
        message: "Template not found"
      });
    }
    
    // Delete the template
    const [deletedTemplate] = await db
      .delete(paperTemplates)
      .where(eq(paperTemplates.id, templateId))
      .returning();
    
    res.json({ 
      message: "Template deleted successfully",
      id: deletedTemplate.id
    });
  } catch (error) {
    console.error("Error deleting template:", error);
    res.status(500).json({
      message: "Error deleting template"
    });
  }
});

export default router;