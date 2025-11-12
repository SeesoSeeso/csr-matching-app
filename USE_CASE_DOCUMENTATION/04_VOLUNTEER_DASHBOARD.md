# Volunteer Dashboard Use Cases

## Overview
This document covers the Corporate Volunteer Dashboard implementation, which provides volunteers with a comprehensive overview of their tasks, statistics, and upcoming commitments.

---

## Use Case 4.1: Enhanced Volunteer Dashboard

### Description
The Volunteer Dashboard displays a personalized welcome message, task statistics, upcoming task highlights, and a complete list of assigned tasks with action buttons.

### Frontend Implementation

#### Component: `VolunteerDashboard.js`

**File Location**: `frontend/src/pages/VolunteerDashboard.js`

### Complete Implementation

```javascript
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getMyTasks,
  acceptTask,
  declineTask,
  getTaskDetails
} from '../services/taskService';

const VolunteerDashboard = () => {
  const { user, getAuthHeader } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [declineReason, setDeclineReason] = useState('');
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [taskToDecline, setTaskToDecline] = useState(null);

  useEffect(() => {
    fetchMyTasks();
  }, []);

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

  const handleAcceptTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to accept this task?')) {
      return;
    }

    try {
      const response = await acceptTask(taskId, getAuthHeader());
      alert(response.data.message);
      fetchMyTasks(); // Refresh list
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to accept task');
    }
  };

  const openDeclineModal = (taskId) => {
    setTaskToDecline(taskId);
    setShowDeclineModal(true);
  };

  const handleDeclineTask = async () => {
    if (!taskToDecline) return;

    try {
      const response = await declineTask(
        taskToDecline,
        declineReason,
        getAuthHeader()
      );
      alert(response.data.message);
      setShowDeclineModal(false);
      setDeclineReason('');
      setTaskToDecline(null);
      fetchMyTasks(); // Refresh list
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to decline task');
    }
  };

  const handleViewDetails = async (taskId) => {
    try {
      const response = await getTaskDetails(taskId, getAuthHeader());
      setSelectedTask(response.data.task);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to fetch task details');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Assigned':
        return '#FFA500'; // Orange
      case 'Confirmed':
        return '#4CAF50'; // Green
      case 'InProgress':
        return '#2196F3'; // Blue
      case 'Completed':
        return '#9E9E9E'; // Grey
      default:
        return '#000';
    }
  };

  // Calculate statistics
  const getTaskStats = () => {
    return {
      total: tasks.length,
      assigned: tasks.filter(t => t.status === 'Assigned').length,
      confirmed: tasks.filter(t => t.status === 'Confirmed').length,
      inProgress: tasks.filter(t => t.status === 'InProgress').length,
      completed: tasks.filter(t => t.status === 'Completed').length
    };
  };

  const stats = getTaskStats();

  // Get upcoming task
  const getUpcomingTask = () => {
    const upcoming = tasks
      .filter(t => t.status === 'Confirmed' || t.status === 'Assigned')
      .sort((a, b) =>
        new Date(a.scheduledStart) - new Date(b.scheduledStart)
      );
    return upcoming[0] || null;
  };

  const upcomingTask = getUpcomingTask();

  if (loading) {
    return <div style={styles.loading}>Loading your tasks...</div>;
  }

  return (
    <div style={styles.container}>
      {/* Welcome Header */}
      <div style={styles.welcomeSection}>
        <div>
          <h1 style={styles.welcomeTitle}>
            Welcome back, {user?.name}!
          </h1>
          <p style={styles.welcomeSubtitle}>
            Here's your volunteer dashboard overview
          </p>
        </div>
        <div style={styles.volunteerBadge}>
          <span style={styles.badgeIcon}>🎯</span>
          <span style={styles.badgeText}>Corporate Volunteer</span>
        </div>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      {/* Statistics Cards */}
      {tasks.length > 0 && (
        <div style={styles.statsGrid}>
          <div style={{...styles.statCard, ...styles.statCardTotal}}>
            <div style={styles.statIcon}>📊</div>
            <div style={styles.statContent}>
              <div style={styles.statValue}>{stats.total}</div>
              <div style={styles.statLabel}>Total Tasks</div>
            </div>
          </div>

          <div style={{...styles.statCard, ...styles.statCardAssigned}}>
            <div style={styles.statIcon}>📋</div>
            <div style={styles.statContent}>
              <div style={styles.statValue}>{stats.assigned}</div>
              <div style={styles.statLabel}>Pending Review</div>
            </div>
          </div>

          <div style={{...styles.statCard, ...styles.statCardConfirmed}}>
            <div style={styles.statIcon}>✅</div>
            <div style={styles.statContent}>
              <div style={styles.statValue}>{stats.confirmed}</div>
              <div style={styles.statLabel}>Accepted</div>
            </div>
          </div>

          <div style={{...styles.statCard, ...styles.statCardCompleted}}>
            <div style={styles.statIcon}>🏆</div>
            <div style={styles.statContent}>
              <div style={styles.statValue}>{stats.completed}</div>
              <div style={styles.statLabel}>Completed</div>
            </div>
          </div>
        </div>
      )}

      {/* Upcoming Task Highlight */}
      {upcomingTask && (
        <div style={styles.upcomingSection}>
          <h3 style={styles.sectionTitle}>🔔 Next Upcoming Task</h3>
          <div style={styles.upcomingCard}>
            <div style={styles.upcomingHeader}>
              <div>
                <h4 style={styles.upcomingTitle}>
                  {upcomingTask.title}
                </h4>
                <p style={styles.upcomingCategory}>
                  📌 {upcomingTask.category}
                </p>
              </div>
              <span style={{
                ...styles.statusBadge,
                backgroundColor: getStatusColor(upcomingTask.status)
              }}>
                {upcomingTask.status}
              </span>
            </div>
            <div style={styles.upcomingDetails}>
              <div style={styles.upcomingDetailItem}>
                <span style={styles.upcomingIcon}>📅</span>
                <span>
                  {new Date(upcomingTask.scheduledStart)
                    .toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                </span>
              </div>
              <div style={styles.upcomingDetailItem}>
                <span style={styles.upcomingIcon}>⏰</span>
                <span>
                  {new Date(upcomingTask.scheduledStart)
                    .toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  {' - '}
                  {new Date(upcomingTask.scheduledEnd)
                    .toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                </span>
              </div>
              <div style={styles.upcomingDetailItem}>
                <span style={styles.upcomingIcon}>👤</span>
                <span>{upcomingTask.personInNeed?.name}</span>
              </div>
            </div>
            <button
              onClick={() => handleViewDetails(upcomingTask._id)}
              style={styles.upcomingButton}
            >
              View Full Details →
            </button>
          </div>
        </div>
      )}

      {/* Main Tasks Section */}
      <h2 style={styles.mainTitle}>
        {tasks.length > 0 ? 'All My Tasks' : 'My Volunteer Tasks'}
      </h2>

      {tasks.length === 0 ? (
        <div style={styles.noTasks}>
          <div style={styles.emptyStateIcon}>📋</div>
          <h3 style={styles.emptyStateTitle}>No Tasks Assigned Yet</h3>
          <p style={styles.emptyStateText}>
            You don't have any volunteer tasks at the moment.
          </p>
          <div style={styles.emptyStateInstructions}>
            <p><strong>What happens next?</strong></p>
            <ol style={styles.instructionsList}>
              <li>
                A CSR Representative will review service requests
                from people in need
              </li>
              <li>
                They will match your skills and availability
                with suitable opportunities
              </li>
              <li>
                Once assigned, tasks will appear here with all the details
              </li>
              <li>
                You'll be able to accept or decline each assignment
              </li>
            </ol>
          </div>
          <div style={styles.emptyStateInfo}>
            <p>
              <strong>💡 Tip:</strong> Make sure your profile is complete
              with your skills and availability to get matched with
              the best opportunities!
            </p>
          </div>
        </div>
      ) : (
        <div style={styles.taskGrid}>
          {tasks.map(task => (
            <div key={task._id} style={styles.taskCard}>
              <div style={styles.taskHeader}>
                <h3 style={styles.taskTitle}>{task.title}</h3>
                <span style={{
                  ...styles.statusBadge,
                  backgroundColor: getStatusColor(task.status)
                }}>
                  {task.status}
                </span>
              </div>

              <div style={styles.taskDetails}>
                <p><strong>Category:</strong> {task.category}</p>
                <p>
                  <strong>Scheduled:</strong>{' '}
                  {new Date(task.scheduledStart).toLocaleDateString()}
                </p>
                <p>
                  <strong>Time:</strong>{' '}
                  {new Date(task.scheduledStart).toLocaleTimeString()}
                  {' - '}
                  {new Date(task.scheduledEnd).toLocaleTimeString()}
                </p>
                <p>
                  <strong>Person in Need:</strong>{' '}
                  {task.personInNeed?.name}
                </p>
                <p>
                  <strong>CSR Rep:</strong>{' '}
                  {task.csrRep?.name} ({task.csrRep?.company})
                </p>

                {task.status !== 'Assigned' && task.address && (
                  <p><strong>Address:</strong> {task.address}</p>
                )}
              </div>

              <div style={styles.taskActions}>
                <button
                  onClick={() => handleViewDetails(task._id)}
                  style={styles.btnSecondary}
                >
                  View Details
                </button>

                {task.status === 'Assigned' && (
                  <>
                    <button
                      onClick={() => handleAcceptTask(task._id)}
                      style={styles.btnAccept}
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => openDeclineModal(task._id)}
                      style={styles.btnDecline}
                    >
                      Decline
                    </button>
                  </>
                )}

                {task.status === 'Confirmed' && (
                  <button
                    onClick={() =>
                      window.location.href = `/tasks/${task._id}/complete`
                    }
                    style={styles.btnPrimary}
                  >
                    Mark as Complete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Task Details Modal */}
      {selectedTask && (
        <div
          style={styles.modal}
          onClick={() => setSelectedTask(null)}
        >
          <div
            style={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>{selectedTask.title}</h3>
            <p>
              <strong>Description:</strong> {selectedTask.description}
            </p>
            <p>
              <strong>Category:</strong> {selectedTask.category}
            </p>
            <p>
              <strong>Status:</strong> {selectedTask.status}
            </p>
            <p>
              <strong>Scheduled:</strong>{' '}
              {new Date(selectedTask.scheduledStart).toLocaleString()}
            </p>
            <p>
              <strong>Duration:</strong>{' '}
              {new Date(selectedTask.scheduledEnd).toLocaleString()}
            </p>
            <p>
              <strong>Address:</strong> {selectedTask.address}
            </p>
            <p>
              <strong>Required Skills:</strong>{' '}
              {selectedTask.requiredSkills?.join(', ') ||
                'None specified'}
            </p>
            <p>
              <strong>Views:</strong> {selectedTask.viewCount}
            </p>
            <button
              onClick={() => setSelectedTask(null)}
              style={styles.btnClose}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Decline Modal */}
      {showDeclineModal && (
        <div
          style={styles.modal}
          onClick={() => setShowDeclineModal(false)}
        >
          <div
            style={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Decline Task</h3>
            <p>
              Please provide a reason for declining this task (optional):
            </p>
            <textarea
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Reason for declining..."
              style={styles.textarea}
              rows="4"
            />
            <div style={styles.modalActions}>
              <button
                onClick={handleDeclineTask}
                style={styles.btnDecline}
              >
                Confirm Decline
              </button>
              <button
                onClick={() => setShowDeclineModal(false)}
                style={styles.btnSecondary}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VolunteerDashboard;
```

