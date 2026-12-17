import { ParkingSlot, Reservation, TimeWindow, SlotAvailability, OccupancyStats } from '../types/parking';

/**
 * Checks if two time intervals on given dates overlap.
 * Mathematical overlap definition: NOT (endA <= startB OR startA >= endB)
 */
export function hasTimeOverlap(
  startA: string,
  endA: string,
  dateA: string,
  startB: string,
  endB: string,
  dateB: string
): boolean {
  if (dateA !== dateB) return false;
  // Intervals overlap if they are not strictly sequential
  return !(endA <= startB || startA >= endB);
}

/**
 * Calculates duration in decimal hours between two HH:mm strings.
 */
export function calculateDurationHours(startTime: string, endTime: string): number {
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  const startTotalMinutes = startH * 60 + startM;
  const endTotalMinutes = endH * 60 + endM;

  if (endTotalMinutes <= startTotalMinutes) {
    return 0;
  }
  return Number(((endTotalMinutes - startTotalMinutes) / 60).toFixed(2));
}

/**
 * Formats time range to 12-hour or 24-hour display format.
 */
export function formatTimeDisplay(timeStr: string): string {
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${m.toString().padStart(2, '0')} ${period}`;
}

/**
 * Finds the first conflicting active reservation for a slot during the selected time window.
 */
export function findConflictingReservation(
  slotId: string,
  window: TimeWindow,
  reservations: Reservation[]
): Reservation | undefined {
  return reservations.find((res) => {
    // Only active bookings cause collision
    if (res.slotId !== slotId) return false;
    if (res.status !== 'CONFIRMED' && res.status !== 'CHECKED_IN') return false;
    return hasTimeOverlap(
      window.startTime,
      window.endTime,
      window.date,
      res.startTime,
      res.endTime,
      res.date
    );
  });
}

/**
 * Computes the availability status and costs for a given slot in a given time window.
 */
export function computeSlotAvailability(
  slot: ParkingSlot,
  window: TimeWindow,
  reservations: Reservation[]
): SlotAvailability {
  const conflicting = findConflictingReservation(slot.id, window, reservations);
  const isOccupied = !!conflicting;
  const isMaintenance = slot.isMaintenance;
  const isAvailable = !isOccupied && !isMaintenance;

  const durationHours = calculateDurationHours(window.startTime, window.endTime);
  const estimatedCost = Math.round(durationHours * slot.hourlyRate * 100) / 100;

  return {
    slot,
    isAvailable,
    isOccupied,
    isMaintenance,
    conflictingReservation: conflicting,
    durationHours,
    estimatedCost,
  };
}

/**
 * Computes high-level occupancy metrics for the admin console and header stats.
 */
export function getOccupancyStats(
  slots: ParkingSlot[],
  window: TimeWindow,
  reservations: Reservation[]
): OccupancyStats {
  const totalCapacity = slots.length;
  let occupiedCount = 0;
  let maintenanceCount = 0;
  let evSlotsCount = 0;
  let projectedRevenue = 0;

  slots.forEach((slot) => {
    if (slot.type === 'EV') evSlotsCount++;
    if (slot.isMaintenance) {
      maintenanceCount++;
      return;
    }

    const conflict = findConflictingReservation(slot.id, window, reservations);
    if (conflict) {
      occupiedCount++;
      projectedRevenue += conflict.totalPrice;
    }
  });

  const availableCount = Math.max(0, totalCapacity - maintenanceCount - occupiedCount);
  const activeOperational = totalCapacity - maintenanceCount;
  const occupancyRatePct =
    activeOperational > 0 ? Math.round((occupiedCount / activeOperational) * 100) : 0;

  return {
    totalCapacity,
    availableCount,
    occupiedCount,
    maintenanceCount,
    evSlotsCount,
    occupancyRatePct,
    projectedRevenue,
  };
}

/**
 * Calculates hourly occupancy for a 24-hour timeline on a given date.
 */
export function getHourlyOccupancyTimeline(
  slots: ParkingSlot[],
  date: string,
  reservations: Reservation[]
): { hour: number; label: string; occupiedSlots: number; totalSlots: number; pct: number }[] {
  const activeSlots = slots.filter((s) => !s.isMaintenance).length;
  const timeline: { hour: number; label: string; occupiedSlots: number; totalSlots: number; pct: number }[] = [];

  for (let h = 6; h <= 23; h++) {
    const startStr = `${h.toString().padStart(2, '0')}:00`;
    const endStr = `${(h + 1).toString().padStart(2, '0')}:00`;

    const occupied = slots.filter((slot) => {
      if (slot.isMaintenance) return false;
      return reservations.some((res) => {
        if (res.slotId !== slot.id || res.date !== date) return false;
        if (res.status !== 'CONFIRMED' && res.status !== 'CHECKED_IN') return false;
        return hasTimeOverlap(startStr, endStr, date, res.startTime, res.endTime, res.date);
      });
    }).length;

    const pct = activeSlots > 0 ? Math.round((occupied / activeSlots) * 100) : 0;
    const label = `${h % 12 === 0 ? 12 : h % 12}${h >= 12 ? 'p' : 'a'}`;

    timeline.push({
      hour: h,
      label,
      occupiedSlots: occupied,
      totalSlots: activeSlots,
      pct,
    });
  }

  return timeline;
}

/**
 * Generates a realistic booking confirmation reference ID.
 */
export function generateBookingReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let ref = 'PK-';
  for (let i = 0; i < 6; i++) {
    ref += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return ref;
}
