# Demo Guide - Corporate Volunteer Use Cases

## Overview

This guide provides step-by-step instructions to demonstrate **CV-01: Respond to Task Assignment** and **CV-05: Complete Volunteer Task and Log Hours**.

---

## Prerequisites

### 1. Start the Application

```bash
# Terminal 1: Start Backend
cd backend
npm install
npm run dev

# Terminal 2: Start Frontend
cd frontend
npm install
npm start
```

**Expected Output**:
- Backend: `Server running on port 5000`
- Frontend: Opens browser at `http://localhost:3000`

### 2. Ensure Database is Running

Make sure MongoDB is running and accessible via your `.env` configuration.

---

## Demo Setup - Create Test Users

### Step 1: Register Users

You'll need 4 test users for the complete demo:

#### User 1: Person in Need (PIN)
1. Navigate to `http://localhost:3000/login`
2. Click "Don't have an account? Register"
3. Fill in:
   - **Name**: Sarah Johnson
   - **Email**: sarah@example.com
   - **Password**: password123
   - **Role**: Person in Need (PIN)
4. Click "Register"

#### User 2: CSR Representative
1. Logout and go back to registration
2. Fill in:
   - **Name**: John Smith
   - **Email**: john@example.com
   - **Password**: password123
   - **Role**: CSR Representative
3. Click "Register"

#### User 3: Corporate Volunteer
1. Logout and go back to registration
2. Fill in:
   - **Name**: Emily Chen
   - **Email**: emily@example.com
   - **Password**: password123
   - **Role**: Corporate Volunteer
3. Click "Register"

#### User 4: Admin (for system management)
1. Logout and go back to registration
2. Fill in:
   - **Name**: Admin User
   - **Email**: admin@example.com
   - **Password**: password123
   - **Role**: Admin
3. Click "Register"

---

## Demo Preparation - Create Sample Task

### Option A: Create Task via Database (Recommended for Demo)

Use MongoDB Compass or mongo shell to insert a sample task:

```javascript
// Connect to your database
use csr_matching_db

// Insert a sample task
db.tasks.insertOne({
  title: "Help Elderly with Grocery Shopping",
  description: "Need assistance with weekly grocery shopping for elderly resident. Must be able to carry groceries and have a vehicle.",
  address: "123 Oak Street, Sydney NSW 2000",
  category: "Daily Living Support",
  scheduledStart: new Date("2025-11-15T10:00:00"),
  scheduledEnd: new Date("2025-11-15T12:00:00"),
  requiredSkills: ["Driving", "Physical Fitness", "Patient Care"],
  status: "Available",
  personInNeed: ObjectId("PUT_PIN_USER_ID_HERE"),  // Get from users collection
  viewCount: 0,
  viewedBy: [],
  createdAt: new Date(),
  updatedAt: new Date()
})
```

**How to get User IDs**:
```javascript
// Find Sarah's ID (PIN)
db.users.findOne({ email: "sarah@example.com" })

// Copy the _id value and use it in the task above
```

### Option B: Create Task via API (Advanced)

Use Postman or curl to create a task:

```bash
# First, login as PIN to get token
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "sarah@example.com",
    "password": "password123"
  }'

# Copy the token from response
# Then create a request (if this feature exists in your app)
```

---

## DEMO PART 1: CV-01 - Respond to Task Assignment

### Setup: Update User Profiles

Before starting the demo, you need to update the volunteer's profile to mark it as complete:

```javascript
// In MongoDB
db.users.updateOne(
  { email: "emily@example.com" },
  {
    $set: {
      profileCompleted: true,
      skills: ["Driving", "Cooking", "Elderly Care"],
      availability: ["Monday", "Wednesday", "Friday"]
    }
  }
)

// Also update CSR Rep's company info
db.users.updateOne(
  { email: "john@example.com" },
  {
    $set: {
      company: "TechCorp Solutions",
      verificationStatus: "verified"
    }
  }
)
```

---

### Demo Script: Task Assignment Flow

#### **SCENE 1: CSR Rep Assigns Task to Volunteer**

**Action**: Use API to assign task (Postman/curl)

```bash
# 1. Login as CSR Rep
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}

# Copy the token

# 2. Assign task to volunteer
POST http://localhost:5000/api/tasks/[TASK_ID]/assign
Authorization: Bearer [CSR_TOKEN]
Content-Type: application/json

{
  "volunteerId": "[EMILY_USER_ID]"
}
```

