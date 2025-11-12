# Testing Guide for CV Use Cases (CV-01 & CV-05)

##  What Has Been Implemented

### 1. **CSR-10: CSR Dashboard for Task Assignment** (NEW!)
-  Full CSR Dashboard UI at `/csr-dashboard`
-  View all service requests
-  View available volunteers with skills
-  Assign volunteers to tasks
-  Statistics cards (Open, Matched, Volunteers, Completed)

### 2. **CV-01: Respond to Task Assignment** (COMPLETE)
-  Volunteer Dashboard showing assigned tasks
-  Accept task button
-  Decline task button with reason modal
-  Task details view
-  Status color coding
-  Backend: Accept/Decline/Timeout handlers

### 3. **CV-05: Complete Task and Log Hours** (COMPLETE)
-  Task completion form
-  Hour logging (0.5-24 hours validation)
-  Notes and proof upload
-  Volunteer history page
-  Statistics (Total tasks, total hours, verified hours)
-  Backend: Hour verification by CSR

---

## ️ Database Seeded Data

The `seed.js` script has created:

**Users (61 total):**
- 1 Admin
- 20 Persons-in-Need (PIN)
- 10 CSR Representatives
- 30 Corporate Volunteers (with skills and company affiliations)

**Data Created:**
- 50 Service Requests (mix of Open, In Progress, Completed)
- 34 Tasks (with various statuses)
- 34 Assignment Decisions
- 10 Hour Logs (for completed tasks)
- 71 Audit Log entries

---

##  Test Credentials

| Role | Email | Password |
|------|-------|----------|
| **CSR Rep** | csr1@csr.com | password123 |
| **Volunteer** | volunteer1@example.com | password123 |
| **PIN** | pin1@example.com | password123 |
| **Admin** | admin@csr.com | password123 |

You can also login as:
- csr2@csr.com, csr3@csr.com, ... csr10@csr.com
- volunteer2@example.com, ... volunteer30@example.com
- pin1@example.com, ... pin20@example.com

---

##  Testing the Complete Workflow

### **Step 1: Start the Application**

```bash
# Terminal 1: Start Backend
cd backend
npm start

# Terminal 2: Start Frontend
cd frontend
npm start
```

---

### **Step 2: CSR Assigns a Task to a Volunteer (CSR-10)**

1. **Login as CSR Rep:**
   - Email: `csr1@csr.com`
   - Password: `password123`

2. **Navigate to CSR Dashboard:**
   - Click " CSR Dashboard" in the navbar
   - You'll see:
     - Statistics cards showing Open/Matched/Completed requests
     - Grid of service requests

3. **Assign a Volunteer to a Request:**
   - Find an "Open" request
   - Click "Assign Volunteer" button
   - A modal appears showing all available volunteers with their:
     - Name
     - Email
     - Company
     - Skills
   - Click "Assign" next to any volunteer
   - Confirm the assignment

4. **Verify Assignment:**
   - The request status should update
   - A task is created in the database
   - The volunteer is notified (in real app - placeholder for now)

---

### **Step 3: Volunteer Accepts Task (CV-01)**

1. **Logout and Login as Volunteer:**
   - Logout from CSR account
   - Login with:
     - Email: `volunteer1@example.com` (or whichever volunteer you assigned)
     - Password: `password123`

2. **View Assigned Tasks:**
   - Click " My Tasks" in the navbar
   - You'll see tasks with status "Assigned"
   - Each task card shows:
     - Title
     - Category
     - Scheduled time
     - Person in Need details
     - CSR Rep details
     - Status badge (Orange for "Assigned")

3. **Accept the Task:**
   - Click "Accept" button
   - Confirm the action
   - Task status changes to "Confirmed" (Green)
   - The task now appears as an upcoming commitment

**Alternative: Decline the Task:**
- Click "Decline" button
- A modal appears asking for a reason (optional)
- Enter reason: "Schedule conflict" or leave blank
- Click "Confirm Decline"
- Task status changes to "Declined"
- CSR can reassign to another volunteer

---

### **Step 4: Complete Task and Log Hours (CV-05)**

1. **Navigate to Confirmed Task:**
   - In the volunteer dashboard, find a task with status "Confirmed"
   - Click "Mark as Complete" button

2. **Fill Out Completion Form:**
   - Enter hours worked: e.g., `3.5` (must be between 0.5 and 24)
   - Add notes: e.g., "Assisted with medical appointment. Patient was cooperative."
   - Select proof type: "Photo", "Document", or "None"
   - (Optional) Add proof URL
   - Click "Submit"

