
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  MapPin,
  Recycle,
  CalendarX2,
  Megaphone,
  TriangleAlert,
  LoaderCircle,
} from 'lucide-react'

import CategoryBadge from '../../components/citizen/CategoryBadge'
import CollectionCard from '../../components/citizen/CollectionCard'
import FormSection from '../../components/forms/FormSection'
import { scheduleAPI } from '../../services/api'
import { getDotColor } from '../../utils/categoryStyles'

const getStartOfWeek = (date) => {
  const start = new Date(date)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

const addDays = (date, days) => {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

// Parse date-only values as local dates to avoid timezone shifts.
const parseDate = (value) => {
  if (!value) return null

  const datePart = String(value).slice(0, 10)
  const parts = datePart.split('-').map(Number)

  if (parts.length === 3 && parts.every(Number.isFinite)) {
    const [year, month, day] = parts
    return new Date(year, month - 1, day)
  }

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const formatDate = (date, options) =>
  date.toLocaleDateString('en-IN', options)

const formatTime = (time) => {
  if (!time) return 'Time not specified'

  const match = time.match(/^(\d{1,2}):(\d{2})$/)

  if (!match) return time

  const hours = Number(match[1])
  const minutes = Number(match[2])

  if (hours > 23 || minutes > 59) return time

  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

const getScheduleCategory = (schedule) =>
  schedule.wasteType || schedule.title || 'General Waste'

const getScheduleTime = (schedule) =>
  `${formatTime(schedule.startTime)} – ${formatTime(schedule.endTime)}`

function CollectionSchedulePage() {
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [weekStart, setWeekStart] = useState(() =>
    getStartOfWeek(new Date())
  )

  const [selectedDate, setSelectedDate] = useState(() => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    return date
  })

  const [today] = useState(() => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    return date
  })

  const fetchSchedules = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await scheduleAPI.getMyLocalitySchedules()

      if (!response.success) {
        throw new Error(response.message || 'Unable to fetch schedules.')
      }

      const validSchedules = (response.schedules || [])
        .filter((schedule) => schedule.status !== 'Cancelled')
        .map((schedule) => ({
          ...schedule,
          parsedDate: parseDate(schedule.collectionDate),
        }))
        .filter((schedule) => schedule.parsedDate)

      setSchedules(validSchedules)
    } catch (err) {
      setError(err.message || 'Failed to load collection schedules.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSchedules()
  }, [fetchSchedules])

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
    [weekStart]
  )

  const isCurrentWeek =
    weekStart.toDateString() === getStartOfWeek(today).toDateString()

  const weekLabel = `${formatDate(weekDays[0], {
    day: 'numeric',
    month: 'short',
  })} – ${formatDate(weekDays[6], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`

  const getCollectionsForDate = (date) =>
    schedules
      .filter(
        (schedule) =>
          schedule.parsedDate.toDateString() === date.toDateString()
      )
      .sort((a, b) =>
        (a.startTime || '').localeCompare(b.startTime || '')
      )

  const sortedUpcomingSchedules = useMemo(
    () =>
      schedules
        .filter((schedule) => {
          const isTodayOrFuture = schedule.parsedDate >= today
          return isTodayOrFuture && schedule.status === 'Scheduled'
        })
        .sort((a, b) => {
          const dateDifference =
            a.parsedDate.getTime() - b.parsedDate.getTime()

          return dateDifference ||
            (a.startTime || '').localeCompare(b.startTime || '')
        }),
    [schedules, today]
  )

  const nextCollection = sortedUpcomingSchedules[0] || null

  const upcomingCollections = sortedUpcomingSchedules.slice(0, 6)

  const selectedDayCollections = getCollectionsForDate(selectedDate)

  const firstSchedule = schedules[0]

  const scheduleLocation = {
    ward: firstSchedule?.ward || 'Ward not available',
    locality: firstSchedule?.locality || 'Location not available',
    city: firstSchedule?.city || '',
  }

  const retry = () => fetchSchedules()

  return (
    <div className="min-h-full bg-primary-light/30">
      <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">

        <header className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-primary-ink sm:text-3xl">
              Collection Schedule
            </h1>
            <p className="mt-1 text-sm text-gray-600 sm:text-base">
              Stay informed about upcoming garbage collection in your locality.
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center gap-3 rounded-2xl border border-primary/15 bg-white px-4 py-3 shadow-sm">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light/70 text-primary-dark">
              <MapPin className="h-5 w-5" />
            </span>

            <div className="text-sm">
              <p className="font-semibold text-primary-ink">
                {scheduleLocation.ward} · {scheduleLocation.locality}
              </p>
              <p className="text-xs text-gray-500">
                Your registered collection location
              </p>
            </div>
          </div>
        </header>

        {loading ? (
          <section className="flex flex-col items-center justify-center rounded-2xl border border-primary/15 bg-white p-12 text-center">
            <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-3 text-sm text-gray-500">
              Loading your collection schedules...
            </p>
          </section>
        ) : error ? (
          <section className="rounded-2xl border border-red-200 bg-white p-10 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Try Again
            </button>
          </section>
        ) : (
          <>
            {nextCollection && (
              <section
                aria-label="Next collection highlight"
                className="overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary-ink p-6 text-white shadow-lg shadow-primary/25 sm:p-8"
              >
                <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-4">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
                      <Recycle className="h-7 w-7" />
                    </span>

                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-xl font-bold sm:text-2xl">
                          Next Collection
                        </h2>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/25">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                          Upcoming
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-primary-light">
                        Please keep your waste ready for the scheduled pickup.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:w-auto">
                    <div className="flex items-center gap-3 rounded-xl bg-white/10 p-3.5 ring-1 ring-white/20">
                      <CalendarDays className="h-5 w-5 shrink-0" />
                      <div>
                        <p className="text-xs text-primary-light">Date & Day</p>
                        <p className="text-sm font-semibold">
                          {formatDate(nextCollection.parsedDate, {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'short',
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-xl bg-white/10 p-3.5 ring-1 ring-white/20">
                      <Clock className="h-5 w-5 shrink-0" />
                      <div>
                        <p className="text-xs text-primary-light">Time</p>
                        <p className="text-sm font-semibold">
                          {getScheduleTime(nextCollection)}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white/10 p-3.5 ring-1 ring-white/20 sm:col-span-2">
                      <p className="text-xs text-primary-light">Category</p>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 ring-1 ring-white/30">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${getDotColor(
                              getScheduleCategory(nextCollection),
                              { onDark: true }
                            )}`}
                          />
                          {getScheduleCategory(nextCollection)}
                        </span>
                        <span className="text-primary-light">
                          · {nextCollection.ward}, {nextCollection.locality}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <FormSection
              icon={<CalendarDays className="h-5 w-5" />}
              title="Weekly Calendar"
              description={
                isCurrentWeek
                  ? 'This week — tap a date to see its collection details'
                  : 'Tap a date to see its collection details'
              }
            >
              <div className="rounded-xl border border-primary/10 bg-primary-light/40 p-3 sm:p-4">
                <div className="mb-3 flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => setWeekStart(addDays(weekStart, -7))}
                    aria-label="Go to previous week"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-primary-dark shadow-sm ring-1 ring-primary/10 hover:bg-primary-light"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <p className="flex items-center gap-2 text-sm font-semibold text-primary-ink">
                    {weekLabel}
                    {isCurrentWeek && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                        This Week
                      </span>
                    )}
                  </p>

                  <button
                    type="button"
                    onClick={() => setWeekStart(addDays(weekStart, 7))}
                    aria-label="Go to next week"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-primary-dark shadow-sm ring-1 ring-primary/10 hover:bg-primary-light"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {weekDays.map((date) => {
                    const isSelected =
                      date.toDateString() === selectedDate.toDateString()

                    const isToday =
                      date.toDateString() === today.toDateString()

                    const dayCollections = getCollectionsForDate(date)

                    return (
                      <button
                        key={date.toISOString()}
                        type="button"
                        onClick={() => setSelectedDate(date)}
                        aria-current={isToday ? 'date' : undefined}
                        aria-pressed={isSelected}
                        className={`flex flex-col items-center gap-1.5 rounded-lg border py-2.5 text-center transition-all sm:py-3 ${
                          isSelected
                            ? 'border-primary bg-primary text-white shadow-sm'
                            : 'border-transparent bg-white text-gray-700 hover:border-primary/30 hover:bg-primary-light/60'
                        }`}
                      >
                        <span className={`text-[10px] font-semibold uppercase ${
                          isSelected ? 'text-primary-light' : 'text-gray-400'
                        }`}>
                          {formatDate(date, { weekday: 'short' })}
                        </span>

                        <span className={`text-sm font-bold sm:text-base ${
                          isSelected
                            ? 'text-white'
                            : isToday
                              ? 'text-primary-dark'
                              : 'text-primary-ink'
                        }`}>
                          {date.getDate()}
                        </span>

                        <span className="flex h-1.5 items-center gap-0.5">
                          {dayCollections.map((entry) => (
                            <span
                              key={entry._id}
                              className={`h-1.5 w-1.5 rounded-full ${
                                isSelected
                                  ? 'bg-white'
                                  : getDotColor(getScheduleCategory(entry))
                              }`}
                            />
                          ))}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4 sm:p-5">
                <p className="text-sm font-semibold text-primary-ink">
                  {formatDate(selectedDate, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}

                  {selectedDate.toDateString() === today.toDateString() && (
                    <span className="ml-2 rounded-full bg-primary-light px-2 py-0.5 text-[10px] font-bold text-primary-dark uppercase">
                      Today
                    </span>
                  )}
                </p>

                {selectedDayCollections.length > 0 ? (
                  <ul className="mt-3 space-y-3">
                    {selectedDayCollections.map((entry) => (
                      <li
                        key={entry._id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/10 bg-white px-4 py-3"
                      >
                        <span className="flex items-center gap-2 text-sm font-semibold text-primary-ink">
                          <Clock className="h-4 w-4 text-primary" />
                          {getScheduleTime(entry)}
                        </span>

                        <CategoryBadge category={getScheduleCategory(entry)} />

                        <span className="text-xs text-gray-500">
                          {entry.ward} · {entry.locality}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="mt-3 flex flex-col items-center rounded-xl border border-dashed border-gray-300 bg-white py-6 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                      <CalendarX2 className="h-5 w-5" />
                    </span>
                    <p className="mt-2 text-sm font-semibold text-gray-700">
                      No collection scheduled
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-gray-500">
                      There are no collection schedules for this date.
                    </p>
                  </div>
                )}
              </div>
            </FormSection>

            <FormSection
              icon={<Recycle className="h-5 w-5" />}
              title="Upcoming Collections"
              description="The next scheduled pickups in your area"
            >
              {upcomingCollections.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {upcomingCollections.map((entry) => (
                    <CollectionCard
                      key={entry._id}
                      collection={{
                        id: entry._id,
                        date: entry.parsedDate,
                        category: getScheduleCategory(entry),
                        time: getScheduleTime(entry),
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 py-8 text-center">
                  <CalendarX2 className="mx-auto h-8 w-8 text-gray-400" />
                  <p className="mt-2 text-sm font-semibold text-gray-700">
                    No upcoming collections
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    No upcoming collection schedules are available for your locality.
                  </p>
                </div>
              )}
            </FormSection>

            <FormSection
              icon={<Megaphone className="h-5 w-5" />}
              title="Collection Information"
              description="Important information about your collection service"
            >
              <div className="rounded-xl border border-primary/15 bg-white p-5">
                <div className="flex items-start gap-3">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <h3 className="text-sm font-bold text-primary-ink">
                      Collection instructions
                    </h3>
                    <p className="mt-1 text-sm text-gray-600">
                      Please check the instructions attached to each collection schedule for specific pickup information.
                    </p>
                  </div>
                </div>
              </div>
            </FormSection>
          </>
        )}
      </div>
    </div>
  )
}

export default CollectionSchedulePage
