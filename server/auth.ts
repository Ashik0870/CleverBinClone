import { type Request, Response, NextFunction } from "express";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import bcrypt from "bcrypt";
import MemoryStore from "memorystore";
import { db } from "./db";
import { users, USER_ROLES, type User } from "@shared/schema";
import { eq } from "drizzle-orm";

const MemoryStoreSession = MemoryStore(session);

// Set up passport local strategy for authentication
passport.use(
  new LocalStrategy(async (username, password, done) => {
    try {
      console.log(`LocalStrategy: Authenticating user ${username}`);
      
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.username, username));

      if (!user) {
        console.log(`LocalStrategy: User not found: ${username}`);
        return done(null, false, { message: "Invalid username or password" });
      }

      console.log(`LocalStrategy: User found: ${username}, comparing passwords`);
      console.log(`LocalStrategy: Stored password hash: ${user.password.substring(0, 10)}...`);
      
      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        console.log(`LocalStrategy: Password mismatch for user: ${username}`);
        return done(null, false, { message: "Invalid username or password" });
      }

      if (!user.isActive) {
        console.log(`LocalStrategy: Account deactivated: ${username}`);
        return done(null, false, { message: "Account is deactivated" });
      }

      console.log(`LocalStrategy: Authentication successful for: ${username}`);
      
      return done(null, user);
    } catch (error) {
      console.error(`LocalStrategy error:`, error);
      return done(error);
    }
  })
);

// Serialize user to the session
passport.serializeUser((user: User, done) => {
  done(null, user.id);
});

// Deserialize user from the session
passport.deserializeUser(async (id: number, done) => {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    
    if (!user) {
      return done(null, false);
    }
    
    done(null, user);
  } catch (error) {
    done(error);
  }
});

// Configure session
export const configureAuth = (app: any) => {
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "qpg-session-secret",
      resave: false,
      saveUninitialized: true, // Changed to true to save new/unmodified sessions
      store: new MemoryStoreSession({
        checkPeriod: 86400000, // Prune expired entries every 24h
      }),
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        sameSite: 'lax' // Added for better cookie security
      },
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());
};

// Middleware to check if user is authenticated
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }
  next();
};

// Middleware to check if user has required role
export const requireRole = (roles: Array<keyof typeof USER_ROLES>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const user = req.user as User;
    if (!user || !roles.includes(user.role as keyof typeof USER_ROLES)) {
      return res.status(403).json({
        message: "Access denied - insufficient permissions",
      });
    }

    next();
  };
};

// Middleware to check if user belongs to the institute or is a super admin
export const requireInstituteAccess = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  const user = req.user as User;
  const instituteId = parseInt(req.params.instituteId || req.body.instituteId);

  if (isNaN(instituteId)) {
    return res.status(400).json({
      message: "Invalid institute ID",
    });
  }

  if (
    user.role !== USER_ROLES.SUPER_ADMIN &&
    user.instituteId !== instituteId
  ) {
    return res.status(403).json({
      message: "Access denied - you do not have access to this institute",
    });
  }

  next();
};

// Helper to hash passwords
export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
};
