import React, { useCallback, useMemo, useRef } from "react";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useVirtualizer } from "@tanstack/react-virtual";

import { useCalendarStore } from "../../store/useCalendarStore";
import { useBookingStore } from "../../store/useBookingStore";
import { useUIStore } from "../../store/useUIStore";
import TherapistColumn from "./TherapistColumn";
import { TimeGridLines, TimeGridGutter } from "./TimeGrid";
import { getTherapistId } from "../../utils/bookingUtils";
import {
  DEFAULT_CALENDAR_FILTERS,
  filterBookingsForCalendar,
  filterTherapistsBySelection,
  therapistPassesGender,
} from "../../utils/calendarFilterUtils";
import DragPreview from "./DragOverlay";
import useDragDrop from "../../hooks/useDragDrop";

const SLOT_HEIGHT_PX = 30;
const THERAPIST_COL_WIDTH_PX = 168;
const GUTTER_WIDTH_PX = 56;
const HEADER_HEIGHT_PX = 56;
const THERAPIST_COUNT_FALLBACK = 200;

function parseTimeToMinutes(timeStr) {
  const [hh, mm] = String(timeStr)
    .split(":")
    .map((v) => Number(v));
  return hh * 60 + mm;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

export default function CalendarBoard({
  height = "calc(100vh - 96px)",
  customerSearch = "",
}) {
  const displayIntervalMinutes =
    useCalendarStore((s) => s.displayIntervalMinutes) || 15;
  const calendarFilters = useCalendarStore((s) => s.filters);
  const { activeBooking, onDragStart, onDragCancel, onDragEnd } = useDragDrop({
    slotIntervalMinutes: displayIntervalMinutes,
  });
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );
  const timeRange = useCalendarStore((s) => s.timeRange);
  const visibleTherapistsFromStore = useCalendarStore(
    (s) => s.visibleTherapists,
  );
  const bookingsMap = useBookingStore((s) => s.bookingsMap);
  const pendingCreateSlot = useUIStore((s) => s.pendingCreateSlot);
  const setPendingCreateSlot = useUIStore((s) => s.setPendingCreateSlot);
  const setDrawerOpen = useUIStore((s) => s.setDrawerOpen);
  const setDrawerMode = useUIStore((s) => s.setDrawerMode);
  const setSelectedBookingId = useUIStore((s) => s.setSelectedBookingId);
  const setDrawerViewOnly = useUIStore((s) => s.setDrawerViewOnly);

  const handleEmptySlotClick = useCallback(
    ({ therapistId, therapistName, slotStartMinutes }) => {
      setPendingCreateSlot({
        therapistId: Number(therapistId),
        therapistName: therapistName || "",
        startMinutes: slotStartMinutes,
        durationMinutes: 60,
      });
      setSelectedBookingId(null);
      setDrawerViewOnly(false);
      setDrawerMode("create");
      setDrawerOpen(true);
    },
    [
      setDrawerOpen,
      setDrawerMode,
      setPendingCreateSlot,
      setSelectedBookingId,
      setDrawerViewOnly,
    ],
  );

  const mergedFilters = useMemo(
    () => ({ ...DEFAULT_CALENDAR_FILTERS, ...calendarFilters }),
    [calendarFilters],
  );

  const bookingsByTherapist = useMemo(() => {
    const map = new Map();
    if (!(bookingsMap instanceof Map)) return map;
    for (const booking of bookingsMap.values()) {
      const therapistId = getTherapistId(booking);
      if (therapistId == null) continue;
      const key = therapistId;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(booking);
    }
    return map;
  }, [bookingsMap]);

  const therapists = useMemo(() => {
    let list = [];

    if (
      Array.isArray(visibleTherapistsFromStore) &&
      visibleTherapistsFromStore.length > 0
    ) {
      list = visibleTherapistsFromStore;
    } else {
      const fromBookings = Array.from(bookingsByTherapist.keys());
      if (fromBookings.length > 0) {
        list = fromBookings
          .slice(0, THERAPIST_COUNT_FALLBACK)
          .map((id, idx) => {
            const gender = (idx + Number(id)) % 2 === 0 ? "female" : "male";
            return {
              id,
              name: `Therapist ${id}`,
              gender,
              genderLabel: gender === "female" ? "Female" : "Male",
              displayNumber: Number(id) % 1000,
            };
          });
      } else {
        list = Array.from({ length: THERAPIST_COUNT_FALLBACK }, (_, i) => {
          const gender = i % 2 === 0 ? "male" : "female";
          return {
            id: i + 1,
            name: `Therapist ${i + 1}`,
            gender,
            genderLabel: gender === "female" ? "Female" : "Male",
            displayNumber: i + 1,
          };
        });
      }
    }

    list = list.filter((t) =>
      therapistPassesGender(t, mergedFilters.genderGroup),
    );
    list = filterTherapistsBySelection(list, mergedFilters.therapistIds);
    return list;
  }, [
    visibleTherapistsFromStore,
    bookingsByTherapist,
    mergedFilters.genderGroup,
    mergedFilters.therapistIds,
  ]);

  const { startMinutes, totalSlots } = useMemo(() => {
    const start = parseTimeToMinutes(timeRange?.start || "08:00");
    const end = parseTimeToMinutes(timeRange?.end || "22:00");
    const diff = end - start;
    const slots = Math.max(0, Math.floor(diff / displayIntervalMinutes));
    return { startMinutes: start, totalSlots: slots };
  }, [timeRange, displayIntervalMinutes]);

  const scrollRef = useRef(null);

  const horizontalVirtualizer = useVirtualizer({
    horizontal: true,
    count: therapists.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => THERAPIST_COL_WIDTH_PX,
    overscan: 3,
  });

  const verticalVirtualizer = useVirtualizer({
    count: totalSlots,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => SLOT_HEIGHT_PX,
    overscan: 10,
  });

  const verticalItems = verticalVirtualizer.getVirtualItems();
  const horizontalItems = horizontalVirtualizer.getVirtualItems();
  const therapistAreaWidth = horizontalVirtualizer.getTotalSize();
  const totalHeight = HEADER_HEIGHT_PX + verticalVirtualizer.getTotalSize();
  const totalWidth = GUTTER_WIDTH_PX + therapistAreaWidth;

  const visibleStartIndex = verticalItems[0]?.index ?? 0;
  const visibleEndIndex = verticalItems.length
    ? verticalItems[verticalItems.length - 1].index
    : Math.max(0, totalSlots - 1);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onDragStart}
      onDragCancel={onDragCancel}
      onDragEnd={onDragEnd}
    >
      <div
        style={{
          height,
          border: "1px solid #D1D5DB",
          borderRadius: 4,
          overflow: "hidden",
          background: "#fff",
        }}
      >
        <div
          ref={scrollRef}
          style={{ height: "100%", overflow: "auto", position: "relative" }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "flex-start",
              minWidth: totalWidth,
              height: totalHeight,
              position: "relative",
            }}
          >
            <div
              style={{
                position: "sticky",
                left: 0,
                zIndex: 4,
                flexShrink: 0,
                height: totalHeight,
                alignSelf: "flex-start",
                background: "#fff",
              }}
            >
              <TimeGridGutter
                virtualItems={verticalItems}
                startMinutes={startMinutes}
                slotIntervalMinutes={displayIntervalMinutes}
                headerHeightPx={HEADER_HEIGHT_PX}
                slotHeightPx={SLOT_HEIGHT_PX}
                gutterWidthPx={GUTTER_WIDTH_PX}
                pad2={pad2}
                totalHeightPx={totalHeight}
              />
            </div>
            <div
              style={{
                position: "relative",
                flex: `0 0 ${therapistAreaWidth}px`,
                width: therapistAreaWidth,
                minHeight: totalHeight,
                height: totalHeight,
              }}
            >
              <TimeGridLines
                virtualItems={verticalItems}
                headerHeightPx={HEADER_HEIGHT_PX}
                slotHeightPx={SLOT_HEIGHT_PX}
                therapistAreaWidthPx={therapistAreaWidth}
                totalHeightPx={totalHeight}
              />
              {horizontalItems.map((hItem) => {
                const therapist = therapists[hItem.index];
                const rawBookings = bookingsByTherapist.get(therapist.id) || [];
                const therapistBookings = filterBookingsForCalendar(
                  rawBookings,
                  mergedFilters,
                  customerSearch,
                );
                return (
                  <TherapistColumn
                    key={therapist.id}
                    therapist={therapist}
                    leftPx={hItem.start}
                    widthPx={hItem.size}
                    headerHeightPx={HEADER_HEIGHT_PX}
                    slotHeightPx={SLOT_HEIGHT_PX}
                    totalSlots={totalSlots}
                    startMinutes={startMinutes}
                    slotIntervalMinutes={displayIntervalMinutes}
                    bookings={therapistBookings}
                    visibleStartIndex={visibleStartIndex}
                    visibleEndIndex={visibleEndIndex}
                    pendingCreateSlot={pendingCreateSlot}
                    onEmptySlotClick={handleEmptySlotClick}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <DragOverlay>
        {activeBooking ? <DragPreview booking={activeBooking} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
