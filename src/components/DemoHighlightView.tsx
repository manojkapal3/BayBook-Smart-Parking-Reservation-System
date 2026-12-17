import React, { useState } from 'react';
import {
  Users,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Clock,
  Car,
} from 'lucide-react';
import { ParkingSlot, Reservation, TimeWindow } from '../types/parking';
import {
  computeSlotAvailability,
  hasTimeOverlap,
  calculateDurationHours,
  formatTimeDisplay,
} from '../utils/collisionEngine';

interface DemoHighlightViewProps {
  slots: ParkingSlot[];
  reservations: Reservation[];
  onBookSlot: (booking: Omit<Reservation, 'id' | 'createdAt'>) => void;
  onCancelReservation: (id: string) => void;
  onResetDefaults: () => void;
}

export const DemoHighlightView: React.FC<DemoHighlightViewProps> = ({
  slots,
  reservations,
  onBookSlot,
  onCancelReservation,
  onResetDefaults,
}) => {
  // Demo simulation state
  const targetSlotId = 'A1';
  const targetSlot = slots.find((s) => s.id === targetSlotId) || slots[0];

  // User Alice window: 10:00 - 12:00
  const [aliceWindow, setAliceWindow] = useState<TimeWindow>({
    date: '2026-10-25',
    startTime: '10:00',
    endTime: '12:00',
  });

  // User Bob window: starts with overlapping 10:30 - 11:30
  const [bobWindow, setBobWindow] = useState<TimeWindow>({
    date: '2026-10-25',
    startTime: '10:30',
    endTime: '11:30',
  });

  // Active step in interactive walk-through
  const [activeStep, setActiveStep] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'split' | 'tabs'>('split');
  const [activeTabUser, setActiveTabUser] = useState<'alice' | 'bob'>('alice');

  // Check Alice's status on target slot
  const aliceSlotStatus = computeSlotAvailability(targetSlot, aliceWindow, reservations);
  const aliceReservationOnA1 = reservations.find(
    (r) =>
      r.slotId === targetSlotId &&
      r.status === 'CONFIRMED' &&
      hasTimeOverlap(
        aliceWindow.startTime,
        aliceWindow.endTime,
        aliceWindow.date,
        r.startTime,
        r.endTime,
        r.date
      )
  );

  // Check Bob's status on target slot
  const bobSlotStatus = computeSlotAvailability(targetSlot, bobWindow, reservations);
  const bobConflictWithAlice =
    bobSlotStatus.conflictingReservation &&
    bobSlotStatus.conflictingReservation.vehiclePlate.includes('1234');

  // Quick 1-click step handlers
  const handleStep1AliceReserve = () => {
    // If Alice already has a reservation on A1 in this window, cancel it first to re-run
    const existing = reservations.find(
      (r) => r.slotId === targetSlotId && r.userName.includes('Alice')
    );
    if (existing) {
      onCancelReservation(existing.id);
    }

    const duration = calculateDurationHours(aliceWindow.startTime, aliceWindow.endTime);
    onBookSlot({
      slotId: targetSlotId,
      userName: 'Alice Mitchell',
      userEmail: 'alice.m@demo.org',
      userPhone: '+1 (555) 019-2831',
      vehiclePlate: 'KA-01-AB-1234',
      vehicleType: 'EV',
      date: aliceWindow.date,
      startTime: aliceWindow.startTime,
      endTime: aliceWindow.endTime,
      totalPrice: duration * targetSlot.hourlyRate,
      status: 'CONFIRMED',
      userRole: 'alice',
    });
    setActiveStep(2);
  };

  const handleStep3ShiftBobTime = () => {
    setBobWindow({
      date: '2026-10-25',
      startTime: '12:30',
      endTime: '14:30',
    });
    setActiveStep(3);
  };

  const handleStep4BobReserve = () => {
    const duration = calculateDurationHours(bobWindow.startTime, bobWindow.endTime);
    onBookSlot({
      slotId: targetSlotId,
      userName: 'Bob Jenkins',
      userEmail: 'bob.j@demo.org',
      userPhone: '+1 (555) 782-9901',
      vehiclePlate: 'MH-14-GH-5566',
      vehicleType: 'Sedan',
      date: bobWindow.date,
      startTime: bobWindow.startTime,
      endTime: bobWindow.endTime,
      totalPrice: duration * targetSlot.hourlyRate,
      status: 'CONFIRMED',
      userRole: 'bob',
    });
    setActiveStep(4);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner introducing the Demo Highlight */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold">
              <Sparkles className="w-4 h-4" />
              <span>PROJECT DEMO HIGHLIGHT</span>
            </div>
            <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-white">
              Simulated Real-Time Collision Prevention Demo
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Demonstrating the core requirement: When <strong>User Alice</strong> reserves Slot{' '}
              <strong className="text-indigo-400">{targetSlotId}</strong> for 10:00–12:00, it
              immediately locks out <strong>User Bob</strong> during overlapping hours (e.g.,
              10:30–11:30). When Bob shifts his window to 12:30–14:30, the slot automatically
              becomes available again—proving hardware sensors are unnecessary for time-slotted
              allocation!
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => {
                onResetDefaults();
                setActiveStep(1);
                setAliceWindow({ date: '2026-10-25', startTime: '10:00', endTime: '12:00' });
                setBobWindow({ date: '2026-10-25', startTime: '10:30', endTime: '11:30' });
              }}
              className="px-3.5 py-2 text-xs font-medium rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo State</span>
            </button>

            <div className="hidden sm:flex items-center p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs">
              <button
                onClick={() => setViewMode('split')}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  viewMode === 'split' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                }`}
              >
                Split View
              </button>
              <button
                onClick={() => setViewMode('tabs')}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  viewMode === 'tabs' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                }`}
              >
                Single Tab
              </button>
            </div>
          </div>
        </div>

        {/* 4-Step Interactive Guide Rail */}
        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Step 1 */}
            <div
              className={`p-3.5 rounded-xl border transition-all ${
                activeStep === 1
                  ? 'border-indigo-500/70 bg-indigo-500/10'
                  : 'border-slate-800 bg-slate-950/40'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold mb-1">
                <span className="text-indigo-400">Step 1: Alice Books</span>
                {aliceReservationOnA1 && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                )}
              </div>
              <p className="text-xs text-slate-400 mb-2.5">
                Alice reserves Slot {targetSlotId} from 10:00 to 12:00.
              </p>
              <button
                onClick={handleStep1AliceReserve}
                className="w-full py-1.5 px-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition"
              >
                Book as Alice (10–12)
              </button>
            </div>

            {/* Step 2 */}
            <div
              className={`p-3.5 rounded-xl border transition-all ${
                activeStep === 2
                  ? 'border-rose-500/70 bg-rose-500/10'
                  : 'border-slate-800 bg-slate-950/40'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold mb-1">
                <span className="text-rose-400">Step 2: Bob Overlaps</span>
                {bobSlotStatus.isOccupied && <XCircle className="w-4 h-4 text-rose-400" />}
              </div>
              <p className="text-xs text-slate-400 mb-2.5">
                Bob looks at 10:30–11:30. Slot {targetSlotId} turns RED and is blocked!
              </p>
              <button
                onClick={() => {
                  setBobWindow({ date: '2026-10-25', startTime: '10:30', endTime: '11:30' });
                  setActiveStep(2);
                }}
                className="w-full py-1.5 px-2 text-xs font-semibold bg-rose-600/80 hover:bg-rose-500 text-white rounded-lg transition"
              >
                Inspect Collision
              </button>
            </div>

            {/* Step 3 */}
            <div
              className={`p-3.5 rounded-xl border transition-all ${
                activeStep === 3
                  ? 'border-emerald-500/70 bg-emerald-500/10'
                  : 'border-slate-800 bg-slate-950/40'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold mb-1">
                <span className="text-emerald-400">Step 3: Bob Shifts Time</span>
                {!bobSlotStatus.isOccupied && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                )}
              </div>
              <p className="text-xs text-slate-400 mb-2.5">
                Bob changes time to 12:30–14:30. Slot {targetSlotId} turns GREEN!
              </p>
              <button
                onClick={handleStep3ShiftBobTime}
                className="w-full py-1.5 px-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition"
              >
                Shift to 12:30–14:30
              </button>
            </div>

            {/* Step 4 */}
            <div
              className={`p-3.5 rounded-xl border transition-all ${
                activeStep === 4
                  ? 'border-indigo-500/70 bg-indigo-500/10'
                  : 'border-slate-800 bg-slate-950/40'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold mb-1">
                <span className="text-indigo-400">Step 4: Bob Books Too</span>
                {reservations.some(
                  (r) => r.slotId === targetSlotId && r.userName.includes('Bob')
                ) && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
              </div>
              <p className="text-xs text-slate-400 mb-2.5">
                Both bookings now safely coexist without overlapping intervals.
              </p>
              <button
                onClick={handleStep4BobReserve}
                className="w-full py-1.5 px-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition"
              >
                Book as Bob (12:30–14:30)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Dual View Area */}
      {viewMode === 'split' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* USER 1: ALICE'S VIEWPORT */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center text-violet-300 font-bold text-sm">
                  A
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Browser Window 1: Alice</h3>
                  <span className="text-xs text-slate-400 font-mono-numbers">
                    Vehicle: KA-01-AB-1234 (EV)
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="px-2 py-0.5 rounded text-xs font-mono-numbers bg-slate-800 text-slate-300 border border-slate-700">
                  Window 1
                </span>
              </div>
            </div>

            {/* Alice's Time Controls */}
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
              <div>
                <label className="text-[11px] text-slate-400 flex items-center gap-1 mb-1">
                  <Clock className="w-3 h-3 text-indigo-400" /> Start Time
                </label>
                <input
                  type="time"
                  value={aliceWindow.startTime}
                  onChange={(e) => setAliceWindow({ ...aliceWindow, startTime: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono-numbers"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 flex items-center gap-1 mb-1">
                  <Clock className="w-3 h-3 text-indigo-400" /> End Time
                </label>
                <input
                  type="time"
                  value={aliceWindow.endTime}
                  onChange={(e) => setAliceWindow({ ...aliceWindow, endTime: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono-numbers"
                />
              </div>
            </div>

            {/* Target Slot Status for Alice */}
            <div
              className={`p-4 rounded-xl border transition-all ${
                aliceSlotStatus.isAvailable
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-rose-500/40 bg-rose-500/10'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-white font-mono-numbers">
                    Slot {targetSlotId}
                  </span>
                  <span className="text-xs text-slate-300">
                    (${targetSlot.hourlyRate.toFixed(2)}/hr · EV Fast Charger)
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    aliceSlotStatus.isAvailable
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {aliceSlotStatus.isAvailable ? 'AVAILABLE FOR ALICE' : 'OCCUPIED / CONFLICT'}
                </span>
              </div>

              {aliceReservationOnA1 ? (
                <div className="text-xs text-emerald-300 space-y-1">
                  <p className="flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Booked by Alice (
                    {aliceReservationOnA1.startTime} – {aliceReservationOnA1.endTime})
                  </p>
                  <p className="text-slate-400 text-[11px]">
                    Reference: {aliceReservationOnA1.id} · Cost: $
                    {aliceReservationOnA1.totalPrice.toFixed(2)}
                  </p>
                </div>
              ) : (
                <div className="text-xs text-slate-300">
                  <p>Slot is open for Alice's desired interval {aliceWindow.startTime}–{aliceWindow.endTime}.</p>
                  <button
                    onClick={handleStep1AliceReserve}
                    className="mt-2.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition"
                  >
                    Confirm Alice's Reservation
                  </button>
                </div>
              )}
            </div>

            {/* Mini Lot view for Alice */}
            <div>
              <span className="text-xs text-slate-400 font-medium mb-2 block">
                Alice's Full Lot Availability View:
              </span>
              <div className="grid grid-cols-5 gap-2">
                {slots.slice(0, 10).map((s) => {
                  const avail = computeSlotAvailability(s, aliceWindow, reservations);
                  return (
                    <div
                      key={s.id}
                      className={`p-2 rounded-lg text-center border text-xs font-mono-numbers ${
                        avail.isAvailable
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                          : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                      }`}
                    >
                      <div className="font-bold">{s.id}</div>
                      <div className="text-[10px] opacity-80">
                        {avail.isAvailable ? 'Open' : 'Taken'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* USER 2: BOB'S VIEWPORT */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-600/20 border border-amber-500/40 flex items-center justify-center text-amber-300 font-bold text-sm">
                  B
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Browser Window 2: Bob</h3>
                  <span className="text-xs text-slate-400 font-mono-numbers">
                    Vehicle: MH-14-GH-5566 (Sedan)
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="px-2 py-0.5 rounded text-xs font-mono-numbers bg-slate-800 text-slate-300 border border-slate-700">
                  Window 2
                </span>
              </div>
            </div>

            {/* Bob's Time Controls */}
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
              <div>
                <label className="text-[11px] text-slate-400 flex items-center gap-1 mb-1">
                  <Clock className="w-3 h-3 text-indigo-400" /> Start Time
                </label>
                <input
                  type="time"
                  value={bobWindow.startTime}
                  onChange={(e) => setBobWindow({ ...bobWindow, startTime: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono-numbers"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 flex items-center gap-1 mb-1">
                  <Clock className="w-3 h-3 text-indigo-400" /> End Time
                </label>
                <input
                  type="time"
                  value={bobWindow.endTime}
                  onChange={(e) => setBobWindow({ ...bobWindow, endTime: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono-numbers"
                />
              </div>
            </div>

            {/* Target Slot Status for Bob */}
            <div
              className={`p-4 rounded-xl border transition-all ${
                bobSlotStatus.isAvailable
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-rose-500/40 bg-rose-500/10'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-white font-mono-numbers">
                    Slot {targetSlotId}
                  </span>
                  <span className="text-xs text-slate-300">
                    (${targetSlot.hourlyRate.toFixed(2)}/hr · EV Fast Charger)
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    bobSlotStatus.isAvailable
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {bobSlotStatus.isAvailable ? 'AVAILABLE FOR BOB' : 'OCCUPIED / UNAVAILABLE'}
                </span>
              </div>

              {bobSlotStatus.isOccupied ? (
                <div className="text-xs text-rose-300 space-y-1.5">
                  <p className="flex items-center gap-1.5 font-medium">
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                    <strong>Collision Detected:</strong> Slot is reserved from{' '}
                    {bobSlotStatus.conflictingReservation?.startTime} to{' '}
                    {bobSlotStatus.conflictingReservation?.endTime} by{' '}
                    {bobSlotStatus.conflictingReservation?.userName}.
                  </p>
                  <p className="text-slate-400 text-[11px]">
                    Bob cannot reserve this slot during this interval. Clicks are disabled!
                  </p>
                  <button
                    onClick={handleStep3ShiftBobTime}
                    className="mt-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded-lg text-xs font-semibold border border-indigo-500/40 transition flex items-center gap-1.5"
                  >
                    <span>Shift Bob's Time to 12:30–14:30</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="text-xs text-slate-300">
                  <p className="text-emerald-300 font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> No conflict! Alice will have departed
                    before Bob arrives.
                  </p>
                  <button
                    onClick={handleStep4BobReserve}
                    className="mt-2.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition"
                  >
                    Confirm Bob's Reservation (12:30–14:30)
                  </button>
                </div>
              )}
            </div>

            {/* Mini Lot view for Bob */}
            <div>
              <span className="text-xs text-slate-400 font-medium mb-2 block">
                Bob's Full Lot Availability View:
              </span>
              <div className="grid grid-cols-5 gap-2">
                {slots.slice(0, 10).map((s) => {
                  const avail = computeSlotAvailability(s, bobWindow, reservations);
                  return (
                    <div
                      key={s.id}
                      className={`p-2 rounded-lg text-center border text-xs font-mono-numbers ${
                        avail.isAvailable
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                          : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                      }`}
                    >
                      <div className="font-bold">{s.id}</div>
                      <div className="text-[10px] opacity-80">
                        {avail.isAvailable ? 'Open' : 'Taken'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Tabs mode fallback */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setActiveTabUser('alice')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                activeTabUser === 'alice' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
              }`}
            >
              Alice's Window (10:00–12:00)
            </button>
            <button
              onClick={() => setActiveTabUser('bob')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                activeTabUser === 'bob' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
              }`}
            >
              Bob's Window ({bobWindow.startTime}–{bobWindow.endTime})
            </button>
          </div>
          <p className="text-xs text-slate-300">
            Current Slot {targetSlotId} Status for {activeTabUser.toUpperCase()}:{' '}
            <strong className="text-white">
              {(activeTabUser === 'alice' ? aliceSlotStatus : bobSlotStatus).isAvailable
                ? 'Available'
                : 'Occupied'}
            </strong>
          </p>
        </div>
      )}

      {/* Collision Query Algorithm Explanation */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h4 className="text-sm font-semibold text-white mb-2">
          Collision Logic (Spring Boot JPA Query):
        </h4>
        <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-indigo-300 overflow-x-auto border border-slate-800">
{`// Two intervals [startA, endA) and [startB, endB) overlap if and only if:
NOT (endA <= startB OR startA >= endB)

// In Spring Data JPA:
@Query("SELECT r FROM Reservation r WHERE r.slot.id = :slotId " +
       "AND r.status = 'CONFIRMED' " +
       "AND NOT (r.endTime <= :startTime OR r.startTime >= :endTime)")
List<Reservation> findConflictingReservations(
    @Param("slotId") String slotId,
    @Param("startTime") LocalDateTime startTime,
    @Param("endTime") LocalDateTime endTime
);`}
        </pre>
      </div>
    </div>
  );
};
