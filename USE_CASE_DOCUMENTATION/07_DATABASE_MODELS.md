# Database Models Documentation

## Overview
This document provides complete specifications for all MongoDB/Mongoose models used in the CSR Volunteer Matching System, including schemas, validation rules, indexes, and methods.

---

## Model 1: User

### Description
Core user model supporting multiple roles with role-specific fields.

### Schema Definition

**File Location**: `backend/models/User.js`

```javascript
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: [
      'PIN',
      'CSR_REP',
      'ADMIN',
      'CORPORATE_VOLUNTEER',
      'USER_ADMIN',
      'PLATFORM_ADMIN'
    ],
    default: 'PIN'
  },
  // Corporate Volunteer specific fields
  skills: { type: [String], default: [] },
  availability: { type: [String], default: [] },
  profileCompleted: { type: Boolean, default: false },
  // CSR Rep specific fields
  company: { type: String },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  },
  // Additional user fields
  lastLogin: { type: Date },
  status: {
    type: String,
    enum: ['active', 'suspended'],
    default: 'active'
  }
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Helper to compare passwords at login
userSchema.methods.matchPassword = async function(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
```

### Fields

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| name | String | Yes | - | User's full name |
| email | String | Yes | - | Unique email (lowercase, trimmed) |
| password | String | Yes | - | Hashed password (bcrypt) |
| role | String (enum) | No | 'PIN' | User role in system |
| skills | Array<String> | No | [] | Volunteer skills |
| availability | Array<String> | No | [] | Volunteer availability |
| profileCompleted | Boolean | No | false | Profile completion status |
| company | String | No | - | CSR Rep company name |
| verificationStatus | String (enum) | No | 'pending' | CSR Rep verification status |
| lastLogin | Date | No | - | Last login timestamp |
| status | String (enum) | No | 'active' | Account status |
| createdAt | Date | Auto | now | Account creation timestamp |
| updatedAt | Date | Auto | now | Last update timestamp |

### Middleware

**Pre-save Hook**: Automatically hashes passwords using bcrypt (10 salt rounds)

### Methods

**matchPassword(enteredPassword)**: Compares plain text password with hashed password
- Returns: Promise<Boolean>
- Usage: For authentication during login

### Validation

- **Email**: Must be unique, automatically lowercased and trimmed
- **Role**: Must be one of the enumerated values
- **Password**: Minimum length enforced at application level

---

## Model 2: Task

### Description
Represents a volunteer task created from a person-in-need request.

### Schema Definition

**File Location**: `backend/models/Task.js`

```javascript
const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  address: { type: String, required: true },
  category: { type: String, required: true },
  // Task scheduling
  scheduledStart: { type: Date, required: true },
  scheduledEnd: { type: Date, required: true },
  // Skills required for the task
  requiredSkills: { type: [String], default: [] },
  // Status transitions
  status: {
    type: String,
    enum: [
      'Available',
      'Assigned',
      'Confirmed',
      'InProgress',
      'Completed',
      'Declined'
    ],
    default: 'Available'
  },
  // Related to Request (PIN's help request)
  requestId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Request'
  },
  // Person in need who created the original request
  personInNeed: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // CSR Representative who manages this task
  csrRep: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  // Corporate Volunteer assigned to this task
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  // Completion tracking
  completedAt: { type: Date },
  actualHours: { type: Number },
  confirmedAt: { type: Date },
  // View tracking
  viewCount: { type: Number, default: 0 },
  viewedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { timestamps: true });

// Method to change task status with validation
taskSchema.methods.changeStatus = function(newStatus) {
  const validTransitions = {
    'Available': ['Assigned'],
    'Assigned': ['Confirmed', 'Declined', 'Available'],
    'Confirmed': ['InProgress', 'Declined'],
    'InProgress': ['Completed'],
    'Completed': [],
    'Declined': ['Available']
  };

  if (validTransitions[this.status].includes(newStatus)) {
    this.status = newStatus;
    return true;
  }
  return false;
};

// Method to mark task as completed
taskSchema.methods.markCompleted = function(hours) {
  if (this.status === 'InProgress' || this.status === 'Confirmed') {
    this.status = 'Completed';
    this.completedAt = new Date();
    this.actualHours = hours;
    return true;
  }
  return false;
};

module.exports = mongoose.model('Task', taskSchema);
```

