import { Router, Request, Response } from 'express';
import { nanoid } from 'nanoid';
import { db } from './db';
import { users } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import { hashPassword } from './auth';

const router = Router();

/**
 * Public endpoint to request a password reset
 * This endpoint doesn't require authentication
 */
router.post("/auth/request-reset", async (req: Request, res: Response) => {
  try {
    console.log("Auth router: Password reset request received");
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        message: "Email is required"
      });
    }
    
    // Find user by email
    const [user] = await db.select().from(users).where(eq(users.email, email));
    
    if (!user) {
      // For security reasons, don't reveal that the email doesn't exist
      // Just pretend we sent an email
      return res.status(200).json({
        message: "If a user with that email exists, a password reset link has been sent."
      });
    }
    
    // Generate a reset token (in production you'd use a library like crypto)
    const resetToken = nanoid(32);
    const resetExpires = new Date(Date.now() + 3600000); // 1 hour from now
    
    // Store the token in the database
    await db
      .update(users)
      .set({
        resetPasswordToken: resetToken,
        resetPasswordExpires: resetExpires
      })
      .where(eq(users.id, user.id));
    
    // In a real application, you would send an email with the reset link
    // For this example, we'll just return the token directly
    console.log(`Reset token for ${email}: ${resetToken}`);
    
    return res.status(200).json({
      message: "If a user with that email exists, a password reset link has been sent.",
      // Only include this in development for testing
      resetLink: `/auth/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}`
    });
  } catch (error) {
    console.error("Error requesting password reset:", error);
    return res.status(500).json({
      message: "Error processing password reset request"
    });
  }
});

/**
 * Public endpoint to reset a password with a token
 * This endpoint doesn't require authentication
 */
router.post("/auth/reset-password", async (req: Request, res: Response) => {
  try {
    console.log("Auth router: Password reset submission received");
    const { token, email, password } = req.body;
    
    if (!token || !email || !password) {
      return res.status(400).json({
        message: "Token, email, and password are required"
      });
    }
    
    // Find user by email and token
    const [user] = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.email, email),
          eq(users.resetPasswordToken, token)
        )
      );
    
    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired password reset token"
      });
    }
    
    // Check if token has expired
    if (user.resetPasswordExpires && new Date(user.resetPasswordExpires) < new Date()) {
      return res.status(400).json({
        message: "Password reset token has expired"
      });
    }
    
    // Hash the new password
    const hashedPassword = await hashPassword(password);
    
    // Update the user's password and clear the reset token
    await db
      .update(users)
      .set({
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null,
        updatedAt: new Date()
      })
      .where(eq(users.id, user.id));
    
    console.log("Password successfully reset for user:", user.username);
    
    return res.status(200).json({
      message: "Password has been reset successfully"
    });
  } catch (error) {
    console.error("Error resetting password:", error);
    return res.status(500).json({
      message: "Error resetting password"
    });
  }
});

export { router as authRouter };