import { db } from './db';
import { institutes } from '@shared/schema';

async function testInstituteAPI() {
  try {
    console.log('Fetching institutes from database...');
    const allInstitutes = await db.select().from(institutes);
    
    console.log(`Found ${allInstitutes.length} institutes:`);
    allInstitutes.forEach(institute => {
      console.log(`ID: ${institute.id}, Name: ${institute.name}, Subdomain: ${institute.subdomain}`);
    });
    
    if (allInstitutes.length === 0) {
      console.log('No institutes found in the database. Creating a sample institute...');
      
      // Create a sample institute if none exists
      const [newInstitute] = await db
        .insert(institutes)
        .values({
          name: 'Demo University',
          code: 'DEMO01',
          subdomain: 'demo',
          contactEmail: 'admin@demo.edu',
          settings: {
            headerText: 'Demo University Exam Papers',
            footerText: '© 2025 Demo University',
            primaryColor: '#4a6da7',
            secondaryColor: '#f9a826',
            watermarkText: 'DEMO UNIVERSITY'
          },
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning();
        
      console.log('Created sample institute:');
      console.log(`ID: ${newInstitute.id}, Name: ${newInstitute.name}, Subdomain: ${newInstitute.subdomain}`);
    }
    
  } catch (error) {
    console.error('Error during institute API test:', error);
  } finally {
    process.exit(0);
  }
}

testInstituteAPI();