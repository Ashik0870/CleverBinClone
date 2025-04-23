import express, { type Request, Response } from "express";
import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from "ws";

// Don't import anything from the regular app code
// Create a completely standalone router

// Configure neon with websockets
neonConfig.webSocketConstructor = ws;

// Create a totally separate connection pool
const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });

// Create a dedicated router
const router = express.Router();

// Test connection endpoint
router.get('/test-connection', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Test connection request");
  
  try {
    const result = await pool.query("SELECT 1 as test");
    console.log("[DIRECT SQL] Test connection successful:", result.rows[0]);
    
    return res.json({
      success: true,
      message: "Connection successful",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("[DIRECT SQL] Test connection error:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Connection failed"
    });
  }
});

// Get all topics
router.get('/topics', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Get all topics request");
  
  try {
    const result = await pool.query("SELECT * FROM topics ORDER BY id");
    console.log(`[DIRECT SQL] Found ${result.rowCount} topics`);
    
    // Format data to match client expectations
    const formattedTopics = result.rows.map(row => ({
      id: row.id,
      chapterId: row.chapter_id,
      name: row.name,
      description: row.description,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
    
    return res.json({
      success: true,
      topics: formattedTopics
    });
  } catch (error) {
    console.error("[DIRECT SQL] Get topics error:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to get topics"
    });
  }
});

// Update topic endpoint
router.post('/update-topic', async (req: Request, res: Response) => {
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
router.post('/delete-topic', async (req: Request, res: Response) => {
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

// Create question endpoint - for development testing only
router.post('/direct-questions', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Create question request:", req.body);
  
  try {
    const { instituteId, subjectId, chapterId, topicId, type, difficulty, marks, content, options } = req.body;
    
    // Default createdBy to 1 (system user) for testing
    const createdBy = 1;
    const now = new Date();
    
    // Verify database connection
    const connTest = await pool.query("SELECT 1");
    console.log("[DIRECT SQL] Connection verified:", connTest.rows);
    
    // Execute insert query
    const insertQuery = `
      INSERT INTO questions (
        institute_id, subject_id, chapter_id, topic_id, created_by, 
        type, difficulty, marks, content, options, 
        created_at, updated_at, usage_count
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `;
    
    const insertResult = await pool.query(
      insertQuery,
      [
        instituteId, 
        subjectId, 
        chapterId || null, 
        topicId || null, 
        createdBy,
        type, 
        difficulty, 
        marks, 
        content, 
        JSON.stringify(options), 
        now, 
        now, 
        0
      ]
    );
    
    if (insertResult.rowCount === 0) {
      return res.json({
        success: false,
        message: "Creation failed - no rows affected"
      });
    }
    
    // Format data for response
    const newQuestion = {
      id: insertResult.rows[0].id,
      instituteId: insertResult.rows[0].institute_id,
      subjectId: insertResult.rows[0].subject_id,
      chapterId: insertResult.rows[0].chapter_id,
      topicId: insertResult.rows[0].topic_id,
      createdBy: insertResult.rows[0].created_by,
      type: insertResult.rows[0].type,
      difficulty: insertResult.rows[0].difficulty,
      marks: insertResult.rows[0].marks,
      content: insertResult.rows[0].content,
      options: insertResult.rows[0].options,
      createdAt: insertResult.rows[0].created_at,
      updatedAt: insertResult.rows[0].updated_at,
      usageCount: insertResult.rows[0].usage_count
    };
    
    return res.json({
      success: true,
      message: "Question created successfully",
      question: newQuestion
    });
  
  } catch (error) {
    console.error("[DIRECT SQL] Error creating question:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to create question"
    });
  }
});

// Get questions endpoint - for development testing only
router.get('/direct-questions', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Get questions request:", req.query);
  
  try {
    // Build query with filters
    let query = "SELECT * FROM questions WHERE 1=1";
    const queryParams: any[] = [];
    let paramIndex = 1;
    
    if (req.query.instituteId) {
      query += ` AND institute_id = $${paramIndex++}`;
      queryParams.push(req.query.instituteId);
    }
    
    if (req.query.subjectId) {
      query += ` AND subject_id = $${paramIndex++}`;
      queryParams.push(req.query.subjectId);
    }
    
    if (req.query.chapterId) {
      query += ` AND chapter_id = $${paramIndex++}`;
      queryParams.push(req.query.chapterId);
    }
    
    if (req.query.topicId) {
      query += ` AND topic_id = $${paramIndex++}`;
      queryParams.push(req.query.topicId);
    }
    
    query += " ORDER BY id DESC";
    
    // Execute query
    const result = await pool.query(query, queryParams);
    console.log(`[DIRECT SQL] Found ${result.rowCount} questions`);
    
    // Format data for response
    const formattedQuestions = result.rows.map(row => ({
      id: row.id,
      instituteId: row.institute_id,
      subjectId: row.subject_id,
      chapterId: row.chapter_id,
      topicId: row.topic_id,
      createdBy: row.created_by,
      type: row.type,
      difficulty: row.difficulty,
      marks: row.marks,
      content: row.content,
      options: row.options,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      usageCount: row.usage_count
    }));
    
    return res.json({
      success: true,
      questions: formattedQuestions
    });
  
  } catch (error) {
    console.error("[DIRECT SQL] Error getting questions:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to get questions"
    });
  }
});

// Get a single question by ID - for development testing
router.get('/direct-questions/:id', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Get single question request for ID:", req.params.id);
  
  try {
    const questionId = parseInt(req.params.id);
    
    if (isNaN(questionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID"
      });
    }
    
    // Execute query
    const result = await pool.query(
      "SELECT * FROM questions WHERE id = $1",
      [questionId]
    );
    
    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: `Question with ID ${questionId} not found`
      });
    }
    
    // Format data for response
    const row = result.rows[0];
    const question = {
      id: row.id,
      instituteId: row.institute_id,
      subjectId: row.subject_id,
      chapterId: row.chapter_id,
      topicId: row.topic_id,
      createdBy: row.created_by,
      type: row.type,
      difficulty: row.difficulty,
      marks: row.marks,
      content: row.content,
      options: row.options,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      usageCount: row.usage_count
    };
    
    return res.json({
      success: true,
      question
    });
  
  } catch (error) {
    console.error("[DIRECT SQL] Error getting question:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to get question"
    });
  }
});