3. **Validation Tests:**
   - Try entering invalid hours (e.g., `0`, `25`, `-1`) - should show error
   - Try entering non-numeric value - should show error
   - Valid range: 0.5 to 24 hours

4. **View Completion Confirmation:**
   - Success message appears
   - Redirected to volunteer dashboard
   - Task no longer appears in "Upcoming Tasks"

---

### **Step 5: View Volunteer History (CV-06)**

1. **Navigate to History:**
   - Click " My History" in the navbar

2. **View Statistics:**
   - **Completed Tasks:** Total number of finished tasks
   - **Total Hours:** Sum of all logged hours
   - **Verified Hours:** Hours approved by CSR

3. **View History List:**
   - See all completed tasks with:
     - Task title
     - Category
     - Person in Need
     - CSR Rep and Company
     - Hours logged
     - Verification status badge:
       -  **Green "Verified"** - CSR approved
       -  **Orange "Pending Verification"** - Awaiting CSR review
     - Notes (if any)
     - Proof type

---

##  Test Scenarios

### **Scenario 1: Happy Path**
1. CSR assigns task to Volunteer A
2. Volunteer A accepts the task
3. Volunteer A completes task with 4 hours
4. Hours appear in history as "Pending Verification"
5. (Later) CSR verifies the hours
6. Hours update to "Verified"

### **Scenario 2: Volunteer Declines**
1. CSR assigns task to Volunteer B
2. Volunteer B declines with reason "Unavailable that day"
3. Task becomes available for reassignment
4. CSR assigns to Volunteer C
5. Volunteer C accepts
6. Volunteer C completes task

### **Scenario 3: Multiple Tasks**
1. CSR assigns 5 different tasks to 5 different volunteers
2. 3 volunteers accept immediately
3. 1 volunteer declines
4. 1 volunteer doesn't respond (timeout scenario - not auto-implemented yet)
5. CSR reassigns declined task
6. Volunteers complete accepted tasks
7. View aggregate statistics in volunteer history

### **Scenario 4: Edge Cases**
- **Invalid hours:** Try 0, 25, -5, "abc" → Should reject
- **Premature completion:** Complete task before scheduled start → Warning shown
- **Duplicate accept:** Try accepting same task twice → Backend prevents
- **Unauthorized access:** Try accessing another volunteer's task → Backend blocks

---

##  Screenshots to Take for Report

### For CV-01 (Respond to Task Assignment):

1. **Volunteer Dashboard - Assigned Task**
   - Location: `frontend/src/pages/VolunteerDashboard.js`
   - Show: Task card with status "Assigned", Accept/Decline buttons
   - Lines: 103-163

2. **Accept Task Flow**
   - Location: `frontend/src/pages/VolunteerDashboard.js:32-42`
   - Show: `handleAcceptTask` function

3. **Decline Modal**
   - Location: `frontend/src/pages/VolunteerDashboard.js:188-211`
   - Show: Decline reason textarea and confirmation

4. **Backend Accept Handler**
   - Location: `backend/controllers/taskAssignmentController.js:73-138`
   - Show: `acceptTaskAssignment` function with atomic update

5. **Backend Decline Handler**
   - Location: `backend/controllers/taskAssignmentController.js:144-203`
   - Show: `declineTaskAssignment` function

### For CV-05 (Complete Task and Log Hours):

1. **Task Completion Form**
   - Location: `frontend/src/pages/TaskCompletionPage.js`
   - Show: Hour input, notes, proof type selection
   - Lines: 88-156

2. **Form Validation**
   - Location: `frontend/src/pages/TaskCompletionPage.js:65-73`
   - Show: `handleSubmit` with hour validation

3. **Volunteer History Page**
   - Location: `frontend/src/pages/VolunteerHistoryPage.js`
   - Show: Statistics cards and history list
   - Lines: 46-128

4. **Backend Complete Task**
   - Location: `backend/controllers/taskCompletionController.js:8-96`
   - Show: `completeTask` function

5. **Backend Get History**
   - Location: `backend/controllers/taskCompletionController.js:102-140`
   - Show: `getCompletedHistory` function

### For CSR-10 (Assign Volunteers):

1. **CSR Dashboard**
   - Location: `frontend/src/pages/CSRDashboard.js`
   - Show: Statistics, request grid
   - Lines: 80-147

