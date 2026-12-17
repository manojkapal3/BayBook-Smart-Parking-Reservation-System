/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';

const KEY = 'baybook-v3';
const HR = 3600000;
const ME = 'You';

const pad = (n: number) => String(n).padStart(2, '0');

const toInput = (ms: number) => {
  const d = new Date(ms);
  return (
    d.getFullYear() +
    '-' +
    pad(d.getMonth() + 1) +
    '-' +
    pad(d.getDate()) +
    'T' +
    pad(d.getHours()) +
    ':' +
    pad(d.getMinutes())
  );
};

const fmt = (ms: number) =>
  new Date(ms).toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

// The core interval collision rule that prevents double-booking
const overlap = (aS: number, aE: number, bS: number, bE: number) => aS < bE && bS < aE;

export type VehicleClass = 'bike' | 'car' | 'premium';

export interface VehicleConfig {
  id: VehicleClass;
  label: string;
  categoryName: string;
  section: 'A' | 'B' | 'C';
  sectionName: string;
  baseHourlyRate: number;
  surcharge: number;
  hourlyRate: number;
  description: string;
  rateTierBadge: string;
}

export const VEHICLE_CONFIGS: Record<VehicleClass, VehicleConfig> = {
  bike: {
    id: 'bike',
    label: 'Bike / Scooter',
    categoryName: 'Two-Wheeler (Motorcycle / Scooter)',
    section: 'A',
    sectionName: 'Section A · Two-Wheelers',
    baseHourlyRate: 20,
    surcharge: 0,
    hourlyRate: 20,
    description: 'Base (lowest) rate for two-wheelers',
    rateTierBadge: 'Base Rate',
  },
  car: {
    id: 'car',
    label: 'Standard Car',
    categoryName: 'Standard Car (Sedan / Hatchback)',
    section: 'B',
    sectionName: 'Section B · Standard Cars',
    baseHourlyRate: 50,
    surcharge: 0,
    hourlyRate: 50,
    description: 'Standard four-wheeler hourly rate',
    rateTierBadge: 'Standard Rate',
  },
  premium: {
    id: 'premium',
    label: 'Premium / Luxury Vehicle',
    categoryName: 'Premium / Luxury (SUV / Luxury Sedan / EV Supercharger)',
    section: 'C',
    sectionName: 'Section C · Premium & Luxury',
    baseHourlyRate: 80,
    surcharge: 40,
    hourlyRate: 120,
    description: 'Highest rate with ₹40/hr luxury surcharge',
    rateTierBadge: 'Premium + Surcharge',
  },
};

export const SECTION_METADATA = {
  A: {
    name: 'Section A: Bikes & Scooters',
    vehicleLabel: 'Bikes / Scooters (Two-Wheelers)',
    rateLabel: '₹20/hr (Base Rate)',
    rate: 20,
    surcharge: 0,
    classId: 'bike' as VehicleClass,
  },
  B: {
    name: 'Section B: Standard Cars',
    vehicleLabel: 'Standard Cars (Sedans / Hatchbacks)',
    rateLabel: '₹50/hr (Standard Rate)',
    rate: 50,
    surcharge: 0,
    classId: 'car' as VehicleClass,
  },
  C: {
    name: 'Section C: Premium & Luxury Vehicles',
    vehicleLabel: 'Premium & Luxury (SUV / Luxury Sedan / EV)',
    rateLabel: '₹80/hr + ₹40 Surcharge = ₹120/hr',
    rate: 80,
    surcharge: 40,
    classId: 'premium' as VehicleClass,
  },
};

export interface Slot {
  id: string;
  section: 'A' | 'B' | 'C';
  type: string;
  off: boolean;
}

export interface Booking {
  id: number;
  slot: string;
  section: 'A' | 'B' | 'C';
  user: string;
  owner?: string;
  plate: string;
  vehicle: string;
  vehicleClass: VehicleClass;
  start: number;
  end: number;
  status: 'active' | 'cancelled';
  hourlyRate: number;
  surcharge: number;
  totalPrice: number;
  made: number;
}

export interface AppData {
  slots: Slot[];
  bookings: Booking[];
  nextId: number;
}

