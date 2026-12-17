import React, { useState } from 'react';
import {
  Shield,
  Sliders,
  DollarSign,
  Zap,
  Wrench,
  CheckCircle2,
  XCircle,
  Plus,
  RefreshCw,
  Search,
  AlertTriangle,
} from 'lucide-react';
import {
  ParkingSlot,
  Reservation,
  TimeWindow,
  SlotType,
} from '../types/parking';
import {
  getOccupancyStats,
  formatTimeDisplay,
  hasTimeOverlap,
} from '../utils/collisionEngine';

interface AdminDashboardProps {
  slots: ParkingSlot[];
  reservations: Reservation[];
  timeWindow: TimeWindow;
  onUpdateSlots: (updatedSlots: ParkingSlot[]) => void;
  onCancelReservation: (id: string) => void;
  onResetDefaults: () => void;
  onSimulateRush: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  slots,
  reservations,
  timeWindow,
  onUpdateSlots,
  onCancelReservation,
  onResetDefaults,
  onSimulateRush,
}) => {
  const [activeAdminSubTab, setActiveAdminSubTab] = useState<'slots' | 'reservations'>('slots');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [tempRate, setTempRate] = useState<number>(3.5);

  const stats = getOccupancyStats(slots, timeWindow, reservations);

  // Slot maintenance toggle
  const toggleMaintenance = (slotId: string) => {
    const nextSlots = slots.map((s) => {
      if (s.id === slotId) {
        return {
          ...s,
          isMaintenance: !s.isMaintenance,
          maintenanceReason: !s.isMaintenance
            ? 'Scheduled maintenance inspection'
            : undefined,
        };
      }
      return s;
    });
    onUpdateSlots(nextSlots);
  };

  // Change slot type
  const changeSlotType = (slotId: string, newType: SlotType) => {
    const nextSlots = slots.map((s) => {
      if (s.id === slotId) {
        const isEv = newType === 'EV';
        return {
          ...s,
          type: newType,
          hasCharger: isEv,
          chargerPowerKw: isEv ? 50 : undefined,
        };
      }
      return s;
    });
    onUpdateSlots(nextSlots);
  };

  // Save hourly rate
  const saveHourlyRate = (slotId: string) => {
    const nextSlots = slots.map((s) => {
      if (s.id === slotId) {
        return { ...s, hourlyRate: tempRate };
      }
      return s;
    });
    onUpdateSlots(nextSlots);
    setEditingSlotId(null);
  };

  // Filtered reservations for the admin table
  const filteredReservations = reservations.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.userName.toLowerCase().includes(q) ||
      r.vehiclePlate.toLowerCase().includes(q) ||
      r.slotId.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Admin KPI Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <span className="text-[11px] font-medium text-slate-400 block uppercase">
            Total Capacity
          </span>
          <p className="text-2xl font-black text-white mt-1 font-mono-numbers">
            {stats.totalCapacity}
          </p>
          <span className="text-[11px] text-slate-500">All levels combined</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <span className="text-[11px] font-medium text-slate-400 block uppercase">
            Available In Window
          </span>
          <p className="text-2xl font-black text-emerald-400 mt-1 font-mono-numbers">
            {stats.availableCount}
          </p>
          <span className="text-[11px] text-slate-500">
            {formatTimeDisplay(timeWindow.startTime)}–{formatTimeDisplay(timeWindow.endTime)}
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <span className="text-[11px] font-medium text-slate-400 block uppercase">
            Reserved In Window
          </span>
          <p className="text-2xl font-black text-rose-400 mt-1 font-mono-numbers">
            {stats.occupiedCount}
          </p>
          <span className="text-[11px] text-slate-500">Active collisions</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <span className="text-[11px] font-medium text-slate-400 block uppercase">
            In Maintenance
          </span>
          <p className="text-2xl font-black text-amber-400 mt-1 font-mono-numbers">
            {stats.maintenanceCount}
          </p>
          <span className="text-[11px] text-slate-500">Bays taken offline</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <span className="text-[11px] font-medium text-slate-400 block uppercase">
            Occupancy Rate
          </span>
          <p className="text-2xl font-black text-indigo-400 mt-1 font-mono-numbers">
            {stats.occupancyRatePct}%
          </p>
          <span className="text-[11px] text-slate-500">Current load</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <span className="text-[11px] font-medium text-slate-400 block uppercase">
            Window Revenue
          </span>
          <p className="text-2xl font-black text-teal-400 mt-1 font-mono-numbers">
            ${stats.projectedRevenue.toFixed(2)}
          </p>
          <span className="text-[11px] text-slate-500">Selected interval</span>
        </div>
      </div>

      {/* Admin Action Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* Sub-tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs">
          <button
            onClick={() => setActiveAdminSubTab('slots')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
              activeAdminSubTab === 'slots'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Bay Configurations & Rates ({slots.length})
          </button>
          <button
            onClick={() => setActiveAdminSubTab('reservations')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
              activeAdminSubTab === 'reservations'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Master Reservations Audit ({reservations.length})
          </button>
        </div>

        {/* Quick Simulation Tools */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onSimulateRush}
            className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-indigo-950/70 border border-indigo-700/60 hover:bg-indigo-900/60 text-indigo-300 transition flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Simulate Rush (+3 Bookings)
          </button>

          <button
            onClick={onResetDefaults}
            className="px-3 py-1.5 text-xs font-medium rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset Default Data
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Slot Configuration Table */}
      {activeAdminSubTab === 'slots' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white">Parking Slot Inventory</h3>
              <p className="text-xs text-slate-400">
                Override operational status, reassign bay classification, or tune hourly pricing.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/70 text-slate-400 uppercase text-[11px] font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Bay ID</th>
                  <th className="py-3 px-4">Floor Level</th>
                  <th className="py-3 px-4">Bay Classification</th>
                  <th className="py-3 px-4">Hourly Rate</th>
                  <th className="py-3 px-4">Operational Status</th>
                  <th className="py-3 px-4 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {slots.map((slot) => {
                  const isEditing = editingSlotId === slot.id;

                  return (
                    <tr key={slot.id} className="hover:bg-slate-800/25 transition">
                      <td className="py-3 px-4 font-bold text-white font-mono-numbers text-sm">
                        {slot.id}
                      </td>

                      <td className="py-3 px-4 text-slate-400">Level {slot.floor}</td>

                      <td className="py-3 px-4">
                        <select
                          value={slot.type}
                          onChange={(e) => changeSlotType(slot.id, e.target.value as SlotType)}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        >
                          <option value="STANDARD">STANDARD</option>
                          <option value="EV">EV CHARGER</option>
                          <option value="HANDICAP">HANDICAP (PWD)</option>
                          <option value="COMPACT">COMPACT</option>
                          <option value="VIP">VIP</option>
                        </select>
                      </td>

                      <td className="py-3 px-4 font-mono-numbers">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <span className="text-slate-500">$</span>
                            <input
                              type="number"
                              step="0.5"
                              value={tempRate}
                              onChange={(e) => setTempRate(parseFloat(e.target.value) || 0)}
                              className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-white"
                            />
                            <button
                              onClick={() => saveHourlyRate(slot.id)}
                              className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-semibold"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingSlotId(slot.id);
                              setTempRate(slot.hourlyRate);
                            }}
                            className="hover:underline text-indigo-400 font-semibold"
                          >
                            ${slot.hourlyRate.toFixed(2)}/hr
                          </button>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {slot.isMaintenance ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            <Wrench className="w-3 h-3" /> Offline / Maintenance
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" /> Operational
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => toggleMaintenance(slot.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                            slot.isMaintenance
                              ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {slot.isMaintenance ? 'Restore Online' : 'Take Offline'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Master Reservations Audit */}
      {activeAdminSubTab === 'reservations' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white">Reservations Ledger</h3>
              <p className="text-xs text-slate-400">
                All booking records stored in the simulated MySQL database with collision history.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search audit records..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950/70 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 font-mono-numbers"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/70 text-slate-400 uppercase text-[11px] font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Ref ID</th>
                  <th className="py-3 px-4">Bay</th>
                  <th className="py-3 px-4">Driver</th>
                  <th className="py-3 px-4">Plate & Vehicle</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Cost</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Override</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredReservations.map((res) => (
                  <tr key={res.id} className="hover:bg-slate-800/25 transition">
                    <td className="py-3 px-4 font-mono-numbers text-indigo-400 font-semibold">
                      {res.id}
                    </td>
                    <td className="py-3 px-4 font-bold text-white font-mono-numbers">
                      {res.slotId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-white">{res.userName}</div>
                      <div className="text-[10px] text-slate-500">{res.userPhone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono-numbers font-semibold text-slate-200">
                        {res.vehiclePlate}
                      </div>
                      <div className="text-[10px] text-slate-400">{res.vehicleType}</div>
                    </td>
                    <td className="py-3 px-4 font-mono-numbers">
                      <div>{res.date}</div>
                      <div className="text-slate-400 text-[11px]">
                        {res.startTime} – {res.endTime}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-numbers text-emerald-400 font-semibold">
                      ${res.totalPrice.toFixed(2)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          res.status === 'CONFIRMED'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {res.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {res.status === 'CONFIRMED' && (
                        <button
                          onClick={() => onCancelReservation(res.id)}
                          className="text-xs text-rose-400 hover:text-rose-300 font-semibold hover:underline"
                        >
                          Revoke Slot
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