2. **Assign Volunteer Modal**
   - Location: `frontend/src/pages/CSRDashboard.js:151-218`
   - Show: Volunteer list with skills

3. **Backend Assign Handler**
   - Location: `backend/controllers/taskAssignmentController.js:9-67`
   - Show: `assignTaskToVolunteer` function

---

##  Database Verification Queries

Use MongoDB Compass or MongoDB shell to verify:

```javascript
// Check all tasks
db.tasks.find().pretty()

// Check assignment decisions
db.assignmentdecisions.find().pretty()

// Check hour logs
db.volunteerhourlogs.find().pretty()

// Check audit trail
db.auditlogs.find().sort({timestamp: -1}).limit(10).pretty()

// Count tasks by status
db.tasks.aggregate([
  { $group: { _id: "$status", count: { $sum: 1 } } }
])

// Verify a specific volunteer's tasks
db.tasks.find({ assignedTo: ObjectId("volunteer_id_here") }).pretty()
```

---

##  Troubleshooting

### Issue: "No tasks assigned yet"
**Solution:** Login as CSR first and assign a task to the volunteer

### Issue: "Server error" on history page
**Solution:**
1. Check backend console for errors
2. Ensure backend is running: `cd backend && npm start`
3. Check MongoDB is running
4. Verify JWT token is valid (re-login)

### Issue: Can't see CSR Dashboard button
**Solution:** Ensure you're logged in as a user with role="CSR_REP"

### Issue: Assignment doesn't work
**Solution:**
1. Check browser console for errors
2. Verify `assignTask` function in `taskService.js` exists
3. Check backend logs for errors
4. Ensure volunteer exists and has `profileCompleted: true`

---

##  Test Report Template

### CV-01: Respond to Task Assignment

**Test ID:** CV-01-001
**Description:** Volunteer accepts assigned task
**Steps:**
1. Login as volunteer1@example.com
2. Navigate to My Tasks
3. Click Accept on assigned task
4. Confirm acceptance

**Expected Result:** Task status changes to "Confirmed", success message shown
**Actual Result:**  Pass
**Screenshots:** [task-assignment-before.png, task-assignment-after.png]
**Code Location:** frontend/src/pages/VolunteerDashboard.js:32-42

---

**Test ID:** CV-01-002
**Description:** Volunteer declines assigned task with reason
**Steps:**
1. Login as volunteer2@example.com
2. Navigate to My Tasks
3. Click Decline on assigned task
4. Enter reason: "Schedule conflict"
5. Confirm decline

**Expected Result:** Task status changes to "Declined", CSR notified
**Actual Result:**  Pass
**Screenshots:** [decline-modal.png, decline-confirmation.png]
**Code Location:** frontend/src/pages/VolunteerDashboard.js:44-62

---

### CV-05: Complete Task and Log Hours

**Test ID:** CV-05-001
**Description:** Volunteer completes task and logs hours
**Steps:**
1. Login as volunteer with confirmed task
2. Click "Mark as Complete"
3. Enter 3.5 hours
4. Add notes
5. Select proof type
6. Submit

**Expected Result:** Task marked complete, hour log created, appears in history
**Actual Result:**  Pass
**Screenshots:** [completion-form.png, completion-success.png, history-view.png]
**Code Location:** frontend/src/pages/TaskCompletionPage.js:65-85

---

##  Key Features Demonstrated

1.  **Full B-C-E Architecture**
   - Boundary: React components (CSRDashboard, VolunteerDashboard, TaskCompletionPage)
   - Control: Controllers (taskAssignmentController, taskCompletionController)
   - Entity: Models (Task, AssignmentDecision, VolunteerHourLog, AuditLog)

2.  **Atomic Operations**
   - Race condition prevention in `acceptTaskAssignment`
   - Uses `findOneAndUpdate` with status check

3.  **Comprehensive Audit Trail**
   - All actions logged in AuditLog
   - Includes actor, action, entity, timestamp, IP, user agent

4.  **Validation**
   - Frontend: Hour range (0.5-24)
   - Backend: Duplicate validation, status checks

5.  **User Experience**
   - Clear status indicators
   - Confirmation dialogs
   - Error messages
   - Success feedback

---

##  Next Steps (Optional Enhancements)

1. Real-time notifications when task assigned
2. Email notifications
3. Task timeout scheduler (48 hours)
4. CSR hour verification UI
5. Maps integration (CV-08)
6. Messaging system (CV-09)

---

**Good luck with your demo! **
