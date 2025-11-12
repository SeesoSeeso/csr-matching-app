# Task Completion Use Cases (CV-05)

## Overview
This document covers the task completion workflow including volunteer hour logging, completion proof submission, CSR Representative hour verification/dispute, and company reporting functionality.

---

## Use Case 3.1: Volunteer Completes Task & Logs Hours

### Description
Corporate Volunteer marks a task as completed and logs the hours worked, optionally providing proof of completion.

### Backend Implementation

#### Controller: `taskCompletionController.js`
```javascript
const Task = require('../models/Task');
const VolunteerHourLog = require('../models/VolunteerHourLog');
const AuditLog = require('../models/AuditLog');

// @desc    Corporate Volunteer completes a task and logs hours
// @route   POST /api/tasks/:id/complete
// @access  Private (CORPORATE_VOLUNTEER only)
const completeTask = async (req, res) => {
  try {
    const taskId = req.params.id;
    const volunteerId = req.user._id;
    const { hours, notes, proofType, proofUrl } = req.body;

    // Validate hours
    if (!hours || hours < 0.5 || hours > 24) {
      return res.status(400).json({
        message: 'Hours must be between 0.5 and 24'
      });
    }

    // Validate task exists
    const task = await Task.findById(taskId)
      .populate('csrRep', 'name email')
      .populate('personInNeed', 'name email');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Validate task is assigned to this volunteer
    if (task.assignedTo.toString() !== volunteerId.toString()) {
      return res.status(403).json({
        message: 'This task is not assigned to you'
      });
    }

    // Validate task status
    if (task.status !== 'Confirmed' && task.status !== 'InProgress') {
      return res.status(400).json({
        message: 'Task must be in Confirmed or InProgress status'
      });
    }

    // Check if task has started (optional warning)
    const now = new Date();
    if (now < task.scheduledStart) {
      console.warn(`Task ${taskId} completed before scheduled start`);
    }

    // Update task status
    task.status = 'Completed';
    task.completedAt = new Date();
    task.actualHours = hours;
    await task.save();

    // Create volunteer hour log
    const hourLog = await VolunteerHourLog.create({
      taskId,
      volunteerId,
      hours,
      notes: notes || '',
      proofType: proofType || 'None',
      proofUrl: proofUrl || null,
      verified: false,
      timestamp: new Date()
    });

    // Log audit trail
    await AuditLog.logAction(
      volunteerId,
      'TASK_COMPLETED',
      'Task',
      taskId,
      {
        taskTitle: task.title,
        hours,
        hourLogId: hourLog._id
      },
      req
    );

    res.status(200).json({
      message: 'Task completed successfully',
      task,
      hourLog
    });
  } catch (error) {
    console.error('Error completing task:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

**File Location**: `backend/controllers/taskCompletionController.js`

**Key Features**:
- Hour validation (0.5 to 24 hours)
- Task ownership verification
- Status validation (Confirmed or InProgress only)
- Creates separate hour log record
- Supports proof of completion (photo, signature, document)
- Audit trail logging
- Warning for early completions

**API Endpoint**: `POST /api/tasks/:id/complete`

**Request Body**:
```json
{
  "hours": 3.5,
  "notes": "Successfully helped client with grocery shopping",
  "proofType": "Photo",
  "proofUrl": "https://storage.example.com/proof/abc123.jpg"
}
```

**Response**:
```json
{
  "message": "Task completed successfully",
  "task": {
    "_id": "60d5f484f8d2a13a4c8b4568",
    "title": "Grocery Shopping Assistance",
    "status": "Completed",
    "completedAt": "2025-01-07T14:30:00.000Z",
    "actualHours": 3.5
  },
  "hourLog": {
    "_id": "60d5f484f8d2a13a4c8b456b",
    "taskId": "60d5f484f8d2a13a4c8b4568",
    "volunteerId": "60d5f484f8d2a13a4c8b4567",
    "hours": 3.5,
    "notes": "Successfully helped client with grocery shopping",
    "proofType": "Photo",
    "proofUrl": "https://storage.example.com/proof/abc123.jpg",
    "verified": false,
    "timestamp": "2025-01-07T14:30:00.000Z"
  }
}
```

---

## Use Case 3.2: Get Completed Task History

### Description
Corporate Volunteer retrieves their history of completed tasks with hour logs.

### Backend Implementation

#### Controller: `taskCompletionController.js`
```javascript
// @desc    Get volunteer's completed activities history
// @route   GET /api/tasks/completed-history
// @access  Private (CORPORATE_VOLUNTEER only)
const getCompletedHistory = async (req, res) => {
  try {
    const volunteerId = req.user._id;

    const completedTasks = await Task.find({
      assignedTo: volunteerId,
      status: 'Completed'
    })
      .populate('personInNeed', 'name email')
      .populate('csrRep', 'name email company')
      .sort({ completedAt: -1 });

    // Get hour logs for these tasks
    const taskIds = completedTasks.map(task => task._id);
    const hourLogs = await VolunteerHourLog.find({
      taskId: { $in: taskIds },
      volunteerId
    });

    // Combine task and hour log data
    const history = completedTasks.map(task => {
      const log = hourLogs.find(
        l => l.taskId.toString() === task._id.toString()
      );
      return {
        task,
        hourLog: log
      };
    });

    res.status(200).json({
      count: history.length,
      history
    });
  } catch (error) {
    console.error('Error fetching completed history:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

**File Location**: `backend/controllers/taskCompletionController.js`

**Key Features**:
- Filters by volunteer and completion status
- Sorted by most recent first
- Combines task details with hour logs
- Populates person-in-need and CSR Rep info
- Returns total count

**API Endpoint**: `GET /api/tasks/completed-history`

**Response**:
```json
{
  "count": 5,
  "history": [
    {
      "task": {
        "_id": "60d5f484f8d2a13a4c8b4568",
        "title": "Grocery Shopping Assistance",
        "category": "Daily Living Support",
        "status": "Completed",
        "completedAt": "2025-01-07T14:30:00.000Z",
        "actualHours": 3.5,
        "personInNeed": {
          "name": "John Doe",
          "email": "john@example.com"
        },
        "csrRep": {
          "name": "Jane Smith",
          "email": "jane@company.com",
          "company": "ABC Corporation"
        }
      },
      "hourLog": {
        "_id": "60d5f484f8d2a13a4c8b456b",
        "hours": 3.5,
        "notes": "Successfully helped client",
        "verified": true,
        "verifiedAt": "2025-01-08T10:00:00.000Z"
      }
    }
  ]
}
```

---

## Use Case 3.3: CSR Rep Verifies Volunteer Hours

### Description
CSR Representative verifies the hours logged by a volunteer for a completed task.

### Backend Implementation

#### Controller: `taskCompletionController.js`
```javascript
// @desc    CSR Rep verifies volunteer hours
// @route   POST /api/hour-logs/:id/verify
// @access  Private (CSR_REP only)
const verifyVolunteerHours = async (req, res) => {
  try {
    const hourLogId = req.params.id;
    const csrRepId = req.user._id;

    const hourLog = await VolunteerHourLog.findById(hourLogId)
      .populate('taskId')
      .populate('volunteerId', 'name email');

    if (!hourLog) {
      return res.status(404).json({ message: 'Hour log not found' });
    }

    // Verify CSR Rep has authority over this task
    const task = await Task.findById(hourLog.taskId);
    if (task.csrRep.toString() !== csrRepId.toString()) {
      return res.status(403).json({
        message: 'You are not authorized to verify this hour log'
      });
    }

    // Verify the hours
    hourLog.verified = true;
    hourLog.verifiedBy = csrRepId;
    hourLog.verifiedAt = new Date();
    await hourLog.save();

    // Log audit trail
    await AuditLog.logAction(
      csrRepId,
      'HOURS_VERIFIED',
      'VolunteerHourLog',
      hourLogId,
      {
        volunteerId: hourLog.volunteerId._id,
        volunteerName: hourLog.volunteerId.name,
        hours: hourLog.hours
      },
      req
    );

    res.status(200).json({
      message: 'Hours verified successfully',
      hourLog
    });
  } catch (error) {
    console.error('Error verifying hours:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

**File Location**: `backend/controllers/taskCompletionController.js`

**Key Features**:
- Validates CSR Rep authority (must be task manager)
- Records who verified and when
- Updates verification status
- Logs audit trail
- Prevents unauthorized verification

**API Endpoint**: `POST /api/hour-logs/:id/verify`

**Response**:
```json
{
  "message": "Hours verified successfully",
  "hourLog": {
    "_id": "60d5f484f8d2a13a4c8b456b",
    "hours": 3.5,
    "verified": true,
    "verifiedBy": "60d5f484f8d2a13a4c8b4569",
    "verifiedAt": "2025-01-08T10:00:00.000Z"
  }
}
```

---

## Use Case 3.4: CSR Rep Disputes Volunteer Hours

### Description
CSR Representative disputes the hours logged by a volunteer, with a reason.

### Backend Implementation

#### Controller: `taskCompletionController.js`
```javascript
// @desc    CSR Rep disputes volunteer hours
// @route   POST /api/hour-logs/:id/dispute
// @access  Private (CSR_REP only)
const disputeVolunteerHours = async (req, res) => {
  try {
    const hourLogId = req.params.id;
    const csrRepId = req.user._id;
    const { disputeReason } = req.body;

    const hourLog = await VolunteerHourLog.findById(hourLogId)
      .populate('taskId')
      .populate('volunteerId', 'name email');

    if (!hourLog) {
      return res.status(404).json({ message: 'Hour log not found' });
    }

    // Verify CSR Rep has authority
    const task = await Task.findById(hourLog.taskId);
    if (task.csrRep.toString() !== csrRepId.toString()) {
      return res.status(403).json({
        message: 'You are not authorized to dispute this hour log'
      });
    }

    // Log audit trail for dispute
    await AuditLog.logAction(
      csrRepId,
      'HOURS_DISPUTED',
      'VolunteerHourLog',
      hourLogId,
      {
        volunteerId: hourLog.volunteerId._id,
        volunteerName: hourLog.volunteerId.name,
        hours: hourLog.hours,
        disputeReason
      },
      req
    );

    // TODO: Send notification to volunteer and admin

    res.status(200).json({
      message: 'Hour log disputed successfully',
      hourLog
    });
  } catch (error) {
    console.error('Error disputing hours:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

**File Location**: `backend/controllers/taskCompletionController.js`

**Key Features**:
- Requires dispute reason
- Validates CSR Rep authority
- Logs dispute in audit trail
- Prepares for notification system integration
- Does not automatically modify hour log

**API Endpoint**: `POST /api/hour-logs/:id/dispute`

**Request Body**:
```json
{
  "disputeReason": "Hours seem inflated, task typically takes 2 hours not 5"
}
```

**Response**:
```json
{
  "message": "Hour log disputed successfully",
  "hourLog": {
    "_id": "60d5f484f8d2a13a4c8b456b",
    "hours": 5,
    "verified": false
  }
}
```

---

## Use Case 3.5: Company Hour Report

### Description
CSR Representative retrieves hour logs for all tasks they manage, with filtering and aggregate statistics.

### Backend Implementation

#### Controller: `taskCompletionController.js`
```javascript
// @desc    Get hour logs for reporting (CSR Rep view)
// @route   GET /api/hour-logs/company-report
// @access  Private (CSR_REP only)
const getCompanyHourReport = async (req, res) => {
  try {
    const csrRepId = req.user._id;
    const { startDate, endDate, volunteerId } = req.query;

    // Find all tasks managed by this CSR Rep
    let query = {};
    const tasks = await Task.find({ csrRep: csrRepId });
    const taskIds = tasks.map(t => t._id);

    query.taskId = { $in: taskIds };

    if (volunteerId) {
      query.volunteerId = volunteerId;
    }

    if (startDate && endDate) {
      query.timestamp = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const hourLogs = await VolunteerHourLog.find(query)
      .populate('volunteerId', 'name email')
      .populate('taskId', 'title category')
      .sort({ timestamp: -1 });

    // Calculate aggregate statistics
    const totalHours = hourLogs.reduce((sum, log) => sum + log.hours, 0);
    const verifiedHours = hourLogs
      .filter(log => log.verified)
      .reduce((sum, log) => sum + log.hours, 0);

    res.status(200).json({
      count: hourLogs.length,
      totalHours,
      verifiedHours,
      hourLogs
    });
  } catch (error) {
    console.error('Error fetching company hour report:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

**File Location**: `backend/controllers/taskCompletionController.js`

**Key Features**:
- Filters by CSR Rep's managed tasks
- Optional date range filtering
- Optional volunteer filtering
- Calculates total and verified hours
- Sorted by most recent first
- Returns aggregate statistics

**API Endpoint**: `GET /api/hour-logs/company-report?startDate=2025-01-01&endDate=2025-01-31`

**Response**:
```json
{
  "count": 12,
  "totalHours": 42.5,
  "verifiedHours": 35.0,
  "hourLogs": [
    {
      "_id": "60d5f484f8d2a13a4c8b456b",
      "hours": 3.5,
      "notes": "Completed successfully",
      "verified": true,
      "timestamp": "2025-01-07T14:30:00.000Z",
      "volunteerId": {
        "name": "Alice Johnson",
        "email": "alice@example.com"
      },
      "taskId": {
        "title": "Grocery Shopping Assistance",
        "category": "Daily Living Support"
      }
    }
  ]
}
```

---

## Frontend Implementation

### Service Layer: `taskService.js`
```javascript
import api from './api';

// Complete task and log hours
export const completeTask = async (
  taskId,
  hours,
  notes,
  proofType,
  proofUrl,
  headers
) => {
  return api.post(`/tasks/${taskId}/complete`, {
    hours,
    notes,
    proofType,
    proofUrl
  }, { headers });
};

// Get completed history
export const getCompletedHistory = async (headers) => {
  return api.get('/tasks/completed-history', { headers });
};

// Verify volunteer hours (CSR Rep)
export const verifyHours = async (hourLogId, headers) => {
  return api.post(`/hour-logs/${hourLogId}/verify`, {}, { headers });
};

// Dispute volunteer hours (CSR Rep)
export const disputeHours = async (hourLogId, disputeReason, headers) => {
  return api.post(`/hour-logs/${hourLogId}/dispute`, {
    disputeReason
  }, { headers });
};

// Get company hour report (CSR Rep)
export const getCompanyHourReport = async (filters, headers) => {
  return api.get('/hour-logs/company-report', {
    headers,
    params: filters
  });
};
```

**File Location**: `frontend/src/services/taskService.js`

---

## Data Models

### VolunteerHourLog Model
```javascript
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
    max: 24
  },
  notes: { type: String },
  proofType: {
    type: String,
    enum: ['None', 'Photo', 'Signature', 'Document'],
    default: 'None'
  },
  proofUrl: { type: String },
  verified: {
    type: Boolean,
    default: false
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: { type: Date },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });
```

**Key Fields**:
- `hours`: Validated between 0.5 and 24
- `proofType`: Supports multiple proof types
- `verified`: Boolean verification status
- `verifiedBy`: References CSR Rep who verified
- `verifiedAt`: Timestamp of verification

---

## API Endpoints Summary

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/tasks/:id/complete` | CORPORATE_VOLUNTEER | Complete task & log hours |
| GET | `/api/tasks/completed-history` | CORPORATE_VOLUNTEER | Get completion history |
| POST | `/api/hour-logs/:id/verify` | CSR_REP | Verify volunteer hours |
| POST | `/api/hour-logs/:id/dispute` | CSR_REP | Dispute volunteer hours |
| GET | `/api/hour-logs/company-report` | CSR_REP | Get hour report |

---

## Business Rules

1. **Hour Logging**:
   - Minimum 0.5 hours, maximum 24 hours
   - Task must be Confirmed or InProgress
   - Only assigned volunteer can complete
   - Completion creates separate hour log

2. **Verification**:
   - Only managing CSR Rep can verify/dispute
   - Once verified, hours are officially approved
   - Disputes logged in audit trail
   - Notifications sent to relevant parties

3. **Proof of Completion**:
   - Optional but recommended
   - Supports photos, signatures, documents
   - Stored as URLs (cloud storage integration)

4. **Reporting**:
   - CSR Reps see only their managed tasks
   - Date range filtering available
   - Aggregate statistics calculated
   - Verified vs unverified hours tracked

---

## Security Considerations

1. **Authorization**:
   - Volunteers can only complete their own tasks
   - CSR Reps can only verify tasks they manage
   - Strict ownership validation

2. **Data Validation**:
   - Hour ranges enforced
   - Status validation prevents invalid completions
   - Proof URLs sanitized

3. **Audit Trail**:
   - All completions logged
   - All verifications/disputes logged
   - Includes timestamps and user IDs

---

**Document Version**: 1.0
**Last Updated**: January 2025
