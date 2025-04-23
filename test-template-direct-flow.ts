// Script to test both listing and creating templates using direct SQL API
import { exec } from 'child_process';
import * as util from 'util';

const execPromise = util.promisify(exec);

async function testTemplateWorkflow() {
  console.log('===== TEMPLATE API TEST WORKFLOW =====');
  
  // Step 1: List existing templates
  console.log('\n1. Listing existing templates...');
  try {
    const listCommand = `curl -X GET http://localhost:5000/direct-sql-api/direct-templates?instituteId=3`;
    console.log('Executing command:', listCommand);
    
    const { stdout: listResponse } = await execPromise(listCommand);
    console.log('List templates response:', listResponse);
    
    // Step 2: Create a new template with the correct payload
    console.log('\n2. Creating a new template...');
    
    // The payload as provided by the user
    const templatePayload = {
      instituteId: 3,
      name: "Testing API Fix",
      description: "Testing with fixed endpoint path",
      subjectId: 3,
      duration: 180,
      totalMarks: 100,
      createdBy: 1, // Make sure to include createdBy field
      settings: {
        instructions: "idu instructions",
        headerText: "Suru",
        footerText: "Nanu madiddu",
        watermarkText: "yenu illa",
        difficultyDistribution: {
          easy: 30,
          medium: 50,
          hard: 20
        },
        typeDistribution: {
          mcq_single: 10,
          mcq_multiple: 0,
          short_answer: 10,
          long_answer: 10,
          assertion_reason: 10,
          match_following: 10,
          fill_blanks: 50
        }
      }
    };
    
    const createCommand = `curl -X POST http://localhost:5000/direct-sql-api/direct-templates -H "Content-Type: application/json" -d '${JSON.stringify(templatePayload)}'`;
    console.log('Executing command:', createCommand);
    
    const { stdout: createResponse } = await execPromise(createCommand);
    console.log('Create template response:', createResponse);
    
    // Step 3: List templates again to confirm the new one is there
    console.log('\n3. Verifying template was created...');
    const { stdout: verifyResponse } = await execPromise(listCommand);
    console.log('Updated templates list:', verifyResponse);
    
    console.log('\nTest workflow completed successfully!');
  } catch (error) {
    console.error('Error executing test workflow:', error);
  }
}

// Run the test
testTemplateWorkflow();