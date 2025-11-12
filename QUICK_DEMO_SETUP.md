# Quick Demo Setup - Get Tasks in Volunteer Dashboard

## Problem
Volunteer dashboard is empty? Need tasks to demonstrate CV-01 use case?

## Solution - Run Demo Script

### Option 1: Create Pre-Assigned Demo Tasks (Fastest!)

```bash
cd backend
npm run demo
```

**What this does:**
- Creates 3 tasks automatically assigned to Volunteer 1
- Task statuses: Assigned, Confirmed, InProgress
- Ready to demo immediately!

**Then login as:**
- Email: `volunteer1@example.com`
- Password: `password123`
- Navigate to "My Tasks" - You'll see 3 tasks! 

---

### Option 2: Manual Assignment (More Realistic Demo)

#### Step 1: Login as CSR Rep
```
Email: csr1@example.com
Password: password123
```

#### Step 2: Assign a Task
1. Go to CSR Dashboard
2. Find an "Open" request
3. Click "Assign Volunteer"
4. Select any volunteer (e.g., Volunteer 1)
5. Click "Assign"

#### Step 3: Login as Volunteer
```
Email: volunteer1@example.com
Password: password123
```

#### Step 4: View Tasks
- Click "My Tasks" in navigation
- You'll see the task you just assigned!

---

## Troubleshooting

### No Open Requests Available?
Run the seed script first:
```bash
cd backend
npm run seed
```

This creates:
- 50 requests (mix of Open, In Progress, Completed)
- 30 corporate volunteers
- 10 CSR reps
- 20 PIN users

### Still No Tasks Showing?
Check the backend console for errors:
1. Make sure backend is running: `npm run dev`
2. Check console output for any errors
3. Verify MongoDB is running

### Quick Reset
If you need to start fresh:
```bash
cd backend
npm run seed    # Reset all data
npm run demo    # Create demo tasks
```

---

## What You'll See on Volunteer Dashboard

### Empty State (No Tasks)
 Beautiful empty state with:
- Friendly icon and message
- Instructions on what happens next
- Tips for getting matched

### With Tasks
Tasks shown in cards with:
- Task title and status badge (color-coded)
- Category and scheduled time
- Person in Need and CSR Rep info
- Action buttons (Accept/Decline/View Details)
- Full address (shown after acceptance)

### Task Statuses
-  **Assigned**: Waiting for your response (Accept/Decline)
-  **Confirmed**: You've accepted, ready to start
-  **InProgress**: Currently working on it
-  **Completed**: Finished and logged

---

## Demo Flow

1. **Start Empty** (shows nice empty state)
2. **Run `npm run demo`** (creates 3 tasks)
3. **Refresh browser** (see tasks appear!)
4. **Accept a task** (status changes to Confirmed)
5. **Mark as Complete** (log hours and notes)
6. **View History** (see completed tasks)

---

## Commands Cheat Sheet

```bash
# Backend
cd backend
npm run seed     # Create all users and requests
npm run demo     # Create demo tasks for Volunteer 1
npm run dev      # Start backend server

# Frontend
cd frontend
npm start        # Start React app (http://localhost:3000)
```

---

## Test Accounts Quick Reference

| Role | Email | Password | What You Can Demo |
|------|-------|----------|-------------------|
| CSR Rep | csr1@example.com | password123 | Assign tasks to volunteers |
| Volunteer | volunteer1@example.com | password123 | Accept/decline/complete tasks |
| PIN | pin1@example.com | password123 | Create service requests |
| Admin | admin@csr.com | password123 | User management, reports |

---

That's it! You're ready to demo CV-01 and CV-05 use cases! 