### Fields

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| title | String | Yes | - | Task title |
| description | String | Yes | - | Detailed description |
| address | String | Yes | - | Task location |
| category | String | Yes | - | Task category |
| scheduledStart | Date | Yes | - | Start date/time |
| scheduledEnd | Date | Yes | - | End date/time |
| requiredSkills | Array<String> | No | [] | Skills needed |
| status | String (enum) | No | 'Available' | Current task status |
| requestId | ObjectId | No | - | Related request |
| personInNeed | ObjectId | Yes | - | Person needing help |
| csrRep | ObjectId | No | - | Managing CSR Rep |
| assignedTo | ObjectId | No | - | Assigned volunteer |
| completedAt | Date | No | - | Completion timestamp |
| actualHours | Number | No | - | Hours worked |
| confirmedAt | Date | No | - | Confirmation timestamp |
| viewCount | Number | No | 0 | Number of views |
| viewedBy | Array<ObjectId> | No | [] | Users who viewed |

### Status Flow

```
Available → Assigned → Confirmed → InProgress → Completed
   ↑           ↓           ↓
   └── Declined ←──────────┘
```

### Methods

**changeStatus(newStatus)**
- Validates status transitions
- Returns: Boolean (true if valid transition)
- Enforces business logic for status changes

**markCompleted(hours)**
- Marks task as completed with hour tracking
- Returns: Boolean (true if successful)
- Only works from InProgress or Confirmed status

---

## Model 3: VolunteerHourLog

### Description
Tracks volunteer hours logged for completed tasks with verification status.

### Schema Definition

**File Location**: `backend/models/VolunteerHourLog.js`

```javascript
const mongoose = require('mongoose');

const volunteerHourLogSchema = new mongoose.Schema({
  taskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true
  },
  volunteerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  hours: {
    type: Number,
    required: true,
    min: 0.5,
    max: 24,
    validate: {
      validator: function(v) {
        return v >= 0.5 && v <= 24;
      },
      message: 'Hours must be between 0.5 and 24'
    }
  },
  notes: { type: String },
  // Proof of completion
  proofType: {
    type: String,
    enum: ['Photo', 'Document', 'None'],
    default: 'None'
  },
  proofUrl: { type: String },
  // Verification
  verified: { type: Boolean, default: false },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: { type: Date },
  // Timestamp when volunteer logged the hours
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

// Index for aggregation and reporting
volunteerHourLogSchema.index({ volunteerId: 1, timestamp: -1 });
volunteerHourLogSchema.index({ taskId: 1 });
volunteerHourLogSchema.index({ verified: 1 });

// Method to verify hours
volunteerHourLogSchema.methods.verify = function(csrRepId) {
  this.verified = true;
  this.verifiedBy = csrRepId;
  this.verifiedAt = new Date();
  return this.save();
};

module.exports = mongoose.model('VolunteerHourLog', volunteerHourLogSchema);
```

### Fields

| Field | Type | Required | Range | Description |
|-------|------|----------|-------|-------------|
| taskId | ObjectId | Yes | - | Related task |
| volunteerId | ObjectId | Yes | - | Volunteer who logged hours |
| hours | Number | Yes | 0.5-24 | Hours worked |
| notes | String | No | - | Additional notes |
| proofType | String (enum) | No | 'None' | Type of proof |
| proofUrl | String | No | - | URL to proof file |
| verified | Boolean | No | false | Verification status |
| verifiedBy | ObjectId | No | - | CSR Rep who verified |
| verifiedAt | Date | No | - | Verification timestamp |
| timestamp | Date | No | now | When hours were logged |

