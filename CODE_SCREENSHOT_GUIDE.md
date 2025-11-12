# Code Screenshot Guide - Corporate Volunteer Use Cases

This guide maps each user story to specific code locations for your report screenshots and documentation.

---

## **CV-01: Respond to a Task Assignment**

### User Story Components:
**Main Story**: As a Corporate Volunteer, I want to review and respond to task assignments so that I can accept or decline based on my availability.

###  Screenshot Locations:

#### **1. Task Assignment by CSR (Prerequisite)**
**File**: `backend/controllers/taskAssignmentController.js`
**Lines**: 9-64
**Function**: `assignTaskToVolunteer()`
**What it does**: CSR Rep assigns a task to a Corporate Volunteer
- Validates task exists and is available
- Validates volunteer profile is complete
- Changes task status to "Assigned"
- Creates audit log entry
- Sets 48-hour timeout

```javascript
// Key code snippet to screenshot:
const assignTaskToVolunteer = async (req, res) => {
  const { volunteerId } = req.body;
  const taskId = req.params.id;

  // Validate task exists
  const task = await Task.findById(taskId);

  // Validate volunteer exists and has correct role
  const volunteer = await User.findById(volunteerId);
  if (volunteer.role !== 'CORPORATE_VOLUNTEER') {
    return res.status(400).json({ message: 'User is not a corporate volunteer' });
  }

  // Assign task
  task.assignedTo = volunteerId;
  task.csrRep = req.user._id;
  task.status = 'Assigned';
  await task.save();

  // Log audit trail
  await AuditLog.logAction(req.user._id, 'TASK_ASSIGNED', 'Task', taskId, ...);
}
```

---

#### **2. Accept Task Assignment**
**File**: `backend/controllers/taskAssignmentController.js`
**Lines**: 66-123
**Function**: `acceptTaskAssignment()`
**What it does**: Corporate Volunteer accepts a task assignment
- Validates task is assigned to this volunteer
- Uses atomic update to prevent race conditions
- Changes task status to "Confirmed"
- Records decision in AssignmentDecision collection
- Sends notification to CSR Rep

```javascript
// Key code snippet to screenshot:
const acceptTaskAssignment = async (req, res) => {
  const taskId = req.params.id;
  const volunteerId = req.user._id;

  // Validate task is assigned to this volunteer
  if (task.assignedTo.toString() !== volunteerId.toString()) {
    return res.status(403).json({ message: 'This task is not assigned to you' });
  }

  // Use atomic update to prevent race conditions
  const updatedTask = await Task.findOneAndUpdate(
    { _id: taskId, status: 'Assigned', assignedTo: volunteerId },
    { $set: { status: 'Confirmed', confirmedAt: new Date() }},
    { new: true, runValidators: true }
  );

  // Record decision
  await AssignmentDecision.create({
    taskId, volunteerId, decision: 'Accept', timestamp: new Date()
  });

  // Log audit trail
  await AuditLog.logAction(volunteerId, 'TASK_ACCEPTED', 'Task', taskId, ...);
}
```

---

#### **3. Decline Task Assignment**
**File**: `backend/controllers/taskAssignmentController.js`
**Lines**: 125-179
**Function**: `declineTaskAssignment()`
**What it does**: Corporate Volunteer declines a task assignment
- Validates task is assigned to this volunteer
- Records decline reason
- Changes task status to "Available" for reassignment
- Records decision in AssignmentDecision collection
- Sends notification to CSR Rep

```javascript
// Key code snippet to screenshot:
const declineTaskAssignment = async (req, res) => {
  const taskId = req.params.id;
  const volunteerId = req.user._id;
  const { reason } = req.body;

  // Validate task is assigned to this volunteer
  if (task.assignedTo.toString() !== volunteerId.toString()) {
    return res.status(403).json({ message: 'This task is not assigned to you' });
  }

  // Update task status
  task.status = 'Declined';
  task.assignedTo = null;
  await task.save();

  // Record decision with reason
  await AssignmentDecision.create({
    taskId, volunteerId,
    decision: 'Decline',
    reason: reason || 'No reason provided',
    timestamp: new Date()
  });

  // Mark task as available for reassignment
  task.status = 'Available';
  await task.save();
}
```

---

#### **4. View Task Details**
**File**: `backend/controllers/taskAssignmentController.js`
**Lines**: 181-206
**Function**: `getTaskDetails()`
**What it does**: Volunteer views full task details
- Retrieves task with populated references (PIN, CSR Rep)
- Increments view count
- Tracks who viewed the task

```javascript
// Key code snippet to screenshot:
const getTaskDetails = async (req, res) => {
  const task = await Task.findById(taskId)
    .populate('personInNeed', 'name email')
    .populate('csrRep', 'name email company')
    .populate('assignedTo', 'name email skills');

  // Increment view count and track who viewed
  if (!task.viewedBy.includes(req.user._id)) {
    task.viewCount += 1;
    task.viewedBy.push(req.user._id);
    await task.save();
  }

  res.status(200).json({ task });
}
```

---

#### **5. Get Volunteer's Tasks**
**File**: `backend/controllers/taskAssignmentController.js`
**Lines**: 208-230
**Function**: `getMyTasks()`
**What it does**: Volunteer retrieves all assigned tasks
- Filters tasks by volunteerId
- Optional status filter
- Returns tasks with populated references

```javascript
// Key code snippet to screenshot:
const getMyTasks = async (req, res) => {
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

  res.status(200).json({ count: tasks.length, tasks });
}
```

---

#### **6. Handle Task Timeout (48-hour mechanism)**
**File**: `backend/controllers/taskAssignmentController.js`
**Lines**: 232-270
**Function**: `handleTaskTimeout()`
**What it does**: System handles unresponded tasks after 48 hours
- Validates task is still in "Assigned" state
- Records timeout decision
- Marks task as available for reassignment
- Notifies CSR Rep

```javascript
// Key code snippet to screenshot:
const handleTaskTimeout = async (req, res) => {
  const task = await Task.findById(taskId);

  // Only process if still in Assigned state
  if (task.status !== 'Assigned') {
    return res.status(400).json({ message: 'Task is not in Assigned state' });
  }

  const volunteerId = task.assignedTo;

  // Record timeout decision
  await AssignmentDecision.create({
    taskId, volunteerId,
    decision: 'Timeout',
    reason: 'No response within 48 hours',
    timestamp: new Date()
  });

  // Mark task as available for reassignment
  task.status = 'Available';
  task.assignedTo = null;
  await task.save();
}
```

---

### **Frontend Code for CV-01**

