import React, { useState } from 'react';
import {
  X,
  Car,
  Calendar,
  Clock,
  Zap,
  Accessibility,
  CheckCircle2,
  DollarSign,
  AlertCircle,
  Dices,
} from 'lucide-react';
import {
  ParkingSlot,
  Reservation,
  TimeWindow,
  VehicleClassification,
} from '../types/parking';
import {
  calculateDurationHours,
  formatTimeDisplay,
  findConflictingReservation,
} from '../utils/collisionEngine';

interface BookingModalProps {
  slot: ParkingSlot;
  timeWindow: TimeWindow;
  allReservations: Reservation[];
  onClose: () => void;
  onConfirmBooking: (
    bookingData: Omit<Reservation, 'id' | 'createdAt'>
  ) => void;
}

const SAMPLE_VEHICLES = [
  { name: 'Marcus Sterling', plate: 'CA-77-NX-9011', type: 'Sedan' as VehicleClassification },
  { name: 'Sarah Lin', plate: 'NY-34-EV-8822', type: 'EV' as VehicleClassification },
  { name: 'David Miller', plate: 'TX-55-TR-4029', type: 'SUV' as VehicleClassification },
  { name: 'Priya Sharma', plate: 'KA-05-MK-1122', type: 'Compact' as VehicleClassification },
];

export const BookingModal: React.FC<BookingModalProps> = ({
  slot,
  timeWindow,
  allReservations,
  onClose,
  onConfirmBooking,
}) => {
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleClassification>(
    slot.type === 'EV' ? 'EV' : 'Sedan'
  );
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const durationHours = calculateDurationHours(timeWindow.startTime, timeWindow.endTime);
  const totalPrice = Math.round(durationHours * slot.hourlyRate * 100) / 100;

  // Collision check
  const conflict = findConflictingReservation(slot.id, timeWindow, allReservations);

  const handleFillSample = () => {
    const sample = SAMPLE_VEHICLES[Math.floor(Math.random() * SAMPLE_VEHICLES.length)];
    setUserName(sample.name);
    setUserEmail(`${sample.name.toLowerCase().replace(' ', '.')}@example.com`);
    setUserPhone('+1 (555) ' + Math.floor(100 + Math.random() * 900) + '-' + Math.floor(1000 + Math.random() * 9000));
    setVehiclePlate(sample.plate);
    setVehicleType(sample.type);
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (durationHours <= 0) {
      setErrorMsg('Reservation end time must be strictly after the start time.');
      return;
    }

    if (!userName.trim() || !vehiclePlate.trim()) {
      setErrorMsg('Please enter the driver name and vehicle license plate.');
      return;
    }

    // Re-verify collision
    const activeConflict = findConflictingReservation(slot.id, timeWindow, allReservations);
    if (activeConflict) {
      setErrorMsg(
        `Conflict detected: Slot ${slot.id} has already been reserved by ${activeConflict.userName} for ${activeConflict.startTime}–${activeConflict.endTime}.`
      );
      return;
    }

    onConfirmBooking({
      slotId: slot.id,
      userName: userName.trim(),
      userEmail: userEmail.trim() || `${userName.trim().toLowerCase().replace(/\s+/g, '.')}@user.com`,
      userPhone: userPhone.trim() || '+1 (555) 000-0000',
      vehiclePlate: vehiclePlate.trim().toUpperCase(),
      vehicleType,
      date: timeWindow.date,
      startTime: timeWindow.startTime,
      endTime: timeWindow.endTime,
      totalPrice,
      status: 'CONFIRMED',
      notes,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Car className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight">
              Reserve Parking Bay: {slot.id}
            </h3>
            <span className="text-xs text-slate-400">
              Level {slot.floor} · {slot.type} Parking · ${slot.hourlyRate.toFixed(2)}/hr
            </span>
          </div>
        </div>

        {/* Time Window & Pricing Summary Card */}
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 mb-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" /> Date:
            </span>
            <span className="font-semibold text-white font-mono-numbers">{timeWindow.date}</span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Clock className="w-3.5 h-3.5 text-indigo-400" /> Time Window:
            </span>
            <span className="font-semibold text-white font-mono-numbers">
              {formatTimeDisplay(timeWindow.startTime)} – {formatTimeDisplay(timeWindow.endTime)} (
              {durationHours} hrs)
            </span>
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-300">Total Estimated Cost</span>
            <span className="font-bold text-emerald-400 font-mono-numbers text-base">
              ${totalPrice.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Warning if conflict exists */}
        {conflict && (
          <div className="mb-5 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Slot Already Reserved:</strong> Booked by {conflict.userName} (
              {conflict.startTime} – {conflict.endTime}). Please select a different time or slot.
            </div>
          </div>
        )}

        {/* Quick Fill Button */}
        <div className="flex justify-end mb-3">
          <button
            type="button"
            onClick={handleFillSample}
            className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-medium"
          >
            <Dices className="w-3.5 h-3.5" /> Auto-fill Sample Vehicle
          </button>
        </div>

        {/* Reservation Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Driver Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Elena Rostova"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Vehicle Plate Number *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. KA-01-AB-1234"
                value={vehiclePlate}
                onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono-numbers"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Vehicle Classification
              </label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as VehicleClassification)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="EV">Electric Vehicle (EV)</option>
                <option value="Compact">Compact / Hatchback</option>
                <option value="Motorcycle">Two-Wheeler</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Phone Number (for SMS Gate Pass)
              </label>
              <input
                type="tel"
                placeholder="+1 (555) 012-3456"
                value={userPhone}
                onChange={(e) => setUserPhone(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                placeholder="driver@example.com"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-400 font-medium bg-rose-500/10 p-2.5 rounded-lg border border-rose-500/30">
              {errorMsg}
            </p>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!!conflict || durationHours <= 0}
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirm & Lock Bay</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