function seed(): AppData {
  const base = Math.ceil(Date.now() / HR) * HR;
  const slots: Slot[] = [];

  // Expanded Parking Area: 30 Bays across Section A, B, and C
  // Section A: Bikes / Scooters (A1 - A10)
  for (let i = 1; i <= 10; i++) {
    slots.push({
      id: `A${i}`,
      section: 'A',
      type: i === 1 ? 'ADA' : i === 5 ? 'EV' : 'Bike',
      off: false,
    });
  }

  // Section B: Standard Cars (B1 - B10)
  for (let i = 1; i <= 10; i++) {
    slots.push({
      id: `B${i}`,
      section: 'B',
      type: i === 1 ? 'ADA' : i === 5 ? 'EV' : 'Std',
      off: i === 9, // B9 starts under maintenance
    });
  }

  // Section C: Premium & Luxury Vehicles (C1 - C10)
  for (let i = 1; i <= 10; i++) {
    slots.push({
      id: `C${i}`,
      section: 'C',
      type: i === 1 ? 'VIP' : i === 5 ? 'EV' : i === 10 ? 'VIP' : 'Luxury',
      off: false,
    });
  }

  const b = (
    n: number,
    slot: string,
    section: 'A' | 'B' | 'C',
    user: string,
    plate: string,
    vehicle: string,
    vehicleClass: VehicleClass,
    s: number,
    e: number
  ): Booking => {
    const config = VEHICLE_CONFIGS[vehicleClass];
    const durationHours = Math.max(1, e - s);
    const totalPrice = durationHours * config.hourlyRate;

    return {
      id: n,
      slot,
      section,
      user,
      owner: user,
      plate,
      vehicle,
      vehicleClass,
      start: base + s * HR,
      end: base + e * HR,
      status: 'active',
      hourlyRate: config.baseHourlyRate,
      surcharge: config.surcharge,
      totalPrice,
      made: Date.now(),
    };
  };

  return {
    slots,
    bookings: [
      b(1, 'A3', 'A', 'Ravi K.', 'MH02AB1234', 'Activa 6G', 'bike', -1, 2),
      b(2, 'A7', 'A', 'Neha P.', 'MH03GH3456', 'Pulsar 150', 'bike', -2, 5),
      b(3, 'B2', 'B', 'Imran A.', 'MH04EF9012', 'Honda City', 'car', 1, 4),
      b(4, 'B6', 'B', 'Dev M.', 'MH12JK7890', 'Hyundai i20', 'car', 2, 3),
      b(5, 'C2', 'C', 'Siddharth M.', 'DL01LUX999', 'BMW 5 Series', 'premium', 0, 3),
      b(6, 'C5', 'C', 'Sana T.', 'MH43LM2468', 'Tesla Model Y', 'premium', 1, 4),
    ],
    nextId: 7,
  };
}

