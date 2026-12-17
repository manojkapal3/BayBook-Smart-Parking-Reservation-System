export type SlotType = 'STANDARD' | 'EV' | 'HANDICAP' | 'COMPACT' | 'VIP';

export type ReservationStatus = 'CONFIRMED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED';

export type VehicleClassification = 'Sedan' | 'SUV' | 'Compact' | 'EV' | 'Motorcycle';

export interface ParkingSlot {
  id: string; // e.g. "A1", "A2", "B1"
  floor: number; // 1 or 2
  section: string; // "A" or "B"
  type: SlotType;
  hourlyRate: number; // in USD
  isMaintenance: boolean;
  maintenanceReason?: string;
  hasCharger?: boolean;
  chargerPowerKw?: number;
  row: number;
  col: number;
}

export interface Reservation {
  id: string; // e.g. "RES-101"
  slotId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  vehiclePlate: string;
  vehicleType: VehicleClassification;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm (24-hour)
  endTime: string; // HH:mm (24-hour)
  totalPrice: number;
  status: ReservationStatus;
  createdAt: string;
  notes?: string;
  userRole?: 'alice' | 'bob' | 'guest';
}

export interface TimeWindow {
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
}

export interface SlotAvailability {
  slot: ParkingSlot;
  isAvailable: boolean;
  isOccupied: boolean;
  isMaintenance: boolean;
  conflictingReservation?: Reservation;
  durationHours: number;
  estimatedCost: number;
}

export interface OccupancyStats {
  totalCapacity: number;
  availableCount: number;
  occupiedCount: number;
  maintenanceCount: number;
  evSlotsCount: number;
  occupancyRatePct: number;
  projectedRevenue: number;
}
