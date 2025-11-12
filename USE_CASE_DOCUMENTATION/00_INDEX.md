# CSR Volunteer Matching System - Use Case Documentation Index

This directory contains comprehensive documentation for all implemented use cases in the CSR Volunteer Matching System. Each document includes the relevant code snippets for easy screenshotting and reporting.

## Table of Contents

### Core Functionality
1. [**Authentication & Authorization**](01_AUTHENTICATION.md)
   - User Registration
   - User Login
   - JWT Token Management
   - Role-Based Access Control

2. [**Task Assignment (CV-01)**](02_TASK_ASSIGNMENT.md)
   - CSR Rep Assigns Task to Volunteer
   - Volunteer Views Assigned Tasks
   - Volunteer Accepts Task Assignment
   - Volunteer Declines Task Assignment
   - Task Timeout Handling

3. [**Task Completion (CV-05)**](03_TASK_COMPLETION.md)
   - Volunteer Completes Task
   - Volunteer Logs Hours
   - View Completed History
   - CSR Rep Verifies Hours
   - CSR Rep Disputes Hours
   - Company Hour Reports

4. [**Volunteer Dashboard**](04_VOLUNTEER_DASHBOARD.md)
   - Welcome Section with User Info
   - Task Statistics Cards
   - Upcoming Task Highlight
   - Task List with Actions
   - Task Details Modal

### Administrative Functions
5. [**User Management (UA-01)**](05_USER_MANAGEMENT.md)
   - View All Users
   - Create User Accounts
   - Suspend/Reactivate Users
   - User Profile Management

6. [**Platform Administration (PA-01)**](06_PLATFORM_ADMIN.md)
   - System-wide Reports
   - User Activity Monitoring
   - Audit Trail Logging
   - Security Management

### Data Models
7. [**Database Models**](07_DATABASE_MODELS.md)
   - User Model
   - Task Model
   - Assignment Decision Model
   - Volunteer Hour Log Model
   - Audit Log Model

### Frontend Components
8. [**UI Components**](08_UI_COMPONENTS.md)
   - Authentication Context
   - Dashboard Pages
   - Task Components
   - Service Integration

## File Organization

Each documentation file follows this structure:
```markdown
# Use Case Name

## Overview
Brief description of the use case

## Backend Implementation
### Controller Code
### Model Code
### Route Configuration

## Frontend Implementation
### Service Layer
### Component Code
### State Management

## API Endpoints
### Request/Response Examples
### Authentication Requirements

## Key Features
### Security Considerations
### Error Handling
### Validation Logic
```

## Quick Reference

### User Roles
- **CORPORATE_VOLUNTEER**: Corporate volunteers who perform tasks
- **CSR_REP**: CSR Representatives who manage tasks and volunteers
- **USER_ADMIN**: User administrators who manage user accounts
- **PLATFORM_ADMIN**: Platform administrators with full system access
- **PIN**: Person In Need (legacy role, not used in current system)

### Task Status Flow
```
Available → Assigned → Confirmed → InProgress → Completed
            ↓
         Declined → Available (reassignment)
            ↓
         Timeout → Available (after 48 hours)
```

### Authentication Flow
```
User Register/Login → JWT Token Generated → Token Stored in Frontend
→ Token Sent with Each API Request → Middleware Validates Token
→ Request Processed if Valid
```

## Screenshotting Guide

For report documentation, each file is structured to allow clean code screenshots:
1. **Narrow code blocks** (max 80 characters wide when possible)
2. **Clear section headers** for easy navigation
3. **Commented code** explaining key functionality
4. **Complete implementations** (no truncation)

## Navigation Tips

- Start with `01_AUTHENTICATION.md` to understand the security foundation
- Review `07_DATABASE_MODELS.md` to understand data structures
- Task-related use cases are in `02_TASK_ASSIGNMENT.md` and `03_TASK_COMPLETION.md`
- UI implementations are documented in `04_VOLUNTEER_DASHBOARD.md` and `08_UI_COMPONENTS.md`

---

**Last Updated**: January 2025
**System Version**: 1.0
**Documentation Purpose**: Academic Project Reporting & Code Review