### Indexes

1. **volunteerId + timestamp**: For volunteer history queries
2. **taskId**: For task-specific hour lookups
3. **verified**: For filtering verified/unverified hours

### Methods

**verify(csrRepId)**
- Marks hours as verified by CSR Rep
- Returns: Promise<VolunteerHourLog>
- Sets verified, verifiedBy, and verifiedAt fields

### Validation

**Hours**: Custom validator ensures 0.5 ≤ hours ≤ 24

---

## Model 4: AssignmentDecision

### Description
Records volunteer responses to task assignments (accept/decline/timeout).

### Schema Definition

**File Location**: `backend/models/AssignmentDecision.js`

```javascript
const mongoose = require('mongoose');

const assignmentDecisionSchema = new mongoose.Schema({
  taskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true
  },
  volunteerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  decision: {
    type: String,
    enum: ['Accept', 'Decline', 'Timeout'],
    required: true
  },
  reason: { type: String }, // Optional reason for decline
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

// Index for quick lookups
assignmentDecisionSchema.index({ taskId: 1, volunteerId: 1 });
assignmentDecisionSchema.index({ timestamp: -1 });

module.exports = mongoose.model('AssignmentDecision', assignmentDecisionSchema);
```

### Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| taskId | ObjectId | Yes | Task being responded to |
| volunteerId | ObjectId | Yes | Volunteer making decision |
| decision | String (enum) | Yes | Accept/Decline/Timeout |
| reason | String | No | Reason for decline (optional) |
| timestamp | Date | No (auto) | When decision was made |

### Decision Types

1. **Accept**: Volunteer accepted the assignment
2. **Decline**: Volunteer declined the assignment (reason optional)
3. **Timeout**: System automatically declined after 48 hours

### Indexes

1. **taskId + volunteerId**: For finding decisions by task/volunteer
2. **timestamp**: For chronological queries

### Use Cases

- Analytics on acceptance rates
- Tracking decline reasons for improvement
- Timeout monitoring
- Volunteer responsiveness metrics

---

## Model 5: AuditLog

### Description
Comprehensive audit trail for all system actions with metadata.

### Schema Definition

**File Location**: `backend/models/AuditLog.js`

```javascript
const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  action: {
    type: String,
    required: true
  }, // e.g., "TASK_ASSIGNED", "TASK_ACCEPTED"
  entityType: {
    type: String,
    required: true
  }, // e.g., "Task", "User", "VolunteerHourLog"
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  details: {
    type: mongoose.Schema.Types.Mixed
  }, // Additional contextual data
  ipAddress: { type: String },
  userAgent: { type: String },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

// Index for querying and reporting
auditLogSchema.index({ actorId: 1, timestamp: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });

// Static method to log an action
auditLogSchema.statics.logAction = async function(
  actorId,
  action,
  entityType,
  entityId,
  details = {},
  req = null
) {
  const logEntry = {
    actorId,
    action,
    entityType,
    entityId,
    details,
    timestamp: new Date()
  };

  // Optionally capture request metadata
  if (req) {
    logEntry.ipAddress = req.ip || req.connection.remoteAddress;
    logEntry.userAgent = req.get('user-agent');
  }

  return this.create(logEntry);
};

module.exports = mongoose.model('AuditLog', auditLogSchema);
```

### Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| actorId | ObjectId | Yes | User who performed action |
| action | String | Yes | Action type (e.g., TASK_ASSIGNED) |
| entityType | String | Yes | Type of entity affected |
| entityId | ObjectId | Yes | ID of affected entity |
| details | Mixed | No | Additional context data |
| ipAddress | String | No | IP address of request |
| userAgent | String | No | Browser/client info |
| timestamp | Date | No (auto) | When action occurred |

### Indexes

1. **actorId + timestamp**: For user activity history
2. **entityType + entityId + timestamp**: For entity history
3. **action + timestamp**: For action-specific queries

