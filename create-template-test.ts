import { db } from './server/db';
import { paperTemplates } from './shared/schema';

async function createTemplate() {
  console.log('Starting template creation directly to database...');
  
  try {
    const templateData = {
      instituteId: 3,
      name: "Direct DB Test Template",
      description: "Created directly using the database",
      subjectId: 3,
      duration: 180,
      totalMarks: 100,
      createdBy: 1, // IMPORTANT: This is the user ID that must be set
      settings: JSON.stringify({
        instructions: "Test instructions",
        headerText: "Test header",
        footerText: "Test footer",
        watermarkText: "Test watermark",
        difficultyDistribution: { easy: 30, medium: 50, hard: 20 },
        typeDistribution: {
          mcq_single: 10,
          mcq_multiple: 10,
          short_answer: 10,
          long_answer: 10,
          assertion_reason: 10,
          match_following: 10,
          fill_blanks: 40
        }
      })
    };
    
    const [newTemplate] = await db
      .insert(paperTemplates)
      .values(templateData)
      .returning();
    
    console.log('Template created successfully!');
    console.log('New template:', newTemplate);
    
    // Verify we can retrieve it
    const templates = await db.select().from(paperTemplates).where({
      instituteId: 3
    });
    
    console.log('All templates:', templates);
    
  } catch (error) {
    console.error('Error creating template:', error);
  } finally {
    // Close the database connection
    process.exit(0);
  }
}

createTemplate();