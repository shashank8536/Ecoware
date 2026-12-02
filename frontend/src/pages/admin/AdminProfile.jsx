import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  KeyRound,
  LoaderCircle,
  LogOut,
  Pencil,
  Save,
  ShieldCheck,
  User,
  X,
} from 'lucide-react'
import FormSection from '../../components/forms/FormSection'
import { ActiveStatusBadge } from '../../components/admin/AdminBadges'
import { useAuth } from '../../context/AuthContext'
import { authAPI } from '../../services/api'

const genderOptions = ['Male', 'Female', 'Other', 'Prefer not to say']

const inputClass =
  'w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'

const editButtonClasses =
  'inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-primary-dark hover:bg-primary-light'

const cancelButtonClasses =
  'inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50'

function AdminProfile() {
  const { user, logout, refreshUser } = useAuth()
  const navigate = useNavigate()

  const [profile, setProfile] = useState(user || null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState({ type: '', message: '' })

  const [editingProfile, setEditingProfile] = useState(false)
  const [profileDraft, setProfileDraft] = useState({})
  const [saving, setSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  const [changingPassword, setChangingPassword] = useState(false)
  const [passwordDraft, setPasswordDraft] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => {
      setToast((prev) => (prev.message === message ? { type: '', message: '' } : prev))
    }, 4500)
  }

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const response = await authAPI.getMe()
      if (!response.success || !response.user) {
        throw new Error(response.message || 'Unable to load admin profile.')
      }
      setProfile(response.user)
    } catch (err) {
      setError(err.message || 'Failed to load profile.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  const startEdit = () => {
    setProfileDraft({
      fullName: profile?.fullName || '',
      phone: profile?.phone || '',
      gender: profile?.gender || '',
      locality: profile?.locality || '',
      city: profile?.city || '',
      state: profile?.state || '',
      ward: profile?.ward || '',
    })
    setFieldErrors({})
    setEditingProfile(true)
  }

  const handleSaveProfile = async () => {
    const errors = {}
    if (!profileDraft.fullName.trim() || profileDraft.fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    }
    if (!/^[0-9+\-\s()]{10,15}$/.test(profileDraft.phone.trim())) {
      errors.phone = 'Enter a valid phone number (at least 10 digits).'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setSaving(true)
      const response = await authAPI.updateProfile({
        fullName: profileDraft.fullName.trim(),
        phone: profileDraft.phone.trim(),
        gender: profileDraft.gender,
        locality: profileDraft.locality.trim(),
        city: profileDraft.city.trim(),
        state: profileDraft.state.trim(),
        ward: profileDraft.ward.trim(),
      })

      if (!response.success || !response.user) {
        throw new Error(response.message || 'Failed to update profile.')
      }

      setProfile(response.user)
      await refreshUser()
      setEditingProfile(false)
      showToast('success', 'Admin profile updated successfully.')
    } catch (err) {
      showToast('error', err.message || 'Could not update profile.')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdatePassword = async () => {
    const { currentPassword, newPassword, confirmPassword } = passwordDraft
    const errors = {}

    if (!currentPassword) {
      errors.currentPassword = 'Enter your current password.'
    }
    if (
      newPassword.length < 8 ||
      !/[a-zA-Z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      errors.newPassword =
        'Password must be at least 8 characters with letters and numbers.'
    }
    if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setSaving(true)
      const response = await authAPI.changePassword({
        currentPassword,
        newPassword,
      })

      if (!response.success) {
        throw new Error(response.message || 'Failed to update password.')
      }

      setPasswordDraft({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })
      setFieldErrors({})
      setChangingPassword(false)
      showToast('success', 'Password changed successfully.')
    } catch (err) {
      showToast('error', err.message || 'Could not change password.')
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  if (loading) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center gap-3">
        <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-gray-500">Loading admin profile...</p>
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="m-6 rounded-2xl border border-red-200 bg-white p-8 text-center">
        <p className="text-sm text-red-600">{error || 'Profile unavailable.'}</p>
        <button
          type="button"
          onClick={loadProfile}
          className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </div>
    )
  }

  const initials = (profile.fullName || 'Admin')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
      {toast.message && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            toast.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-primary/20 bg-primary-light/70 text-primary-ink'
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast({ type: '', message: '' })}
            aria-label="Dismiss notification"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-primary/15 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-primary-light text-2xl font-bold text-primary-dark ring-4 ring-primary/15">
            {initials}
          </div>

          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-primary-ink sm:text-3xl">
              {profile.fullName}
            </h1>
            <p className="mt-1 text-sm text-gray-600">{profile.email}</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span className="inline-flex items-center gap-1 rounded-lg bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary-dark">
                <ShieldCheck className="h-3.5 w-3.5" />
                {profile.role}
              </span>
              {profile.staffId && (
                <span className="rounded-lg bg-gray-100 px-2.5 py-1 font-mono text-xs font-semibold text-gray-700">
                  {profile.staffId}
                </span>
              )}
              <ActiveStatusBadge isActive={profile.isActive} />
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2.5 sm:ml-auto">
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              <Pencil className="h-4 w-4" />
              Edit Profile
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </section>

      <FormSection
        icon={<User className="h-5 w-5 text-primary" />}
        title="Administrative Profile Details"
        description="Account information synced with EcoWare authentication"
        action={
          editingProfile ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className={cancelButtonClasses}
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveProfile}
                className={editButtonClasses}
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          ) : (
            <button type="button" onClick={startEdit} className={editButtonClasses}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )
        }
      >
        {editingProfile ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Full Name
              </label>
              <input
                type="text"
                value={profileDraft.fullName}
                onChange={(e) => {
                  setProfileDraft((prev) => ({ ...prev, fullName: e.target.value }))
                  setFieldErrors((prev) => ({ ...prev, fullName: '' }))
                }}
                className={inputClass}
              />
              {fieldErrors.fullName && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Phone Number
              </label>
              <input
                type="tel"
                value={profileDraft.phone}
                onChange={(e) => {
                  setProfileDraft((prev) => ({ ...prev, phone: e.target.value }))
                  setFieldErrors((prev) => ({ ...prev, phone: '' }))
                }}
                className={inputClass}
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Gender
              </label>
              <select
                value={profileDraft.gender}
                onChange={(e) =>
                  setProfileDraft((prev) => ({ ...prev, gender: e.target.value }))
                }
                className={inputClass}
              >
                <option value="">Select gender</option>
                {genderOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Ward
              </label>
              <input
                type="text"
                value={profileDraft.ward}
                onChange={(e) =>
                  setProfileDraft((prev) => ({ ...prev, ward: e.target.value }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Locality
              </label>
              <input
                type="text"
                value={profileDraft.locality}
                onChange={(e) =>
                  setProfileDraft((prev) => ({ ...prev, locality: e.target.value }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                City
              </label>
              <input
                type="text"
                value={profileDraft.city}
                onChange={(e) =>
                  setProfileDraft((prev) => ({ ...prev, city: e.target.value }))
                }
                className={inputClass}
              />
            </div>
          </div>
        ) : (
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Full Name', profile.fullName],
              ['Email Address', profile.email],
              ['Phone Number', profile.phone],
              ['Designation', profile.designation || 'Administrator'],
              ['Department', profile.department || 'Municipal Administration'],
              ['Assigned Ward', profile.ward || 'All Wards'],
              ['City', profile.city || 'Bengaluru'],
              ['State', profile.state || 'Karnataka'],
              ['Gender', profile.gender || 'Not specified'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-gray-100 bg-gray-50/60 p-4">
                <dt className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                  {label}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-primary-ink">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </FormSection>

      <FormSection
        icon={<KeyRound className="h-5 w-5 text-primary" />}
        title="Account Security"
        description="Update your administrator password"
        action={
          <button
            type="button"
            onClick={() => {
              setChangingPassword((prev) => !prev)
              setPasswordDraft({
                currentPassword: '',
                newPassword: '',
                confirmPassword: '',
              })
              setFieldErrors({})
            }}
            className={editButtonClasses}
          >
            {changingPassword ? 'Cancel' : 'Change Password'}
          </button>
        }
      >
        {changingPassword ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Current Password
              </label>
              <input
                type="password"
                value={passwordDraft.currentPassword}
                onChange={(e) =>
                  setPasswordDraft((prev) => ({
                    ...prev,
                    currentPassword: e.target.value,
                  }))
                }
                className={inputClass}
              />
              {fieldErrors.currentPassword && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.currentPassword}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                New Password
              </label>
              <input
                type="password"
                value={passwordDraft.newPassword}
                onChange={(e) =>
                  setPasswordDraft((prev) => ({
                    ...prev,
                    newPassword: e.target.value,
                  }))
                }
                className={inputClass}
              />
              {fieldErrors.newPassword && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.newPassword}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Confirm New Password
              </label>
              <input
                type="password"
                value={passwordDraft.confirmPassword}
                onChange={(e) =>
                  setPasswordDraft((prev) => ({
                    ...prev,
                    confirmPassword: e.target.value,
                  }))
                }
                className={inputClass}
              />
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
              )}
            </div>

            <div className="flex items-end">
              <button
                type="button"
                disabled={saving}
                onClick={handleUpdatePassword}
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
              >
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-600">
            Use a strong password containing at least 8 characters with letters and numbers.
          </p>
        )}
      </FormSection>

      <FormSection
        icon={<CalendarDays className="h-5 w-5 text-primary" />}
        title="Session Metadata"
        description="System timestamps maintained by EcoWare"
      >
        <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4">
            <dt className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
              Account Created
            </dt>
            <dd className="mt-1 text-sm font-semibold text-primary-ink">
              {profile.createdAt
                ? new Date(profile.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })
                : 'Not available'}
            </dd>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4">
            <dt className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
              Last Login
            </dt>
            <dd className="mt-1 text-sm font-semibold text-primary-ink">
              {profile.lastLogin
                ? new Date(profile.lastLogin).toLocaleString('en-IN')
                : 'Not available'}
            </dd>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4">
            <dt className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
              Role Level
            </dt>
            <dd className="mt-1 text-sm font-semibold text-primary-ink">
              {profile.role}
            </dd>
          </div>
        </dl>
      </FormSection>
    </div>
  )
}

export default AdminProfile
