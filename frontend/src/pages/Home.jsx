
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  CheckCircle2,
  Menu,
  X,
  LogOut,
} from 'lucide-react'

function formatDateInput(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getTodayDate() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today
}

function getMaxBookingDate() {
  const today = getTodayDate()
  return formatDateInput(
    new Date(today.getFullYear(), today.getMonth() + 2, 0)
  )
}

const standardImage =
  'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=80'

const premiumImage =
  'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=900&q=80'

const timeSlots = [
  '8:00 AM - 9:00 AM',
  '9:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '12:00 PM - 1:00 PM',
  '1:00 PM - 2:00 PM',
  '2:00 PM - 3:00 PM',
  '3:00 PM - 4:00 PM',
  '4:00 PM - 5:00 PM',
  '5:00 PM - 6:00 PM',
  '6:00 PM - 7:00 PM',
  '7:00 PM - 8:00 PM',
]

const API_URL = 'https://courtease-production.up.railway.app'

function timeToMinutes(timeLabel) {
  const [time, period] = timeLabel.trim().split(' ')
  let [hours, minutes] = time.split(':').map(Number)

  if (period === 'PM' && hours !== 12) hours += 12
  if (period === 'AM' && hours === 12) hours = 0

  return hours * 60 + minutes
}

function timeLabelTo24Hour(timeLabel) {
  const [time, period] = timeLabel.trim().split(' ')
  let [hours, minutes] = time.split(':').map(Number)

  if (period === 'PM' && hours !== 12) hours += 12
  if (period === 'AM' && hours === 12) hours = 0

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

function Home() {
  const navigate = useNavigate()

  const today = getTodayDate()
  const todayString = formatDateInput(today)
  const maxBookingDate = getMaxBookingDate()

  const [selectedDate, setSelectedDate] = useState(todayString)
  const [displayedMonth, setDisplayedMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  )
  const [selectedCourt, setSelectedCourt] = useState(null)
  const [selectedTimeSlots, setSelectedTimeSlots] = useState([])
  const [showReview, setShowReview] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const [courts, setCourts] = useState([])
  const [courtsLoading, setCourtsLoading] = useState(true)
  const [courtsError, setCourtsError] = useState('')

  const [unavailableSlots, setUnavailableSlots] = useState([])
  const [availabilityLoading, setAvailabilityLoading] = useState(false)
  const [availabilityError, setAvailabilityError] = useState('')
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingMessage, setBookingMessage] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [availabilityRefresh, setAvailabilityRefresh] = useState(0)

  const [currentTime, setCurrentTime] = useState(new Date())

  // Refresh current time every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 30000)

    return () => clearInterval(timer)
  }, [])

  // Load all courts and their activation status
  // Refresh court status every 30 seconds
  useEffect(() => {
    const token = localStorage.getItem('courtease_customer_token')

    if (!token) {
      navigate('/login', { replace: true })
      return
    }

    let ignore = false

    async function loadCourts() {
      try {
        const response = await fetch(
          `${API_URL}/api/reservations/courts`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        const data = await response.json()

        if (response.status === 401) {
          localStorage.removeItem('courtease_customer_token')
          navigate('/login', { replace: true })
          return
        }

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load courts.')
        }

        if (!ignore) {
          const updatedCourts = (data.courts || []).map((court) => ({
            id: Number(court.court_id),
            name: court.court_name,
            description: court.description || `${court.court_type} badminton court`,
            type: court.court_type,
            rate: Number(court.hourly_rate),
            isActive: Number(court.is_active) === 1,
            image: court.court_type === 'Standard'
              ? standardImage
              : premiumImage,
          }))

          setCourts(updatedCourts)
          setCourtsError('')
        }
      } catch (error) {
        if (!ignore) {
          setCourtsError(error.message || 'Unable to load courts.')
        }
      } finally {
        if (!ignore) {
          setCourtsLoading(false)
        }
      }
    }

    loadCourts()

    const refreshTimer = setInterval(loadCourts, 30000)

    return () => {
      ignore = true
      clearInterval(refreshTimer)
    }
  }, [navigate])

  // Automatically deselect a court if the admin deactivates it
  useEffect(() => {
    if (!selectedCourt) return

    const latestCourt = courts.find(
      (court) => court.id === selectedCourt.id
    )

    if (latestCourt && !latestCourt.isActive) {
      setSelectedCourt(null)
      setSelectedTimeSlots([])
      setUnavailableSlots([])
      setShowReview(false)
      setBookingError('The selected court is currently unavailable.')
    }
  }, [courts, selectedCourt])

  // Automatically remove selected slots that have already started
  useEffect(() => {
    setSelectedTimeSlots((previousSlots) => {
      const validSlots = previousSlots.filter(
        (slot) => !isPastTimeSlot(slot)
      )

      if (validSlots.length !== previousSlots.length) {
        setShowReview(false)
      }

      return validSlots
    })
  }, [currentTime, selectedDate])

  // Load unavailable slots from backend
  useEffect(() => {
    if (!selectedCourt || !selectedDate) {
      setUnavailableSlots([])
      setAvailabilityError('')
      return
    }

    const token = localStorage.getItem('courtease_customer_token')

    if (!token) {
      navigate('/login', { replace: true })
      return
    }

    let ignore = false

    async function loadAvailability() {
      setAvailabilityLoading(true)
      setAvailabilityError('')
      setUnavailableSlots([])

      try {
        const response = await fetch(
          `${API_URL}/api/reservations/availability?court_id=${selectedCourt.id}&reservation_date=${selectedDate}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        const data = await response.json()

        if (response.status === 401) {
          localStorage.removeItem('courtease_customer_token')
          navigate('/login', { replace: true })
          return
        }

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load court availability.')
        }

        if (!ignore) {
          setUnavailableSlots(data.unavailableSlots || [])
        }
      } catch (error) {
        if (!ignore) {
          setAvailabilityError(error.message || 'Unable to load availability.')
        }
      } finally {
        if (!ignore) {
          setAvailabilityLoading(false)
        }
      }
    }

    loadAvailability()

    return () => {
      ignore = true
    }
  }, [selectedCourt, selectedDate, availabilityRefresh, navigate])

  // Check whether a slot has already started today
  function isPastTimeSlot(time) {
    if (selectedDate !== formatDateInput(currentTime)) {
      return false
    }

    const slotStart = timeToMinutes(time.split(' - ')[0])

    const currentMinutes =
      currentTime.getHours() * 60 + currentTime.getMinutes()

    return slotStart <= currentMinutes
  }

  // Check existing reservations
  function isTimeUnavailable(time) {
    const [slotStartLabel, slotEndLabel] = time.split(' - ')
    const slotStart = timeToMinutes(slotStartLabel)
    const slotEnd = timeToMinutes(slotEndLabel)

    return unavailableSlots.some((reservation) => {
      const bookedStart = timeToMinutes(reservation.start_time)
      const bookedEnd = timeToMinutes(reservation.end_time)

      return slotStart < bookedEnd && slotEnd > bookedStart
    })
  }

  function isSlotDisabled(time) {
    return isPastTimeSlot(time) || isTimeUnavailable(time)
  }

  function handleLogout() {
    localStorage.removeItem('courtease_customer_token')
    navigate('/login', { replace: true })
  }

  const year = displayedMonth.getFullYear()
  const month = displayedMonth.getMonth()

  const firstDayOfMonth = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const startingDay = (firstDayOfMonth.getDay() + 6) % 7

  const calendarCells = [
    ...Array(startingDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]

  const maxDate = new Date(`${maxBookingDate}T00:00:00`)

  const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1)
  const lastAllowedMonth = new Date(
    maxDate.getFullYear(),
    maxDate.getMonth(),
    1
  )

  const isPreviousMonthDisabled =
    displayedMonth.getTime() <= currentMonth.getTime()

  const isNextMonthDisabled =
    displayedMonth.getTime() >= lastAllowedMonth.getTime()

  function goToPreviousMonth() {
    if (isPreviousMonthDisabled) return
    setDisplayedMonth(new Date(year, month - 1, 1))
  }

  function goToNextMonth() {
    if (isNextMonthDisabled) return
    setDisplayedMonth(new Date(year, month + 1, 1))
  }

  function handleDateSelect(day) {
    const chosenDate = formatDateInput(new Date(year, month, day))

    if (chosenDate < formatDateInput(currentTime) || chosenDate > maxBookingDate) {
      return
    }

    setSelectedDate(chosenDate)
    setSelectedTimeSlots([])
    setShowReview(false)
    setBookingMessage('')
    setBookingError('')
  }

  function handleCourtSelect(court) {
    if (!court.isActive) return

    setSelectedCourt(court)
    setSelectedTimeSlots([])
    setShowReview(false)
    setBookingMessage('')
    setBookingError('')
  }

  function handleTimeSelect(time) {
    if (isSlotDisabled(time)) return

    const clickedIndex = timeSlots.indexOf(time)
    let updatedSlots

    if (selectedTimeSlots.includes(time)) {
      const selectedIndexes = selectedTimeSlots.map(
        (slot) => timeSlots.indexOf(slot)
      )

      const firstIndex = Math.min(...selectedIndexes)

      updatedSlots = selectedTimeSlots.filter((slot) => {
        return timeSlots.indexOf(slot) < clickedIndex
      })

      if (clickedIndex === firstIndex) {
        updatedSlots = selectedTimeSlots.filter((slot) => {
          return timeSlots.indexOf(slot) > clickedIndex
        })
      }
    } else {
      updatedSlots = [...selectedTimeSlots, time].sort(
        (a, b) => timeSlots.indexOf(a) - timeSlots.indexOf(b)
      )

      const indexes = updatedSlots.map(
        (slot) => timeSlots.indexOf(slot)
      )

      const isConsecutive = indexes.every(
        (index, i) => i === 0 || index === indexes[i - 1] + 1
      )

      if (!isConsecutive) {
        alert('Please select consecutive time slots only.')
        return
      }
    }

    setSelectedTimeSlots(updatedSlots)
    setShowReview(false)
  }

  function handleReview() {
    if (
      !selectedDate ||
      !selectedCourt ||
      !selectedCourt.isActive ||
      selectedTimeSlots.length === 0 ||
      selectedTimeSlots.some((slot) => isSlotDisabled(slot))
    ) {
      return
    }

    setShowReview(true)
  }

  async function handleConfirmReservation() {
    if (
      !selectedDate ||
      !selectedCourt ||
      !selectedCourt.isActive ||
      selectedTimeSlots.length === 0 ||
      bookingLoading ||
      selectedTimeSlots.some((slot) => isSlotDisabled(slot))
    ) {
      setShowReview(false)
      setBookingError('One or more selected time slots are no longer available. Please select another time.')
      return
    }

    const token = localStorage.getItem('courtease_customer_token')

    if (!token) {
      navigate('/login', { replace: true })
      return
    }

    const startTime = timeLabelTo24Hour(selectedStartTime)
    const endTime = timeLabelTo24Hour(selectedEndTime)

    setBookingLoading(true)
    setBookingError('')
    setBookingMessage('')

    try {
      const response = await fetch(`${API_URL}/api/reservations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          court_id: selectedCourt.id,
          reservation_date: selectedDate,
          start_time: startTime,
          end_time: endTime,
        }),
      })

      const data = await response.json()

      if (response.status === 401) {
        localStorage.removeItem('courtease_customer_token')
        navigate('/login', { replace: true })
        return
      }

      if (!response.ok) {
        throw new Error(data.message || 'Reservation could not be submitted.')
      }

      setBookingMessage(
        data.message || 'Reservation submitted successfully! Your booking is pending confirmation.'
      )

      setSelectedTimeSlots([])
      setShowReview(false)
      setAvailabilityRefresh((current) => current + 1)
    } catch (error) {
      setBookingError(error.message || 'Something went wrong. Please try again.')
    } finally {
      setBookingLoading(false)
    }
  }

  const formattedSelectedDate = new Date(
    `${selectedDate}T00:00:00`
  ).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  const formattedMonth = displayedMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const selectedStartTime =
    selectedTimeSlots.length > 0
      ? selectedTimeSlots[0].split(' - ')[0]
      : ''

  const selectedEndTime =
    selectedTimeSlots.length > 0
      ? selectedTimeSlots[selectedTimeSlots.length - 1].split(' - ')[1]
      : ''

  const totalHours = selectedTimeSlots.length

  const totalRate = selectedCourt
    ? selectedCourt.rate * totalHours
    : 0

  return (
    <div className="min-h-screen bg-[#f7f8f6] text-[#202820]">

      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
          <a href="#" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#245c43] text-white">
              <CalendarDays size={21} />
            </div>
            <span className="text-xl font-bold tracking-tight">
              Court<span className="text-[#357653]">Ease</span>
            </span>
          </a>

          <div className="hidden items-center gap-8 md:flex">
            <a href="#home" className="nav-link">Home</a>
            <a href="#courts" className="nav-link">Courts</a>
            <a href="#booking" className="nav-link">Book a Court</a>
            <button onClick={() => navigate('/my-reservations')} className="nav-link">
              My Reservations
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-lg bg-[#245c43] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#194a36]"
            >
              <LogOut size={17} />
              Logout
            </button>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-lg p-2 text-gray-700 hover:bg-gray-100 md:hidden"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-gray-100 bg-white px-5 py-4 md:hidden">
            <div className="flex flex-col gap-4">
              <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
              <a href="#courts" onClick={() => setMenuOpen(false)}>Courts</a>
              <a href="#booking" onClick={() => setMenuOpen(false)}>Book a Court</a>
              <button
                onClick={() => {
                  setMenuOpen(false)
                  navigate('/my-reservations')
                }}
                className="text-left font-semibold text-[#245c43]"
              >
                My Reservations
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 text-left font-semibold text-[#245c43]"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* HERO */}
      <section id="home" className="hero-section">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:px-8 md:py-24">
          <div>
            <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#e7f1e9] px-4 py-2 text-sm font-semibold text-[#245c43]">
              <span className="h-2 w-2 rounded-full bg-[#357653]" />
              Your game starts here
            </span>

            <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight md:text-6xl">
              Book your court.
              <span className="block text-[#357653]">Play your game.</span>
            </h1>

            <p className="mt-5 max-w-lg text-base leading-7 text-gray-600 md:text-lg">
              Reserve your badminton court with ease. Choose your preferred
              date, select an available court, and get ready to play.
            </p>

            <a href="#booking" className="primary-button mt-8 inline-flex">
              Book a Court
              <ChevronRight size={19} />
            </a>
          </div>

          <div className="hero-image">
            <img src={standardImage} alt="Badminton court" />
          </div>
        </div>
      </section>

      {/* BOOKING SECTION */}
      <main id="booking" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 md:px-8">
        <div className="mb-10">
          <p className="section-label">RESERVATION</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">
            Book your badminton court
          </h2>
          <p className="mt-3 max-w-2xl text-gray-600">
            Select your preferred date, court, and available time slots
            to make your reservation.
          </p>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-8">

            {/* DATE CALENDAR */}
            <section className="booking-card">
              <div className="mb-6 flex items-center gap-3">
                <div className="icon-box"><CalendarDays size={21} /></div>
                <div>
                  <h3 className="text-lg font-bold">Choose a date</h3>
                  <p className="text-sm text-gray-500">Select your preferred booking date</p>
                </div>
              </div>

              <div className="calendar-container">
                <div className="mb-6 flex items-center justify-between">
                  <h4 className="text-lg font-bold">{formattedMonth}</h4>
                  <div className="flex gap-2">
                    <button onClick={goToPreviousMonth} disabled={isPreviousMonthDisabled} className="calendar-nav" aria-label="Previous month">
                      <ChevronLeft size={20} />
                    </button>
                    <button onClick={goToNextMonth} disabled={isNextMonthDisabled} className="calendar-nav" aria-label="Next month">
                      <ChevronRight size={20} />
                    </button>
                  </div>
                </div>

                <div className="calendar-grid mb-3">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                    <div key={day} className="calendar-weekday">{day}</div>
                  ))}
                </div>

                <div className="calendar-grid">
                  {calendarCells.map((day, index) => {
                    if (day === null) return <div key={`empty-${index}`} />

                    const dateString = formatDateInput(new Date(year, month, day))
                    const isDisabled = dateString < formatDateInput(currentTime) || dateString > maxBookingDate
                    const isSelected = dateString === selectedDate
                    const isToday = dateString === formatDateInput(currentTime)

                    return (
                      <button
                        key={dateString}
                        onClick={() => handleDateSelect(day)}
                        disabled={isDisabled}
                        className={`calendar-day ${isSelected ? 'calendar-day-selected' : ''} ${isToday && !isSelected ? 'calendar-day-today' : ''} ${isDisabled ? 'calendar-day-disabled' : ''}`}
                        aria-label={dateString}
                        aria-pressed={isSelected}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500">
                  <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#245c43]" />Selected date</span>
                  <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2 border-[#357653]" />Today</span>
                  <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-gray-200" />Unavailable</span>
                </div>

                <div className="mt-5 rounded-xl bg-[#f2f6f2] p-4 text-sm text-[#45634e]">
                  <p className="font-semibold">Booking period</p>
                  <p className="mt-1">
                    You can book from today until{' '}
                    <strong>
                      {maxDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </strong>.
                  </p>
                </div>
              </div>

              <p className="mt-5 text-sm text-gray-500">
                Selected date: <span className="font-semibold text-[#245c43]">{formattedSelectedDate}</span>
              </p>
            </section>

            {/* COURT SELECTION */}
            <section id="courts" className="booking-card scroll-mt-24">
              <div className="mb-6 flex items-center gap-3">
                <div className="icon-box"><MapPin size={21} /></div>
                <div>
                  <h3 className="text-lg font-bold">Choose a court</h3>
                  <p className="text-sm text-gray-500">Select your preferred badminton court</p>
                </div>
              </div>

              {courtsLoading && (
                <p className="mb-4 text-sm text-gray-500">
                  Loading courts...
                </p>
              )}

              {courtsError && (
                <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {courtsError}
                </p>
              )}

              {!courtsLoading && !courtsError && courts.length === 0 && (
                <p className="rounded-xl bg-gray-50 p-6 text-center text-sm text-gray-500">
                  No courts are currently available.
                </p>
              )}

              {['Standard', 'Premium'].map((type) => (
                <div key={type} className={type === 'Standard' ? 'mb-8' : ''}>
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold">{type} Courts</h4>
                      <p className="text-xs text-gray-500">
                        {type === 'Standard' ? 'Courts 1–5' : 'Courts 6–10'}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-[#245c43]">
                      ₱{type === 'Standard' ? 200 : 250} / hour
                    </span>
                  </div>

                  <div className="court-scroll">
                    {courts.filter((court) => court.type === type).map((court) => (
                      <button
                        key={court.id}
                        type="button"
                        onClick={() => handleCourtSelect(court)}
                        disabled={!court.isActive || courtsLoading || Boolean(courtsError)}
                        className={`court-card court-scroll-item text-left ${
                          selectedCourt?.id === court.id ? 'court-card-selected' : ''
                        } ${
                          !court.isActive
                            ? 'cursor-not-allowed opacity-50 grayscale'
                            : ''
                        }`}
                      >
                        <div className="relative">
                          <img
                            src={court.image}
                            alt={`${type} badminton court`}
                            className="h-32 w-full rounded-xl object-cover"
                          />

                          {!court.isActive && (
                            <span className="absolute right-2 top-2 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white">
                              Unavailable
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <h4 className="font-bold">{court.name}</h4>

                          {selectedCourt?.id === court.id && court.isActive && (
                            <CheckCircle2 size={20} className="text-[#357653]" />
                          )}
                        </div>

                        <p className="mt-2 text-xs text-gray-500">
                          {court.description}
                        </p>

                        <p className={`mt-2 text-xs font-semibold ${
                          court.isActive ? 'text-[#357653]' : 'text-red-600'
                        }`}>
                          {court.isActive ? 'Available for booking' : 'Currently unavailable'}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            {/* TIME SELECTION */}
            <section className="booking-card">
              <div className="mb-6 flex items-center gap-3">
                <div className="icon-box"><Clock size={21} /></div>
                <div>
                  <h3 className="text-lg font-bold">Choose time slots</h3>
                  <p className="text-sm text-gray-500">Select consecutive hours for your reservation</p>
                </div>
              </div>

              {!selectedCourt ? (
                <div className="rounded-xl bg-gray-50 p-6 text-center text-sm text-gray-500">
                  Please select a court first to continue.
                </div>
              ) : (
                <>
                  {availabilityLoading && (
                    <p className="mb-4 text-sm text-gray-500">Checking available time slots...</p>
                  )}

                  {availabilityError && (
                    <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{availabilityError}</p>
                  )}

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {timeSlots.map((time) => {
                      const isSelected = selectedTimeSlots.includes(time)
                      const isPast = isPastTimeSlot(time)
                      const isReserved = isTimeUnavailable(time)
                      const isDisabled = isPast || isReserved

                      return (
                        <button
                          key={time}
                          onClick={() => handleTimeSelect(time)}
                          disabled={isDisabled || availabilityLoading || Boolean(availabilityError)}
                          className={`time-slot ${
                            isSelected ? 'time-slot-selected' : ''
                          } ${
                            isDisabled
                              ? 'cursor-not-allowed bg-gray-200 text-gray-400 opacity-60 line-through'
                              : ''
                          }`}
                          title={
                            isPast
                              ? 'This time slot has already started'
                              : isReserved
                                ? 'Already reserved'
                                : ''
                          }
                        >
                          {time}
                          {isDisabled && (
                            <span className="mt-1 block text-xs no-underline">
                              {isPast ? 'Past / Ongoing' : 'Unavailable'}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-4 text-xs text-gray-500">
                    <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-[#245c43]" />Selected</span>
                    <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-gray-200" />Unavailable / Past time</span>
                  </div>

                  <p className="mt-4 text-sm text-gray-500">
                    Selected duration: <strong className="text-[#245c43]">{totalHours} hour(s)</strong>
                  </p>
                  <p className="mt-1 text-xs text-gray-400">Select consecutive time slots only.</p>
                </>
              )}
            </section>
          </div>

          {/* RESERVATION SUMMARY */}
          <aside className="booking-card lg:sticky lg:top-24">
            <h3 className="text-lg font-bold">Reservation summary</h3>
            <p className="mt-1 text-sm text-gray-500">Review your selected details</p>

            <div className="my-6 space-y-5">
              <div>
                <p className="summary-label">DATE</p>
                <p className="summary-value">{formattedSelectedDate}</p>
              </div>
              <div>
                <p className="summary-label">COURT</p>
                <p className="summary-value">{selectedCourt ? `${selectedCourt.name} (${selectedCourt.type})` : 'Not selected'}</p>
              </div>
              <div>
                <p className="summary-label">TIME</p>
                <p className="summary-value">
                  {selectedTimeSlots.length > 0 ? `${selectedStartTime} - ${selectedEndTime}` : 'Not selected'}
                </p>
              </div>
              <div>
                <p className="summary-label">DURATION</p>
                <p className="summary-value">{totalHours} hour(s)</p>
              </div>
              <div className="border-t border-dashed border-gray-200 pt-5">
                <p className="summary-label">TOTAL RATE</p>
                <p className="text-2xl font-bold text-[#245c43]">₱{totalRate.toLocaleString('en-PH')}</p>
                <p className="mt-1 text-xs text-gray-500">
                  {totalHours} hour(s) × ₱{selectedCourt?.rate || 0}
                </p>
              </div>
            </div>

            <button
              onClick={handleReview}
              disabled={!selectedCourt || !selectedCourt.isActive || selectedTimeSlots.length === 0 || selectedTimeSlots.some((slot) => isSlotDisabled(slot))}
              className="primary-button w-full justify-center disabled:cursor-not-allowed disabled:opacity-40"
            >
              Review Reservation <ChevronRight size={19} />
            </button>

            {showReview && (
              <div className="mt-5 rounded-xl border border-[#cfe3d3] bg-[#f2f8f3] p-4">
                <div className="flex items-center gap-2 font-semibold text-[#245c43]">
                  <CheckCircle2 size={19} />
                  Details ready for review
                </div>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  Please check your selected date, court, and time before submitting your reservation.
                </p>
                <button
                  onClick={handleConfirmReservation}
                  disabled={bookingLoading || availabilityLoading}
                  className="primary-button mt-4 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {bookingLoading ? 'Submitting...' : 'Confirm Reservation'}
                </button>
              </div>
            )}

            {bookingMessage && (
              <p className="mt-4 rounded-xl bg-[#edf7ef] p-3 text-sm leading-6 text-[#245c43]">{bookingMessage}</p>
            )}

            {bookingError && (
              <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-700">{bookingError}</p>
            )}

            <p className="mt-4 text-center text-xs leading-5 text-gray-400">
              Reservations are submitted as pending and will require confirmation.
            </p>
          </aside>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="mt-10 bg-[#1e392b] px-5 py-8 text-center text-sm text-white md:px-8">
        <p className="font-bold">Court<span className="text-[#a8d5b5]">Ease</span></p>
        <p className="mt-2 text-white/60">Making badminton court reservations easier.</p>
        <p className="mt-4 text-xs text-white/40">
          © {new Date().getFullYear()} CourtEase. All rights reserved.
        </p>
      </footer>
    </div>
  )
}

export default Home
