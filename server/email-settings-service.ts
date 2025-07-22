import { db } from './db';
import { globalEmailSettings, instituteEmailSettings, emailTemplates } from '@shared/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

// Simple encryption for storing passwords (in production, use a proper key management service)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'qpg-email-key-2025-default-change-this';

function encrypt(text: string): string {
  if (!text) return '';
  const cipher = crypto.createCipher('aes-192-cbc', ENCRYPTION_KEY);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

function decrypt(encryptedText: string): string {
  if (!encryptedText) return '';
  try {
    const decipher = crypto.createDecipher('aes-192-cbc', ENCRYPTION_KEY);
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    console.error('Failed to decrypt password:', error);
    return '';
  }
}

export class EmailSettingsService {
  // Global email settings
  async getGlobalEmailSettings() {
    const [settings] = await db.select().from(globalEmailSettings).limit(1);
    if (settings && settings.smtpPassword) {
      settings.smtpPassword = decrypt(settings.smtpPassword);
    }
    return settings;
  }

  async updateGlobalEmailSettings(settingsData: any) {
    if (settingsData.smtpPassword) {
      settingsData.smtpPassword = encrypt(settingsData.smtpPassword);
    }
    settingsData.updatedAt = new Date();

    const [existing] = await db.select().from(globalEmailSettings).limit(1);
    
    if (existing) {
      const [updated] = await db
        .update(globalEmailSettings)
        .set(settingsData)
        .where(eq(globalEmailSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(globalEmailSettings)
        .values(settingsData)
        .returning();
      return created;
    }
  }

  // Institute email settings
  async getInstituteEmailSettings(instituteId: number) {
    const [settings] = await db
      .select()
      .from(instituteEmailSettings)
      .where(eq(instituteEmailSettings.instituteId, instituteId))
      .limit(1);
    
    if (settings && settings.smtpPassword) {
      settings.smtpPassword = decrypt(settings.smtpPassword);
    }
    return settings;
  }

  async updateInstituteEmailSettings(instituteId: number, settingsData: any) {
    if (settingsData.smtpPassword) {
      settingsData.smtpPassword = encrypt(settingsData.smtpPassword);
    }
    settingsData.updatedAt = new Date();
    settingsData.instituteId = instituteId;

    const [existing] = await db
      .select()
      .from(instituteEmailSettings)
      .where(eq(instituteEmailSettings.instituteId, instituteId))
      .limit(1);
    
    if (existing) {
      const [updated] = await db
        .update(instituteEmailSettings)
        .set(settingsData)
        .where(eq(instituteEmailSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(instituteEmailSettings)
        .values(settingsData)
        .returning();
      return created;
    }
  }

  // Get effective email settings (institute first, fallback to global)
  async getEffectiveEmailSettings(instituteId?: number) {
    let settings = null;
    
    if (instituteId) {
      settings = await this.getInstituteEmailSettings(instituteId);
      if (!settings || (!settings.isActive && settings.useGlobalFallback)) {
        settings = await this.getGlobalEmailSettings();
      }
    } else {
      settings = await this.getGlobalEmailSettings();
    }
    
    return settings;
  }

  // Test email connection
  async testEmailConnection(instituteId?: number) {
    const settings = await this.getEffectiveEmailSettings(instituteId);
    
    if (!settings) {
      return { success: false, message: 'No email settings configured' };
    }

    try {
      // Import email service dynamically to avoid circular dependencies
      const { emailService } = await import('./email-service');
      
      // Update email service configuration with Gmail-specific fixes
      const config: any = {
        host: settings.smtpHost || 'smtp.gmail.com',
        port: settings.smtpPort || 587,
        secure: settings.smtpPort === 465, // true for port 465, false for other ports
        auth: {
          user: settings.smtpUser || '',
          pass: settings.smtpPassword || ''
        }
      };
      
      // Add Gmail-specific configuration for better compatibility
      if (settings.smtpHost === 'smtp.gmail.com') {
        config.secure = false; // Use STARTTLS
        config.requireTLS = true;
        config.tls = {
          ciphers: 'SSLv3'
        };
      }
      
      emailService.updateConfiguration(config);

      // Test the connection
      const result = await emailService.testConnection();
      return result;
    } catch (error) {
      console.error('Email connection test failed:', error);
      return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Unknown error occurred' 
      };
    }
  }

  // Send test email
  async sendTestEmail(instituteId?: number, testEmailAddress?: string): Promise<{ success: boolean; message: string }> {
    try {
      const settings = await this.getEffectiveEmailSettings(instituteId);
      
      if (!settings) {
        return { success: false, message: 'No email settings configured' };
      }

      const { emailService } = await import('./email-service');
      
      // Update email service configuration
      const config: any = {
        host: settings.smtpHost || 'smtp.gmail.com',
        port: settings.smtpPort || 587,
        secure: settings.smtpPort === 465,
        auth: {
          user: settings.smtpUser || '',
          pass: settings.smtpPassword || ''
        }
      };
      
      if (settings.smtpHost === 'smtp.gmail.com') {
        config.secure = false;
        config.requireTLS = true;
        config.tls = {
          ciphers: 'SSLv3'
        };
      }
      
      emailService.updateConfiguration(config);

      // Send test email
      const recipient = testEmailAddress || settings.testEmail || settings.fromEmail;
      if (!recipient) {
        return { success: false, message: 'No test email address configured' };
      }

      const testEmailResult = await emailService.sendEmail({
        to: recipient,
        from: `${settings.fromName || 'QPG System'} <${settings.fromEmail}>`,
        subject: 'QPG Email Test - Configuration Successful',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #3b82f6; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0;">Email Test Successful!</h1>
            </div>
            <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #e5e7eb;">
              <p>Congratulations! Your QPG email configuration is working correctly.</p>
              <div style="background: white; padding: 15px; border-radius: 6px; border-left: 4px solid #10b981; margin: 20px 0;">
                <p style="margin: 0; color: #059669;"><strong>✓ SMTP Connection: Success</strong></p>
                <p style="margin: 5px 0 0 0; font-size: 14px; color: #6b7280;">
                  Server: ${settings.smtpHost}<br>
                  Port: ${settings.smtpPort}<br>
                  From: ${settings.fromEmail}
                </p>
              </div>
              <p style="margin-bottom: 0;">Your Question Paper Generator system is now ready to send automated notifications and emails to users.</p>
            </div>
            <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #6b7280;">
              <p>This is an automated test message from your QPG system.</p>
            </div>
          </div>
        `
      });

      if (testEmailResult.success) {
        return { success: true, message: `Test email sent successfully to ${recipient}` };
      } else {
        return { success: false, message: testEmailResult.message || 'Failed to send test email' };
      }
    } catch (error) {
      console.error('Error sending test email:', error);
      return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Failed to send test email' 
      };
    }
  }

  // Email templates
  async getEmailTemplates(instituteId?: number) {
    if (instituteId) {
      return await db
        .select()
        .from(emailTemplates)
        .where(eq(emailTemplates.instituteId, instituteId));
    } else {
      return await db
        .select()
        .from(emailTemplates)
        .where(eq(emailTemplates.instituteId, null));
    }
  }

  async createEmailTemplate(templateData: any) {
    const [created] = await db
      .insert(emailTemplates)
      .values(templateData)
      .returning();
    return created;
  }

  async updateEmailTemplate(templateId: number, templateData: any) {
    templateData.updatedAt = new Date();
    const [updated] = await db
      .update(emailTemplates)
      .set(templateData)
      .where(eq(emailTemplates.id, templateId))
      .returning();
    return updated;
  }
}

export const emailSettingsService = new EmailSettingsService();