import React, { useState, useEffect, useCallback } from 'react';
import { useAuth, type User } from '../context/AuthContext';
import { api } from '../services/api';

interface DashboardProps {
  onNotify: (message: string, type: 'success' | 'error') => void;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  dueDate?: string;
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNotify }) => {
  const { user, logout } = useAuth();
  
  // Tabs
  const [activeTab, setActiveTab] = useState<'tasks' | 'users'>('tasks');

  // Lists & State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Filters
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [userFilter, setUserFilter] = useState<string>(''); // Admin only

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  
  // Form State
  const [taskTitle, setTaskTitle] = useState<string>('');
  const [taskDescription, setTaskDescription] = useState<string>('');
  const [taskStatus, setTaskStatus] = useState<'PENDING' | 'IN_PROGRESS' | 'COMPLETED'>('PENDING');
  const [taskPriority, setTaskPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  const [taskDueDate, setTaskDueDate] = useState<string>('');
  const [taskAssignee, setTaskAssignee] = useState<string>(''); // User ID for Admin
  const [formLoading, setFormLoading] = useState<boolean>(false);

  // Fetch Tasks
  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const query: Record<string, string> = {};
      if (statusFilter) query.status = statusFilter;
      if (priorityFilter) query.priority = priorityFilter;
      if (search) query.search = search;
      if (userFilter) query.userId = userFilter;

      const res = await api.get('/tasks', query);
      if (res.status === 'success' && res.data?.tasks) {
        setTasks(res.data.tasks);
      }
    } catch (err: any) {
      console.error(err);
      onNotify(err.message || 'Failed to load tasks', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, search, userFilter, onNotify]);

  // Fetch Users (Admin Only)
  const fetchUsers = useCallback(async () => {
    if (user?.role !== 'ADMIN') return;
    try {
      const res = await api.get('/users');
      if (res.status === 'success' && res.data?.users) {
        setUsersList(res.data.users);
      }
    } catch (err: any) {
      console.error(err);
      onNotify(err.message || 'Failed to load users list', 'error');
    }
  }, [user?.role, onNotify]);

  // Initial Data Fetch
  useEffect(() => {
    fetchTasks();
    if (user?.role === 'ADMIN') {
      fetchUsers();
    }
  }, [fetchTasks, fetchUsers, user?.role]);

  // Debounced search trigger (simulated simply)
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchTasks();
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [search, fetchTasks]);

  // Open Modal for Create
  const handleOpenCreateModal = () => {
    setEditingTask(null);
    setTaskTitle('');
    setTaskDescription('');
    setTaskStatus('PENDING');
    setTaskPriority('MEDIUM');
    setTaskDueDate('');
    setTaskAssignee(user?.id || '');
    setIsModalOpen(true);
  };

  // Open Modal for Edit
  const handleOpenEditModal = (task: Task) => {
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDescription(task.description || '');
    setTaskStatus(task.status);
    setTaskPriority(task.priority);
    setTaskDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '');
    setTaskAssignee(task.userId);
    setIsModalOpen(true);
  };

  // Close Modal
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingTask(null);
  };

  // Create or Update Task Submit
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);

    try {
      const taskData: any = {
        title: taskTitle,
        description: taskDescription,
        status: taskStatus,
        priority: taskPriority,
        dueDate: taskDueDate ? new Date(taskDueDate).toISOString() : null,
      };

      if (user?.role === 'ADMIN' && taskAssignee) {
        taskData.userId = taskAssignee;
      }

      if (editingTask) {
        // Update Task
        const res = await api.put(`/tasks/${editingTask.id}`, taskData);
        if (res.status === 'success') {
          onNotify('Task updated successfully', 'success');
          fetchTasks();
          handleCloseModal();
        }
      } else {
        // Create Task
        const res = await api.post('/tasks', taskData);
        if (res.status === 'success') {
          onNotify('Task created successfully', 'success');
          fetchTasks();
          handleCloseModal();
        }
      }
    } catch (err: any) {
      console.error(err);
      onNotify(err.message || 'Failed to save task', 'error');
    } finally {
      setFormLoading(false);
    }
  };

  // Delete Task
  const handleDeleteTask = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      const res = await api.delete(`/tasks/${id}`);
      if (res.status === 'success') {
        onNotify('Task deleted successfully', 'success');
        fetchTasks();
      }
    } catch (err: any) {
      console.error(err);
      onNotify(err.message || 'Failed to delete task', 'error');
    }
  };

  // Quick Toggle Status
  const handleToggleStatus = async (task: Task) => {
    const nextStatusMap: Record<string, 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'> = {
      PENDING: 'IN_PROGRESS',
      IN_PROGRESS: 'COMPLETED',
      COMPLETED: 'PENDING',
    };
    const nextStatus = nextStatusMap[task.status];
    
    try {
      const res = await api.put(`/tasks/${task.id}`, { status: nextStatus });
      if (res.status === 'success') {
        onNotify(`Task status updated to ${nextStatus}`, 'success');
        fetchTasks();
      }
    } catch (err: any) {
      console.error(err);
      onNotify(err.message || 'Failed to update task status', 'error');
    }
  };

  // Stats computation
  const totalTasksCount = tasks.length;
  const pendingCount = tasks.filter(t => t.status === 'PENDING').length;
  const inProgressCount = tasks.filter(t => t.status === 'IN_PROGRESS').length;
  const completedCount = tasks.filter(t => t.status === 'COMPLETED').length;

  return (
    <div className="app-container animate-fade-in">
      {/* Navigation */}
      <nav className="navbar">
        <div className="nav-brand">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/>
            <path d="M9 12l2 2 4-4"/>
          </svg>
          BDI TaskHub
        </div>
        <div className="nav-actions">
          {user && (
            <div className="user-profile-badge">
              <div className="user-avatar">{user.name.charAt(0).toUpperCase()}</div>
              <span className="user-name">{user.name}</span>
              <span className={`user-role ${user.role.toLowerCase()}`}>{user.role}</span>
            </div>
          )}
          <button className="btn btn-secondary" onClick={logout} style={{ padding: '8px 16px' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Logout
          </button>
        </div>
      </nav>

      {/* Main Dashboard Panel */}
      <div className="dashboard-container">
        
        {/* Navigation Tabs (Admin Only) */}
        {user?.role === 'ADMIN' && (
          <div className="dashboard-tabs">
            <button
              className={`tab-btn ${activeTab === 'tasks' ? 'active' : ''}`}
              onClick={() => setActiveTab('tasks')}
            >
              Tasks Directory
            </button>
            <button
              className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
              onClick={() => setActiveTab('users')}
            >
              System Users ({usersList.length})
            </button>
          </div>
        )}

        {activeTab === 'tasks' ? (
          <>
            {/* Stats Header */}
            <div className="stats-grid">
              <div className="glass-card stat-card">
                <div className="stat-info">
                  <h3>Total Tasks</h3>
                  <div className="stat-value">{totalTasksCount}</div>
                </div>
                <div className="stat-icon">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 11l3 3L22 4"/>
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                  </svg>
                </div>
              </div>

              <div className="glass-card stat-card" style={{ borderLeft: '3px solid var(--status-pending)' }}>
                <div className="stat-info">
                  <h3>Pending</h3>
                  <div className="stat-value" style={{ color: 'var(--status-pending)' }}>{pendingCount}</div>
                </div>
                <div className="stat-icon" style={{ color: 'var(--status-pending)' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                  </svg>
                </div>
              </div>

              <div className="glass-card stat-card" style={{ borderLeft: '3px solid var(--status-progress)' }}>
                <div className="stat-info">
                  <h3>In Progress</h3>
                  <div className="stat-value" style={{ color: 'var(--status-progress)' }}>{inProgressCount}</div>
                </div>
                <div className="stat-icon" style={{ color: 'var(--status-progress)' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 12a10 10 0 1 1-6.219-9.24"/>
                  </svg>
                </div>
              </div>

              <div className="glass-card stat-card" style={{ borderLeft: '3px solid var(--status-completed)' }}>
                <div className="stat-info">
                  <h3>Completed</h3>
                  <div className="stat-value" style={{ color: 'var(--status-completed)' }}>{completedCount}</div>
                </div>
                <div className="stat-icon" style={{ color: 'var(--status-completed)' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="control-bar">
              <div className="search-filter-wrapper">
                <div className="search-input-wrapper">
                  <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"/>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Search tasks title/description..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <div className="filters-wrapper">
                  <select
                    className="filter-select"
                    value={statusFilter}
                    onChange={(e) => { setStatusFilter(e.target.value); }}
                  >
                    <option value="">All Statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>

                  <select
                    className="filter-select"
                    value={priorityFilter}
                    onChange={(e) => { setPriorityFilter(e.target.value); }}
                  >
                    <option value="">All Priorities</option>
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>

                  {user?.role === 'ADMIN' && (
                    <select
                      className="filter-select"
                      value={userFilter}
                      onChange={(e) => { setUserFilter(e.target.value); }}
                    >
                      <option value="">All Users' Tasks</option>
                      {usersList.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <button className="btn btn-primary" onClick={handleOpenCreateModal}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Create Task
              </button>
            </div>

            {/* Task Cards Grid */}
            {loading ? (
              <div className="spinner-wrapper">
                <div className="spinner"></div>
              </div>
            ) : tasks.length === 0 ? (
              <div className="glass-card no-tasks-state">
                <div className="no-tasks-icon">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="9" y1="15" x2="15" y2="15"/>
                    <line x1="9" y1="11" x2="15" y2="11"/>
                  </svg>
                </div>
                <h3>No tasks match your selection</h3>
                <p style={{ marginTop: '8px' }}>Create a new task to organize your work!</p>
              </div>
            ) : (
              <div className="tasks-grid">
                {tasks.map((task) => (
                  <div key={task.id} className="glass-card task-card">
                    <div className="task-header">
                      <span className={`badge badge-priority-${task.priority.toLowerCase()}`}>
                        {task.priority} Priority
                      </span>
                      <span
                        className={`badge badge-status-${task.status.toLowerCase()}`}
                        style={{ cursor: 'pointer' }}
                        onClick={() => handleToggleStatus(task)}
                        title="Click to toggle status"
                      >
                        {task.status.replace('_', ' ')}
                      </span>
                    </div>

                    <h4 className="task-title">{task.title}</h4>
                    <p className="task-description">{task.description || 'No description provided.'}</p>

                    <div className="task-footer">
                      <div className="task-meta">
                        {user?.role === 'ADMIN' && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)' }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                              <circle cx="12" cy="7" r="4"/>
                            </svg>
                            Owner: {task.user?.name || 'Unknown'}
                          </span>
                        )}
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                            <line x1="16" y1="2" x2="16" y2="6"/>
                            <line x1="8" y1="2" x2="8" y2="6"/>
                            <line x1="3" y1="10" x2="21" y2="10"/>
                          </svg>
                          Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
                        </span>
                      </div>

                      <div className="task-actions">
                        <button
                          className="task-action-btn"
                          onClick={() => handleOpenEditModal(task)}
                          title="Edit Task"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 20h9"/>
                            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                          </svg>
                        </button>
                        <button
                          className="task-action-btn delete"
                          onClick={() => handleDeleteTask(task.id)}
                          title="Delete Task"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          /* Users Directory Table (Admin Only) */
          <div className="admin-users-table-container animate-fade-in">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User Details</th>
                  <th>Email Address</th>
                  <th>Access Role</th>
                  <th>Registration Date</th>
                  <th>Unique Identification Key</th>
                </tr>
              </thead>
              <tbody>
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="user-avatar" style={{ width: '32px', height: '32px' }}>
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600 }}>{u.name}</span>
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`user-role ${u.role.toLowerCase()}`}>{u.role}</span>
                    </td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      <code style={{ fontSize: '0.8rem', opacity: 0.6 }}>{u.id}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Task Creation/Editing Modal */}
      {isModalOpen && (
        <div className="modal-overlay animate-fade-in">
          <div className="glass-card modal-content">
            <div className="modal-header">
              <h3 className="modal-title">{editingTask ? 'Edit Task' : 'Create Task'}</h3>
              <button className="modal-close-btn" onClick={handleCloseModal}>&times;</button>
            </div>

            <form onSubmit={handleFormSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="taskTitle">Task Title</label>
                <input
                  type="text"
                  id="taskTitle"
                  className="form-input"
                  placeholder="E.g., Review project documentation"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="taskDescription">Task Description</label>
                <textarea
                  id="taskDescription"
                  className="form-input"
                  placeholder="Detail the instructions or steps..."
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  rows={4}
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div className="stats-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '0px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="taskStatus">Status</label>
                  <select
                    id="taskStatus"
                    className="form-input form-select"
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value as any)}
                  >
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="taskPriority">Priority</label>
                  <select
                    id="taskPriority"
                    className="form-input form-select"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as any)}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="taskDueDate">Due Date (Optional)</label>
                <input
                  type="date"
                  id="taskDueDate"
                  className="form-input"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                />
              </div>

              {user?.role === 'ADMIN' && (
                <div className="form-group">
                  <label className="form-label" htmlFor="taskAssignee">Assign To User</label>
                  <select
                    id="taskAssignee"
                    className="form-input form-select"
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    required
                  >
                    {usersList.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={formLoading}>
                  {formLoading ? 'Saving...' : 'Save Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