**Expected Response**:
```json
{
  "message": "Task assigned successfully",
  "task": {
    "_id": "...",
    "title": "Help Elderly with Grocery Shopping",
    "status": "Assigned",
    "assignedTo": "[EMILY_USER_ID]",
    "csrRep": "[JOHN_USER_ID]"
  },
  "timeoutDate": "2025-11-09T10:00:00.000Z"  // 48 hours from now
}
```

**What to Show**:
-  Task status changed from "Available" to "Assigned"
-  Volunteer is now linked to the task
-  48-hour timeout date is calculated
-  Audit log entry created (check database)

---

#### **SCENE 2: Corporate Volunteer Views Assigned Task**

**Action**: Login as Corporate Volunteer

1. **Logout** from admin/CSR account
2. **Login** with:
   - Email: emily@example.com
   - Password: password123

**Expected Screen**:
- You'll be redirected to `/volunteer-dashboard`
- Navigation shows " My Tasks" and " My History"
- Role label shows " Volunteer"

**What to Show**:
-  Dashboard displays the assigned task
-  Task card shows:
  - Title: "Help Elderly with Grocery Shopping"
  - Status badge: "Assigned" (Orange color)
  - Category: "Daily Living Support"
  - Scheduled date and time
  - Person in Need: Sarah Johnson
  - CSR Rep: John Smith (TechCorp Solutions)
  - Address is HIDDEN (only shown after acceptance)

**Action**: Click "View Details"

**Expected Modal**:
```
Title: Help Elderly with Grocery Shopping
Description: Need assistance with weekly grocery shopping...
Category: Daily Living Support
Status: Assigned
Scheduled: 15/11/2025 10:00:00
Duration: 15/11/2025 12:00:00
Address: 123 Oak Street, Sydney NSW 2000
Required Skills: Driving, Physical Fitness, Patient Care
Views: 1
```

**What to Show**:
-  View count incremented
-  Full task details displayed
-  Address is now visible in modal

---

#### **SCENE 3: Corporate Volunteer Accepts Task**

**Action**: Click "Accept" button

**Expected Behavior**:
1. Confirmation dialog appears: "Are you sure you want to accept this task?"
2. Click "OK"
3. Success message: "Task accepted successfully"
4. Task card updates:
   - Status badge changes to "Confirmed" (Green color)
   - Accept/Decline buttons disappear
   - "Mark as Complete" button appears

**What to Show**:
-  Atomic update prevents double-acceptance
-  Task status: "Assigned" → "Confirmed"
-  AssignmentDecision record created with decision='Accept'
-  Audit log entry: "TASK_ACCEPTED"
-  Notification placeholder (TODO comment in code)

**Database Verification**:
```javascript
// Check task status
db.tasks.findOne({ _id: ObjectId("[TASK_ID]") })
// status should be "Confirmed"
// confirmedAt timestamp should be set

// Check assignment decision
db.assignmentdecisions.findOne({ taskId: ObjectId("[TASK_ID]") })
// decision: "Accept"
// timestamp: current time

// Check audit log
db.auditlogs.findOne({
  action: "TASK_ACCEPTED",
  entityId: ObjectId("[TASK_ID]")
})
```

---

#### **SCENE 4 (Alternative): Corporate Volunteer Declines Task**

**Setup**: Assign another task to demonstrate decline flow

**Action**: Click "Decline" button

**Expected Behavior**:
1. Modal appears: "Decline Task"
2. Text area: "Please provide a reason for declining this task (optional)"
3. Enter reason: "I have a scheduling conflict on that day"
4. Click "Confirm Decline"
5. Success message: "Task declined successfully"
6. Task disappears from volunteer's dashboard
7. Task becomes available for reassignment

**What to Show**:
-  Reason is captured and stored
-  Task status: "Assigned" → "Available"
-  assignedTo field cleared
-  AssignmentDecision record created with decision='Decline'
-  Audit log entry: "TASK_DECLINED"

---

#### **SCENE 5: Timeout Mechanism (48-hour rule)**

**Demo Option 1**: Manual trigger (for quick demo)

```bash
# Login as Admin
POST http://localhost:5000/api/auth/login
{
  "email": "admin@example.com",
  "password": "password123"
}

# Manually trigger timeout
POST http://localhost:5000/api/tasks/[TASK_ID]/timeout
Authorization: Bearer [ADMIN_TOKEN]
```

**Expected Response**:
```json
{
  "message": "Task timeout processed successfully",
  "task": {
    "status": "Available",
    "assignedTo": null
  }
}
```

**What to Show**:
-  Task marked as available after timeout
-  AssignmentDecision created with decision='Timeout'
-  Reason: "No response within 48 hours"