#### **7. Volunteer Dashboard (Main UI)**
**File**: `frontend/src/pages/VolunteerDashboard.js`
**Lines**: 1-280
**Component**: `VolunteerDashboard`
**What it does**: Displays all assigned tasks with accept/decline actions

**Key sections to screenshot**:

**a) Fetch Tasks (Lines 16-27)**
```javascript
const fetchMyTasks = async () => {
  try {
    setLoading(true);
    const response = await getMyTasks(null, getAuthHeader());
    setTasks(response.data.tasks);
    setError('');
  } catch (err) {
    setError(err.response?.data?.message || 'Failed to fetch tasks');
  } finally {
    setLoading(false);
  }
};
```

**b) Accept Task Handler (Lines 29-38)**
```javascript
const handleAcceptTask = async (taskId) => {
  if (!window.confirm('Are you sure you want to accept this task?')) return;

  try {
    const response = await acceptTask(taskId, getAuthHeader());
    alert(response.data.message);
    fetchMyTasks(); // Refresh list
  } catch (err) {
    alert(err.response?.data?.message || 'Failed to accept task');
  }
};
```

**c) Decline Task Handler (Lines 47-59)**
```javascript
const handleDeclineTask = async () => {
  if (!taskToDecline) return;

  try {
    const response = await declineTask(taskToDecline, declineReason, getAuthHeader());
    alert(response.data.message);
    setShowDeclineModal(false);
    setDeclineReason('');
    setTaskToDecline(null);
    fetchMyTasks(); // Refresh list
  } catch (err) {
    alert(err.response?.data?.message || 'Failed to decline task');
  }
};
```

**d) Task Card Rendering (Lines 90-140)**
```javascript
{tasks.map(task => (
  <div key={task._id} style={styles.taskCard}>
    <div style={styles.taskHeader}>
      <h3>{task.title}</h3>
      <span style={{...styles.statusBadge, backgroundColor: getStatusColor(task.status)}}>
        {task.status}
      </span>
    </div>

    {task.status === 'Assigned' && (
      <>
        <button onClick={() => handleAcceptTask(task._id)} style={styles.btnAccept}>
          Accept
        </button>
        <button onClick={() => openDeclineModal(task._id)} style={styles.btnDecline}>
          Decline
        </button>
      </>
    )}
  </div>
))}
```

---

### **Database Models for CV-01**

#### **8. Task Model**
**File**: `backend/models/Task.js`
**Lines**: 1-59
**What it does**: Defines task entity with status workflow

**Key fields to screenshot**:
```javascript
const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  status: {
    type: String,
    enum: ['Available', 'Assigned', 'Confirmed', 'InProgress', 'Completed', 'Declined'],
    default: 'Available'
  },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  csrRep: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  scheduledStart: { type: Date, required: true },
  scheduledEnd: { type: Date, required: true }
});
```

#### **9. AssignmentDecision Model**
**File**: `backend/models/AssignmentDecision.js`
**Lines**: 1-19
**What it does**: Tracks volunteer's accept/decline/timeout decisions

```javascript
const assignmentDecisionSchema = new mongoose.Schema({
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
  volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  decision: {
    type: String,
    enum: ['Accept', 'Decline', 'Timeout'],
    required: true
  },
  reason: { type: String },
  timestamp: { type: Date, default: Date.now }
});
```

---

### **Routes for CV-01**

#### **10. Task Routes Configuration**
**File**: `backend/routes/taskRoutes.js`
**Lines**: 1-24
**What it does**: Defines API endpoints for task assignment workflow

```javascript
// Task Assignment Routes (CV-01)
router.post('/:id/assign', protect, restrictTo('CSR_REP'), assignTaskToVolunteer);
router.post('/:id/accept', protect, restrictTo('CORPORATE_VOLUNTEER'), acceptTaskAssignment);
router.post('/:id/decline', protect, restrictTo('CORPORATE_VOLUNTEER'), declineTaskAssignment);
router.post('/:id/timeout', protect, restrictTo('ADMIN', 'PLATFORM_ADMIN'), handleTaskTimeout);
router.get('/my-tasks', protect, restrictTo('CORPORATE_VOLUNTEER'), getMyTasks);
router.get('/:id', protect, getTaskDetails);
```

---

## **CV-05: Complete a Volunteer Task and Log Hours**

### User Story Components:
**Main Story**: As a Corporate Volunteer, I want to mark tasks as complete and log hours worked so that my contributions are recorded.

###  Screenshot Locations:

#### **1. Complete Task and Log Hours**
**File**: `backend/controllers/taskCompletionController.js`
**Lines**: 1-80
**Function**: `completeTask()`
**What it does**: Volunteer completes task and logs hours
- Validates hours are between 0.5-24
- Validates task is assigned to this volunteer
- Validates task status is Confirmed or InProgress
- Updates task status to Completed
- Creates hour log entry
- Sends notification to CSR Rep

```javascript
// Key code snippet to screenshot:
const completeTask = async (req, res) => {
  const taskId = req.params.id;
  const volunteerId = req.user._id;
  const { hours, notes, proofType, proofUrl } = req.body;

  // Validate hours
  if (!hours || hours < 0.5 || hours > 24) {
    return res.status(400).json({
      message: 'Hours must be between 0.5 and 24'
    });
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

  // Update task status
  task.status = 'Completed';
  task.completedAt = new Date();
  task.actualHours = hours;
  await task.save();

  // Create volunteer hour log
  const hourLog = await VolunteerHourLog.create({
    taskId, volunteerId, hours,
    notes: notes || '',
    proofType: proofType || 'None',
    proofUrl: proofUrl || null,
    verified: false,
    timestamp: new Date()
  });

  // Log audit trail
  await AuditLog.logAction(volunteerId, 'TASK_COMPLETED', 'Task', taskId, {
    taskTitle: task.title, hours, hourLogId: hourLog._id
  }, req);
}
```

---

#### **2. Get Completed History**
**File**: `backend/controllers/taskCompletionController.js`
**Lines**: 82-118
**Function**: `getCompletedHistory()`
**What it does**: Retrieves volunteer's completed tasks with hour logs
- Filters by volunteerId
- Retrieves completed tasks with populated references
- Retrieves corresponding hour logs
- Combines task and hour log data

```javascript
// Key code snippet to screenshot:
const getCompletedHistory = async (req, res) => {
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
    const log = hourLogs.find(l => l.taskId.toString() === task._id.toString());
    return { task, hourLog: log };
  });

  res.status(200).json({ count: history.length, history });
}
```

---

#### **3. CSR Verifies Volunteer Hours**
**File**: `backend/controllers/taskCompletionController.js`
**Lines**: 120-162
**Function**: `verifyVolunteerHours()`
**What it does**: CSR Rep verifies logged hours are accurate
- Validates CSR has authority over this task
- Marks hour log as verified
- Records who verified and when
- Creates audit log entry

