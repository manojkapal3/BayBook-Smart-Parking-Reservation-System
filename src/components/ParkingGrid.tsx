import React, { useState } from 'react';
import {
  Zap,
  Accessibility,
  Car,
  AlertTriangle,
  Lock,
  ArrowRight,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { ParkingSlot, Reservation, TimeWindow, SlotType } from '../types/parking';
import { computeSlotAvailability, formatTimeDisplay } from '../utils/collisionEngine';

interface ParkingGridProps {
  slots: ParkingSlot[];
  timeWindow: TimeWindow;
  reservations: Reservation[];
  onSelectSlot: (slot: ParkingSlot) => void;
  onViewReservation: (reservation: Reservation) => void;
}

export const ParkingGrid: React.FC<ParkingGridProps> = ({
  slots,
  timeWindow,
  reservations,
  onSelectSlot,
  onViewReservation,
}) => {
  const [selectedFloor, setSelectedFloor] = useState<number>(1);
  const [typeFilter, setTypeFilter] = useState<'ALL' | SlotType>('ALL');

  // Filter slots for current floor and type filter
  const floorSlots = slots.filter((slot) => {
    if (slot.floor !== selectedFloor) return false;
    if (typeFilter !== 'ALL' && slot.type !== typeFilter) return false;
    return true;
  });

  // Group slots by row for realistic layout (Row 1 on left/top of lane, Row 2 on right/bottom of lane)
  const row1Slots = floorSlots.filter((s) => s.row === 1);
  const row2Slots = floorSlots.filter((s) => s.row === 2);

  // Compute summary stats for current view
  const currentFloorAvailabilities = floorSlots.map((s) =>
    computeSlotAvailability(s, timeWindow, reservations)
  );
  const availableOnFloor = currentFloorAvailabilities.filter((a) => a.isAvailable).length;
  const occupiedOnFloor = currentFloorAvailabilities.filter((a) => a.isOccupied).length;
  const maintenanceOnFloor = currentFloorAvailabilities.filter((a) => a.isMaintenance).length;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
      {/* Controls Bar: Floor switcher + Type filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        {/* Floor selector (Segmented control) */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-950/70 border border-slate-800 rounded-xl">
          <button
            onClick={() => setSelectedFloor(1)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              selectedFloor === 1
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Level 1 (Ground · EV & PWD)
          </button>
          <button
            onClick={() => setSelectedFloor(2)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              selectedFloor === 2
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Level 2 (Upper Deck)
          </button>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-slate-500">Filter type:</span>
          {(['ALL', 'STANDARD', 'EV', 'HANDICAP', 'COMPACT'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-2.5 py-1 text-xs rounded-lg transition-colors font-medium ${
                typeFilter === t
                  ? 'bg-slate-700 text-white border border-slate-600'
                  : 'text-slate-400 hover:text-slate-200 bg-slate-800/40 hover:bg-slate-800'
              }`}
            >
              {t === 'ALL' ? 'All Bays' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Legend & Current Floor Status Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-400 bg-slate-950/40 px-4 py-3 rounded-xl border border-slate-800/60">
        <div className="flex items-center gap-5 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-emerald-500/20 border border-emerald-500 inline-block" />
            <span className="text-slate-300 font-medium">Available</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-rose-500/20 border border-rose-500 inline-block" />
            <span className="text-slate-300 font-medium">Occupied in window</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-amber-500/20 border border-amber-500 inline-block" />
            <span className="text-slate-300 font-medium">Under Maintenance</span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono-numbers">
          <span>
            Available: <strong className="text-emerald-400 font-semibold">{availableOnFloor}</strong>
          </span>
          <span className="text-slate-600">|</span>
          <span>
            Occupied: <strong className="text-rose-400 font-semibold">{occupiedOnFloor}</strong>
          </span>
          {maintenanceOnFloor > 0 && (
            <>
              <span className="text-slate-600">|</span>
              <span>
                Maintenance:{' '}
                <strong className="text-amber-400 font-semibold">{maintenanceOnFloor}</strong>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Visual Realistic Parking Lot Blueprint */}
      <div className="relative bg-slate-950/90 border border-slate-800 rounded-2xl p-5 overflow-hidden">
        {/* Driveway Entry Header */}
        <div className="flex items-center justify-between text-xs text-slate-500 font-mono-numbers mb-4 border-b border-dashed border-slate-800 pb-2">
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <ArrowRight className="w-3.5 h-3.5" /> NORTH VEHICLE ENTRY GATE
          </span>
          <span className="text-slate-400 tracking-wider">
            SPEED LIMIT 10 KM/H · SENSORLESS DYNAMIC TIMELINES
          </span>
          <span className="flex items-center gap-1.5 text-indigo-400 font-medium">
            SOUTH EXIT GATE <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* Row 1 Bays */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
          {row1Slots.map((slot) => (
            <SlotCard
              key={slot.id}
              slot={slot}
              timeWindow={timeWindow}
              reservations={reservations}
              onSelectSlot={onSelectSlot}
              onViewReservation={onViewReservation}
            />
          ))}
        </div>

        {/* Central Driving Lane Runway */}
        <div className="my-5 py-3 px-4 bg-slate-900/90 border-y border-dashed border-slate-700/70 rounded-lg flex items-center justify-between text-[11px] text-slate-400 font-mono tracking-widest">
          <span>◀ ── DRIVEWAY LANE</span>
          <div className="flex items-center gap-8 text-slate-500">
            <span>◄◄◄ ONE-WAY TRAFFIC FLOW</span>
            <span>PEDESTRIAN STRIPES ▨▨▨</span>
          </div>
          <span>SLOT ACCESS ONLY ── ▶</span>
        </div>

        {/* Row 2 Bays */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
          {row2Slots.map((slot) => (
            <SlotCard
              key={slot.id}
              slot={slot}
              timeWindow={timeWindow}
              reservations={reservations}
              onSelectSlot={onSelectSlot}
              onViewReservation={onViewReservation}
            />
          ))}
        </div>
      </div>

      {/* Explanatory footer note */}
      <div className="flex items-start gap-2.5 text-xs text-slate-400 bg-slate-800/40 p-3.5 rounded-xl border border-slate-800">
        <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Collision Prevention Guarantee:</strong> Slots marked as <em>Occupied</em> are
          reserved by drivers whose booked time intervals overlap with your selected window (
          {formatTimeDisplay(timeWindow.startTime)} – {formatTimeDisplay(timeWindow.endTime)} on{' '}
          {timeWindow.date}). Adjusting your time window dynamically updates slot availability
          without requiring physical ground sensors.
        </p>
      </div>
    </div>
  );
};

interface SlotCardProps {
  slot: ParkingSlot;
  timeWindow: TimeWindow;
  reservations: Reservation[];
  onSelectSlot: (slot: ParkingSlot) => void;
  onViewReservation: (reservation: Reservation) => void;
}

const SlotCard: React.FC<SlotCardProps> = ({
  slot,
  timeWindow,
  reservations,
  onSelectSlot,
  onViewReservation,
}) => {
  const { isAvailable, isOccupied, isMaintenance, conflictingReservation, estimatedCost } =
    computeSlotAvailability(slot, timeWindow, reservations);

  return (
    <div
      onClick={() => {
        if (isAvailable) {
          onSelectSlot(slot);
        } else if (conflictingReservation) {
          onViewReservation(conflictingReservation);
        }
      }}
      className={`relative rounded-xl p-3.5 border transition-all duration-200 select-none flex flex-col justify-between min-h-[145px] ${
        isMaintenance
          ? 'border-amber-500/30 bg-amber-500/5 text-amber-200/80 cursor-not-allowed opacity-75'
          : isOccupied
          ? 'border-rose-500/40 bg-rose-500/10 text-rose-200 cursor-pointer hover:border-rose-400 hover:shadow-lg hover:shadow-rose-500/10'
          : 'border-emerald-500/40 bg-emerald-500/5 text-emerald-100 hover:border-emerald-400 hover:shadow-lg hover:shadow-emerald-500/15 hover:scale-[1.02] cursor-pointer'
      }`}
    >
      {/* Top row: Bay ID and Type Indicator */}
      <div className="flex items-start justify-between">
        <div>
          <span className="text-base font-extrabold tracking-tight text-white font-mono-numbers">
            {slot.id}
          </span>
          <span className="block text-[11px] text-slate-400">
            ${slot.hourlyRate.toFixed(2)}/hr
          </span>
        </div>

        {/* Feature icon */}
        <div className="flex items-center gap-1">
          {slot.type === 'EV' && (
            <span
              title={`EV Fast Charger (${slot.chargerPowerKw}kW)`}
              className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-teal-500/15 text-teal-400 border border-teal-500/30 flex items-center gap-0.5"
            >
              <Zap className="w-2.5 h-2.5" />
              <span>{slot.chargerPowerKw}kW</span>
            </span>
          )}
          {slot.type === 'HANDICAP' && (
            <span
              title="Accessible Parking (PWD)"
              className="p-1 rounded text-[10px] bg-blue-500/15 text-blue-400 border border-blue-500/30"
            >
              <Accessibility className="w-3 h-3" />
            </span>
          )}
          {slot.type === 'VIP' && (
            <span
              title="VIP Reserved Bay"
              className="p-1 rounded text-[10px] bg-purple-500/15 text-purple-400 border border-purple-500/30 font-semibold"
            >
              VIP
            </span>
          )}
        </div>
      </div>

      {/* Middle status graphic: Car Silhouette or Charging */}
      <div className="my-2 py-1">
        {isMaintenance ? (
          <div className="flex items-center gap-1.5 text-xs text-amber-400">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate text-[11px]">Under repair</span>
          </div>
        ) : isOccupied && conflictingReservation ? (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1 text-xs font-semibold text-rose-300">
              <Car className="w-3.5 h-3.5 text-rose-400" />
              <span className="truncate font-mono-numbers">
                {conflictingReservation.vehiclePlate}
              </span>
            </div>
            <div className="text-[10px] text-rose-300/80 font-mono-numbers">
              {conflictingReservation.startTime}–{conflictingReservation.endTime}
            </div>
          </div>
        ) : (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1 text-xs font-semibold text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Ready to book</span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono-numbers">
              Est: ${estimatedCost.toFixed(2)}
            </div>
          </div>
        )}
      </div>

      {/* Bottom CTA / Status hint */}
      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
        {isMaintenance ? (
          <span className="text-amber-400/90 flex items-center gap-1">
            <Lock className="w-3 h-3" /> Offline
          </span>
        ) : isOccupied ? (
          <span className="text-rose-400 flex items-center gap-1 font-medium hover:underline">
            Conflict details →
          </span>
        ) : (
          <span className="text-emerald-400 font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
            Click to Reserve →
          </span>
        )}
      </div>
    </div>
  );
};
