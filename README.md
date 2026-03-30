# Spa & Wellness Booking Management System

A single-page application for managing spa and wellness bookings across multiple outlets. Built for operations teams handling up to 2,000 bookings per day and 200 therapists per outlet.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Architecture](#architecture)
- [State Management](#state-management)
- [Performance Strategy](#performance-strategy)
- [API Integration](#api-integration)
- [Error Handling & Logging](#error-handling--logging)
- [Key Design Decisions](#key-design-decisions)
- [Assumptions](#assumptions)

---

## Overview

The system provides a real-time calendar scheduling board where operations staff can:

- View all therapist schedules for the day on a horizontal time grid
- Create, edit, cancel, and delete bookings via a slide-out drawer
- Drag and drop bookings to reschedule them across therapists and time slots
- Advance booking status (Holding → Confirmed → Check-in → Checkout → Completed)
- Filter the calendar by therapist, gender, booking status, and room resources
- Search bookings by client name or phone number

---

## Tech Stack

| Concern | Library | Version |
|---|---|---|
| UI framework | React | 19.0.0 |
| Component library | Ant Design | 6.x |
| State management | Zustand | 5.x |
| HTTP client | Axios | 1.x |
| Drag and drop | @dnd-kit/core | 6.x |
| Virtual rendering | @tanstack/react-virtual | 3.x |
| Date/time | Day.js | 1.x |
| Bundler | Create React App (Webpack 5) | 5.0.1 |

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
npm install
```

### Development

```bash
npm start
```

Opens at [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build
```

Output goes to `build/`. The bundle is minified and filenames include content hashes.

### Login credentials (demo environment)

```
Email:    react@hipster-inc.com
Password: React@123
```

The API base URL is `https://dev.natureland.hipster-virtual.com/api/v1`.

---

## Project Structure

```
src/
├── api/                        # Axios instance + one file per resource
│   ├── axiosInstance.js        # Base URL, auth interceptor, 401/500 handling
│   ├── authApi.js              # POST /login
│   ├── bookingApi.js           # All booking endpoints
│   └── therapistApi.js         # GET /therapists, /therapist-timings
│
├── components/
│   └── common/
│       ├── ErrorBoundary.js    # Class component, catches render errors
│       └── PageLoader.js       # Suspense fallback
│
├── features/
│   ├── bookings/
│   │   ├── BookingDetails.js   # Read-only booking detail panel
│   │   ├── BookingDrawer.js    # Drawer shell: view / create / edit modes
│   │   ├── BookingForm.js      # Create + edit form (Ant Design Form)
│   │   ├── CancelDeleteBookingModal.js
│   │   └── ServiceLineBlock.js # Single service line card (used in details panel)
│   │
│   ├── calendar/
│   │   ├── CalendarBoard.js    # Main grid: virtualization, DnD context
│   │   ├── CalendarFilterPanel.js
│   │   ├── TherapistColumn.js  # One column per therapist, renders booking blocks
│   │   ├── TimeGrid.js         # Sticky gutter labels + horizontal grid lines
│   │   ├── BookingBlock.js     # Individual booking card on the grid
│   │   └── DragOverlay.js      # Floating preview card while dragging
│   │
│   └── forms/                  # Reusable form field wrappers
│       ├── ClientSearch.js
│       ├── RoomSelect.js
│       ├── ServiceSelect.js
│       └── TherapistSelect.js
│
├── hooks/
│   ├── useBookings.js          # Fetches + normalises bookings; drives refresh
│   └── useDragDrop.js          # DnD event handlers + optimistic update logic
│
├── pages/
│   ├── CalendarPage.js         # Toolbar, date nav, outlet select, filter popover
│   └── LoginPage.js
│
├── store/
│   ├── useBookingStore.js      # Bookings map (id → flat item)
│   ├── useCalendarStore.js     # Date, therapists, filters, display interval
│   └── useUIStore.js           # Drawer open/mode, selected booking, global loading
│
├── utils/
│   ├── bookingDetailUtils.js   # Parse GET /booking-details response shape
│   ├── bookingPayloadUtils.js  # Build POST payload objects for create / edit
│   ├── bookingUtils.js         # Status colours, card helpers, API response parsers
│   ├── calendarFilterUtils.js  # Filter predicates + default constants
│   ├── logger.js               # Console wrapper; no-op in production
│   ├── therapistUtils.js       # Therapist response normalisation
│   └── timeUtils.js            # Time string ↔ minutes conversion
│
├── App.js                      # Auth gate + lazy route loading
├── index.js                    # React root + top-level ErrorBoundary
└── index.css                   # CSS design tokens (:root) + global styles
```

---

## Architecture

### Data flow

```
API → useBookings (hook) → useBookingStore (Zustand)
                                    ↓
                          CalendarBoard (reads map)
                                    ↓
                 bookingsByTherapist (useMemo, Map<therapistId, items[]>)
                                    ↓
                        TherapistColumn (one per visible therapist)
                                    ↓
                           BookingBlock (one per item)
```

The booking store holds a flat `Map<itemId, bookingRow>`. Every line item from every booking is a separate entry. This means the calendar grid only needs `O(1)` lookup per item and the Zustand selector only re-renders columns where something actually changed.

### Component responsibilities

| Component | Responsibility |
|---|---|
| `CalendarBoard` | Owns the two-axis virtualizer, DnD context, and therapist list derivation |
| `TherapistColumn` | Renders one column: droppable slots + positioned booking blocks |
| `BookingBlock` | Draggable card; reads display state from utils, no local state |
| `BookingDrawer` | Coordinates view / create / edit modes; owns all async submit handlers |
| `BookingDetails` | Pure display — receives `booking` prop and renders it |
| `BookingForm` | Controlled Ant Design form; all data fetching lives in `useEffect` inside the component |

### Route-level code splitting

`LoginPage` and `CalendarPage` are lazy-loaded via `React.lazy()`. The Suspense fallback is a `PageLoader` component. Each route is wrapped in an `ErrorBoundary` so a crash in the calendar does not affect the login screen.

---

## State Management

Three Zustand stores with distinct concerns:

### `useBookingStore`
Holds the authoritative flat map of all calendar items for the current day.

```
bookingsMap: Map<itemId, BookingRow>
```

Mutations: `setBookings`, `updateBooking`, `removeBooking`, `removeAllItemsForBooking`

Optimistic updates are applied immediately on drag-drop and rolled back on API failure.

### `useCalendarStore`
Everything the calendar needs to render correctly.

```
selectedDate         — current day (always a dayjs instance)
visibleTherapists    — fetched from /therapists for the selected outlet + date
filters              — gender group, booking status, resource keys, therapist subset
displayIntervalMinutes — 15 / 30 / 60 (controls slot height and grid density)
timeRange            — { start: '08:00', end: '22:00' }
bookingOutletId / bookingOutletTypeId — passed to create/edit API calls
```

### `useUIStore`
Drawer and modal state. Kept separate from domain data so UI interactions do not cause booking list re-renders.

```
drawerOpen / drawerMode ('view' | 'create' | 'edit')
selectedBookingId
pendingCreateSlot    — set when user clicks an empty time slot
drawerViewOnly       — true for cancelled bookings (hides edit actions)
globalLoading        — full-screen spinner during booking list fetch
```

---

## Performance Strategy

### Virtual rendering
`@tanstack/react-virtual` is used for **both axes** of the calendar grid:
- **Horizontal**: therapist columns (up to 200)
- **Vertical**: time slots (e.g. 56 slots at 15-min intervals for 8:00–22:00)

Only the columns and rows currently in the viewport are rendered to the DOM. The rest exist only as measured offsets.

### Stable references
- `bookingsByTherapist` is a `useMemo` that derives a `Map` from the Zustand store. Individual `TherapistColumn` components are wrapped in `React.memo`, so a booking change in column A does not re-render column B.
- All callback props passed down to `TherapistColumn` and `BookingBlock` are stable `useCallback` references.
- `CalendarFilterPanel` is wrapped in `React.memo` with `useCallback` handlers.

### Optimistic updates (drag and drop)
The local store is updated before the API call. On failure the previous state is restored and an error notification is shown. The user never waits for a round-trip before seeing the booking move.

### No unnecessary fetches
`useBookings` uses an `inFlightRef` to prevent concurrent duplicate requests. The therapist list fetch is debounced by `useEffect` dependency changes, not on every render.

---

## API Integration

Base URL: `https://dev.natureland.hipster-virtual.com/api/v1`

All requests go through a single Axios instance (`src/api/axiosInstance.js`) which:
- Reads the JWT from `localStorage` and injects `Authorization: Bearer <token>` on every request
- On **401**: clears the token and redirects to the login screen
- On **500**: shows a global error notification via Ant Design

### Booking endpoints used

| Method | Path | Used for |
|---|---|---|
| `GET` | `/bookings/outlet/booking/list` | Load day's bookings |
| `GET` | `/bookings/booking-details/:id` | Load full detail for drawer panel |
| `POST` | `/bookings/create` | Create booking (multipart FormData) |
| `POST` | `/bookings/:id` | Update booking (multipart FormData) |
| `POST` | `/bookings/item/cancel` | Cancel a booking item |
| `DELETE` | `/bookings/destroy/:id` | Permanently delete a booking |
| `POST` | `/bookings/update/payment-status` | Advance booking status |
| `GET` | `/therapists` | Fetch available therapists for date + outlet |

### Response normalisation
The API returns deeply nested objects with inconsistent shapes across endpoints. Each utility in `src/utils/` handles one extraction concern:

- `bookingUtils.extractServicesFromResponse` — handles flat arrays, category-wrapped lists, and map-like objects
- `therapistUtils.extractTherapistsFromResponse` — handles `staffs`, `therapists`, and nested `list` keys
- `bookingDetailUtils.extractBookingDetailsData` — extracts the `header` and `booking_item` groups from the detail response
- `bookingDetailUtils.mergeCalendarRowWithBookingDetails` — merges the flat calendar row with richer detail data without losing local fields

---

## Error Handling & Logging

### Error boundaries
- **Top level** (`index.js`): catches crashes before the app tree mounts
- **Route level** (`App.js`): wraps `CalendarPage` so a render error does not affect `LoginPage`

### Logger (`src/utils/logger.js`)
A thin wrapper around `console` methods. All methods are no-ops in production (`NODE_ENV === 'production'`), so no debug output leaks to end users.

```js
logger.info('BOOKING_CREATED', { id: 123 });
logger.error('DRAG_DROP_FAILED', error);
logger.warn('MISSING_ROOM', { bookingId: 456 });
```

The logger is used in:
- `ErrorBoundary.componentDidCatch`
- All `catch` blocks in hooks and API modules
- Key user action success paths (booking created, updated, cancelled)

### Async error handling pattern

Every async operation that touches the API follows this pattern:

```js
try {
  // optimistic UI update (where applicable)
  await apiCall();
  notification.success({ message: '...' });
  logger.info('ACTION_NAME', context);
} catch (error) {
  // roll back optimistic update (where applicable)
  notification.error({ description: error?.response?.data?.message || error?.message });
  logger.error('ACTION_FAILED', error);
}
```

---

## Key Design Decisions

**Flat booking store vs. nested**
The API returns bookings grouped by customer name with nested `booking_item` arrays. The `useBookings` hook flattens these into individual rows keyed by item ID. This is what makes `O(1)` calendar lookup possible and simplifies the drag-drop state updates — you only ever update one entry in the map.

**`headerHeightPx` offset in TherapistColumn**
Each `TherapistColumn` renders the therapist avatar/name at the top and time slots below it. Booking blocks and droppable slots are positioned with `top: headerHeightPx + slotIndex * slotHeightPx` so they align with the `TimeGrid` lines, which also apply the same header offset. Without this, bookings would render ~56px too high (overlapping the header).

**`setSelectedDate` accepting a function updater**
The date navigation buttons pass `(d) => d.subtract(1, 'day')` to `setSelectedDate`. The Zustand setter handles both a direct dayjs value and a functional updater, normalising the result to always be a valid dayjs instance. This prevents the `TypeError: .format is not a function` that occurs when the stored value gets corrupted.

**`buildCreateItemPayload` / `buildEditItemPayload` in utils**
The create and edit payloads share no React context — they are pure data transformations from form values to API shape. Keeping them in `bookingPayloadUtils.js` means they can be tested independently and reused (the drag-drop update in `useDragDrop` builds a compatible structure inline).

**Ant Design `variant="borderless"` selects**
The outlet and display-interval selects in the toolbar need to look like plain text, not form inputs. Using `variant="borderless"` with CSS overrides for padding and font-weight achieves the Figma design without custom components.

---

## Assumptions

- The API always returns times as naive wall-clock strings (e.g. `"2026-03-28 10:00:00"`) without a timezone suffix. These are parsed directly as local time to avoid DST shifts. ISO strings with `Z` or `±offset` are parsed via Day.js normally.
- Bookings without a `room_id` cannot be drag-dropped (the update API requires a room segment). The UI shows a warning notification instead of silently failing.
- The `booking_item` groups are keyed by customer name, which may not be unique across bookings. The flatten logic iterates all groups regardless of key.
- Only one outlet type is exposed in the current UI (`outletTypeId = 2`). The store supports changing it but the selector is not wired to a UI control.
- The `No Show` cancellation type is present in the modal UI but disabled — the backend endpoint accepts it, but the business flow is not finalised.
