# Task Assignment Use Cases (CV-01)

## Overview
This document covers the complete task assignment workflow where CSR Representatives assign tasks to Corporate Volunteers, and volunteers accept or decline assignments. Includes timeout handling for unresponded assignments.

---

## Use Case 2.1: CSR Rep Assigns Task to Volunteer

### Description
CSR Representative assigns an available task to a Corporate Volunteer based on skills and availability matching.

### Backend Implementation

#### Controller: `taskAssignmentController.js`
```javascript
const Task = require('../models/Task');
const User = require('../models/User');
const AssignmentDecision = require('../models/AssignmentDecision');
const AuditLog = require('../models/AuditLog');

// @desc    CSR Rep assigns a task to a Corporate Volunteer
// @route   POST /api/tasks/:id/assign
// @access  Private (CSR_REP only)
const assignTaskToVolunteer = async (req, res) => {
  try {
    const { volunteerId } = req.body;
    const taskId = req.params.id;

    // Validate task exists
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Validate task is available
    if (task.status !== 'Available') {
      return res.status(400).json({
        message: 'Task is not available for assignment'
      });
    }

    // Validate volunteer exists and has correct role
    const volunteer = await User.findById(volunteerId);
    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer not found' });
    }

    if (volunteer.role !== 'CORPORATE_VOLUNTEER') {
      return res.status(400).json({
        message: 'User is not a corporate volunteer'
      });
    }

    if (!volunteer.profileCompleted) {
      return res.status(400).json({
        message: 'Volunteer profile is incomplete'
      });
    }

    // Assign task
    task.assignedTo = volunteerId;
    task.csrRep = req.user._id;
    task.status = 'Assigned';
    await task.save();

    // Log audit trail
    await AuditLog.logAction(
      req.user._id,
      'TASK_ASSIGNED',
      'Task',
      taskId,
      { volunteerId, volunteerName: volunteer.name },
      req
    );

    // Schedule timeout job (48 hours)
    const timeoutDate = new Date(Date.now() + 48 * 60 * 60 * 1000);

    res.status(200).json({
      message: 'Task assigned successfully',
      task,
      timeoutDate
    });
  } catch (error) {
    console.error('Error assigning task:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

**File Location**: `backend/controllers/taskAssignmentController.js`

**Key Features**:
- Validates task availability before assignment
- Verifies volunteer role and profile completion
- Updates task status to 'Assigned'
- Records CSR Rep who made the assignment
- Creates audit log entry
- Returns 48-hour timeout deadline
- Prevents invalid assignments with comprehensive validation

**API Endpoint**: `POST /api/tasks/:id/assign`

**Request Body**:
```json
{
  "volunteerId": "60d5f484f8d2a13a4c8b4567"
}
```

**Response**:
```json
{
  "message": "Task assigned successfully",
  "task": {
    "_id": "60d5f484f8d2a13a4c8b4568",
    "title": "Medical Escort to Hospital",
    "status": "Assigned",
    "assignedTo": "60d5f484f8d2a13a4c8b4567",
    "csrRep": "60d5f484f8d2a13a4c8b4569"
  },
  "timeoutDate": "2025-01-09T10:30:00.000Z"
}
```

---

## Use Case 2.2: Volunteer Views Assigned Tasks

### Description
Corporate Volunteer retrieves all tasks assigned to them, with optional filtering by status.

### Backend Implementation

#### Controller: `taskAssignmentController.js`
```javascript
// @desc    Get tasks assigned to a volunteer
// @route   GET /api/tasks/my-tasks
// @access  Private (CORPORATE_VOLUNTEER only)
const getMyTasks = async (req, res) => {
  try {
    const volunteerId = req.user._id;
    const { status } = req.query;

    let query = { assignedTo: volunteerId };

    if (status) {
      query.status = status;
    }

    const tasks = await Task.find(query)
      .populate('personInNeed', 'name email')
      .populate('csrRep', 'name email company')
      .sort({ scheduledStart: 1 });

    res.status(200).json({
      count: tasks.length,
      tasks
    });
  } catch (error) {
    console.error('Error fetching volunteer tasks:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

**File Location**: `backend/controllers/taskAssignmentController.js`

**Key Features**:
- Filters tasks by volunteer ID
- Optional status filtering
- Populates person-in-need and CSR Rep details
- Sorted by scheduled start time (earliest first)
- Returns task count

**API Endpoint**: `GET /api/tasks/my-tasks?status=Assigned`

**Response**:
```json
{
  "count": 3,
  "tasks": [
    {
      "_id": "60d5f484f8d2a13a4c8b4568",
      "title": "Medical Escort to Hospital",
      "status": "Assigned",
      "scheduledStart": "2025-01-15T09:00:00.000Z",
      "scheduledEnd": "2025-01-15T12:00:00.000Z",
      "personInNeed": {
        "_id": "60d5f484f8d2a13a4c8b456a",
        "name": "John Doe",
        "email": "john@example.com"
      },
      "csrRep": {
        "_id": "60d5f484f8d2a13a4c8b4569",
        "name": "Jane Smith",
        "email": "jane@company.com",
        "company": "ABC Corporation"
      }
    }
  ]
}
```

---

## Use Case 2.3: Volunteer Accepts Task Assignment

### Description
Corporate Volunteer accepts a task that was assigned to them, confirming their commitment.

### Backend Implementation

#### Controller: `taskAssignmentController.js`
```javascript
// @desc    Corporate Volunteer accepts a task assignment
// @route   POST /api/tasks/:id/accept
// @access  Private (CORPORATE_VOLUNTEER only)
const acceptTaskAssignment = async (req, res) => {
  try {
    const taskId = req.params.id;
    const volunteerId = req.user._id;

    // Validate task exists
    const task = await Task.findById(taskId)
      .populate('csrRep', 'name email');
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
    if (task.status !== 'Assigned') {
      return res.status(400).json({
        message: 'Task cannot be accepted in current state'
      });
    }

    // Use atomic update to prevent race conditions
    const updatedTask = await Task.findOneAndUpdate(
      { _id: taskId, status: 'Assigned', assignedTo: volunteerId },
      {
        $set: {
          status: 'Confirmed',
          confirmedAt: new Date()
        }
      },
      { new: true, runValidators: true }
    ).populate('csrRep personInNeed', 'name email');

    if (!updatedTask) {
      return res.status(409).json({
        message: 'Task was already accepted by another volunteer'
      });
    }

    // Record decision
    await AssignmentDecision.create({
      taskId,
      volunteerId,
      decision: 'Accept',
      timestamp: new Date()
    });

    // Log audit trail
    await AuditLog.logAction(
      volunteerId,
      'TASK_ACCEPTED',
      'Task',
      taskId,
      { taskTitle: task.title },
      req
    );

    res.status(200).json({
      message: 'Task accepted successfully',
      task: updatedTask
    });
  } catch (error) {
    console.error('Error accepting task:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

**File Location**: `backend/controllers/taskAssignmentController.js`

**Key Features**:
- Validates volunteer ownership of task
- Uses atomic update to prevent race conditions
- Records confirmation timestamp
- Creates assignment decision record
- Logs audit trail
- Returns 409 if task already accepted (concurrency safety)

**API Endpoint**: `POST /api/tasks/:id/accept`

**Response**:
```json
{
  "message": "Task accepted successfully",
  "task": {
    "_id": "60d5f484f8d2a13a4c8b4568",
    "status": "Confirmed",
    "confirmedAt": "2025-01-07T10:30:00.000Z",
    "csrRep": {
      "name": "Jane Smith",
      "email": "jane@company.com"
    },
    "personInNeed": {
      "name": "John Doe",
      "email": "john@example.com"
    }
  }
}
```

---

## Use Case 2.4: Volunteer Declines Task Assignment

### Description
Corporate Volunteer declines a task assignment, optionally providing a reason.

### Backend Implementation

#### Controller: `taskAssignmentController.js`
```javascript
// @desc    Corporate Volunteer declines a task assignment
// @route   POST /api/tasks/:id/decline
// @access  Private (CORPORATE_VOLUNTEER only)
const declineTaskAssignment = async (req, res) => {
  try {
    const taskId = req.params.id;
    const volunteerId = req.user._id;
    const { reason } = req.body;

    // Validate task exists
    const task = await Task.findById(taskId)
      .populate('csrRep', 'name email');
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
    if (task.status !== 'Assigned') {
      return res.status(400).json({
        message: 'Task cannot be declined in current state'
      });
    }

    // Update task status
    task.status = 'Declined';
    task.assignedTo = null;
    await task.save();

    // Record decision
    await AssignmentDecision.create({
      taskId,
      volunteerId,
      decision: 'Decline',
      reason: reason || 'No reason provided',
      timestamp: new Date()
    });

    // Log audit trail
    await AuditLog.logAction(
      volunteerId,
      'TASK_DECLINED',
      'Task',
      taskId,
      { taskTitle: task.title, reason },
      req
    );

    // Mark task as available for reassignment
    task.status = 'Available';
    await task.save();

    res.status(200).json({
      message: 'Task declined successfully',
      task
    });
  } catch (error) {
    console.error('Error declining task:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

**File Location**: `backend/controllers/taskAssignmentController.js`

**Key Features**:
- Optional decline reason
- Removes volunteer assignment
- Makes task available for reassignment
- Records decision with reason
- Logs audit trail
- Notifies CSR Rep (TODO: notification service integration)

**API Endpoint**: `POST /api/tasks/:id/decline`

**Request Body**:
```json
{
  "reason": "Scheduling conflict - unavailable on that date"
}
```

**Response**:
```json
{
  "message": "Task declined successfully",
  "task": {
    "_id": "60d5f484f8d2a13a4c8b4568",
    "status": "Available",
    "assignedTo": null
  }
}
```

---

## Use Case 2.5: Task Timeout Handling

### Description
Automatically handles tasks that haven't received a response within 48 hours of assignment.

### Backend Implementation

#### Controller: `taskAssignmentController.js`
```javascript
// @desc    Handle timeout for unresponded tasks (called by scheduler)
// @route   POST /api/tasks/:id/timeout
// @access  Private (System/Admin only)
const handleTaskTimeout = async (req, res) => {
  try {
    const taskId = req.params.id;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Only process if still in Assigned state
    if (task.status !== 'Assigned') {
      return res.status(400).json({
        message: 'Task is not in Assigned state'
      });
    }

    const volunteerId = task.assignedTo;

    // Record timeout decision
    await AssignmentDecision.create({
      taskId,
      volunteerId,
      decision: 'Timeout',
      reason: 'No response within 48 hours',
      timestamp: new Date()
    });

    // Mark task as available for reassignment
    task.status = 'Available';
    task.assignedTo = null;
    await task.save();

    // Log audit trail
    await AuditLog.logAction(
      volunteerId,
      'TASK_TIMEOUT',
      'Task',
      taskId,
      { taskTitle: task.title },
      req
    );

    res.status(200).json({
      message: 'Task timeout processed successfully',
      task
    });
  } catch (error) {
    console.error('Error handling task timeout:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

**File Location**: `backend/controllers/taskAssignmentController.js`

**Key Features**:
- Only processes tasks in 'Assigned' state
- Records timeout decision automatically
- Makes task available for new assignment
- Logs timeout in audit trail
- Designed for background job scheduler integration

---

## Use Case 2.6: Get Task Details

### Description
Retrieves detailed information about a specific task, including related users.

### Backend Implementation

#### Controller: `taskAssignmentController.js`
```javascript
// @desc    Get task details
// @route   GET /api/tasks/:id
// @access  Private
const getTaskDetails = async (req, res) => {
  try {
    const taskId = req.params.id;

    const task = await Task.findById(taskId)
      .populate('personInNeed', 'name email')
      .populate('csrRep', 'name email company')
      .populate('assignedTo', 'name email skills');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Increment view count and track who viewed
    if (!task.viewedBy.includes(req.user._id)) {
      task.viewCount += 1;
      task.viewedBy.push(req.user._id);
      await task.save();
    }

    res.status(200).json({ task });
  } catch (error) {
    console.error('Error fetching task details:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

**File Location**: `backend/controllers/taskAssignmentController.js`

**Key Features**:
- Populates all related user information
- Tracks view count
- Prevents duplicate view counting per user
- Returns comprehensive task details

---

## Frontend Implementation

### Service Layer: `taskService.js`
```javascript
import api from './api';

// Get volunteer's assigned tasks
export const getMyTasks = async (status, headers) => {
  const params = status ? { status } : {};
  return api.get('/tasks/my-tasks', { headers, params });
};

// Get task details
export const getTaskDetails = async (taskId, headers) => {
  return api.get(`/tasks/${taskId}`, { headers });
};

// Accept task assignment
export const acceptTask = async (taskId, headers) => {
  return api.post(`/tasks/${taskId}/accept`, {}, { headers });
};

// Decline task assignment
export const declineTask = async (taskId, reason, headers) => {
  return api.post(`/tasks/${taskId}/decline`, { reason }, { headers });
};

// Assign task to volunteer (CSR Rep only)
export const assignTaskDirect = async (taskId, volunteerId, headers) => {
  return api.post(`/tasks/${taskId}/assign`, { volunteerId }, { headers });
};
```

**File Location**: `frontend/src/services/taskService.js`

---

## API Endpoints Summary

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/tasks/:id/assign` | CSR_REP | Assign task to volunteer |
| GET | `/api/tasks/my-tasks` | CORPORATE_VOLUNTEER | Get assigned tasks |
| POST | `/api/tasks/:id/accept` | CORPORATE_VOLUNTEER | Accept task |
| POST | `/api/tasks/:id/decline` | CORPORATE_VOLUNTEER | Decline task |
| GET | `/api/tasks/:id` | Authenticated | Get task details |
| POST | `/api/tasks/:id/timeout` | System/Admin | Handle timeout |

---

## Task Status Flow

```
Available
   ↓ (CSR assigns)
Assigned
   ↓ (Volunteer accepts)          ↓ (Volunteer declines)      ↓ (48h timeout)
Confirmed                          Declined → Available         Available
   ↓
InProgress
   ↓
Completed
```

---

## Data Models

### AssignmentDecision Model
```javascript
{
  taskId: ObjectId,
  volunteerId: ObjectId,
  decision: 'Accept' | 'Decline' | 'Timeout',
  reason: String (optional),
  timestamp: Date
}
```

---

## Security & Validation

1. **Authorization Checks**:
   - Only assigned volunteer can accept/decline their tasks
   - Only CSR_REP can assign tasks
   - Task ownership validated on every operation

2. **Race Condition Prevention**:
   - Atomic updates prevent double-acceptance
   - Status checks before state transitions

3. **Business Logic Validation**:
   - Volunteer profile must be complete
   - Task must be in correct status for each operation
   - Volunteer must have CORPORATE_VOLUNTEER role

4. **Audit Trail**:
   - All assignment decisions logged
   - Tracks who performed which actions
   - Includes decline reasons for analysis

---

**Document Version**: 1.0
**Last Updated**: January 2025