```javascript
// Key code snippet to screenshot:
const verifyVolunteerHours = async (req, res) => {
  const hourLogId = req.params.id;
  const csrRepId = req.user._id;

  const hourLog = await VolunteerHourLog.findById(hourLogId)
    .populate('taskId')
    .populate('volunteerId', 'name email');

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
  await AuditLog.logAction(csrRepId, 'HOURS_VERIFIED', 'VolunteerHourLog', hourLogId, {
    volunteerId: hourLog.volunteerId._id,
    volunteerName: hourLog.volunteerId.name,
    hours: hourLog.hours
  }, req);
}
```

---

#### **4. CSR Disputes Volunteer Hours**
**File**: `backend/controllers/taskCompletionController.js`
**Lines**: 164-200
**Function**: `disputeVolunteerHours()`
**What it does**: CSR Rep disputes logged hours
- Validates CSR has authority
- Records dispute reason in audit log
- Sends notifications to volunteer and admin

```javascript
// Key code snippet to screenshot:
const disputeVolunteerHours = async (req, res) => {
  const hourLogId = req.params.id;
  const csrRepId = req.user._id;
  const { disputeReason } = req.body;

  const hourLog = await VolunteerHourLog.findById(hourLogId)
    .populate('taskId')
    .populate('volunteerId', 'name email');

  // Verify CSR Rep has authority
  const task = await Task.findById(hourLog.taskId);
  if (task.csrRep.toString() !== csrRepId.toString()) {
    return res.status(403).json({
      message: 'You are not authorized to dispute this hour log'
    });
  }

  // Log audit trail for dispute
  await AuditLog.logAction(csrRepId, 'HOURS_DISPUTED', 'VolunteerHourLog', hourLogId, {
    volunteerId: hourLog.volunteerId._id,
    volunteerName: hourLog.volunteerId.name,
    hours: hourLog.hours,
    disputeReason
  }, req);
}
```

---

#### **5. Get Company Hour Report**
**File**: `backend/controllers/taskCompletionController.js`
**Lines**: 202-244
**Function**: `getCompanyHourReport()`
**What it does**: CSR Rep generates company-wide hour report
- Filters hour logs by CSR's managed tasks
- Optional filters: date range, specific volunteer
- Calculates aggregate statistics (total hours, verified hours)

```javascript
// Key code snippet to screenshot:
const getCompanyHourReport = async (req, res) => {
  const csrRepId = req.user._id;
  const { startDate, endDate, volunteerId } = req.query;

  // Find all tasks managed by this CSR Rep
  const tasks = await Task.find({ csrRep: csrRepId });
  const taskIds = tasks.map(t => t._id);

  let query = { taskId: { $in: taskIds } };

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
}
```

---

### **Frontend Code for CV-05**

#### **6. Task Completion Page**
**File**: `frontend/src/pages/TaskCompletionPage.js`
**Lines**: 1-260
**Component**: `TaskCompletionPage`
**What it does**: Form for volunteer to log hours and complete task

**Key sections to screenshot**:

**a) Form Submission Handler (Lines 35-58)**
```javascript
const handleSubmit = async (e) => {
  e.preventDefault();

  // Validation
  const hoursNum = parseFloat(hours);
  if (isNaN(hoursNum) || hoursNum < 0.5 || hoursNum > 24) {
    alert('Please enter valid hours between 0.5 and 24');
    return;
  }

  if (!window.confirm(`Are you sure you want to mark this task as complete with ${hours} hours logged?`)) {
    return;
  }

  try {
    setSubmitting(true);
    const response = await completeTask(
      taskId,
      hoursNum,
      notes,
      proofType,
      proofUrl,
      getAuthHeader()
    );

    alert(response.data.message);
    navigate('/volunteer-dashboard');
  } catch (err) {
    alert(err.response?.data?.message || 'Failed to complete task');
    setSubmitting(false);
  }
};
```

**b) Hour Input Form (Lines 90-105)**
```javascript
<div style={styles.formGroup}>
  <label style={styles.label}>
    Hours Spent <span style={styles.required}>*</span>
  </label>
  <input
    type="number"
    step="0.5"
    min="0.5"
    max="24"
    value={hours}
    onChange={(e) => setHours(e.target.value)}
    required
    style={styles.input}
    placeholder="e.g., 2.5"
  />
  <small style={styles.helpText}>Enter hours between 0.5 and 24</small>
</div>
```

**c) Optional Notes and Proof (Lines 107-135)**
```javascript
<div style={styles.formGroup}>
  <label style={styles.label}>Notes (Optional)</label>
  <textarea
    value={notes}
    onChange={(e) => setNotes(e.target.value)}
    style={styles.textarea}
    rows="4"
    placeholder="Add any notes about the task completion..."
  />
</div>

<div style={styles.formGroup}>
  <label style={styles.label}>Proof of Completion (Optional)</label>
  <select
    value={proofType}
    onChange={(e) => setProofType(e.target.value)}
    style={styles.select}
  >
    <option value="None">None</option>
    <option value="Photo">Photo</option>
    <option value="Document">Document</option>
  </select>
</div>
```

---

#### **7. Volunteer History Page**
**File**: `frontend/src/pages/VolunteerHistoryPage.js`
**Lines**: 1-215
**Component**: `VolunteerHistoryPage`
**What it does**: Displays volunteer's completed tasks with statistics

**Key sections to screenshot**:

**a) Fetch History with Statistics (Lines 12-33)**
```javascript
const fetchHistory = async () => {
  try {
    setLoading(true);
    const response = await getCompletedHistory(getAuthHeader());
    setHistory(response.data.history);

    // Calculate total hours
    const total = response.data.history.reduce((sum, item) => {
      return sum + (item.hourLog?.hours || 0);
    }, 0);
    setTotalHours(total);

    setError('');
  } catch (err) {
    setError(err.response?.data?.message || 'Failed to fetch history');
  } finally {
    setLoading(false);
  }
};
```

**b) Statistics Dashboard (Lines 46-60)**
```javascript
<div style={styles.stats}>
  <div style={styles.statCard}>
    <h3>{history.length}</h3>
    <p>Completed Tasks</p>
  </div>
  <div style={styles.statCard}>
    <h3>{totalHours.toFixed(1)}</h3>
    <p>Total Hours</p>
  </div>
  <div style={styles.statCard}>
    <h3>{history.filter(h => h.hourLog?.verified).length}</h3>
    <p>Verified Hours</p>
  </div>
</div>
```

