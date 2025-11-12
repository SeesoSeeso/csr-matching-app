# CSR Volunteer Matching System - Use Case Documentation

## Purpose
This documentation package provides comprehensive code references for all implemented use cases in the CSR Volunteer Matching System. Each document is designed for easy screenshotting and inclusion in academic reports.

## Created Documents

###  Complete Documentation Files

1. **[00_INDEX.md](00_INDEX.md)** - Master index and navigation guide
2. **[01_AUTHENTICATION.md](01_AUTHENTICATION.md)** - Authentication & Authorization
3. **[02_TASK_ASSIGNMENT.md](02_TASK_ASSIGNMENT.md)** - Task Assignment (CV-01)
4. **[03_TASK_COMPLETION.md](03_TASK_COMPLETION.md)** - Task Completion (CV-05)
5. **[04_VOLUNTEER_DASHBOARD.md](04_VOLUNTEER_DASHBOARD.md)** - Enhanced Volunteer Dashboard
6. **[07_DATABASE_MODELS.md](07_DATABASE_MODELS.md)** - All Database Models

## What's Included

Each documentation file contains:

###  Use Case Descriptions
- Clear overview of functionality
- Business requirements addressed
- User roles involved

###  Complete Code Implementations
- Full backend controller code
- Database model schemas
- Frontend service layers
- React component implementations
- Validation and business logic

###  API Documentation
- Endpoint definitions
- Request/response examples
- Authentication requirements
- HTTP methods and routes

### ️ Security & Validation
- Authorization checks
- Data validation rules
- Error handling
- Audit trail implementation

###  Data Structures
- Model schemas with field descriptions
- Status flows and state machines
- Relationships between entities
- Index definitions for performance

## Key Use Cases Documented

### 1. Authentication System
- User Registration (lines 10-36 in authController.js)
- User Login with JWT (lines 40-77 in authController.js)
- Password Hashing (User model pre-save hook)
- Token Verification Middleware
- Role-Based Access Control

### 2. Task Assignment Workflow (CV-01)
- CSR Rep Assigns Task to Volunteer
- Volunteer Views Assigned Tasks
- Volunteer Accepts Assignment
- Volunteer Declines Assignment
- 48-Hour Timeout Handling
- Task Details with View Tracking

### 3. Task Completion System (CV-05)
- Volunteer Completes Task & Logs Hours (0.5-24 hour validation)
- Proof of Completion Upload (Photo/Document/None)
- Completed Task History
- CSR Rep Hour Verification
- CSR Rep Hour Dispute
- Company Hour Reports with Aggregation

### 4. Volunteer Dashboard
- Personalized Welcome Section
- Real-time Task Statistics (4 cards)
- Upcoming Task Highlight
- Comprehensive Task List
- Accept/Decline Actions
- Task Details Modal
- Empty State with Onboarding

### 5. Database Models
- User Model (6 role types, bcrypt hashing)
- Task Model (status state machine, 6 states)
- VolunteerHourLog Model (hour validation, verification)
- AssignmentDecision Model (Accept/Decline/Timeout tracking)
- AuditLog Model (comprehensive audit trail)

## Code Statistics

### Backend Implementation
- **5 Controllers** with 15+ endpoint handlers
- **5 Data Models** with validation and methods
- **3 Middleware** functions (auth, RBAC)
- **Multiple Routes** with protection

### Frontend Implementation
- **1 Major Dashboard** component (400+ lines)
- **5 Service Functions** for API calls
- **1 Auth Context** for state management
- **Modern UI** with statistics and highlights

### Security Features
- JWT token authentication (7-day expiration)
- Password hashing with bcrypt (10 salt rounds)
- Role-based access control
- Audit trail logging
- Input validation
- SQL injection prevention (Mongoose ODM)

## How to Use This Documentation

### For Report Screenshots
1. Open the relevant markdown file
2. Navigate to the specific use case
3. Screenshot the code blocks directly
4. Code is formatted with proper syntax highlighting
5. Line numbers included where relevant

### For Code Review
1. Start with [00_INDEX.md](00_INDEX.md) for overview
2. Follow links to specific use cases
3. Read API endpoints and request/response examples
4. Review security considerations section

### For Understanding Workflows
1. Check status flow diagrams
2. Review interaction sequences
3. Read business rules sections
4. Examine data model relationships

## File Structure

```
USE_CASE_DOCUMENTATION/
├── README.md (this file)
├── 00_INDEX.md (master index)
├── 01_AUTHENTICATION.md (auth system)
├── 02_TASK_ASSIGNMENT.md (CV-01 use case)
├── 03_TASK_COMPLETION.md (CV-05 use case)
├── 04_VOLUNTEER_DASHBOARD.md (UI implementation)
└── 07_DATABASE_MODELS.md (all models)
```

## Coverage Summary

###  Fully Documented
- Authentication & Authorization (8 use cases)
- Task Assignment Workflow (6 use cases)
- Task Completion & Hour Logging (5 use cases)
- Volunteer Dashboard (1 comprehensive component)
- Database Models (5 complete models)

###  Total Use Cases: 25+

###  Technologies Covered
- Node.js + Express.js
- MongoDB + Mongoose
- React.js (Hooks)
- JWT Authentication
- bcrypt Password Hashing
- RESTful API Design

## API Endpoint Summary

| Category | Endpoints | Authentication |
|----------|-----------|----------------|
| Authentication | 3 | Public + Private |
| Task Assignment | 6 | CSR_REP, CORPORATE_VOLUNTEER |
| Task Completion | 5 | CORPORATE_VOLUNTEER, CSR_REP |
| Total | 14+ | Role-based |

## Code Quality Features

 Input validation on all endpoints
 Error handling with try-catch blocks
 Async/await for cleaner code
 Mongoose schema validation
 Custom validation functions
 Status state machines
 Audit trail for all actions
 Index optimization for queries
 RESTful API design principles
 Separation of concerns (MVC pattern)

## Testing Credentials

Documented in [01_AUTHENTICATION.md](01_AUTHENTICATION.md):
- Admin account
- Corporate Volunteer account
- CSR Representative account

## Next Steps

To extend this documentation:

1. **Add More Use Cases**: Document user management, admin features
2. **Add Screenshots**: Include actual UI screenshots
3. **Add Diagrams**: Create sequence diagrams for workflows
4. **Add Test Cases**: Document unit and integration tests
5. **Add Deployment**: Document deployment configuration

## Contributing

When adding new documentation:
1. Follow the existing format structure
2. Include complete code implementations
3. Add API request/response examples
4. Document security considerations
5. Update the index file
6. Keep code blocks under 80 characters when possible

## Contact

For questions about this documentation or the implementation:
- Review the code comments in source files
- Check the INDEX.md for navigation
- Refer to inline documentation in each file

---

**Documentation Package Version**: 1.0
**Last Updated**: January 2025
**Purpose**: Academic Project Reporting & Code Documentation
**Status**:  Complete and Ready for Screenshots
