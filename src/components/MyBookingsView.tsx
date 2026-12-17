import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Car,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  QrCode,
  AlertCircle,
  Plus,
} from 'lucide-react';
import { Reservation, ParkingSlot, ReservationStatus } from '../types/parking';
import { formatTimeDisplay } from '../utils/collisionEngine';

interface MyBookingsViewProps {
  reservations: Reservation[];
  slots: ParkingSlot[];
  onCancelReservation: (id: string) => void;
  onViewPass: (reservation: Reservation) => void;
  onGoToBooking: () => void;
}

export const MyBookingsView: React.FC<MyBookingsViewProps> = ({
  reservations,
  slots,
  onCancelReservation,
  onViewPass,
  onGoToBooking,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReservationStatus>('ALL');
  const [cancelingId, setCancelingId] = useState<string | null>(null);

  const filteredReservations = reservations.filter((res) => {
    if (statusFilter !== 'ALL' && res.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchPlate = res.vehiclePlate.toLowerCase().includes(q);
      const matchName = res.userName.toLowerCase().includes(q);
      const matchSlot = res.slotId.toLowerCase().includes(q);
      const matchId = res.id.toLowerCase().includes(q);
      if (!matchPlate && !matchName && !matchSlot && !matchId) return false;
    }
    return true;
  });

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Booking Management</h2>
          <p className="text-xs text-slate-400">
            Review your confirmed parking reservations, access digital passes, or cancel spots.
          </p>
        </div>

        <button
          onClick={onGoToBooking}
          className="px-3.5 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl flex items-center gap-1.5 transition shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" /> Book Another Bay
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by license plate, driver name, or slot ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950/60 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono-numbers"
          />
        </div>

        {/* Status Filter buttons */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-950/60 border border-slate-800 rounded-xl">
          {(['ALL', 'CONFIRMED', 'CANCELLED'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                statusFilter === status
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {status === 'ALL' ? 'All Bookings' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings List */}
      {filteredReservations.length === 0 ? (
        <div className="text-center py-12 px-4 border border-dashed border-slate-800 rounded-2xl bg-slate-950/30">
          <Car className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white mb-1">No reservations found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
            {searchTerm || statusFilter !== 'ALL'
              ? 'Try modifying your search filter keywords.'
              : 'You have not reserved any parking bays yet.'}
          </p>
          <button
            onClick={onGoToBooking}
            className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition"
          >
            Explore Parking Grid
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-800/80">
          {filteredReservations.map((res) => {
            const slot = slots.find((s) => s.id === res.slotId);
            const isCanceling = cancelingId === res.id;

            return (
              <div
                key={res.id}
                className="py-4.5 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Left: Main info */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-base font-extrabold text-white font-mono-numbers">
                      Bay {res.slotId}
                    </span>
                    <span className="text-xs text-slate-400 font-mono-numbers">({res.id})</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1 ${
                        res.status === 'CONFIRMED'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {res.status === 'CONFIRMED' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Confirmed
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3" /> Cancelled
                        </>
                      )}
                    </span>
                    {slot && (
                      <span className="text-xs text-slate-400">
                        Level {slot.floor} · {slot.type}
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-slate-300 flex items-center gap-3 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="font-mono-numbers">{res.date}</span>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="font-mono-numbers">
                        {formatTimeDisplay(res.startTime)} – {formatTimeDisplay(res.endTime)}
                      </span>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span>
                      Vehicle:{' '}
                      <strong className="text-white font-mono-numbers">{res.vehiclePlate}</strong> (
                      {res.vehicleType})
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400">
                    Booked by: <span className="text-slate-200">{res.userName}</span> · Paid:{' '}
                    <strong className="text-emerald-400 font-mono-numbers">
                      ${res.totalPrice.toFixed(2)}
                    </strong>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 self-start lg:self-center">
                  <button
                    onClick={() => onViewPass(res)}
                    className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition flex items-center gap-1.5"
                  >
                    <QrCode className="w-3.5 h-3.5 text-indigo-400" />
                    <span>View Pass</span>
                  </button>

                  {res.status === 'CONFIRMED' && (
                    <>
                      {isCanceling ? (
                        <div className="flex items-center gap-1.5 bg-rose-950/60 p-1.5 rounded-lg border border-rose-800/80">
                          <span className="text-[11px] text-rose-300">Confirm cancel?</span>
                          <button
                            onClick={() => {
                              onCancelReservation(res.id);
                              setCancelingId(null);
                            }}
                            className="px-2 py-0.5 bg-rose-600 hover:bg-rose-500 text-white rounded text-[11px] font-semibold"
                          >
                            Yes
                          </button>
                          <button
                            onClick={() => setCancelingId(null)}
                            className="px-2 py-0.5 bg-slate-800 text-slate-300 rounded text-[11px]"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setCancelingId(res.id)}
                          className="py-1.5 px-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium border border-rose-500/20 transition"
                        >
                          Cancel Bay
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