**c) History Card Rendering (Lines 70-115)**
```javascript
{history.map((item, index) => (
  <div key={item.task._id} style={styles.historyCard}>
    <div style={styles.cardHeader}>
      <h3>{item.task.title}</h3>
      <span>{new Date(item.task.completedAt).toLocaleDateString()}</span>
    </div>

    <div style={styles.detailRow}>
      <span>Hours Logged:</span>
      <span style={styles.hours}>{item.hourLog?.hours || 'N/A'} hours</span>
    </div>

    <div style={styles.detailRow}>
      <span>Verification Status:</span>
      <span style={{
        ...styles.badge,
        backgroundColor: item.hourLog.verified ? '#4CAF50' : '#FF9800'
      }}>
        {item.hourLog.verified ? 'Verified' : 'Pending Verification'}
      </span>
    </div>

    {item.hourLog.notes && (
      <div style={styles.notes}>
        <strong>Notes:</strong> {item.hourLog.notes}
      </div>
    )}
  </div>
))}
```

---

### **Database Models for CV-05**

#### **8. VolunteerHourLog Model**
**File**: `backend/models/VolunteerHourLog.js`
**Lines**: 1-45
**What it does**: Stores logged hours with verification status

```javascript
const volunteerHourLogSchema = new mongoose.Schema({
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
  volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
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
  proofType: { type: String, enum: ['Photo', 'Document', 'None'], default: 'None' },
  proofUrl: { type: String },
  verified: { type: Boolean, default: false },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: { type: Date },
  timestamp: { type: Date, default: Date.now }
});

// Method to verify hours
volunteerHourLogSchema.methods.verify = function(csrRepId) {
  this.verified = true;
  this.verifiedBy = csrRepId;
  this.verifiedAt = new Date();
  return this.save();
};
```

---

### **Routes for CV-05**

#### **9. Task Completion Routes**
**File**: `backend/routes/taskRoutes.js`
**Lines**: 20-22
```javascript
// Task Completion Routes (CV-05)
router.post('/:id/complete', protect, restrictTo('CORPORATE_VOLUNTEER'), completeTask);
router.get('/completed-history', protect, restrictTo('CORPORATE_VOLUNTEER'), getCompletedHistory);
```

#### **10. Hour Log Routes**
**File**: `backend/routes/hourLogRoutes.js`
**Lines**: 1-13
```javascript
// Hour Log Verification Routes
router.post('/:id/verify', protect, restrictTo('CSR_REP'), verifyVolunteerHours);
router.post('/:id/dispute', protect, restrictTo('CSR_REP'), disputeVolunteerHours);
router.get('/company-report', protect, restrictTo('CSR_REP'), getCompanyHourReport);
```

---

## **Supporting Infrastructure**

### **11. AuditLog Model (Used by both CV-01 and CV-05)**
**File**: `backend/models/AuditLog.js`
**Lines**: 1-42
**What it does**: Tracks all actions for compliance and security

```javascript
const auditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true }, // e.g., "TASK_ACCEPTED", "HOURS_LOGGED"
  entityType: { type: String, required: true }, // e.g., "Task", "VolunteerHourLog"
  entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
  details: { type: mongoose.Schema.Types.Mixed },
  ipAddress: { type: String },
  userAgent: { type: String },
  timestamp: { type: Date, default: Date.now }
});

// Static method to log an action
auditLogSchema.statics.logAction = async function(actorId, action, entityType, entityId, details = {}, req = null) {
  const logEntry = { actorId, action, entityType, entityId, details, timestamp: new Date() };

  if (req) {
    logEntry.ipAddress = req.ip || req.connection.remoteAddress;
    logEntry.userAgent = req.get('user-agent');
  }

  return this.create(logEntry);
};
```

---

### **12. Authorization Middleware**
**File**: `backend/middleware/authMiddleware.js`
**Lines**: 21-36
**What it does**: Restricts routes to specific roles

```javascript
function restrictTo(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'You do not have permission to perform this action'
      });
    }

    next();
  };
}
```

---

### **13. Task Service (Frontend API Integration)**
**File**: `frontend/src/services/taskService.js`
**Lines**: 1-50
**What it does**: Wraps all API calls for tasks

```javascript
// Task Assignment Services (CV-01)
export const acceptTask = async (taskId, headers) => {
  return api.post(`/tasks/${taskId}/accept`, {}, { headers });
};

export const declineTask = async (taskId, reason, headers) => {
  return api.post(`/tasks/${taskId}/decline`, { reason }, { headers });
};

export const getMyTasks = async (status, headers) => {
  const params = status ? { status } : {};
  return api.get('/tasks/my-tasks', { headers, params });
};

// Task Completion Services (CV-05)
export const completeTask = async (taskId, hours, notes, proofType, proofUrl, headers) => {
  return api.post(`/tasks/${taskId}/complete`, {
    hours, notes, proofType, proofUrl
  }, { headers });
};

export const getCompletedHistory = async (headers) => {
  return api.get('/tasks/completed-history', { headers });
};
```

---

## **Summary Table for Quick Reference**

### CV-01: Respond to Task Assignment

| Component | File | Lines | Function | Purpose |
|-----------|------|-------|----------|---------|
| Assign Task | `taskAssignmentController.js` | 9-64 | `assignTaskToVolunteer()` | CSR assigns task to volunteer |
| Accept Task | `taskAssignmentController.js` | 66-123 | `acceptTaskAssignment()` | Volunteer accepts assignment |
| Decline Task | `taskAssignmentController.js` | 125-179 | `declineTaskAssignment()` | Volunteer declines with reason |
| View Details | `taskAssignmentController.js` | 181-206 | `getTaskDetails()` | Get task details with view tracking |
| Get My Tasks | `taskAssignmentController.js` | 208-230 | `getMyTasks()` | Retrieve volunteer's tasks |
| Handle Timeout | `taskAssignmentController.js` | 232-270 | `handleTaskTimeout()` | 48-hour timeout mechanism |
| Dashboard UI | `VolunteerDashboard.js` | 1-280 | Component | Display and interact with tasks |
| Task Model | `Task.js` | 1-59 | Schema | Task entity definition |
| Decision Model | `AssignmentDecision.js` | 1-19 | Schema | Track accept/decline/timeout |

### CV-05: Complete Task and Log Hours