---

## Key Features

### 1. Welcome Section
- **Personalized Greeting**: Displays volunteer's name
- **Role Badge**: Visual indicator of Corporate Volunteer status
- **Subtitle**: Contextual dashboard description

### 2. Task Statistics Cards
- **Total Tasks**: All assigned tasks
- **Pending Review**: Tasks awaiting accept/decline decision
- **Accepted**: Confirmed tasks
- **Completed**: Successfully finished tasks
- **Visual Design**: Color-coded with icons
- **Responsive Grid**: Adapts to screen size

### 3. Upcoming Task Highlight
- **Next Task Display**: Shows earliest upcoming task
- **Full Date Format**: Readable date display
- **Time Range**: Start and end times
- **Person-in-Need**: Who will be helped
- **Quick Action**: View details button
- **Status Badge**: Current task status
- **Conditional Display**: Only shows when upcoming tasks exist

### 4. Task List
- **Comprehensive Display**: All task information
- **Status-Based Actions**: Different buttons based on task status
  - **Assigned**: Accept/Decline buttons
  - **Confirmed**: Mark as Complete button
  - **All States**: View Details button
- **Card Layout**: Clean, organized presentation
- **Responsive Grid**: Auto-adjusts columns

### 5. Empty State
- **Helpful Instructions**: Explains workflow to new volunteers
- **Onboarding Content**: 4-step process explanation
- **Profile Tip**: Encourages profile completion
- **Visual Icon**: Friendly clipboard emoji