**Demo Option 2**: Explain the mechanism
- Show the code comment at line 56 in taskAssignmentController.js
- Explain: "In production, a background scheduler (node-cron/Bull) would automatically call this endpoint after 48 hours"

---

## DEMO PART 2: CV-05 - Complete Volunteer Task and Log Hours

### Setup: Ensure Task is Confirmed

Make sure Emily has accepted the task (status = "Confirmed") from Demo Part 1.

---

### Demo Script: Task Completion Flow

#### **SCENE 1: Navigate to Task Completion**

**Action**: Login as Emily (Corporate Volunteer)

1. Go to Volunteer Dashboard (`/volunteer-dashboard`)
2. Find the confirmed task card
3. Click "Mark as Complete" button

**Expected Screen**:
- Navigate to `/tasks/[TASK_ID]/complete`
- Page title: "Complete Task"
- Task summary section shows:
  - Title, Description, Category
  - Scheduled date/time
  - Person in Need: Sarah Johnson
  - Address: 123 Oak Street, Sydney NSW 2000

**What to Show**:
-  Task summary displays all relevant information
-  Completion form is ready for input

---

#### **SCENE 2: Fill Out Completion Form**

**Action**: Complete the form with the following data:

**Hours Spent**: 2.5
- Show that it must be between 0.5 and 24
- Try entering 0.3 → Error: "Please enter valid hours between 0.5 and 24"
- Try entering 25 → Error shown
- Enter valid value: 2.5

**Notes**:
```
Successfully helped Mrs. Thompson with grocery shopping.
We visited Woolworths and purchased items for the week.
She was very appreciative and in good spirits.
```

**Proof of Completion**: Photo

**Proof URL**: `https://example.com/photos/grocery-task-20251107.jpg`

**What to Show**:
-  Client-side validation for hours
-  Optional fields (notes, proof) are truly optional
-  Proof URL input appears when proof type selected
-  Form is user-friendly and clear

---

#### **SCENE 3: Submit Task Completion**

**Action**: Click "Complete Task" button

**Expected Behavior**:
1. Confirmation dialog: "Are you sure you want to mark this task as complete with 2.5 hours logged?"
2. Click "OK"
3. Loading state: "Submitting..."
4. Success alert: "Task completed successfully"
5. Redirect to `/volunteer-dashboard`

**What to Show**:
-  Task no longer appears in "Upcoming Tasks"
-  Task moved to completed state

**Database Verification**:
```javascript
// Check task status
db.tasks.findOne({ _id: ObjectId("[TASK_ID]") })
// status: "Completed"
// completedAt: current timestamp
// actualHours: 2.5

// Check volunteer hour log
db.volunteerhourlogs.findOne({ taskId: ObjectId("[TASK_ID]") })
// volunteerId: Emily's ID
// hours: 2.5
// notes: "Successfully helped Mrs. Thompson..."
// proofType: "Photo"
// proofUrl: "https://example.com/..."
// verified: false (pending CSR verification)

// Check audit log
db.auditlogs.findOne({
  action: "TASK_COMPLETED",
  entityId: ObjectId("[TASK_ID]")
})
```

---

#### **SCENE 4: View Volunteer History**

**Action**: Click " My History" in navigation

**Expected Screen**:
- Navigate to `/volunteer-history`
- Statistics dashboard shows:
  - **Completed Tasks**: 1
  - **Total Hours**: 2.5
  - **Verified Hours**: 0 (pending verification)

- History card displays:
  - Task title: "Help Elderly with Grocery Shopping"
  - Completion date: 07/11/2025
  - Category: Daily Living Support
  - Person in Need: Sarah Johnson
  - CSR Rep: John Smith (TechCorp Solutions)
  - Hours Logged: **2.5 hours** (highlighted in green)
  - Verification Status: **Pending Verification** (orange badge)
  - Notes section shows the entered notes
  - Proof: Photo

**What to Show**:
-  Complete history tracking
-  Clear verification status
-  All task details preserved
-  Professional, clean layout

---

#### **SCENE 5: CSR Rep Verifies Hours**

**Action**: Use API to verify hours (Postman/curl)

```bash
# 1. Login as CSR Rep
POST http://localhost:5000/api/auth/login
{
  "email": "john@example.com",
  "password": "password123"
}

# 2. Find hour log ID from database
# db.volunteerhourlogs.findOne({ taskId: ObjectId("[TASK_ID]") })

# 3. Verify the hours
POST http://localhost:5000/api/hour-logs/[HOUR_LOG_ID]/verify
Authorization: Bearer [CSR_TOKEN]
```