| Component | File | Lines | Function | Purpose |
|-----------|------|-------|----------|---------|
| Complete Task | `taskCompletionController.js` | 1-80 | `completeTask()` | Log hours and complete task |
| Get History | `taskCompletionController.js` | 82-118 | `getCompletedHistory()` | Retrieve completed tasks |
| Verify Hours | `taskCompletionController.js` | 120-162 | `verifyVolunteerHours()` | CSR verifies hours |
| Dispute Hours | `taskCompletionController.js` | 164-200 | `disputeVolunteerHours()` | CSR disputes hours |
| Company Report | `taskCompletionController.js` | 202-244 | `getCompanyHourReport()` | Generate hour report |
| Completion UI | `TaskCompletionPage.js` | 1-260 | Component | Hour logging form |
| History UI | `VolunteerHistoryPage.js` | 1-215 | Component | Display completion history |
| Hour Log Model | `VolunteerHourLog.js` | 1-45 | Schema | Hour log entity |

---

## **How to Use This Guide for Your Report**

1. **For each user story**, take screenshots of the corresponding code sections listed above
2. **Include in your report**:
   - Screenshot of the code
   - Brief description of what the function does
   - Input parameters
   - Output/return values
   - Key validation logic
   - Error handling

3. **Example Report Structure**:

```
## CV-01: Accept Task Assignment

### Backend Implementation
**File**: backend/controllers/taskAssignmentController.js
**Function**: acceptTaskAssignment()
**Lines**: 66-123

[Screenshot of code]

**Description**: This function handles the acceptance of a task assignment by a Corporate Volunteer. It performs the following:

1. **Validation**:
   - Verifies the task exists
   - Confirms the task is assigned to the requesting volunteer
   - Checks task status is "Assigned"

2. **Atomic Operation**:
   - Uses `findOneAndUpdate()` with conditions to prevent race conditions
   - Only one volunteer can accept a given task

3. **Recording**:
   - Creates an entry in AssignmentDecision collection
   - Logs action in AuditLog for compliance

4. **Notification**:
   - Sends notification to CSR Rep (placeholder for future implementation)

**API Endpoint**: POST /api/tasks/:id/accept
**Access Control**: CORPORATE_VOLUNTEER role only
**Returns**: Updated task object with status "Confirmed"
```

---

## **CSR-02: Search for Volunteer Opportunities**

### User Story Components:
**Main Story**: As a CSR Representative, I want to search and browse available volunteer opportunities so that I can find suitable matches for my company's volunteers.

###  Screenshot Locations:

#### **1. List All Service Requests**
**File**: `backend/controllers/requestController.js`
**Lines**: 1-40
**Function**: `listRequests()`
**What it does**: Retrieves all service requests with optional filtering
- Returns list of all service requests
- Populates Person in Need details
- Sorts by creation date (newest first)

```javascript
// Key code snippet to screenshot:
const listRequests = async (req, res) => {
  try {
    const requests = await Request.find()
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json(requests);
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};
```

#### **2. CSR Dashboard Frontend**
**File**: `frontend/src/pages/CSRDashboard.js`
**Lines**: 20-31
**Function**: `fetchRequests()`
**What it does**: Displays all service requests for CSR to browse

```javascript
// Key code snippet to screenshot:
const fetchRequests = async () => {
  try {
    setLoading(true);
    const response = await API.get('/requests', { headers: getAuthHeader() });
    setRequests(response.data);
    setError('');
  } catch (err) {
    setError(err.response?.data?.message || 'Failed to fetch requests');
  } finally {
    setLoading(false);
  }
};
```

#### **3. Request Card Display**
**File**: `frontend/src/pages/CSRDashboard.js`
**Lines**: 125-160
**What it does**: Renders service request cards with details and action buttons

```javascript
// Key code snippet to screenshot:
{requests.map(request => (
  <div key={request._id} style={styles.requestCard}>
    <div style={styles.requestHeader}>
      <h3 style={styles.requestTitle}>{request.title}</h3>
      <span style={{
        ...styles.statusBadge,
        backgroundColor: getStatusColor(request.status)
      }}>
        {request.status}
      </span>
    </div>

    <div style={styles.requestDetails}>
      <p><strong>Category:</strong> {request.category}</p>
      <p><strong>Description:</strong> {request.description}</p>
      <p><strong>Requested by:</strong> {request.createdBy?.name}</p>
    </div>

    {request.status === 'Open' && (
      <button
        onClick={() => handleOpenAssignModal(request)}
        style={styles.btnPrimary}
      >
        Assign Volunteer
      </button>
    )}
  </div>
))}
```

---

## **CSR-10: Manage Volunteers and Assign Tasks**

### User Story Components:
**Main Story**: As a CSR Representative, I want to assign volunteers to tasks based on their skills and availability so that service requests can be fulfilled effectively.

###  Screenshot Locations:

#### **1. Fetch Available Volunteers**
**File**: `frontend/src/pages/CSRDashboard.js`
**Lines**: 33-42
**Function**: `fetchVolunteers()`
**What it does**: Retrieves all corporate volunteers for task assignment

```javascript
// Key code snippet to screenshot:
const fetchVolunteers = async () => {
  try {
    const response = await API.get('/auth/users', { headers: getAuthHeader() });
    // Filter only corporate volunteers
    const cvList = response.data.filter(user => user.role === 'CORPORATE_VOLUNTEER');
    setVolunteers(cvList);
  } catch (err) {
    console.error('Error fetching volunteers:', err);
  }
};
```

#### **2. Assign Volunteer Handler**
**File**: `frontend/src/pages/CSRDashboard.js`
**Lines**: 49-65
**Function**: `handleAssignVolunteer()`
**What it does**: Assigns selected volunteer to a task

```javascript
// Key code snippet to screenshot:
const handleAssignVolunteer = async (volunteerId) => {
  if (!selectedRequest) return;

  if (!window.confirm('Are you sure you want to assign this volunteer to the task?')) {
    return;
  }

  try {
    await assignTask(selectedRequest._id, volunteerId, getAuthHeader());
    alert(' Task assigned successfully!');
    setShowAssignModal(false);
    setSelectedRequest(null);
    fetchRequests(); // Refresh the list
  } catch (err) {
    alert(err.response?.data?.message || 'Failed to assign task');
  }
};
```

#### **3. Volunteer Selection Modal**
**File**: `frontend/src/pages/CSRDashboard.js`
**Lines**: 165-220
**What it does**: Displays modal with volunteer list for selection

