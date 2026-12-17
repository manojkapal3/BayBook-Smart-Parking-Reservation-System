import { ParkingSlot, Reservation } from '../types/parking';

export const INITIAL_SLOTS: ParkingSlot[] = [
  // Floor 1 (Ground Level)
  {
    id: 'A1',
    floor: 1,
    section: 'A',
    type: 'EV',
    hourlyRate: 5.0,
    isMaintenance: false,
    hasCharger: true,
    chargerPowerKw: 50,
    row: 1,
    col: 1,
  },
  {
    id: 'A2',
    floor: 1,
    section: 'A',
    type: 'EV',
    hourlyRate: 5.0,
    isMaintenance: false,
    hasCharger: true,
    chargerPowerKw: 50,
    row: 1,
    col: 2,
  },
  {
    id: 'A3',
    floor: 1,
    section: 'A',
    type: 'EV',
    hourlyRate: 4.5,
    isMaintenance: false,
    hasCharger: true,
    chargerPowerKw: 22,
    row: 1,
    col: 3,
  },
  {
    id: 'A4',
    floor: 1,
    section: 'A',
    type: 'HANDICAP',
    hourlyRate: 2.5,
    isMaintenance: false,
    row: 1,
    col: 4,
  },
  {
    id: 'A5',
    floor: 1,
    section: 'A',
    type: 'HANDICAP',
    hourlyRate: 2.5,
    isMaintenance: false,
    row: 1,
    col: 5,
  },
  {
    id: 'A6',
    floor: 1,
    section: 'A',
    type: 'STANDARD',
    hourlyRate: 3.5,
    isMaintenance: false,
    row: 2,
    col: 1,
  },
  {
    id: 'A7',
    floor: 1,
    section: 'A',
    type: 'STANDARD',
    hourlyRate: 3.5,
    isMaintenance: false,
    row: 2,
    col: 2,
  },
  {
    id: 'A8',
    floor: 1,
    section: 'A',
    type: 'STANDARD',
    hourlyRate: 3.5,
    isMaintenance: false,
    row: 2,
    col: 3,
  },
  {
    id: 'A9',
    floor: 1,
    section: 'A',
    type: 'VIP',
    hourlyRate: 6.0,
    isMaintenance: false,
    row: 2,
    col: 4,
  },
  {
    id: 'A10',
    floor: 1,
    section: 'A',
    type: 'STANDARD',
    hourlyRate: 3.5,
    isMaintenance: false,
    row: 2,
    col: 5,
  },

  // Floor 2 (Upper Deck)
  {
    id: 'B1',
    floor: 2,
    section: 'B',
    type: 'STANDARD',
    hourlyRate: 2.5,
    isMaintenance: false,
    row: 1,
    col: 1,
  },
  {
    id: 'B2',
    floor: 2,
    section: 'B',
    type: 'STANDARD',
    hourlyRate: 2.5,
    isMaintenance: false,
    row: 1,
    col: 2,
  },
  {
    id: 'B3',
    floor: 2,
    section: 'B',
    type: 'STANDARD',
    hourlyRate: 2.5,
    isMaintenance: false,
    row: 1,
    col: 3,
  },
  {
    id: 'B4',
    floor: 2,
    section: 'B',
    type: 'STANDARD',
    hourlyRate: 2.5,
    isMaintenance: true,
    maintenanceReason: 'Bay line repainting & ceiling lighting inspection',
    row: 1,
    col: 4,
  },
  {
    id: 'B5',
    floor: 2,
    section: 'B',
    type: 'STANDARD',
    hourlyRate: 2.5,
    isMaintenance: false,
    row: 1,
    col: 5,
  },
  {
    id: 'B6',
    floor: 2,
    section: 'B',
    type: 'STANDARD',
    hourlyRate: 2.5,
    isMaintenance: false,
    row: 2,
    col: 1,
  },
  {
    id: 'B7',
    floor: 2,
    section: 'B',
    type: 'COMPACT',
    hourlyRate: 2.0,
    isMaintenance: false,
    row: 2,
    col: 2,
  },
  {
    id: 'B8',
    floor: 2,
    section: 'B',
    type: 'COMPACT',
    hourlyRate: 2.0,
    isMaintenance: false,
    row: 2,
    col: 3,
  },
  {
    id: 'B9',
    floor: 2,
    section: 'B',
    type: 'EV',
    hourlyRate: 4.0,
    isMaintenance: false,
    hasCharger: true,
    chargerPowerKw: 22,
    row: 2,
    col: 4,
  },
  {
    id: 'B10',
    floor: 2,
    section: 'B',
    type: 'COMPACT',
    hourlyRate: 2.0,
    isMaintenance: false,
    row: 2,
    col: 5,
  },
];