function load(): AppData {
  try {
    const s = localStorage.getItem(KEY);
    if (s) {
      const parsed = JSON.parse(s);
      // Ensure we have Section C slots loaded
      if (parsed.slots && parsed.slots.some((sl: Slot) => sl.section === 'C')) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load local data', e);
  }
  return seed();
}

function BikeSvg() {
  return (
    <svg className="car" viewBox="0 0 26 44" aria-hidden="true" style={{ width: 22, height: 38 }}>
      <circle cx="13" cy="8" r="4.2" fill="#f6f6f4" stroke="#9ba2a8" strokeWidth="1" />
      <rect x="11.5" y="11" width="3" height="18" rx="1.5" fill="#f6f6f4" stroke="#9ba2a8" strokeWidth="1" />
      <path d="M5 10L21 10" stroke="#1b1b1b" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="9" y="18" width="8" height="12" rx="3" fill="#1b1b1b" />
      <circle cx="13" cy="35" r="4.8" fill="#f6f6f4" stroke="#9ba2a8" strokeWidth="1.2" />
      <circle cx="13" cy="35" r="2" fill="#1b1b1b" />
    </svg>
  );
}

function CarSvg() {
  return (
    <svg className="car" viewBox="0 0 26 44" aria-hidden="true">
      <path d="M5 4Q13 0 21 4L23 14V36Q23 42 17 43H9Q3 42 3 36V14Z" fill="#f6f6f4" stroke="#b9bfc4" strokeWidth="1" />
      <path d="M7 14H19L18 19H8ZM8 30H18L19 35H7Z" style={{ fill: '#1b1b1b', stroke: 'none' }} />
    </svg>
  );
}

function LuxuryCarSvg() {
  return (
    <svg className="car" viewBox="0 0 26 44" aria-hidden="true" style={{ width: 28, height: 46 }}>
      <path d="M4 3Q13 -1 22 3L24 13V38Q24 44 17 44H9Q2 44 2 38V13Z" fill="#fdfaf3" stroke="#e8b93f" strokeWidth="1.5" />
      <path d="M6 13H20L19 20H7ZM7 28H19L20 36H6Z" style={{ fill: '#1b1b1b', stroke: 'none' }} />
      <circle cx="13" cy="8" r="2" fill="#e8b93f" />
    </svg>
  );
}

export default function App() {
  const [data, setData] = useState<AppData>(load);
  const [mode, setMode] = useState<'driver' | 'admin'>('driver');
  const base = useMemo(() => Math.ceil(Date.now() / HR) * HR, []);
  const [ws, setWs] = useState(toInput(base));
  const [we, setWe] = useState(toInput(base + 2 * HR));
  const [sel, setSel] = useState<string | null>(null);

  // Vehicle class selection in driver workflow
  const [selectedVehicleClass, setSelectedVehicleClass] = useState<VehicleClass>('car');
  const [f, setF] = useState({ name: '', plate: '' });
  const [msg, setMsg] = useState<{ t: string; err?: boolean } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      console.error(e);
    }
  }, [data]);

  const S = new Date(ws).getTime();
  const E = new Date(we).getTime();
  const validWin = !isNaN(S) && !isNaN(E) && E > S;
  const active = data.bookings.filter((x) => x.status === 'active');

  // Dynamic pricing calculations in real-time (Indian Rupees ₹)
  const durationMs = Math.max(0, E - S);
  const durationHours = Math.max(0.5, Math.round((durationMs / HR) * 10) / 10);
  const currentVehicleConfig = VEHICLE_CONFIGS[selectedVehicleClass];
  const calculatedBaseRate = currentVehicleConfig.baseHourlyRate;
  const calculatedSurcharge = currentVehicleConfig.surcharge;
  const calculatedHourlyRate = currentVehicleConfig.hourlyRate;
  const calculatedBaseAmount = durationHours * calculatedBaseRate;
  const calculatedSurchargeAmount = durationHours * calculatedSurcharge;
  const calculatedTotalCost = durationHours * calculatedHourlyRate;

  const clash = (slot: string, s: number, e: number, list: Booking[]) =>
    list.find((x) => x.slot === slot && x.status === 'active' && overlap(s, e, x.start, x.end));

  const status = (sl: Slot, sTime = S, eTime = E) => {
    if (sl.off) return { k: 'off' as const };
    if (!validWin) return { k: 'free' as const };
    const c = clash(sl.id, sTime, eTime, active);
    return c ? { k: (c.user === ME ? 'mine' : 'busy') as 'mine' | 'busy', c } : { k: 'free' as const };
  };

  const info = useMemo(
    () => data.slots.map((sl) => ({ sl, st: status(sl, S, E) })),
    [data, S, E]
  );

  const count = (k: 'free' | 'busy' | 'mine' | 'off') => info.filter((x) => x.st.k === k).length;

  const say = (t: string, err = false) => setMsg({ t, err });

  const selSlot = data.slots.find((s) => s.id === sel);
  const selSt = selSlot && status(selSlot, S, E);

  // If vehicle class changes and selected slot is in a different section, notify user & clear selection
  const handleVehicleClassChange = (newClass: VehicleClass) => {
    setSelectedVehicleClass(newClass);
    const newConfig = VEHICLE_CONFIGS[newClass];
    if (selSlot && selSlot.section !== newConfig.section) {
      setSel(null);
      say(`Switched to ${newConfig.label}. Please select an available slot in ${newConfig.sectionName}.`);
    } else {
      setMsg(null);
    }
  };

  // Slot click handler enforcing section allocation
  const handleSlotClick = (sl: Slot, st: ReturnType<typeof status>) => {
    setMsg(null);

    // Rule: Only allow users to reserve slots in their assigned section
    if (sl.section !== currentVehicleConfig.section) {
      say(
        `Slot ${sl.id} is in Section ${sl.section} (${SECTION_METADATA[sl.section].name}). Your vehicle (${currentVehicleConfig.label}) is restricted to Section ${currentVehicleConfig.section}.`,
        true
      );
      return;
    }

    if (sl.off) {
      say(`Slot ${sl.id} is currently under maintenance.`, true);
      return;
    }

    if (st.k === 'busy' || st.k === 'mine') {
      setSel(sl.id);
      return;
    }

    setSel(sl.id);
  };

  function book() {
    if (!validWin) return say('End time must be after start time.', true);
    if (!selSlot) return say(`Please pick a free slot in ${currentVehicleConfig.sectionName} first.`, true);
    if (!f.name.trim() || !f.plate.trim())
      return say('Enter your name and vehicle plate number.', true);
    if (selSlot.off) return say(`${selSlot.id} is under maintenance.`, true);

    // Strict section allocation check before reservation
    if (selSlot.section !== currentVehicleConfig.section) {
      return say(
        `Restricted: Slot ${selSlot.id} belongs to Section ${selSlot.section}. You must pick a slot in Section ${currentVehicleConfig.section} for ${currentVehicleConfig.label}.`,
        true
      );
    }

    // Re-check against latest active bookings (atomic JPA collision lock)
    const c = clash(
      selSlot.id,
      S,
      E,
      data.bookings.filter((x) => x.status === 'active')
    );
    if (c)
      return say(
        `${selSlot.id} is already reserved from ${fmt(c.start)} to ${fmt(
          c.end
        )}. Choose another slot or time.`,
        true
      );

    const nb: Booking = {
      id: data.nextId,
      slot: selSlot.id,
      section: selSlot.section,
      user: ME,
      owner: f.name.trim(),
      plate: f.plate.trim().toUpperCase(),
      vehicle: currentVehicleConfig.label,
      vehicleClass: selectedVehicleClass,
      start: S,
      end: E,
      status: 'active',
      hourlyRate: calculatedBaseRate,
      surcharge: calculatedSurcharge,
      totalPrice: calculatedTotalCost,
      made: Date.now(),
    };

    setData({
      ...data,
      bookings: [...data.bookings, nb],
      nextId: data.nextId + 1,
    });
    say(
      `Booked ${nb.slot} in Section ${nb.section} for ${nb.plate} (${nb.vehicle}) · Total: ₹${nb.totalPrice.toFixed(
        0
      )}. It is now locked to others in this window.`
    );
    setSel(null);
  }

  function cancel(id: number) {
    setData({
      ...data,
      bookings: data.bookings.map((x) =>
        x.id === id ? { ...x, status: 'cancelled' as const } : x
      ),
    });
    say(`Reservation #${id} cancelled. The slot has been restored to the availability pool.`);
  }

  function toggleOff(id: string) {
    setData({
      ...data,
      slots: data.slots.map((s) => (s.id === id ? { ...s, off: !s.off } : s)),
    });
  }

  function reset() {
    setData(seed());
    setSel(null);
    say('Demo data reset to expanded 30-slot default.');
  }

  // Render an individual parking bay
  const renderBay = (
    sl: Slot,
    st: ReturnType<typeof status>,
    isSelected: boolean,
    onSelect: () => void
  ) => {
    const isAssignedSection = sl.section === currentVehicleConfig.section;
    const isRestricted = !isAssignedSection;

    // Vehicle silhouette renderer based on section
    const renderVehicleIcon = () => {
      if (sl.section === 'A') return <BikeSvg />;
      if (sl.section === 'C') return <LuxuryCarSvg />;
      return <CarSvg />;
    };

    return (
      <button
        key={sl.id}
        type="button"
        className={`bay ${st.k}${isSelected ? ' sel' : ''}${isRestricted ? ' restricted' : ''}${
          isAssignedSection ? ' assigned-section' : ''
        }`}
        aria-label={`Slot ${sl.id}, Section ${sl.section}, ${{
          free: 'available',
          busy: 'reserved',
          mine: 'reserved by you',
          off: 'under maintenance',
        }[st.k]}`}
        title={
          isRestricted
            ? `Restricted to Section ${sl.section} (${SECTION_METADATA[sl.section].name})`
            : undefined
        }
        onClick={onSelect}
      >
        <span className="tag">
          {sl.type === 'Std' ? `Sec ${sl.section}` : `${sl.type} · ${sl.section}`}
        </span>

        {st.k === 'busy' || st.k === 'mine' ? (
          renderVehicleIcon()
        ) : (
          <span style={{ fontSize: 11, fontWeight: 600 }}>
            {st.k === 'off' ? 'Closed' : isRestricted ? `Sec ${sl.section}` : ''}
          </span>
        )}

        <span className="id">{sl.id}</span>
      </button>
    );
  };

  // Render the expanded 30-slot parking area across Section A, B, and C
  const renderLot = (
    slotList: { sl: Slot; st: ReturnType<typeof status> }[],
    selectedId: string | null
  ) => {
    return (
      <div className="scroll">
        <div className="lot" style={{ minWidth: 700 }}>
          {/* SECTION A: TWO-WHEELERS */}
          <div className="section-head">
            <span className="zone" style={{ margin: 0 }}>
              SECTION A · TWO-WHEELERS (BIKES &amp; SCOOTERS · ₹20/HR BASE RATE)
            </span>
            <span
              className={`section-tag ${
                currentVehicleConfig.section === 'A' ? 'active' : 'inactive'
              }`}
            >
              {currentVehicleConfig.section === 'A'
                ? '★ Your Assigned Section'
                : 'Bikes / Scooters Only'}
            </span>
          </div>

          <div className="bays">
            {slotList
              .filter((x) => x.sl.section === 'A')
              .map(({ sl, st }) =>
                renderBay(sl, st, selectedId === sl.id, () => handleSlotClick(sl, st))
              )}
          </div>

          {/* ROADWAY LANE 1 */}
          <div className="lane">ENTRY ──▶ SECTION A BAYS ──▶ ROADWAY TO SECTION B ──▶</div>

          {/* SECTION B: STANDARD CARS */}
          <div className="section-head">
            <span className="zone" style={{ margin: 0 }}>
              SECTION B · STANDARD CARS (SEDANS &amp; HATCHBACKS · ₹50/HR STANDARD RATE)
            </span>
            <span
              className={`section-tag ${
                currentVehicleConfig.section === 'B' ? 'active' : 'inactive'
              }`}
            >
              {currentVehicleConfig.section === 'B'
                ? '★ Your Assigned Section'
                : 'Standard Cars Only'}
            </span>
          </div>

          <div className="bays">
            {slotList
              .filter((x) => x.sl.section === 'B')
              .map(({ sl, st }) =>
                renderBay(sl, st, selectedId === sl.id, () => handleSlotClick(sl, st))
              )}
          </div>

          {/* ROADWAY LANE 2 */}
          <div className="lane">
            INTERIOR LANE ──▶ SECTION B EXIT ──▶ SECTION C VIP ACCESS ──▶
          </div>

          {/* SECTION C: PREMIUM & LUXURY VEHICLES */}
          <div className="section-head">
            <span className="zone" style={{ margin: 0 }}>
              SECTION C · PREMIUM &amp; LUXURY VEHICLES (SUV / LUXURY / EV · ₹80/HR + ₹40
              SURCHARGE = ₹120/HR)
            </span>
            <span
              className={`section-tag ${
                currentVehicleConfig.section === 'C' ? 'active' : 'inactive'
              }`}
            >
              {currentVehicleConfig.section === 'C'
                ? '★ Your Assigned Section'
                : 'Premium & Luxury Only'}
            </span>
          </div>

          <div className="bays">
            {slotList
              .filter((x) => x.sl.section === 'C')
              .map(({ sl, st }) =>
                renderBay(sl, st, selectedId === sl.id, () => handleSlotClick(sl, st))
              )}
          </div>
        </div>
      </div>
    );
  };

  const mine = data.bookings
    .filter((x) => x.user === ME)
    .sort((a, b) => b.made - a.made);

  const renderHistoryTable = (list: Booking[], isAdmin: boolean) =>
    list.length ? (
      <div className="tw">
        <table>
          <thead>
            <tr>
              {['#', 'Bay', 'Section', isAdmin ? 'Driver' : 'Vehicle', 'Window', 'Rate', 'Total', 'Status', ''].map(
                (t, i) => (
                  <th key={i}>{t}</th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {list.map((b) => (
              <tr key={b.id}>
                <td>{b.id}</td>
                <td>
                  <strong>{b.slot}</strong>
                </td>
                <td>
                  <span className="v-badge">Sec {b.section}</span>
                </td>
                <td>
                  {isAdmin
                    ? `${b.owner || b.user} · ${b.plate}`
                    : `${b.plate} · ${b.vehicle}`}
                </td>
                <td>
                  {fmt(b.start)} – {fmt(b.end)}
                </td>
                <td>
                  ₹{(b.hourlyRate + b.surcharge).toFixed(0)}/hr
                  {b.surcharge > 0 && <small style={{ color: 'var(--mute)' }}> (+₹40)</small>}
                </td>
                <td>
                  <strong>₹{b.totalPrice.toFixed(0)}</strong>
                </td>
                <td>
                  <span className={`pill ${b.status}`}>{b.status}</span>
                </td>
                <td>
                  {b.status === 'active' && (
                    <button
                      type="button"
                      className="btn sec"
                      style={{ padding: '4px 12px', fontSize: 13 }}
                      onClick={() => cancel(b.id)}
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <p className="empty">No reservations yet.</p>
    );

  // STEP 1 CARD: TIME WINDOW & DYNAMIC VEHICLE TYPE SELECTION
  const step1Card = (
    <div className="card">
      <h2>1. Time Window &amp; Vehicle Classification</h2>

      {/* Time Window Inputs */}
      <div className="row">
        <label>
          From
          <input type="datetime-local" value={ws} onChange={(e) => setWs(e.target.value)} />
        </label>
        <label>
          Until
          <input type="datetime-local" value={we} onChange={(e) => setWe(e.target.value)} />
        </label>
      </div>

      {!validWin && <div className="msg err">End time must be after start time.</div>}

      {/* Vehicle Type Selection Cards with Dynamic Section & Rate Information */}
      <div style={{ marginTop: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
          Select Your Vehicle Classification (Allocates Designated Section):
        </div>

        <div className="vehicle-selector-grid">
          {(['bike', 'car', 'premium'] as const).map((vKey) => {
            const cfg = VEHICLE_CONFIGS[vKey];
            const isSelected = selectedVehicleClass === vKey;

            return (
              <div
                key={vKey}
                role="radio"
                aria-checked={isSelected}
                tabIndex={0}
                className="vehicle-btn"
                onClick={() => handleVehicleClassChange(vKey)}
                onKeyDown={(e) => e.key === 'Enter' && handleVehicleClassChange(vKey)}
              >
                <div className="v-title">
                  <span>{cfg.label}</span>
                  <span className="v-badge">Sec {cfg.section}</span>
                </div>
                <div className="v-sec">{cfg.sectionName}</div>
                <div className="v-rate">
                  ₹{cfg.hourlyRate}/hr
                  {cfg.surcharge > 0 && (
                    <span style={{ fontSize: 10, color: 'var(--mute)', fontWeight: 500 }}>
                      {' '}
                      (+₹{cfg.surcharge} surcharge)
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Real-Time Banner */}
      <div
        style={{
          marginTop: 14,
          padding: '10px 14px',
          borderRadius: 14,
          background: '#fff',
          border: '1px solid var(--line)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          fontSize: 13,
        }}
      >
        <div>
          <span style={{ color: 'var(--mute)' }}>Assigned Section: </span>
          <strong>{currentVehicleConfig.sectionName}</strong>
        </div>
        <div>
          <span style={{ color: 'var(--mute)' }}>Dynamic Rate: </span>
          <strong style={{ color: 'var(--free)' }}>
            ₹{calculatedHourlyRate}/hr ({currentVehicleConfig.rateTierBadge})
          </strong>
        </div>
        <div>
          <span style={{ color: 'var(--mute)' }}>Est. Duration: </span>
          <strong>{durationHours} hrs</strong>
        </div>
        <div>
          <span style={{ color: 'var(--mute)' }}>Est. Price: </span>
          <strong style={{ color: 'var(--ink)', fontSize: 16 }}>
            ₹{calculatedTotalCost.toFixed(0)}
          </strong>
        </div>
      </div>
    </div>
  );

  // STEP 2 CARD: EXPANDED PARKING GRID
  const step2Card = (
    <div className="card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        <h2>2. Pick an Available Slot in {currentVehicleConfig.sectionName}</h2>
        <span className="section-tag active">
          Only Section {currentVehicleConfig.section} Bays Reservable
        </span>
      </div>

      <p className="empty" style={{ margin: '0 0 12px' }}>
        Click any free bay in <strong>Section {currentVehicleConfig.section}</strong>. Slots in other sections are restricted to their assigned vehicle types.
      </p>

      {renderLot(info, sel)}

      <div className="legend">
        {[
          ['var(--free)', `Available (${count('free')})`],
          ['var(--busy)', `Reserved (${count('busy')})`],
          ['var(--mine)', `Your booking (${count('mine')})`],
          ['var(--off)', `Maintenance (${count('off')})`],
        ].map(([c, t]) => (
          <span key={t}>
            <i style={{ background: c }} />
            {t}
          </span>
        ))}
      </div>
    </div>
  );

  // STEP 3 CARD: VEHICLE DETAILS & REAL-TIME PRICE CONFIRMATION BEFORE RESERVING
  const isSlotInAssignedSection = selSlot && selSlot.section === currentVehicleConfig.section;
  const canReserve = validWin && selSlot && isSlotInAssignedSection && selSt?.k === 'free';

  const step3Card = (
    <div className="card">
      <h2>3. Vehicle Details &amp; Price Confirmation</h2>

      {/* Selected Slot Status */}
      <p className="slot-note" style={{ margin: '0 0 10px' }}>
        {selSlot ? (
          <b>
            Slot {selSlot.id} (Section {selSlot.section} · {selSlot.type}) ·{' '}
            {{
              free: 'available',
              busy: 'reserved',
              mine: 'your booking',
              off: 'under maintenance',
            }[selSt ? selSt.k : 'free']}
          </b>
        ) : (
          <span style={{ color: 'var(--mute)' }}>
            No bay selected. Pick an available bay in <strong>Section {currentVehicleConfig.section}</strong>.
          </span>
        )}
      </p>

      {selSt && 'c' in selSt && selSt.c && (
        <p className="empty" style={{ margin: '0 0 10px' }}>
          Reserved {fmt(selSt.c.start)} – {fmt(selSt.c.end)}. Try another slot or time.
        </p>
      )}

      {/* REAL-TIME DYNAMIC PRICE & SECTION BREAKDOWN (BEFORE FINALIZING RESERVATION) */}
      <div className="price-card">
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)', borderBottom: '1px solid var(--line)', paddingBottom: 6, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Real-Time Reservation Breakdown</span>
          <span className="v-badge">{currentVehicleConfig.rateTierBadge}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
          <div>
            <span style={{ color: 'var(--mute)' }}>Vehicle Class:</span>
            <div style={{ fontWeight: 600 }}>{currentVehicleConfig.label}</div>
          </div>
          <div>
            <span style={{ color: 'var(--mute)' }}>Allocated Section:</span>
            <div style={{ fontWeight: 600 }}>{currentVehicleConfig.sectionName}</div>
          </div>
          <div>
            <span style={{ color: 'var(--mute)' }}>Base Hourly Rate:</span>
            <div>₹{calculatedBaseRate}/hr</div>
          </div>
          <div>
            <span style={{ color: 'var(--mute)' }}>Surcharge:</span>
            <div>
              {calculatedSurcharge > 0 ? (
                <span style={{ color: 'var(--busy)', fontWeight: 600 }}>
                  +₹{calculatedSurcharge}/hr (Luxury)
                </span>
              ) : (
                <span style={{ color: 'var(--mute)' }}>₹0 (None)</span>
              )}
            </div>
          </div>
          <div>
            <span style={{ color: 'var(--mute)' }}>Duration:</span>
            <div>{durationHours} hours</div>
          </div>
          <div>
            <span style={{ color: 'var(--mute)' }}>Effective Rate:</span>
            <div style={{ fontWeight: 600, color: 'var(--free)' }}>
              ₹{calculatedHourlyRate}/hr
            </div>
          </div>
        </div>

        <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>Total Price:</span>
          <span style={{ fontSize: 22, fontWeight: 700, fontFamily: 'Barlow Condensed', color: 'var(--ink)' }}>
            ₹{calculatedTotalCost.toFixed(0)}
          </span>
        </div>

        {/* Section Compliance Check */}
        <div style={{ marginTop: 8, fontSize: 11 }}>
          {selSlot ? (
            isSlotInAssignedSection ? (
              <span style={{ color: 'var(--free)', fontWeight: 600 }}>
                ✓ Bay {selSlot.id} matches your assigned {currentVehicleConfig.sectionName}.
              </span>
            ) : (
              <span style={{ color: 'var(--busy)', fontWeight: 600 }}>
                ✗ Bay {selSlot.id} is in Section {selSlot.section}. You must pick a bay in Section {currentVehicleConfig.section}.
              </span>
            )
          ) : (
            <span style={{ color: 'var(--mute)' }}>
              ℹ Select a free bay in {currentVehicleConfig.sectionName} to enable reservation.
            </span>
          )}
        </div>
      </div>

      {/* Driver Information Inputs */}
      <div className="row" style={{ flexDirection: 'column', marginTop: 12 }}>
        <label>
          Driver Name
          <input
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            placeholder="e.g. Aarav Shah"
          />
        </label>
        <label>
          Plate Number
          <input
            value={f.plate}
            onChange={(e) => setF({ ...f, plate: e.target.value.toUpperCase() })}
            placeholder="MH02XY4321"
          />
        </label>
      </div>

      {/* Reserve Button with Real-Time Price on Button */}
      <div style={{ marginTop: 14 }}>
        <button
          type="button"
          className="btn"
          style={{ width: '100%', fontSize: 15 }}
          onClick={book}
          disabled={!canReserve}
        >
          {canReserve
            ? `Reserve Slot ${selSlot.id} · ₹${calculatedTotalCost.toFixed(0)}`
            : !selSlot
            ? `Select Slot in Section ${currentVehicleConfig.section} to Reserve`
            : !isSlotInAssignedSection
            ? `Pick a Bay in Section ${currentVehicleConfig.section}`
            : 'Slot Unavailable in Window'}
        </button>
      </div>

      {msg && (
        <div className={`msg${msg.err ? ' err' : ''}`} role="status">
          {msg.t}
        </div>
      )}
    </div>
  );

  // DRIVER VIEW
  const driverView = (
    <div className="grid">
      <div>
        {step1Card}
        {step2Card}
      </div>
      <div>
        {step3Card}
        <div className="card">
          <h2>My Booking History</h2>
          {renderHistoryTable(mine, false)}
        </div>
      </div>
    </div>
  );

  // ADMIN VIEW
  const util = Math.round(
    (100 * (count('busy') + count('mine'))) / Math.max(1, data.slots.length - count('off'))
  );

  const adminView = (
    <div>
      <div className="stats">
        <div className="stat">
          <b>{data.slots.length}</b>
          <span>Total slots (Sec A, B, C)</span>
        </div>
        <div className="stat">
          <b>{count('free')}</b>
          <span>Free in window</span>
        </div>
        <div className="stat">
          <b>{count('busy') + count('mine')}</b>
          <span>Reserved in window</span>
        </div>
        <div className="stat">
          <b>{count('off')}</b>
          <span>Under maintenance</span>
        </div>
        <div className="stat">
          <b>{util}%</b>
          <span>Utilisation</span>
          <div className="bar">
            <div style={{ width: `${util}%` }} />
          </div>
        </div>
      </div>

      <div className="grid">
        <div>
          {step1Card}
          {step2Card}
        </div>
        <div>
          <div className="card">
            <h2>Slot Controls</h2>
            {selSlot ? (
              <div>
                <p style={{ margin: '0 0 10px' }}>
                  Slot <strong>{selSlot.id}</strong> (Section {selSlot.section} · {selSlot.type}) is{' '}
                  {selSlot.off ? 'closed for maintenance.' : 'open for booking.'}
                </p>
                <button type="button" className="btn" onClick={() => toggleOff(selSlot.id)}>
                  {selSlot.off ? 'Reopen slot' : 'Close for maintenance'}
                </button>
              </div>
            ) : (
              <p className="empty">Select any slot on the grid to close or reopen it.</p>
            )}

            <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
              <button type="button" className="btn sec" onClick={reset}>
                Reset demo data
              </button>
            </div>
          </div>

          <div className="card">
            <h2>All Reservations</h2>
            {renderHistoryTable(
              [...data.bookings].sort((a, b) => b.start - a.start),
              true
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="wrap">
      {/* BayBook Header matching the reference file */}
      <header className="baybook-header">
        <h1>
          BayBook
          <small>
            Smart parking reservations · 3-tier section allocation &amp; dynamic vehicle pricing
          </small>
        </h1>
        <div className="tabs" role="group" aria-label="View">
          {(
            [
              ['driver', 'Driver'],
              ['admin', 'Admin'],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m);
                setMsg(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Mode Switch */}
      {mode === 'driver' && driverView}
      {mode === 'admin' && adminView}
    </div>
  );
}
