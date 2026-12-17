import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  QrCode,
  Printer,
  Calendar,
  Clock,
  Car,
  MapPin,
  ShieldCheck,
  AlertOctagon,
} from 'lucide-react';
import { Reservation, ParkingSlot } from '../types/parking';
import { formatTimeDisplay } from '../utils/collisionEngine';

interface ParkingPassModalProps {
  reservation: Reservation;
  slot?: ParkingSlot;
  onClose: () => void;
  onCancelBooking: (id: string) => void;
}

export const ParkingPassModal: React.FC<ParkingPassModalProps> = ({
  reservation,
  slot,
  onClose,
  onCancelBooking,
}) => {
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [printedAlert, setPrintedAlert] = useState(false);

  const handlePrint = () => {
    setPrintedAlert(true);
    setTimeout(() => setPrintedAlert(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center pb-4 border-b border-slate-800">
          <div className="w-12 h-12 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white tracking-tight">Smart Parking Pass</h3>
          <p className="text-xs text-slate-400 font-mono-numbers">
            Booking ID: <strong className="text-indigo-400">{reservation.id}</strong>
          </p>
        </div>

        {/* Printable Pass Card */}
        <div className="mt-4 p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
          {/* Slot Badge and Floor */}
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block">
                Allocated Bay
              </span>
              <span className="text-2xl font-black text-white font-mono-numbers">
                Slot {reservation.slotId}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block">
                Floor Deck
              </span>
              <span className="text-sm font-bold text-indigo-400">
                Level {slot ? slot.floor : '1'} (North Wing)
              </span>
            </div>
          </div>

          {/* QR Code Graphic (SVG generated) */}
          <div className="py-3 px-4 bg-white rounded-xl flex flex-col items-center justify-center text-slate-950">
            <div className="w-32 h-32 flex items-center justify-center relative">
              <QrCode className="w-28 h-28 text-slate-900" />
            </div>
            <span className="text-[10px] font-mono tracking-widest text-slate-700 mt-1 uppercase">
              SCAN AT ENTRY BARRIER · {reservation.id}
            </span>
          </div>

          {/* Booking Metadata Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs text-slate-300 pt-1">
            <div>
              <span className="text-slate-500 block text-[11px]">Driver</span>
              <strong className="text-white truncate block">{reservation.userName}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">Vehicle Plate</span>
              <strong className="text-white font-mono-numbers">{reservation.vehiclePlate}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">Date</span>
              <strong className="text-white font-mono-numbers">{reservation.date}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">Window</span>
              <strong className="text-white font-mono-numbers">
                {formatTimeDisplay(reservation.startTime)} – {formatTimeDisplay(reservation.endTime)}
              </strong>
            </div>
          </div>

          {/* Amount Paid */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-400">Total Paid</span>
            <span className="text-emerald-400 font-bold font-mono-numbers text-sm">
              ${reservation.totalPrice.toFixed(2)} USD
            </span>
          </div>
        </div>

        {printedAlert && (
          <div className="mt-3 p-2 bg-indigo-950/80 border border-indigo-700 rounded-lg text-xs text-indigo-200 text-center">
            Digital Pass PDF prepared for offline saving.
          </div>
        )}

        {/* Cancellation Confirmation Prompt */}
        {showCancelConfirm ? (
          <div className="mt-4 p-3 bg-rose-950/40 border border-rose-800/60 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold">
              <AlertOctagon className="w-4 h-4" />
              <span>Cancel this reservation?</span>
            </div>
            <p className="text-[11px] text-slate-400">
              The slot will immediately become available to other drivers during this time window.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setShowCancelConfirm(false)}
                className="flex-1 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg font-medium transition"
              >
                Keep Booking
              </button>
              <button
                onClick={() => {
                  onCancelBooking(reservation.id);
                  onClose();
                }}
                className="flex-1 py-1.5 px-3 bg-rose-600 hover:bg-rose-500 text-white text-xs rounded-lg font-semibold transition"
              >
                Yes, Cancel Slot
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition border border-slate-700"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save
            </button>

            {reservation.status === 'CONFIRMED' && (
              <button
                onClick={() => setShowCancelConfirm(true)}
                className="py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-xl text-xs font-medium flex items-center justify-center gap-1 transition border border-rose-500/30"
              >
                Cancel Booking
              </button>
            )}

            <button
              onClick={onClose}
              className="flex-1 py-2 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