// Direct endpoint for subjects
router.get('/direct-subjects', async (req: Request, res: Response) => {
  try {
    const instituteId = req.query.instituteId;
    console.log("[DIRECT SQL] Getting subjects for institute:", instituteId);
    
    let query = "SELECT * FROM subjects";
    const params: any[] = [];
    
    if (instituteId) {
      query += " WHERE institute_id = $1";
      params.push(instituteId);
    }
    
    query += " ORDER BY name ASC";
    
    const result = await pool.query(query, params);
    console.log("[DIRECT SQL] Found subjects:", result.rows);
    
    res.json({
      success: true,
      subjects: result.rows.map(row => ({
        id: row.id,
        instituteId: row.institute_id,
        name: row.name,
        code: row.code,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }))
    });
  } catch (error) {
    console.error("[DIRECT SQL] Error fetching subjects:", error);
    res.status(500).json({ 
      success: false,
      message: "Error fetching subjects", 
      error: String(error) 
    });
  }
});

// Update question endpoint - for development testing only
router.patch('/direct-questions/:id', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Update question request for ID:", req.params.id, req.body);
  
  try {
    const questionId = parseInt(req.params.id);
    
    if (isNaN(questionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID"
      });
    }
    
    // First, check if the question exists
    const checkResult = await pool.query(
      "SELECT * FROM questions WHERE id = $1",
      [questionId]
    );
    
    if (checkResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: `Question with ID ${questionId} not found`
      });
    }
    
    // Get the original data
    const original = checkResult.rows[0];
    
    // Merge the updated data with the original, properly handling undefined values
    const updatedData = {
      institute_id: req.body.instituteId !== undefined ? req.body.instituteId : original.institute_id,
      subject_id: req.body.subjectId !== undefined ? req.body.subjectId : original.subject_id,
      chapter_id: req.body.chapterId !== undefined ? req.body.chapterId : original.chapter_id,
      topic_id: req.body.topicId !== undefined ? req.body.topicId : original.topic_id,
      type: req.body.type !== undefined ? req.body.type : original.type,
      difficulty: req.body.difficulty !== undefined ? req.body.difficulty : original.difficulty,
      marks: req.body.marks !== undefined ? req.body.marks : original.marks,
      content: req.body.content !== undefined ? req.body.content : original.content,
      options: req.body.options !== undefined ? 
        (typeof req.body.options === 'string' ? req.body.options : JSON.stringify(req.body.options)) 
        : original.options,
      updated_at: new Date()
    };
    
    // Log the update operation
    try {
      console.log("[DIRECT SQL] Updating question with new data:", {
        original: { ...original, options: JSON.parse(original.options) },
        updated: { ...updatedData, options: typeof updatedData.options === 'string' ? JSON.parse(updatedData.options) : updatedData.options }
      });
    } catch (parseError) {
      console.error("[DIRECT SQL] Error during logging:", parseError);
      console.log("[DIRECT SQL] Raw update data:", { 
        original, 
        updated: updatedData 
      });
    }
    
    // Execute the update query
    const updateQuery = `
      UPDATE questions 
      SET 
        institute_id = $1,
        subject_id = $2,
        chapter_id = $3,
        topic_id = $4,
        type = $5,
        difficulty = $6,
        marks = $7,
        content = $8,
        options = $9,
        updated_at = $10
      WHERE id = $11
      RETURNING *
    `;
    
    const updateResult = await pool.query(
      updateQuery,
      [
        updatedData.institute_id,
        updatedData.subject_id,
        updatedData.chapter_id,
        updatedData.topic_id,
        updatedData.type,
        updatedData.difficulty,
        updatedData.marks,
        updatedData.content,
        updatedData.options,
        updatedData.updated_at,
        questionId
      ]
    );
    
    if (updateResult.rowCount === 0) {
      return res.status(500).json({
        success: false,
        message: "Failed to update question"
      });
    }
    
    // Format the response
    const row = updateResult.rows[0];
    let question;
    
    try {
      question = {
        id: row.id,
        instituteId: row.institute_id,
        subjectId: row.subject_id,
        chapterId: row.chapter_id,
        topicId: row.topic_id,
        createdBy: row.created_by,
        type: row.type,
        difficulty: row.difficulty,
        marks: row.marks,
        content: row.content,
        options: JSON.parse(row.options),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        usageCount: row.usage_count
      };
      
      console.log("[DIRECT SQL] Updated question successfully:", question);
    } catch (parseError) {
      console.error("[DIRECT SQL] Error parsing options in response:", parseError);
      
      // Fallback without parsing options
      question = {
        id: row.id,
        instituteId: row.institute_id,
        subjectId: row.subject_id,
        chapterId: row.chapter_id,
        topicId: row.topic_id,
        createdBy: row.created_by,
        type: row.type,
        difficulty: row.difficulty,
        marks: row.marks,
        content: row.content,
        options: row.options, // Return as raw string
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        usageCount: row.usage_count
      };
      
      console.log("[DIRECT SQL] Updated question (options as string):", question);
    }
    
    return res.json({
      success: true,
      message: "Question updated successfully",
      question
    });
    
  } catch (error) {
    console.error("[DIRECT SQL] Error updating question:", error);
    
    // Log more details about the request body to help debug
    console.error("[DIRECT SQL] Request body that caused error:", req.body);
    console.error("[DIRECT SQL] Options type:", typeof req.body.options);
    
    if (req.body.options) {
      try {
        // Test parsing to see if that's the issue
        const testParse = JSON.stringify(req.body.options);
        console.error("[DIRECT SQL] JSON stringify test:", testParse);
      } catch (e) {
        console.error("[DIRECT SQL] Error stringifying options:", e);
      }
    }
    
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to update question",
      details: error instanceof Error ? error.stack : undefined
    });
  }
});

// Delete question endpoint - for development testing only
router.delete('/direct-questions/:id', async (req: Request, res: Response) => {
  console.log("[DIRECT SQL] Delete question request for ID:", req.params.id);
  
  try {
    const questionId = parseInt(req.params.id);
    
    if (isNaN(questionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID"
      });
    }
    
    // First, check if the question exists
    const checkResult = await pool.query(
      "SELECT id FROM questions WHERE id = $1",
      [questionId]
    );
    
    if (checkResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: `Question with ID ${questionId} not found`
      });
    }
    
    // Delete the question
    const deleteResult = await pool.query(
      "DELETE FROM questions WHERE id = $1 RETURNING id",
      [questionId]
    );
    
    if (deleteResult.rowCount === 0) {
      return res.status(500).json({
        success: false,
        message: "Failed to delete question"
      });
    }
    
    return res.json({
      success: true,
      message: "Question deleted successfully",
      id: deleteResult.rows[0].id
    });
    
  } catch (error) {
    console.error("[DIRECT SQL] Error deleting question:", error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to delete question"
    });
  }
});

// Export the router for use in the main app
export default router;