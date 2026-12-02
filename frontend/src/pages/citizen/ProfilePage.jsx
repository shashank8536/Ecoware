
import { useEffect, useState } from 'react'
import {
  BadgeCheck,
  CalendarDays,
  KeyRound,
  Pencil,
  Save,
  ShieldCheck,
  User,
  X,
  LoaderCircle,
} from 'lucide-react'

import FormSection from '../../components/forms/FormSection'
import { authAPI } from '../../services/api'

const genderOptions = ['Male', 'Female', 'Other', 'Prefer not to say']

const emptyProfile = {
  fullName: '',
  email: '',
  phone: '',
  gender: '',
  houseStreet: '',
  locality: '',
  city: '',
  state: '',
  pinCode: '',
  ward: '',
  citizenId: '',
  emailVerified: false,
  createdAt: '',
  lastLogin: '',
}

const inputClass =
  'w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'

const editButtonClasses =
  'flex items-center gap-1.5 rounded-lg border border-primary/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-primary-dark hover:bg-primary-light'

const cancelButtonClasses =
  'flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50'

function ProfilePage() {
  const [profile, setProfile] = useState(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const [editingPersonal, setEditingPersonal] = useState(false)
  const [editingAddress, setEditingAddress] = useState(false)

  const [personalDraft, setPersonalDraft] = useState({})
  const [addressDraft, setAddressDraft] = useState({})

  const [passwordDraft, setPasswordDraft] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const [changingPassword, setChangingPassword] = useState(false)

  const [fieldErrors, setFieldErrors] = useState({})

  const showToast = (message) => {
    setToast(message)
    setTimeout(() => setToast(''), 4000)
  }

  const loadProfile = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await authAPI.getMe()

      if (!response.success || !response.user) {
        throw new Error(response.message || 'Unable to load profile.')
      }

      setProfile({
        ...emptyProfile,
        ...response.user,
      })
    } catch (err) {
      setError(err.message || 'Failed to load your profile.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
  }, [])

  const initials = (profile.fullName || 'Citizen')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const startPersonalEdit = () => {
    setPersonalDraft({
      fullName: profile.fullName,
      phone: profile.phone,
      gender: profile.gender || '',
    })
    setFieldErrors({})
    setEditingPersonal(true)
  }

  const startAddressEdit = () => {
    setAddressDraft({
      houseStreet: profile.houseStreet || '',
      locality: profile.locality || '',
      city: profile.city || '',
      state: profile.state || '',
      pinCode: profile.pinCode || '',
    })
    setFieldErrors({})
    setEditingAddress(true)
  }

  const handleDraftChange = (e, setter) => {
    const { name, value } = e.target
    setter((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const savePersonal = async () => {
    const errors = {}

    if (!personalDraft.fullName.trim()) {
      errors.fullName = 'Full name is required.'
    }

    if (!/^[0-9+\-\s()]{10,15}$/.test(personalDraft.phone.trim())) {
      errors.phone = 'Enter a valid phone number.'
    }

    setFieldErrors(errors)

    if (Object.keys(errors).length) return

    try {
      setSaving(true)

      const response = await authAPI.updateProfile({
        fullName: personalDraft.fullName.trim(),
        phone: personalDraft.phone.trim(),
        gender: personalDraft.gender,
      })

      if (!response.success || !response.user) {
        throw new Error(response.message || 'Profile update failed.')
      }

      setProfile((prev) => ({ ...prev, ...response.user }))
      setEditingPersonal(false)
      showToast('Personal information updated successfully.')
    } catch (err) {
      showToast(err.message || 'Could not update personal information.')
    } finally {
      setSaving(false)
    }
  }

  const saveAddress = async () => {
    const errors = {}

    if (!addressDraft.locality.trim()) {
      errors.locality = 'Locality is required.'
    }

    if (!addressDraft.city.trim()) {
      errors.city = 'City is required.'
    }

    if (
      addressDraft.pinCode &&
      !/^\d{6}$/.test(addressDraft.pinCode.trim())
    ) {
      errors.pinCode = 'Enter a valid 6-digit PIN code.'
    }

    setFieldErrors(errors)

    if (Object.keys(errors).length) return

    try {
      setSaving(true)

      const response = await authAPI.updateProfile({
        houseStreet: addressDraft.houseStreet.trim(),
        locality: addressDraft.locality.trim(),
        city: addressDraft.city.trim(),
        state: addressDraft.state.trim(),
        pinCode: addressDraft.pinCode.trim(),
      })

      if (!response.success || !response.user) {
        throw new Error(response.message || 'Address update failed.')
      }

      setProfile((prev) => ({ ...prev, ...response.user }))
      setEditingAddress(false)
      showToast('Address information updated successfully.')
    } catch (err) {
      showToast(err.message || 'Could not update address.')
    } finally {
      setSaving(false)
    }
  }

  const updatePassword = async () => {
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
        'Password must contain at least 8 characters, letters and numbers.'
    }

    if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }

    setFieldErrors(errors)

    if (Object.keys(errors).length) return

    try {
      setSaving(true)

      const response = await authAPI.changePassword({
        currentPassword,
        newPassword,
      })

      if (!response.success) {
        throw new Error(response.message || 'Password update failed.')
      }

      setPasswordDraft({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })

      setFieldErrors({})
      setChangingPassword(false)
      showToast('Password changed successfully.')
    } catch (err) {
      showToast(err.message || 'Could not change password.')
    } finally {
      setSaving(false)
    }
  }

  const renderInput = (
    label,
    name,
    value,
    onChange,
    options = {}
  ) => (
    <div>
      <label
        htmlFor={name}
        className="mb-1.5 block text-sm font-medium text-gray-700"
      >
        {label}
      </label>

      <input
        id={name}
        name={name}
        type={options.type || 'text'}
        value={value || ''}
        onChange={onChange}
        placeholder={options.placeholder || `Enter ${label.toLowerCase()}`}
        maxLength={options.maxLength}
        autoComplete={options.autoComplete}
        className={inputClass}
      />

      {fieldErrors[name] && (
        <p className="mt-1 text-xs text-red-600">
          {fieldErrors[name]}
        </p>
      )}
    </div>
  )

  if (loading) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center gap-3">
        <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-gray-500">Loading your profile...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="m-6 rounded-xl border border-red-200 bg-white p-8 text-center">
        <p className="text-sm text-red-600">{error}</p>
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

  const accountDetails = [
    {
      label: 'Citizen ID',
      value: profile.citizenId || 'Not assigned',
    },
    {
      label: 'Account Created',
      value: profile.createdAt
        ? new Date(profile.createdAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : 'Not available',
    },
    {
      label: 'Last Login',
      value: profile.lastLogin
        ? new Date(profile.lastLogin).toLocaleString('en-IN')
        : 'Not available',
    },
    {
      label: 'Email Verification',
      value: profile.emailVerified ? 'Verified' : 'Not verified',
    },
    {
      label: 'Account Type',
      value: profile.role || 'CITIZEN',
    },
  ]

  return (
    <div className="min-h-full bg-primary-light/30">
      <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">

        {/* Profile header */}
        <section className="rounded-2xl border border-primary/15 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-primary-light text-2xl font-bold text-primary-dark ring-4 ring-primary/15">
              {initials}
            </div>

            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-primary-ink sm:text-3xl">
                {profile.fullName || 'Citizen'}
              </h1>

              <p className="mt-1 text-sm text-gray-600">
                {profile.email}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="rounded-lg bg-primary-light/70 px-2.5 py-1 font-mono text-xs font-semibold text-primary-dark">
                  {profile.citizenId || 'Citizen ID pending'}
                </span>

                {profile.emailVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary-dark">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Email Verified
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={startPersonalEdit}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark sm:ml-auto"
            >
              <Pencil className="h-4 w-4" />
              Edit Profile
            </button>
          </div>
        </section>

        {/* Personal information */}
        <FormSection
          icon={<User className="h-5 w-5" />}
          title="Personal Information"
          description="Your identity details used across the citizen portal"
          action={
            editingPersonal ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPersonal(false)}
                  className={cancelButtonClasses}
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={savePersonal}
                  className={editButtonClasses}
                >
                  <Save className="h-3.5 w-3.5" /> Save
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startPersonalEdit}
                className={editButtonClasses}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
            )
          }
        >
          <div className="grid gap-5 sm:grid-cols-2">
            {editingPersonal ? (
              <>
                {renderInput(
                  'Full Name',
                  'fullName',
                  personalDraft.fullName,
                  (e) => handleDraftChange(e, setPersonalDraft),
                  { autoComplete: 'name' }
                )}

                <div>
                  <p className="mb-1.5 text-sm font-medium text-gray-700">
                    Email Address
                  </p>
                  <p className="text-sm text-gray-800">{profile.email}</p>
                  <p className="mt-1 text-xs text-gray-400">
                    Email cannot be changed here.
                  </p>
                </div>

                {renderInput(
                  'Mobile Number',
                  'phone',
                  personalDraft.phone,
                  (e) => handleDraftChange(e, setPersonalDraft),
                  { type: 'tel', autoComplete: 'tel' }
                )}

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Gender (optional)
                  </label>
                  <select
                    name="gender"
                    value={personalDraft.gender || ''}
                    onChange={(e) => handleDraftChange(e, setPersonalDraft)}
                    className={inputClass}
                  >
                    <option value="">Select gender</option>
                    {genderOptions.map((gender) => (
                      <option key={gender} value={gender}>
                        {gender}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <p className="text-sm font-medium text-gray-700">Full Name</p>
                  <p className="mt-1 text-sm text-gray-800">{profile.fullName}</p>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-700">Email Address</p>
                  <p className="mt-1 text-sm text-gray-800">{profile.email}</p>
                  <p className="mt-1 text-xs text-gray-400">
                    Verification managed by the municipality.
                  </p>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-700">Mobile Number</p>
                  <p className="mt-1 text-sm text-gray-800">{profile.phone || 'Not provided'}</p>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-700">Gender</p>
                  <p className="mt-1 text-sm text-gray-800">{profile.gender || 'Not specified'}</p>
                </div>
              </>
            )}
          </div>
        </FormSection>

        {/* Address information */}
        <FormSection
          icon={<ShieldCheck className="h-5 w-5" />}
          title="Address Information"
          description="Where your collection and complaint services apply"
          action={
            editingAddress ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAddress(false)}
                  className={cancelButtonClasses}
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={saveAddress}
                  className={editButtonClasses}
                >
                  <Save className="h-3.5 w-3.5" /> Save
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startAddressEdit}
                className={editButtonClasses}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
            )
          }
        >
          <div className="grid gap-5 sm:grid-cols-2">
            {editingAddress ? (
              <>
                <div className="sm:col-span-2">
                  {renderInput(
                    'House / Street Address',
                    'houseStreet',
                    addressDraft.houseStreet,
                    (e) => handleDraftChange(e, setAddressDraft)
                  )}
                </div>

                {renderInput(
                  'Locality',
                  'locality',
                  addressDraft.locality,
                  (e) => handleDraftChange(e, setAddressDraft)
                )}

                {renderInput(
                  'PIN Code',
                  'pinCode',
                  addressDraft.pinCode,
                  (e) => handleDraftChange(e, setAddressDraft),
                  { maxLength: 6 }
                )}

                {renderInput(
                  'City',
                  'city',
                  addressDraft.city,
                  (e) => handleDraftChange(e, setAddressDraft)
                )}

                {renderInput(
                  'State',
                  'state',
                  addressDraft.state,
                  (e) => handleDraftChange(e, setAddressDraft)
                )}
              </>
            ) : (
              <>
                {[
                  ['House / Street Address', profile.houseStreet],
                  ['Locality', profile.locality],
                  ['PIN Code', profile.pinCode],
                  ['City', profile.city],
                  ['State', profile.state],
                  ['Ward Number', profile.ward],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-sm font-medium text-gray-700">{label}</p>
                    <p className="mt-1 text-sm text-gray-800">
                      {value || 'Not provided'}
                    </p>
                  </div>
                ))}
              </>
            )}
          </div>
          <p className="mt-4 text-xs text-gray-400">
            Your ward is currently assigned by the municipality.
          </p>
        </FormSection>

        {/* Password */}
        <FormSection
          icon={<KeyRound className="h-5 w-5" />}
          title="Account Security"
          description="Keep your account protected with a strong password"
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
            <div className="grid gap-5 sm:grid-cols-2">
              {renderInput(
                'Current Password',
                'currentPassword',
                passwordDraft.currentPassword,
                (e) => handleDraftChange(e, setPasswordDraft),
                { type: 'password', autoComplete: 'current-password' }
              )}

              {renderInput(
                'New Password',
                'newPassword',
                passwordDraft.newPassword,
                (e) => handleDraftChange(e, setPasswordDraft),
                { type: 'password', autoComplete: 'new-password' }
              )}

              {renderInput(
                'Confirm New Password',
                'confirmPassword',
                passwordDraft.confirmPassword,
                (e) => handleDraftChange(e, setPasswordDraft),
                { type: 'password', autoComplete: 'new-password' }
              )}

              <div className="flex items-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={updatePassword}
                  className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
                >
                  {saving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-600">
              Change your password regularly to keep your account secure.
            </p>
          )}
        </FormSection>

        {/* Account information */}
        <FormSection
          icon={<CalendarDays className="h-5 w-5" />}
          title="Account Information"
          description="Details maintained by the municipal system"
        >
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {accountDetails.map((detail) => (
              <div
                key={detail.label}
                className="rounded-xl border border-gray-100 bg-gray-50/60 p-4"
              >
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {detail.label}
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-primary-ink">
                  {detail.value}
                </dd>
              </div>
            ))}
          </dl>
        </FormSection>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 rounded-xl bg-primary-ink px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  )
}

export default ProfilePage
