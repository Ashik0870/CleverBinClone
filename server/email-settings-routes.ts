import { Router } from 'express';
import { emailSettingsService } from './email-settings-service';
import { requireAuth, requireRole } from './auth';
import { USER_ROLES } from '@shared/schema';

const router = Router();

// Global email settings (Super Admin only)
router.get('/global', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN]), async (req, res) => {
  try {
    const settings = await emailSettingsService.getGlobalEmailSettings();
    res.json(settings || {});
  } catch (error) {
    console.error('Error fetching global email settings:', error);
    res.status(500).json({ message: 'Failed to fetch global email settings' });
  }
});

router.post('/global', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN]), async (req, res) => {
  try {
    const settings = await emailSettingsService.updateGlobalEmailSettings(req.body);
    res.json(settings);
  } catch (error) {
    console.error('Error updating global email settings:', error);
    res.status(500).json({ message: 'Failed to update global email settings' });
  }
});

// Institute email settings (Institute Admin and Super Admin)
router.get('/institute/:instituteId', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
  try {
    const instituteId = parseInt(req.params.instituteId);
    
    // Institute admins can only access their own institute's settings
    if (req.user?.role === USER_ROLES.INSTITUTE_ADMIN && req.user?.instituteId !== instituteId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const settings = await emailSettingsService.getInstituteEmailSettings(instituteId);
    res.json(settings || {});
  } catch (error) {
    console.error('Error fetching institute email settings:', error);
    res.status(500).json({ message: 'Failed to fetch institute email settings' });
  }
});

router.post('/institute/:instituteId', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
  try {
    const instituteId = parseInt(req.params.instituteId);
    
    // Institute admins can only update their own institute's settings
    if (req.user?.role === USER_ROLES.INSTITUTE_ADMIN && req.user?.instituteId !== instituteId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const settings = await emailSettingsService.updateInstituteEmailSettings(instituteId, req.body);
    res.json(settings);
  } catch (error) {
    console.error('Error updating institute email settings:', error);
    res.status(500).json({ message: 'Failed to update institute email settings' });
  }
});

// Test email connection
router.post('/test-connection', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
  try {
    const { instituteId } = req.body;
    
    // Institute admins can only test their own institute's settings
    if (req.user?.role === USER_ROLES.INSTITUTE_ADMIN && req.user?.instituteId !== instituteId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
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

// Email templates
router.get('/templates', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
  try {
    const instituteId = req.user?.role === USER_ROLES.INSTITUTE_ADMIN ? req.user?.instituteId : undefined;
    const templates = await emailSettingsService.getEmailTemplates(instituteId);
    res.json(templates);
  } catch (error) {
    console.error('Error fetching email templates:', error);
    res.status(500).json({ message: 'Failed to fetch email templates' });
  }
});

router.post('/templates', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
  try {
    const templateData = req.body;
    
    // Set institute ID for institute admins
    if (req.user?.role === USER_ROLES.INSTITUTE_ADMIN) {
      templateData.instituteId = req.user?.instituteId;
    }
    
    const template = await emailSettingsService.createEmailTemplate(templateData);
    res.json(template);
  } catch (error) {
    console.error('Error creating email template:', error);
    res.status(500).json({ message: 'Failed to create email template' });
  }
});

router.put('/templates/:templateId', requireAuth, requireRole([USER_ROLES.SUPER_ADMIN, USER_ROLES.INSTITUTE_ADMIN]), async (req, res) => {
  try {
    const templateId = parseInt(req.params.templateId);
    const template = await emailSettingsService.updateEmailTemplate(templateId, req.body);
    res.json(template);
  } catch (error) {
    console.error('Error updating email template:', error);
    res.status(500).json({ message: 'Failed to update email template' });
  }
});

export { router as emailSettingsRouter };