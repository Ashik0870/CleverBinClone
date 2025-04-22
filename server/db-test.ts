import { pool } from './db';

// This file is for direct testing of database operations
// Run with: npx tsx server/db-test.ts

const runTests = async () => {
  try {
    console.log('Starting database test');
    
    // Test basic connection
    const connResult = await pool.query('SELECT 1 as test');
    console.log('Connection test:', connResult.rows[0]);
    
    // Get all topics
    const topicsResult = await pool.query('SELECT * FROM topics');
    console.log(`Found ${topicsResult.rowCount} topics:`, topicsResult.rows);
    
    // Test topic operations if there are topics
    if (topicsResult.rowCount > 0) {
      const testTopic = topicsResult.rows[0];
      console.log('Selected test topic:', testTopic);
      
      // Update a topic (with rollback)
      console.log('Testing update operation...');
      
      // Start a transaction
      await pool.query('BEGIN');
      
      try {
        // Modify name temporarily
        const temporaryName = `${testTopic.name}_TEST_${Math.random().toString(36).substring(7)}`;
        const updateResult = await pool.query(
          'UPDATE topics SET name = $1 WHERE id = $2 RETURNING *',
          [temporaryName, testTopic.id]
        );
        
        console.log('Update result:', updateResult.rows[0]);
        
        // Verify the change
        const verifyResult = await pool.query(
          'SELECT * FROM topics WHERE id = $1',
          [testTopic.id]
        );
        
        console.log('Verification result:', verifyResult.rows[0]);
        
        // Roll back to prevent actual database modification
        await pool.query('ROLLBACK');
        console.log('Successfully rolled back test changes');
      } catch (error) {
        // Ensure rollback on error
        await pool.query('ROLLBACK');
        throw error;
      }
    }
    
    console.log('All tests completed successfully');
  } catch (error) {
    console.error('Error in database tests:', error);
  } finally {
    // Close the pool connection
    await pool.end();
  }
};

// Execute tests
runTests();