**Expected Response**:
```json
{
  "message": "Hours verified successfully",
  "hourLog": {
    "verified": true,
    "verifiedBy": "[JOHN_USER_ID]",
    "verifiedAt": "2025-11-07T14:30:00.000Z",
    "hours": 2.5
  }
}
```

**What to Show**:
-  Hour log marked as verified
-  verifiedBy field populated with CSR ID
-  verifiedAt timestamp set
-  Audit log entry: "HOURS_VERIFIED"

**Frontend Update**: Refresh Emily's history page
- Verified Hours count: 0 → 2.5
- Verification badge: "Pending Verification" → "Verified" (green)

---

#### **SCENE 6 (Alternative): CSR Rep Disputes Hours**

**Setup**: Create another completed task with inflated hours

**Action**: CSR disputes the hours

```bash
POST http://localhost:5000/api/hour-logs/[HOUR_LOG_ID]/dispute
Authorization: Bearer [CSR_TOKEN]
Content-Type: application/json

{
  "disputeReason": "Hours logged appear to be significantly higher than expected for this task duration"
}
```

**Expected Response**:
```json
{
  "message": "Hour log disputed successfully"
}
```

**What to Show**:
-  Dispute reason captured in audit log
-  System allows for dispute resolution workflow
-  Maintains accountability

---

#### **SCENE 7: Company Hour Report**

**Action**: CSR Rep generates company report

```bash
# Get company-wide hour report
GET http://localhost:5000/api/hour-logs/company-report
Authorization: Bearer [CSR_TOKEN]

# Optional: Filter by date range
GET http://localhost:5000/api/hour-logs/company-report?startDate=2025-11-01&endDate=2025-11-30
```

**Expected Response**:
```json
{
  "count": 5,
  "totalHours": 12.5,
  "verifiedHours": 10.0,
  "hourLogs": [
    {
      "taskId": { "title": "Help Elderly with Grocery Shopping", "category": "..." },
      "volunteerId": { "name": "Emily Chen", "email": "..." },
      "hours": 2.5,
      "verified": true,
      "timestamp": "..."
    },
    // ... more logs
  ]
}
```

**What to Show**:
-  Aggregated statistics for reporting
-  Detailed breakdown by volunteer and task
-  Verification status tracked
-  Supports CSR's compliance requirements

---

## Additional Demo Scenarios

### Edge Case 1: Invalid Hour Validation

**Action**: Try to complete task with invalid hours

**Test Cases**:
1. Hours = 0.4 → Error: "Hours must be between 0.5 and 24"
2. Hours = 25 → Error: "Hours must be between 0.5 and 24"
3. Hours = "abc" → Error: "Please enter valid hours"
4. Hours = -5 → Error: "Hours must be between 0.5 and 24"

**What to Show**:
-  Client-side validation prevents submission
-  Server-side validation as backup
-  Clear error messages

---

### Edge Case 2: Task Not Assigned to Volunteer

**Setup**: Try to accept a task assigned to someone else

**Action**:
1. Create second volunteer
2. Try to accept Emily's task with the other volunteer's token

**Expected Result**:
```json
{
  "message": "This task is not assigned to you",
  "status": 403
}
```

**What to Show**:
-  Authorization enforced
-  Volunteers can only act on their own tasks

---

### Edge Case 3: Completing Unconfirmed Task

**Setup**: Try to complete a task still in "Assigned" status

**Action**: Navigate to completion page for unconfirmed task

**Expected Result**:
```json
{
  "message": "Task must be in Confirmed or InProgress status to be completed",
  "status": 400
}
```

**What to Show**:
-  Status workflow enforced
-  Tasks must be accepted before completion

---

## Demo Presentation Tips

### 1. Pre-Demo Checklist
- [ ] Backend and frontend running
- [ ] Database populated with test users
- [ ] Sample task created
- [ ] Volunteer profile marked as complete
- [ ] Postman/curl requests prepared
- [ ] Browser tabs pre-arranged (login, dashboard, etc.)

### 2. Screen Layout for Demo
```
┌─────────────────┬─────────────────┐
│   Browser       │   Postman/      │
│   (Frontend)    │   API Tool      │
│                 │                 │
├─────────────────┼─────────────────┤
│   MongoDB       │   VS Code       │
│   Compass       │   (Show Code)   │
└─────────────────┴─────────────────┘
```

### 3. Story Flow for Presentation

**Introduction (2 minutes)**:
- "Today I'll demonstrate two corporate volunteer use cases"
- "CV-01: How volunteers respond to task assignments"
- "CV-05: How volunteers log hours after completing tasks"