### Static Methods

**logAction(actorId, action, entityType, entityId, details, req)**
- Convenience method for creating audit logs
- Automatically captures IP and user agent from request
- Returns: Promise<AuditLog>

### Common Actions

- `TASK_ASSIGNED`: CSR Rep assigns task
- `TASK_ACCEPTED`: Volunteer accepts task
- `TASK_DECLINED`: Volunteer declines task
- `TASK_TIMEOUT`: System times out assignment
- `TASK_COMPLETED`: Volunteer completes task
- `HOURS_VERIFIED`: CSR Rep verifies hours
- `HOURS_DISPUTED`: CSR Rep disputes hours
- `USER_CREATED`: New user registered
- `USER_SUSPENDED`: Admin suspends user
- `USER_REACTIVATED`: Admin reactivates user

---

## Database Indexes Summary

### Performance Optimization

1. **User Model**:
   - Unique index on `email` (automatic from unique constraint)

2. **Task Model**:
   - No explicit indexes defined (consider adding for production)
   - Recommended: `status`, `assignedTo`, `csrRep`

3. **VolunteerHourLog Model**:
   - Compound index: `volunteerId + timestamp` (descending)
   - Single index: `taskId`
   - Single index: `verified`

4. **AssignmentDecision Model**:
   - Compound index: `taskId + volunteerId`
   - Single index: `timestamp` (descending)

5. **AuditLog Model**:
   - Compound index: `actorId + timestamp` (descending)
   - Compound index: `entityType + entityId + timestamp` (descending)
   - Compound index: `action + timestamp` (descending)

---

## Relationships Diagram

```
User
 ├──< Task (as personInNeed)
 ├──< Task (as csrRep)
 ├──< Task (as assignedTo)
 ├──< VolunteerHourLog (as volunteerId)
 ├──< VolunteerHourLog (as verifiedBy)
 ├──< AssignmentDecision (as volunteerId)
 └──< AuditLog (as actorId)

Task
 ├──> User (personInNeed)
 ├──> User (csrRep)
 ├──> User (assignedTo)
 ├──< VolunteerHourLog (taskId)
 ├──< AssignmentDecision (taskId)
 └──< AuditLog (entityId where entityType='Task')

VolunteerHourLog
 ├──> Task (taskId)
 ├──> User (volunteerId)
 └──> User (verifiedBy)

AssignmentDecision
 ├──> Task (taskId)
 └──> User (volunteerId)

AuditLog
 ├──> User (actorId)
 └──> * (entityId - polymorphic)
```

---

## Data Validation Summary

| Model | Validation Rules |
|-------|------------------|
| User | Email unique, lowercase, trimmed; Password hashed; Role enum; Status enum |
| Task | Status enum with state machine; Dates required; Title/description required |
| VolunteerHourLog | Hours 0.5-24; ProofType enum; TaskId and volunteerId required |
| AssignmentDecision | Decision enum (Accept/Decline/Timeout); TaskId and volunteerId required |
| AuditLog | Action string required; EntityType and entityId required |

---

## Mongoose Virtuals & Methods Summary

| Model | Feature | Type | Purpose |
|-------|---------|------|---------|
| User | matchPassword | Method | Compare password for login |
| User | pre('save') | Middleware | Hash password before saving |
| Task | changeStatus | Method | Validate status transitions |
| Task | markCompleted | Method | Complete task with hours |
| VolunteerHourLog | verify | Method | Mark hours as verified |
| AuditLog | logAction | Static | Create audit log entry |

---

## Migration & Seeding

For development and testing, seed data can be created using:

**File Location**: `backend/seedData.js` or `backend/createDemoTasks.js`

Sample users include:
- Admin accounts
- CSR Representatives
- Corporate Volunteers
- Persons in Need

Sample tasks with various statuses demonstrate the workflow.

---

**Document Version**: 1.0
**Last Updated**: January 2025
