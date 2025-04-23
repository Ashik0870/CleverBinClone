// Script to test the direct-templates API endpoint with curl
import { exec } from 'child_process';
import * as util from 'util';

const execPromise = util.promisify(exec);

async function testDirectTemplatesAPI() {
  console.log('Testing direct-templates API endpoint...');

  // The payload exactly as provided, with createdBy added
  const payload = {
    instituteId: 3,
    name: "Testing",
    description: "Idu desc",
    subjectId: 3,
    duration: 180,
    totalMarks: 100,
    createdBy: 1, // Added this missing field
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

  try {
    const curlCommand = `curl -X POST http://localhost:5000/direct-sql-api/direct-templates -H "Content-Type: application/json" -d '${JSON.stringify(payload)}'`;
    console.log('Executing curl command:', curlCommand);
    
    const { stdout, stderr } = await execPromise(curlCommand);
    
    if (stderr) {
      console.error('Error executing curl command:', stderr);
    }
    
    console.log('API Response:', stdout);
  } catch (error) {
    console.error('Error executing test:', error);
  }
}

testDirectTemplatesAPI();