export const INITIAL_RESERVATIONS: Reservation[] = [
  {
    id: 'RES-101',
    slotId: 'A1',
    userName: 'Alice Mitchell',
    userEmail: 'alice.m@example.com',
    userPhone: '+1 (555) 234-8901',
    vehiclePlate: 'KA-01-AB-1234',
    vehicleType: 'EV',
    date: '2026-10-25',
    startTime: '09:00',
    endTime: '11:00',
    totalPrice: 10.0,
    status: 'CONFIRMED',
    createdAt: '2026-10-25T08:15:00Z',
    userRole: 'alice',
  },
  {
    id: 'RES-102',
    slotId: 'A6',
    userName: 'David Kim',
    userEmail: 'd.kim@business.org',
    userPhone: '+1 (555) 441-9023',
    vehiclePlate: 'MH-02-CB-9944',
    vehicleType: 'Sedan',
    date: '2026-10-25',
    startTime: '10:00',
    endTime: '14:00',
    totalPrice: 14.0,
    status: 'CONFIRMED',
    createdAt: '2026-10-25T07:45:00Z',
    userRole: 'guest',
  },
  {
    id: 'RES-103',
    slotId: 'B2',
    userName: 'Elena Rostova',
    userEmail: 'elena.rostova@cloud.io',
    userPhone: '+1 (555) 890-1288',
    vehiclePlate: 'DL-04-EX-7821',
    vehicleType: 'SUV',
    date: '2026-10-25',
    startTime: '13:00',
    endTime: '17:00',
    totalPrice: 10.0,
    status: 'CONFIRMED',
    createdAt: '2026-10-24T19:20:00Z',
    userRole: 'guest',
  },
  {
    id: 'RES-104',
    slotId: 'A4',
    userName: 'Marcus Vance',
    userEmail: 'marcus.vance@state.gov',
    userPhone: '+1 (555) 312-7744',
    vehiclePlate: 'TX-88-PWD-10',
    vehicleType: 'Sedan',
    date: '2026-10-25',
    startTime: '08:30',
    endTime: '10:30',
    totalPrice: 5.0,
    status: 'CONFIRMED',
    createdAt: '2026-10-25T06:50:00Z',
    userRole: 'guest',
  },
];

const STORAGE_KEYS = {
  SLOTS: 'parkpulse_slots_v1',
  RESERVATIONS: 'parkpulse_reservations_v1',
};

export function loadSavedSlots(): ParkingSlot[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SLOTS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load slots from localStorage', e);
  }
  return INITIAL_SLOTS;
}

export function saveSlots(slots: ParkingSlot[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(slots));
  } catch (e) {
    console.error('Failed to save slots', e);
  }
}

export function loadSavedReservations(): Reservation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RESERVATIONS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load reservations from localStorage', e);
  }
  return INITIAL_RESERVATIONS;
}

export function saveReservations(reservations: Reservation[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations));
  } catch (e) {
    console.error('Failed to save reservations', e);
  }
}

export function resetStorageToDefaults(): { slots: ParkingSlot[]; reservations: Reservation[] } {
  localStorage.removeItem(STORAGE_KEYS.SLOTS);
  localStorage.removeItem(STORAGE_KEYS.RESERVATIONS);
  return {
    slots: INITIAL_SLOTS,
    reservations: INITIAL_RESERVATIONS,
  };
}
