
const API_BASE_URL = '/api'
const TOKEN_KEY = 'ecoware_token'

// ================================
// TOKEN MANAGEMENT
// ================================

export const getToken = () => localStorage.getItem(TOKEN_KEY)

export const saveToken = (token) => {
  localStorage.setItem(TOKEN_KEY, token)
}

export const removeToken = () => {
  localStorage.removeItem(TOKEN_KEY)
}

// ================================
// COMMON API REQUEST HANDLER
// ================================

const apiRequest = async (endpoint, options = {}) => {
  const token = getToken()

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (
      response.status === 401 &&
      !endpoint.startsWith('/auth/login') &&
      !endpoint.startsWith('/auth/register') &&
      !endpoint.startsWith('/auth/change-password')
    ) {
      window.dispatchEvent(new CustomEvent('ecoware:unauthorized'))
    }

    const error = new Error(
      data.message || `Request failed with status ${response.status}`
    )
    error.status = response.status
    error.data = data
    throw error
  }

  return data
}

// ================================
// AUTHENTICATION & PROFILE API
// ================================

export const authAPI = {
  // Citizen, Staff or Admin login
  login: (credentials) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  // Public Citizen registration
  register: (userData) =>
    apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  // Fetch currently logged-in user
  getMe: () =>
    apiRequest('/auth/me', {
      method: 'GET',
    }),

  // Update profile information
  updateProfile: (profileData) =>
    apiRequest('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    }),

  // Change account password
  changePassword: (passwordData) =>
    apiRequest('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify(passwordData),
    }),

  // Create new staff account (Admin / Supervisor)
  createStaff: (staffData) =>
    apiRequest('/auth/staff', {
      method: 'POST',
      body: JSON.stringify(staffData),
    }),

  // Logout
  logout: () => {
    removeToken()
  },
}

// ================================
// COMPLAINT API
// ================================

export const complaintAPI = {
  // Fetch complaints submitted by logged-in Citizen
  getMyComplaints: () =>
    apiRequest('/complaints/my', {
      method: 'GET',
    }),

  // Submit a new garbage complaint
  createComplaint: (complaintData) =>
    apiRequest('/complaints', {
      method: 'POST',
      body: JSON.stringify(complaintData),
    }),

  // Fetch all complaints (Admin)
  getAllComplaints: () =>
    apiRequest('/complaints', {
      method: 'GET',
    }),

  // Move Submitted complaint to Under Review (Admin)
  reviewComplaint: (id) =>
    apiRequest(`/complaints/${id}/review`, {
      method: 'PATCH',
    }),

  // Update complaint status and/or priority (Admin)
  updateComplaintStatus: (id, payload) =>
    apiRequest(`/complaints/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
}

// ================================
// COLLECTION SCHEDULE API
// ================================

export const scheduleAPI = {
  // Fetch collection schedules for logged-in Citizen's locality
  getMyLocalitySchedules: () =>
    apiRequest('/schedules/my-locality', {
      method: 'GET',
    }),

  // Fetch all collection schedules (Admin)
  getAllSchedules: () =>
    apiRequest('/schedules', {
      method: 'GET',
    }),

  // Create a new collection schedule (Admin)
  createSchedule: (scheduleData) =>
    apiRequest('/schedules', {
      method: 'POST',
      body: JSON.stringify(scheduleData),
    }),

  // Update an existing collection schedule (Admin)
  updateSchedule: (id, scheduleData) =>
    apiRequest(`/schedules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(scheduleData),
    }),

  // Cancel a collection schedule (Admin)
  cancelSchedule: (id) =>
    apiRequest(`/schedules/${id}/cancel`, {
      method: 'PATCH',
    }),
}

// ================================
// TASK MANAGEMENT API
// ================================

export const taskAPI = {
  // Fetch all assigned tasks (Admin)
  getAllTasks: () =>
    apiRequest('/tasks', {
      method: 'GET',
    }),

  // Assign a complaint to a staff member (Admin)
  assignTask: (payload) =>
    apiRequest('/tasks/assign', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Link an existing task to a collection schedule (Admin)
  linkSchedule: (taskId, scheduleId) =>
    apiRequest(`/tasks/${taskId}/link-schedule`, {
      method: 'PATCH',
      body: JSON.stringify({ scheduleId }),
    }),


  // Fetch tasks assigned to the logged-in staff member
  getMyTasks: () =>
    apiRequest('/tasks/my', {
      method: 'GET',
    }),

  // Update the progress of a staff task
  updateProgress: (taskId, payload) =>
    apiRequest(`/tasks/${taskId}/progress`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

}

// ================================
// ADMIN MANAGEMENT & STATS API
// ================================

export const adminAPI = {
  // Fetch Admin overview statistics
  getStats: () =>
    apiRequest('/admin/stats', {
      method: 'GET',
    }),

  // Fetch all registered staff members
  getAllStaff: () =>
    apiRequest('/admin/staff', {
      method: 'GET',
    }),

  // Activate or deactivate a staff member
  toggleStaffStatus: (id, isActive) =>
    apiRequest(`/admin/staff/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(
        typeof isActive === 'boolean' ? { isActive } : {}
      ),
    }),
}

// ================================
// OPTIONAL COMMON API EXPORT
// ================================

export const api = {
  get: (endpoint) =>
    apiRequest(endpoint, {
      method: 'GET',
    }),

  post: (endpoint, body) =>
    apiRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  put: (endpoint, body) =>
    apiRequest(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  patch: (endpoint, body) =>
    apiRequest(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  delete: (endpoint) =>
    apiRequest(endpoint, {
      method: 'DELETE',
    }),
}