### 6. Modals
- **Task Details Modal**: Full task information display
- **Decline Modal**: Collects decline reason with textarea

---

## Styling Implementation

### Modern Design System
```javascript
const styles = {
  // Container with light background
  container: {
    maxWidth: '1400px',
    margin: '20px auto',
    padding: '20px',
    backgroundColor: '#f5f7fa'
  },

  // Welcome section with card design
  welcomeSection: {
    backgroundColor: 'white',
    padding: '30px',
    borderRadius: '12px',
    marginBottom: '25px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '20px'
  },

  // Statistics grid (4 cards)
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '20px',
    marginBottom: '25px'
  },

  // Individual stat card with left border
  statCard: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    borderLeft: '4px solid'
  },

  // Color coding for stat cards
  statCardTotal: { borderLeftColor: '#667eea' },
  statCardAssigned: { borderLeftColor: '#f6ad55' },
  statCardConfirmed: { borderLeftColor: '#48bb78' },
  statCardCompleted: { borderLeftColor: '#9f7aea' },

  // Task cards in grid
  taskCard: {
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '24px',
    backgroundColor: 'white',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    transition: 'transform 0.2s, box-shadow 0.2s'
  },

  // Modern button styles
  btnAccept: {
    padding: '10px 20px',
    backgroundColor: '#48bb78',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'background-color 0.2s'
  },

  btnDecline: {
    padding: '10px 20px',
    backgroundColor: '#f56565',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'background-color 0.2s'
  }
};
```