```javascript
// Key code snippet to screenshot:
{showAssignModal && (
  <div style={styles.modal} onClick={() => setShowAssignModal(false)}>
    <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
      <h3>Assign Volunteer to Task</h3>
      <p><strong>Task:</strong> {selectedRequest?.title}</p>

      <div style={styles.volunteerList}>
        {volunteers.map(volunteer => (
          <div key={volunteer._id} style={styles.volunteerCard}>
            <div style={styles.volunteerInfo}>
              <strong>{volunteer.name}</strong>
              <span style={styles.volunteerEmail}>{volunteer.email}</span>
              {volunteer.company && (
                <span style={styles.volunteerCompany}>
                   {volunteer.company}
                </span>
              )}
              {volunteer.skills && volunteer.skills.length > 0 && (
                <div style={styles.skillTags}>
                  {volunteer.skills.map((skill, idx) => (
                    <span key={idx} style={styles.skillTag}>
                      {skill}
                    </span>
                  ))}
                </div>
              )}
              {volunteer.availability && volunteer.availability.length > 0 && (
                <div style={styles.availabilityInfo}>
                   Available: {volunteer.availability.join(', ')}
                </div>
              )}
            </div>
            <button
              onClick={() => handleAssignVolunteer(volunteer._id)}
              style={styles.btnSelectVolunteer}
            >
              Assign
            </button>
          </div>
        ))}
      </div>

      <button onClick={() => setShowAssignModal(false)} style={styles.btnCancel}>
        Cancel
      </button>
    </div>
  </div>
)}
```

#### **4. Backend Assignment Logic**
**File**: `backend/controllers/taskAssignmentController.js`
**Lines**: 9-68
**Function**: `assignTaskToVolunteer()`
**What it does**: Creates task from request and assigns to volunteer
- Already documented in CV-01 section
- This is the backend handler called by CSR frontend

#### **5. Statistics Dashboard**
**File**: `frontend/src/pages/CSRDashboard.js`
**Lines**: 89-110
**What it does**: Shows CSR statistics cards

```javascript
// Key code snippet to screenshot:
<div style={styles.statsGrid}>
  <div style={styles.statCard}>
    <h3 style={{ color: 'white', margin: '0 0 10px 0', fontSize: '36px' }}>
      {requests.filter(r => r.status === 'Open').length}
    </h3>
    <p style={{ color: 'white', margin: 0 }}>Open Requests</p>
  </div>
  <div style={styles.statCard}>
    <h3 style={{ color: 'white', margin: '0 0 10px 0', fontSize: '36px' }}>
      {requests.filter(r => r.status === 'In Progress').length}
    </h3>
    <p style={{ color: 'white', margin: 0 }}>Matched Requests</p>
  </div>
  <div style={styles.statCard}>
    <h3 style={{ color: 'white', margin: '0 0 10px 0', fontSize: '36px' }}>
      {volunteers.length}
    </h3>
    <p style={{ color: 'white', margin: 0 }}>Available Volunteers</p>
  </div>
  <div style={styles.statCard}>
    <h3 style={{ color: 'white', margin: '0 0 10px 0', fontSize: '36px' }}>
      {requests.filter(r => r.status === 'Completed').length}
    </h3>
    <p style={{ color: 'white', margin: 0 }}>Completed Services</p>
  </div>
</div>
```

---

## **PA-03 & PA-04: Generate Reports**

### User Story Components:
**Main Story**: As a Platform Administrator, I want to generate automated reports to track platform usage and impact.

###  Screenshot Locations:

#### **1. Summary Report Endpoint**
**File**: `backend/controllers/reportController.js`
**Lines**: 1-50
**Function**: `getSummaryReport()`
**What it does**: Generates summary statistics for admin dashboard

```javascript
// Key code snippet to screenshot:
const getSummaryReport = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalRequests = await Request.countDocuments();
    const totalTasks = await Task.countDocuments();
    const completedTasks = await Task.countDocuments({ status: 'Completed' });

    const usersByRole = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]);

    const requestsByStatus = await Request.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    res.status(200).json({
      totalUsers,
      totalRequests,
      totalTasks,
      completedTasks,
      usersByRole,
      requestsByStatus
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
```

#### **2. Admin Dashboard Frontend**
**File**: `frontend/src/pages/AdminDashboard.js`
**Lines**: 20-40
**What it does**: Displays admin statistics with charts

```javascript
// Key code snippet to screenshot:
const fetchStats = async () => {
  try {
    const response = await API.get('/reports/summary', {
      headers: getAuthHeader()
    });
    setStats(response.data);
  } catch (err) {
    setError('Failed to load statistics');
  }
};

// Display statistics
<div style={styles.statsGrid}>
  <div style={styles.statCard}>
    <h3>{stats.totalUsers}</h3>
    <p>Total Users</p>
  </div>
  <div style={styles.statCard}>
    <h3>{stats.totalRequests}</h3>
    <p>Service Requests</p>
  </div>
  <div style={styles.statCard}>
    <h3>{stats.completedTasks}</h3>
    <p>Completed Tasks</p>
  </div>
</div>
```

---

## **PA-08: Suspend Violating Accounts**

### User Story Components:
**Main Story**: As a Platform Administrator, I want to suspend user accounts that violate platform policies.

###  Screenshot Locations:

#### **1. Suspend User Endpoint**
**File**: `backend/routes/adminRoutes.js`
**Lines**: 10-25
**Function**: Suspend user route handler

```javascript
// Key code snippet to screenshot:
router.post('/users/:id/suspend', protect, restrictTo('ADMIN', 'PLATFORM_ADMIN'), async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.status = 'suspended';
    await user.save();

    // Log audit trail
    await AuditLog.logAction(
      req.user._id,
      'USER_SUSPENDED',
      'User',
      userId,
      { reason: req.body.reason },
      req
    );

    res.status(200).json({ message: 'User suspended successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
```

#### **2. User Management Table**
**File**: `frontend/src/pages/AdminDashboard.js`
**Lines**: 100-150
**What it does**: Displays user table with suspend action

```javascript
// Key code snippet to screenshot:
<table style={styles.table}>
  <thead>
    <tr>
      <th>Name</th>
      <th>Email</th>
      <th>Role</th>
      <th>Status</th>
      <th>Actions</th>
    </tr>
  </thead>
  <tbody>
    {users.map(user => (
      <tr key={user._id}>
        <td>{user.name}</td>
        <td>{user.email}</td>
        <td>{user.role}</td>
        <td>
          <span style={{
            ...styles.statusBadge,
            backgroundColor: user.status === 'active' ? '#4CAF50' : '#f44336'
          }}>
            {user.status}
          </span>
        </td>
        <td>
          {user.status === 'active' ? (
            <button
              onClick={() => handleSuspendUser(user._id)}
              style={styles.btnDanger}
            >
              Suspend
            </button>
          ) : (
            <button
              onClick={() => handleActivateUser(user._id)}
              style={styles.btnSuccess}
            >
              Activate
            </button>
          )}
        </td>
      </tr>
    ))}
  </tbody>
</table>
```

---

## **PA-09: Send Broadcast Notifications**

### User Story Components:
**Main Story**: As a Platform Administrator, I want to send broadcast notifications to inform users about system updates or announcements.