**Demo Part 1: CV-01 (8 minutes)**:
- Show CSR assigning task via API
- Login as volunteer and view dashboard
- Demonstrate accept flow with all validations
- Show database changes in real-time
- Demonstrate decline flow with reason
- Explain timeout mechanism

**Demo Part 2: CV-05 (8 minutes)**:
- Navigate to task completion form
- Show validation with invalid inputs
- Complete task with valid data
- View volunteer history with statistics
- Demonstrate CSR verification
- Show company-wide reporting

**Technical Highlights (2 minutes)**:
- Race condition prevention (atomic updates)
- Comprehensive audit logging
- Role-based authorization
- Input validation (client & server)
- Data integrity and verification workflow

### 4. Key Points to Emphasize

**For CV-01**:
-  Volunteers can only act on tasks assigned to them
-  Accept/decline tracked with timestamps and reasons
-  48-hour timeout mechanism prevents stale assignments
-  Atomic updates prevent double-acceptance
-  Full audit trail for compliance

**For CV-05**:
-  Hours strictly validated (0.5-24 range)
-  Optional proof of completion for verification
-  CSR verification workflow builds trust
-  Complete history tracking for volunteers
-  Aggregate reporting for company CSR metrics

### 5. Handling Questions

**Q: "What about notifications?"**
- A: "Great question! The notification infrastructure is marked as TODO in the code. Currently, we have placeholders at key points (lines 128, 194, 83). In production, we'd integrate WebSocket or email notifications."

**Q: "How does the 48-hour timeout actually work?"**
- A: "The endpoint is fully functional. It requires a background job scheduler like node-cron or Bull to call it automatically. I can show you the working endpoint and explain the integration."

**Q: "Can volunteers game the system with fake hours?"**
- A: "Multiple safeguards: 1) Hour range validation, 2) CSR verification workflow, 3) Optional proof of completion, 4) Complete audit trail, 5) Dispute mechanism for CSRs."

---

## Database Queries for Demo

### Quick Verification Queries

```javascript
// Check all users
db.users.find({}, { name: 1, email: 1, role: 1 })

// Check all tasks
db.tasks.find({}, { title: 1, status: 1, assignedTo: 1 })

// Check assignment decisions
db.assignmentdecisions.find({})

// Check hour logs
db.volunteerhourlogs.find({})

// Check audit logs (recent)
db.auditlogs.find({}).sort({ timestamp: -1 }).limit(10)

// Count volunteer hours by user
db.volunteerhourlogs.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "volunteerId",
      foreignField: "_id",
      as: "volunteer"
    }
  },
  {
    $group: {
      _id: "$volunteerId",
      volunteerName: { $first: "$volunteer.name" },
      totalHours: { $sum: "$hours" },
      verifiedHours: {
        $sum: { $cond: ["$verified", "$hours", 0] }
      },
      taskCount: { $sum: 1 }
    }
  }
])
```

---

## Troubleshooting

### Issue: "Task not found"
**Solution**: Ensure task ID is correct and task exists in database

### Issue: "User is not a corporate volunteer"
**Solution**: Check user role in database matches "CORPORATE_VOLUNTEER"

### Issue: "Volunteer profile is incomplete"
**Solution**: Update user with `profileCompleted: true`

### Issue: "This task is not assigned to you"
**Solution**: Ensure correct volunteer is logged in

### Issue: CORS errors
**Solution**: Backend should have CORS enabled for http://localhost:3000

---

## Recording the Demo

### Recommended Tools
- **OBS Studio** (free, screen recording)
- **Loom** (easy recording + sharing)
- **Zoom** (record local meeting)

### Recording Checklist
- [ ] Close unnecessary tabs/applications
- [ ] Increase browser zoom to 125% for visibility
- [ ] Use incognito/private mode for clean browser
- [ ] Prepare script notes on second monitor
- [ ] Test audio before recording
- [ ] Record in 1080p resolution

---

## Demo Completion Checklist

After the demo, verify:
- [ ] CV-01: Task assignment demonstrated
- [ ] CV-01: Task acceptance demonstrated
- [ ] CV-01: Task decline demonstrated (optional)
- [ ] CV-01: Database changes shown
- [ ] CV-05: Task completion demonstrated
- [ ] CV-05: Hour validation demonstrated
- [ ] CV-05: History tracking demonstrated
- [ ] CV-05: CSR verification demonstrated
- [ ] Code references shown
- [ ] Architecture explained
- [ ] Questions answered

---

**Good luck with your demo! **

This implementation showcases professional software engineering practices with comprehensive validation, security, and audit capabilities.