---

## Business Logic

### Statistics Calculation
```javascript
const getTaskStats = () => {
  return {
    total: tasks.length,
    assigned: tasks.filter(t => t.status === 'Assigned').length,
    confirmed: tasks.filter(t => t.status === 'Confirmed').length,
    inProgress: tasks.filter(t => t.status === 'InProgress').length,
    completed: tasks.filter(t => t.status === 'Completed').length
  };
};
```

### Upcoming Task Selection
```javascript
const getUpcomingTask = () => {
  const upcoming = tasks
    .filter(t => t.status === 'Confirmed' || t.status === 'Assigned')
    .sort((a, b) => new Date(a.scheduledStart) - new Date(b.scheduledStart));
  return upcoming[0] || null;
};
```

### Status Color Coding
```javascript
const getStatusColor = (status) => {
  switch (status) {
    case 'Assigned': return '#FFA500';    // Orange
    case 'Confirmed': return '#4CAF50';   // Green
    case 'InProgress': return '#2196F3';  // Blue
    case 'Completed': return '#9E9E9E';   // Grey
    default: return '#000';
  }
};
```

---

## User Interactions

### 1. Accept Task Flow
```
User clicks "Accept" button
  ↓
Confirmation dialog appears
  ↓
User confirms
  ↓
API call to /api/tasks/:id/accept
  ↓
Success: Task list refreshes, status changes to "Confirmed"
Failure: Error message displayed
```

### 2. Decline Task Flow
```
User clicks "Decline" button
  ↓
Modal opens with textarea
  ↓
User optionally enters reason
  ↓
User clicks "Confirm Decline"
  ↓
API call to /api/tasks/:id/decline
  ↓
Success: Modal closes, task removed from list
Failure: Error message displayed
```

### 3. View Details Flow
```
User clicks "View Details"
  ↓
API call to /api/tasks/:id
  ↓
Modal opens with full task information
  ↓
View count incremented
  ↓
User clicks "Close" to dismiss
```

---

## Responsive Design

The dashboard adapts to different screen sizes:

- **Desktop (>1200px)**: 4 stat cards in a row, multiple task cards
- **Tablet (768px-1200px)**: 2 stat cards per row, 2 task cards
- **Mobile (<768px)**: Single column layout for all elements

Grid properties:
```css
gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))'
gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))'
```

---

## Performance Considerations

1. **Single API Call**: All tasks fetched once on mount
2. **Conditional Rendering**: Statistics only calculated when tasks exist
3. **Efficient Filtering**: Uses array methods for stats
4. **Optimistic UI**: Immediate feedback with confirmations
5. **Modal Optimization**: Details fetched only when needed

---

## Accessibility Features

1. **Semantic HTML**: Proper heading hierarchy (h1, h2, h3)
2. **Button Labels**: Clear action descriptions
3. **Color + Text**: Status shown with color AND text
4. **Modal Focus Management**: Click outside to close
5. **Keyboard Navigation**: All buttons keyboard accessible

---

## Future Enhancements

1. **Real-time Updates**: WebSocket integration for live task updates
2. **Push Notifications**: Browser notifications for new assignments
3. **Task Filtering**: Filter by status, date, category
4. **Calendar View**: Visual calendar of scheduled tasks
5. **Quick Stats**: Hover tooltips with additional information
6. **Export Functionality**: Download task history as PDF/CSV

---

**Document Version**: 1.0
**Last Updated**: January 2025
