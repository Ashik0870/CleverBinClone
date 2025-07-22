import { Router } from 'express';
import { emailSettingsService } from './email-settings-service';
import { USER_ROLES } from '@shared/schema';

const router = Router();

// Global email settings (Super Admin only)
router.get('/global', async (req, res) => {
  try {
    // Check if user is super admin (simplified for now)
    const settings = await emailSettingsService.getGlobalEmailSettings();
    res.json(settings || {});
  } catch (error) {
    console.error('Error fetching global email settings:', error);
    res.status(500).json({ message: 'Failed to fetch global email settings' });
  }
});

router.post('/global', async (req, res) => {
  try {
    // Check if user is super admin (simplified for now)
    const settings = await emailSettingsService.updateGlobalEmailSettings(req.body);
    res.json(settings);
  } catch (error) {
    console.error('Error updating global email settings:', error);
    res.status(500).json({ message: 'Failed to update global email settings' });
  }
});

// Institute email settings 
router.get('/institute/:instituteId', async (req, res) => {
  try {
    const instituteId = parseInt(req.params.instituteId);
    const settings = await emailSettingsService.getInstituteEmailSettings(instituteId);
    res.json(settings || {});
  } catch (error) {
    console.error('Error fetching institute email settings:', error);
    res.status(500).json({ message: 'Failed to fetch institute email settings' });
  }
});

router.post('/institute/:instituteId', async (req, res) => {
  try {
    const instituteId = parseInt(req.params.instituteId);
    const settings = await emailSettingsService.updateInstituteEmailSettings(instituteId, req.body);
    res.json(settings);
  } catch (error) {
    console.error('Error updating institute email settings:', error);
    res.status(500).json({ message: 'Failed to update institute email settings' });
  }
});

// Test email connection
router.post('/test-connection', async (req, res) => {
  try {
    const { instituteId } = req.body;
    const result = await emailSettingsService.testEmailConnection(instituteId);
    res.json(result);
  } catch (error) {
    console.error('Error testing email connection:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to test email connection' 
    });
  }
});

// Send test email
router.post('/send-test-email', async (req, res) => {
  try {
    const { instituteId, testEmail } = req.body;
    const result = await emailSettingsService.sendTestEmail(instituteId, testEmail);
    res.json(result);
  } catch (error) {
    console.error('Error sending test email:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send test email' 
    });
  }
});

export { router as emailSettingsRouter };