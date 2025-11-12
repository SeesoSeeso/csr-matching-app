# CV (Corporate Volunteer) Use Case Demo Guide

This guide will help you demonstrate the Corporate Volunteer use cases:
- **CV-01**: Respond to Task Assignment
- **CV-05**: Complete Volunteer Task and Log Hours

---

## Setup Instructions

### 1. Start the Application

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm start
```

### 2. Create Demo Data (First Time Only)

```bash
cd backend

# Seed the database with users and requests
npm run seed

# Create pre-assigned demo tasks for Volunteer 1
npm run demo
```

**Expected Output:**
```
Demo tasks created successfully!

Summary:
   - Total tasks created: 3
   - Assigned to: Volunteer 1 (volunteer1@example.com)
   - Task statuses: Assigned, Confirmed, InProgress

cd backend
npm run reset-demo (if needed)
```



---

## Demo Scenario 1: CSR Representative Assigns Tasks (CV-01 Setup)

### Login as CSR Representative
- **Email**: `csr1@example.com`
- **Password**: `password123`

### Steps:
1. **View Dashboard**: You should now see white numbers on blue stat cards showing:
   - Open Requests
   - Matched Requests
   - **Available Volunteers** (should show 30, not 0!)
   - Completed Services

2. **Assign a Task**:
   - Scroll down to "Service Requests" section
   - Find an **Open** request
   - Click **"Assign Volunteer"** button
   - A modal will appear showing all corporate volunteers

3. **Select a Volunteer**:
   - Browse the list of volunteers
   - See their skills, company, and email
   - Click **"Assign"** on a volunteer
   - Confirm the assignment

4. **Result**:
   - Task is created and assigned to the volunteer
   - Request status changes to "In Progress"
   - Volunteer will receive the task in their dashboard

---

## Demo Scenario 2: Volunteer Responds to Task Assignment (CV-01)

### Login as Corporate Volunteer
- **Email**: `volunteer1@example.com`
- **Password**: `password123`

### Navigation:
- Click **"My Tasks"** in the navigation bar

### What You'll See:
After running `npm run demo`, you should see **3 tasks**:

1. **Task Status: Assigned** (Orange badge)
   - Waiting for your response
   - Shows task details, scheduled time, CSR Rep info
   - **Actions**: Accept or Decline

2. **Task Status: Confirmed** (Green badge)
   - You've already accepted this task
   - Shows full address and contact details
   - **Actions**: Mark as Complete (when ready)

3. **Task Status: InProgress** (Blue badge)
   - Currently being worked on
   - Started 1 hour ago, ends in 1 hour
   - **Actions**: Mark as Complete

### CV-01 Demo Steps:

#### Accept a Task:
1. Find the task with **"Assigned"** status
2. Click **"View Details"** to see full information:
   - Task description
   - Address
   - Required skills
   - Person in Need details
   - Scheduled start/end time
3. Close the modal
4. Click **"Accept"** button
5. Confirm acceptance
6. **Result**: Task status changes to "Confirmed" 

#### Decline a Task (Alternative Flow):
1. Click **"Decline"** button instead
2. A modal appears asking for a reason
3. Enter optional reason (e.g., "Schedule conflict")
4. Click **"Confirm Decline"**
5. **Result**: Task becomes available for reassignment

---

## Demo Scenario 3: Complete Task and Log Hours (CV-05)

### Prerequisite:
- Must have a task in **"Confirmed"** or **"InProgress"** status

### Steps:

1. **Find a Confirmed Task**:
   - Look for tasks with green "Confirmed" badge
   - These are tasks you've accepted and are ready to complete

2. **Mark as Complete**:
   - Click **"Mark as Complete"** button
   - You'll be redirected to the completion form

3. **Complete the Task Form** (Expected fields):
   - **Hours Worked**: Enter actual time spent (e.g., 2.5)
   - **Notes**: Describe what you did (e.g., "Assisted with grocery shopping at SuperMart")
   - **Proof Type**: Select from:
     - Photo (uploaded image)
     - Document (PDF/document)
     - None
   - **Upload Proof** (optional): Attach evidence of completion

4. **Submit**:
   - Click **"Submit Completion"**
   - **Result**:
     - Task marked as "Completed" 
     - Hours logged to your volunteer record
     - CSR Rep notified for verification
     - Request marked as "Completed"

---

## Demo Scenario 4: View Task History

### As Volunteer:
1. Navigate to **"My History"** (if available)
2. View all completed tasks
3. See total hours volunteered
4. Filter by date range or category

### As CSR Representative:
1. View completed tasks for verification
2. Verify volunteer hours
3. View reports

---

## Troubleshooting

### Volunteer Count Shows 0
**Fixed!** CSR Reps can now see all 30 corporate volunteers.
- The `/auth/users` endpoint now allows CSR_REP role
- CSR Reps only see CORPORATE_VOLUNTEER users

### Volunteer Dashboard is Empty
**Solution**: Run the demo script:
```bash
cd backend
npm run demo
```
This creates 3 pre-assigned tasks for Volunteer 1.

### Can't Assign Tasks
**Fixed!** Task assignment now works correctly:
- CSR clicks "Assign Volunteer" on a Request
- Backend creates a Task from the Request
- Task is assigned to the selected volunteer
- Request status updates to "In Progress"

### Server Error on Volunteers Page
**Fixed!** Route order issue resolved:
- `/my-tasks` route now comes before `/:id` route
- No more "my-tasks" being treated as an ID

---

## Test Accounts

### Admin
- Email: `admin@csr.com`
- Password: `password123`
- Can: Manage all users, view all reports

### CSR Representative
- Email: `csr1@example.com`
- Password: `password123`
- Can: View volunteers, assign tasks, verify hours

### Corporate Volunteers (30 total)
- Email: `volunteer1@example.com` to `volunteer30@example.com`
- Password: `password123`
- Can: Accept/decline tasks, complete tasks, log hours

### Person In Need (20 total)
- Email: `pin1@example.com` to `pin20@example.com`
- Password: `password123`
- Can: Create requests, view history

---

## Demo Flow Summary

1. **CSR Rep logs in** → Sees 30 volunteers available
2. **CSR Rep assigns task** → Selects volunteer, task created
3. **Volunteer logs in** → Sees assigned tasks
4. **Volunteer accepts task** → Task status: Confirmed
5. **Volunteer completes task** → Logs hours and proof
6. **CSR Rep verifies** → Approves hours
7. **Reports generated** → Track volunteer impact

---

## Key Features Demonstrated

### CV-01: Respond to Task Assignment
DONE - View assigned tasks with all details
DONE - Accept task assignment
DONE - Decline task with reason
DONE - View task details (address shown after acceptance)
DONE - Real-time status updates
DONE - 48-hour response timeout

### CV-05: Complete Volunteer Task and Log Hours
DONE - Mark tasks as complete
DONE - Log actual hours worked
DONE - Add completion notes
DONE - Upload proof of completion
DONE - Track volunteer history
DONE - Hour verification by CSR Rep

---

## Notes

- All timestamps are in local timezone
- Tasks have scheduled start/end times
- CSR Reps can reassign declined tasks
- Volunteers can view but not edit completed tasks
- Audit logs track all actions for accountability