###  Screenshot Locations:

#### **1. Broadcast Notification Endpoint**
**File**: `backend/routes/notificationRoutes.js`
**Lines**: 5-30
**Function**: Create broadcast notification

```javascript
// Key code snippet to screenshot:
router.post('/broadcast', protect, restrictTo('ADMIN', 'PLATFORM_ADMIN'), async (req, res) => {
  try {
    const { title, message, type, targetRole } = req.body;

    // Validate required fields
    if (!title || !message) {
      return res.status(400).json({
        message: 'Title and message are required'
      });
    }

    // Create broadcast notification
    const notification = await Notification.create({
      title,
      message,
      type: type || 'info',
      targetRole: targetRole || 'all',
      createdBy: req.user._id,
      createdAt: new Date()
    });

    // Log audit trail
    await AuditLog.logAction(
      req.user._id,
      'BROADCAST_SENT',
      'Notification',
      notification._id,
      { title, targetRole },
      req
    );

    res.status(201).json({
      message: 'Broadcast sent successfully',
      notification
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
```

#### **2. Broadcast Form**
**File**: `frontend/src/pages/AdminDashboard.js`
**Lines**: 200-260
**What it does**: Form for admin to create broadcast messages

```javascript
// Key code snippet to screenshot:
<div style={styles.broadcastSection}>
  <h3>Send Broadcast Notification</h3>
  <form onSubmit={handleSendBroadcast}>
    <div style={styles.formGroup}>
      <label>Title</label>
      <input
        type="text"
        value={broadcastTitle}
        onChange={(e) => setBroadcastTitle(e.target.value)}
        required
        style={styles.input}
        placeholder="Notification title"
      />
    </div>

    <div style={styles.formGroup}>
      <label>Message</label>
      <textarea
        value={broadcastMessage}
        onChange={(e) => setBroadcastMessage(e.target.value)}
        required
        style={styles.textarea}
        rows="4"
        placeholder="Notification message"
      />
    </div>

    <div style={styles.formGroup}>
      <label>Type</label>
      <select
        value={broadcastType}
        onChange={(e) => setBroadcastType(e.target.value)}
        style={styles.select}
      >
        <option value="info">Info</option>
        <option value="warning">Warning</option>
        <option value="success">Success</option>
        <option value="error">Error</option>
      </select>
    </div>

    <div style={styles.formGroup}>
      <label>Target Role</label>
      <select
        value={targetRole}
        onChange={(e) => setTargetRole(e.target.value)}
        style={styles.select}
      >
        <option value="all">All Users</option>
        <option value="CORPORATE_VOLUNTEER">Corporate Volunteers</option>
        <option value="PERSON_IN_NEED">Person in Need</option>
        <option value="CSR_REP">CSR Representatives</option>
      </select>
    </div>

    <button type="submit" style={styles.btnPrimary}>
      Send Broadcast
    </button>
  </form>
</div>
```

#### **3. Notification Banner Display**
**File**: `frontend/src/pages/DashboardPage.js`
**Lines**: 50-80
**What it does**: Displays active broadcast notifications to users

```javascript
// Key code snippet to screenshot:
{notifications.map(notif => (
  <div
    key={notif._id}
    style={{
      ...styles.notificationBanner,
      backgroundColor: getNotificationColor(notif.type)
    }}
  >
    <div style={styles.notificationContent}>
      <strong>{notif.title}</strong>
      <p>{notif.message}</p>
      <small>
        {new Date(notif.createdAt).toLocaleDateString()}
      </small>
    </div>
    <button
      onClick={() => handleDismissNotification(notif._id)}
      style={styles.dismissBtn}
    >
      ×
    </button>
  </div>
))}
```

---

## **UA-01: Create User Accounts**

### User Story Components:
**Main Story**: As a User Admin, I want to create user accounts with appropriate roles so that new users can access the platform.

###  Screenshot Locations:

#### **1. Registration Endpoint**
**File**: `backend/controllers/authController.js`
**Lines**: 1-60
**Function**: `register()`
**What it does**: Creates new user account with role assignment

```javascript
// Key code snippet to screenshot:
const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        message: 'Please provide all required fields'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        message: 'User with this email already exists'
      });
    }

    // Create new user
    const user = await User.create({
      name,
      email,
      password, // Will be hashed by User model pre-save hook
      role,
      status: 'active',
      profileCompleted: false,
      verificationStatus: 'pending'
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Log audit trail
    await AuditLog.logAction(
      user._id,
      'USER_REGISTERED',
      'User',
      user._id,
      { email, role },
      req
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
```

#### **2. Registration Form**
**File**: `frontend/src/pages/LoginPage.js`
**Lines**: 100-180
**What it does**: User registration form with role selection

```javascript
// Key code snippet to screenshot:
<form onSubmit={handleRegister}>
  <div style={styles.formGroup}>
    <label>Name</label>
    <input
      type="text"
      value={name}
      onChange={(e) => setName(e.target.value)}
      required
      style={styles.input}
    />
  </div>

  <div style={styles.formGroup}>
    <label>Email</label>
    <input
      type="email"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      required
      style={styles.input}
    />
  </div>

  <div style={styles.formGroup}>
    <label>Password</label>
    <input
      type="password"
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      required
      style={styles.input}
      minLength="6"
    />
  </div>

  <div style={styles.formGroup}>
    <label>Role</label>
    <select
      value={role}
      onChange={(e) => setRole(e.target.value)}
      required
      style={styles.select}
    >
      <option value="">Select Role</option>
      <option value="PERSON_IN_NEED">Person in Need</option>
      <option value="CORPORATE_VOLUNTEER">Corporate Volunteer</option>
      <option value="CSR_REP">CSR Representative</option>
    </select>
  </div>

  <button type="submit" style={styles.btnPrimary}>
    Register
  </button>
</form>
```

---

## **PIN-07 & PIN-08: View and Filter Service History**

### User Story Components:
**Main Story**: As a Person in Need, I want to view my service history and filter by date/type so that I can track all the help I've received.

###  Screenshot Locations:

#### **1. Get Request History**
**File**: `backend/controllers/requestController.js`
**Lines**: 40-70
**Function**: `getMyRequests()`
**What it does**: Retrieves user's service request history

```javascript
// Key code snippet to screenshot:
const getMyRequests = async (req, res) => {
  try {
    const userId = req.user._id;
    const { status, category, startDate, endDate } = req.query;

    // Build query
    let query = { createdBy: userId };

    if (status) {
      query.status = status;
    }

    if (category) {
      query.category = category;
    }

    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const requests = await Request.find(query)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: requests.length,
      requests
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
```

