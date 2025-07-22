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