# Question Paper Generator (QPG) System

## Overview

The Question Paper Generator (QPG) is a comprehensive full-stack web application designed for educational institutions to create, manage, and administer question papers and assessments. The system supports multiple user roles including students, faculty, administrators, and super administrators, providing role-based access to different features and functionalities.

## System Architecture

### Technology Stack
- **Frontend**: React 18 with TypeScript, Vite for build tooling
- **Backend**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Passport.js with session-based authentication
- **UI Framework**: shadcn/ui components with Tailwind CSS
- **Testing**: Jest with React Testing Library
- **Deployment**: Replit with auto-scaling deployment

### Database Architecture
The system uses PostgreSQL as the primary database with a well-structured schema that includes:
- Multi-tenant architecture with institute-based data isolation
- Comprehensive user management with role-based access control
- Question bank management with hierarchical organization (subjects → chapters → topics)
- Paper generation and template management
- Student assessment and analytics tracking

## Key Components

### Frontend Architecture
- **React Router**: wouter for client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **Form Handling**: React Hook Form with Zod validation
- **UI Components**: Modular component library based on shadcn/ui
- **Authentication**: Custom authentication hooks with session management

### Backend Architecture
- **API Structure**: RESTful API with Express.js routers
- **Authentication Middleware**: Passport.js with local strategy
- **Database Layer**: Drizzle ORM with type-safe queries
- **Session Management**: Express sessions with memory store
- **File Handling**: PDF generation with Puppeteer

### User Roles and Permissions
1. **Super Admin**: System-wide access and management
2. **Institute Admin**: Institute-level administration
3. **Faculty**: Question creation and paper management
4. **Reviewer**: Question review and approval
5. **Student**: Assessment taking and result viewing

## Data Flow

### Authentication Flow
1. User submits credentials via login form
2. Passport.js validates against database
3. Session established with role-based permissions
4. Protected routes enforce access control

### Question Management Flow
1. Faculty creates questions with hierarchical categorization
2. Questions stored with metadata (difficulty, type, marks)
3. Template-based paper generation with configurable distributions
4. Review and approval workflow for quality control

### Assessment Flow
1. Students access approved papers
2. Timed attempts with auto-save functionality
3. Response collection and validation
4. Automated scoring and analytics generation

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL database connectivity
- **drizzle-orm**: Type-safe ORM for database operations
- **express**: Web application framework
- **passport**: Authentication middleware
- **bcrypt**: Password hashing
- **puppeteer**: PDF generation for question papers

### Frontend Dependencies
- **@tanstack/react-query**: Server state management
- **@radix-ui/***: Accessible UI primitives
- **react-hook-form**: Form state management
- **zod**: Schema validation
- **recharts**: Data visualization

### Development Dependencies
- **jest**: Testing framework
- **@testing-library/react**: React component testing utilities
- **typescript**: Type checking
- **vite**: Build tool and development server

## Deployment Strategy

### Production Build Process
1. Frontend assets built with Vite to `dist/public`
2. Backend compiled with esbuild to `dist/index.js`
3. Database migrations applied via Drizzle Kit
4. Static assets served by Express in production

### Environment Configuration
- **Development**: Vite dev server with Express API
- **Production**: Single Express server serving static assets and API
- **Database**: PostgreSQL with connection pooling
- **Session Store**: Memory store (production should use Redis)

### Scaling Considerations
- Stateless backend design for horizontal scaling
- Database connection pooling for concurrent requests
- Session store should be externalized for multi-instance deployment

## Changelog

Changelog:
- June 21, 2025. Initial setup
- June 21, 2025. Comprehensive unit test suite completed with 16 test files covering 1,017 test cases across all system components
- January 22, 2025. Completed comprehensive email notification system with Nodemailer integration, HTML templates, admin interface, and automated welcome/paper notification emails
- January 22, 2025. Fixed Gmail SMTP connection issues and added "Send Test Email" functionality for verifying email delivery, with proper SSL/STARTTLS configuration
- January 22, 2025. Implemented automated email scheduler system with cron jobs for quiz reminders and live quiz notifications - sends 24-hour and 1-hour reminders to incomplete students and immediate notifications when quizzes go live
- January 22, 2025. Completed critical refactoring of email service to use database-driven configuration instead of hardcoded environment variables. System now dynamically loads SMTP settings from database with institute-specific configurations and global fallbacks
- January 22, 2025. Fixed critical password decryption issue in email service - system now properly decrypts stored SMTP passwords before authenticating with email providers, enabling successful email delivery
- January 22, 2025. Implemented comprehensive theming system with centralized configuration, light/dark theme support, and attractive colorful UI design. Added ThemeProvider, theme toggle component, enhanced CSS variables, gradient utilities, and updated dashboard components with colorful gradients and improved visual hierarchy
- January 22, 2025. Enhanced UI with beautiful, user-friendly design featuring vibrant colors, gradient cards with shadow effects, animated welcome header, improved chart styling, enhanced typography, and modern visual effects. Updated color palette to be more appealing with bright purples, sky blues, emerald greens, and golden yellows
- January 22, 2025. Completely redesigned authentication experience with modern, beautiful login and register pages featuring gradient backgrounds, animated elements, glassmorphism effects, enhanced form inputs with icons, improved visual hierarchy, and professional aesthetic that users find appealing and engaging
- January 22, 2025. Redesigned authentication pages with clean, minimalist approach after user feedback. Implemented simple, professional design with gray background, clean white cards, standard blue accents, and removed all flashy elements for universal appeal and better user acceptance
- January 22, 2025. Created sophisticated, enterprise-grade authentication design with professional two-panel layout, branded left panels with feature highlights, enhanced form styling with proper spacing and typography, and polished visual hierarchy to meet professional standards
- January 22, 2025. Implemented premium enterprise authentication design featuring animated background gradients, glassmorphism effects, professional branding panels with company logos and feature highlights, sophisticated form inputs with focus animations, gradient buttons with hover effects, and enterprise-grade visual hierarchy that exceeds typical web application standards

## User Preferences

Preferred communication style: Simple, everyday language.
Testing approach: Comprehensive unit testing "without stop" - complete test coverage for entire project including authentication, workflows, and security validation.