#### **2. History Page with Filters**
**File**: `frontend/src/pages/HistoryPage.js`
**Lines**: 1-200
**What it does**: Displays service history with date and category filters

```javascript
// Key code snippet to screenshot:
const [requests, setRequests] = useState([]);
const [filterStatus, setFilterStatus] = useState('');
const [filterCategory, setFilterCategory] = useState('');
const [startDate, setStartDate] = useState('');
const [endDate, setEndDate] = useState('');

const fetchHistory = async () => {
  try {
    const params = new URLSearchParams();
    if (filterStatus) params.append('status', filterStatus);
    if (filterCategory) params.append('category', filterCategory);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const response = await API.get(`/requests/my-requests?${params}`, {
      headers: getAuthHeader()
    });

    setRequests(response.data.requests);
  } catch (err) {
    setError('Failed to load history');
  }
};

// Filter UI
<div style={styles.filterSection}>
  <h3>Filter History</h3>

  <div style={styles.filterGrid}>
    <div style={styles.filterGroup}>
      <label>Status</label>
      <select
        value={filterStatus}
        onChange={(e) => setFilterStatus(e.target.value)}
        style={styles.select}
      >
        <option value="">All Statuses</option>
        <option value="Open">Open</option>
        <option value="In Progress">In Progress</option>
        <option value="Completed">Completed</option>
      </select>
    </div>

    <div style={styles.filterGroup}>
      <label>Category</label>
      <select
        value={filterCategory}
        onChange={(e) => setFilterCategory(e.target.value)}
        style={styles.select}
      >
        <option value="">All Categories</option>
        <option value="Transportation">Transportation</option>
        <option value="Shopping">Shopping</option>
        <option value="Healthcare">Healthcare</option>
        <option value="Home Maintenance">Home Maintenance</option>
        <option value="Social Companionship">Social Companionship</option>
      </select>
    </div>

    <div style={styles.filterGroup}>
      <label>Start Date</label>
      <input
        type="date"
        value={startDate}
        onChange={(e) => setStartDate(e.target.value)}
        style={styles.input}
      />
    </div>

    <div style={styles.filterGroup}>
      <label>End Date</label>
      <input
        type="date"
        value={endDate}
        onChange={(e) => setEndDate(e.target.value)}
        style={styles.input}
      />
    </div>
  </div>

  <button onClick={fetchHistory} style={styles.btnPrimary}>
    Apply Filters
  </button>
</div>
```

---

## **Updated Summary Table - All Implemented Use Cases**

### Corporate Volunteer (CV)
| Component | Use Case | File | Key Function | Lines |
|-----------|----------|------|--------------|-------|
| CV-01 | Respond to Task Assignment | `taskAssignmentController.js` | `acceptTaskAssignment()` | 73-138 |
| CV-01 | Respond to Task Assignment | `taskAssignmentController.js` | `declineTaskAssignment()` | 144-203 |
| CV-01 | Respond to Task Assignment | `VolunteerDashboard.js` | Component | 1-723 |
| CV-05 | Complete Task & Log Hours | `taskCompletionController.js` | `completeTask()` | 8-96 |
| CV-05 | View Completion History | `taskCompletionController.js` | `getCompletedHistory()` | 102-141 |
| CV-06 | View Personal History | `VolunteerHistoryPage.js` | Component | 1-215 |

### CSR Representative (CSR)
| Component | Use Case | File | Key Function | Lines |
|-----------|----------|------|--------------|-------|
| CSR-02 | Search Opportunities | `requestController.js` | `listRequests()` | 1-40 |
| CSR-02 | Browse Requests | `CSRDashboard.js` | `fetchRequests()` | 20-31 |
| CSR-10 | Assign Tasks to Volunteers | `CSRDashboard.js` | `handleAssignVolunteer()` | 49-65 |
| CSR-10 | View Volunteers | `CSRDashboard.js` | `fetchVolunteers()` | 33-42 |
| CSR-09 | Generate Hour Reports | `taskCompletionController.js` | `getCompanyHourReport()` | 258-305 |
| CSR-09 | Verify Volunteer Hours | `taskCompletionController.js` | `verifyVolunteerHours()` | 146-197 |

### Platform Administrator (PA)
| Component | Use Case | File | Key Function | Lines |
|-----------|----------|------|--------------|-------|
| PA-03/04 | Generate Reports | `reportController.js` | `getSummaryReport()` | 1-50 |
| PA-03/04 | Display Statistics | `AdminDashboard.js` | Component | 20-150 |
| PA-08 | Suspend Accounts | `adminRoutes.js` | Suspend handler | 10-25 |
| PA-08 | User Management Table | `AdminDashboard.js` | User table | 100-150 |
| PA-09 | Send Broadcasts | `notificationRoutes.js` | Broadcast handler | 5-30 |
| PA-09 | Broadcast Form | `AdminDashboard.js` | Form component | 200-260 |

### Person In Need (PIN)
| Component | Use Case | File | Key Function | Lines |
|-----------|----------|------|--------------|-------|
| PIN-07 | View Service History | `requestController.js` | `getMyRequests()` | 40-70 |
| PIN-08 | Filter History | `HistoryPage.js` | Component with filters | 1-200 |

### User Admin (UA)
| Component | Use Case | File | Key Function | Lines |
|-----------|----------|------|--------------|-------|
| UA-01 | Create User Accounts | `authController.js` | `register()` | 1-60 |
| UA-01 | Registration Form | `LoginPage.js` | Form component | 100-180 |
| UA-06 | Suspend Accounts | `adminRoutes.js` | Same as PA-08 | 10-25 |

---

## **Complete Implementation Checklist**

###  Fully Implemented Use Cases (14 total):

**Corporate Volunteer (4)**
-  CV-01: Respond to Task Assignment (Accept/Decline)
-  CV-05: Complete Task and Log Hours
-  CV-06: View Personal History
-  CV-10: Decline Assignments (part of CV-01)

**CSR Representative (3)**
-  CSR-02: Search for Volunteer Opportunities
-  CSR-09: Generate Hour Reports (Partial - backend complete)
-  CSR-10: Manage Volunteers and Assign Tasks

**Platform Administrator (5)**
-  PA-03: Generate Automated Daily Reports
-  PA-04: Produce Weekly/Monthly Summary Reports
-  PA-08: Suspend Violating Accounts
-  PA-09: Send Broadcast Notifications

**Person In Need (2)**
-  PIN-07: View History of Completed Matches
-  PIN-08: Filter Service History by Date/Type

**User Admin (2)**
-  UA-01: Create User Accounts
-  UA-06: Suspend User Accounts (same as PA-08)

---

This guide provides all the code locations you need for your report screenshots and documentation!
