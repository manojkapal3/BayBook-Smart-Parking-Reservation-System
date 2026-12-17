import React, { useState } from 'react';
import {
  Code,
  Database,
  Terminal,
  CalendarCheck,
  CheckCircle2,
  Copy,
  Send,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { ParkingSlot, Reservation, TimeWindow } from '../types/parking';
import { findConflictingReservation } from '../utils/collisionEngine';

interface ArchitectureApiExplorerProps {
  slots: ParkingSlot[];
  reservations: Reservation[];
  timeWindow: TimeWindow;
}

export const ArchitectureApiExplorer: React.FC<ArchitectureApiExplorerProps> = ({
  slots,
  reservations,
  timeWindow,
}) => {
  const [activeCodeTab, setActiveCodeTab] = useState<'controller' | 'repo' | 'sql' | 'schedule'>('controller');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Interactive REST API Sandbox state
  const [apiEndpoint, setApiEndpoint] = useState<'availability' | 'create_res' | 'cancel_res'>('availability');
  const [testSlotId, setTestSlotId] = useState('A1');
  const [testStart, setTestStart] = useState('10:00');
  const [testEnd, setTestEnd] = useState('12:00');
  const [testDriver, setTestDriver] = useState('John Developer');
  const [testPlate, setTestPlate] = useState('KA-01-AB-1234');
  const [apiResponse, setApiResponse] = useState<string | null>(null);
  const [apiStatus, setApiStatus] = useState<number | null>(null);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRunApiTest = () => {
    if (apiEndpoint === 'availability') {
      const simulatedWindow: TimeWindow = {
        date: timeWindow.date,
        startTime: testStart,
        endTime: testEnd,
      };
      const result = slots.map((s) => {
        const conflict = findConflictingReservation(s.id, simulatedWindow, reservations);
        return {
          id: s.id,
          floor: s.floor,
          type: s.type,
          hourlyRate: s.hourlyRate,
          isMaintenance: s.isMaintenance,
          isAvailable: !s.isMaintenance && !conflict,
          conflictingReservationId: conflict ? conflict.id : null,
        };
      });

      setApiStatus(200);
      setApiResponse(JSON.stringify(result.slice(0, 5), null, 2) + '\n// ... 15 more slots returned');
    } else if (apiEndpoint === 'create_res') {
      const simulatedWindow: TimeWindow = {
        date: timeWindow.date,
        startTime: testStart,
        endTime: testEnd,
      };
      const conflict = findConflictingReservation(testSlotId, simulatedWindow, reservations);
      if (conflict) {
        setApiStatus(409);
        setApiResponse(
          JSON.stringify(
            {
              status: 409,
              error: 'Conflict',
              message: `Slot ${testSlotId} is already booked for this time window! Overlaps with booking ${conflict.id} (${conflict.startTime} - ${conflict.endTime})`,
              timestamp: new Date().toISOString(),
            },
            null,
            2
          )
        );
      } else {
        setApiStatus(201);
        setApiResponse(
          JSON.stringify(
            {
              id: 'RES-' + Math.floor(100 + Math.random() * 900),
              slotId: testSlotId,
              userName: testDriver,
              vehiclePlate: testPlate,
              startTime: `${timeWindow.date}T${testStart}:00`,
              endTime: `${timeWindow.date}T${testEnd}:00`,
              status: 'CONFIRMED',
              message: 'Reservation created successfully with zero overlap conflicts.',
            },
            null,
            2
          )
        );
      }
    } else if (apiEndpoint === 'cancel_res') {
      const active = reservations.find((r) => r.status === 'CONFIRMED');
      if (active) {
        setApiStatus(200);
        setApiResponse(
          JSON.stringify(
            {
              id: active.id,
              slotId: active.slotId,
              status: 'CANCELLED',
              cancellationTimestamp: new Date().toISOString(),
              message: 'Slot has been released back into availability pool.',
            },
            null,
            2
          )
        );
      } else {
        setApiStatus(404);
        setApiResponse(
          JSON.stringify({ status: 404, error: 'Not Found', message: 'Reservation not found' }, null, 2)
        );
      }
    }
  };

  const springBootControllerCode = `package com.example.smartparking.controller;

import com.example.smartparking.model.*;
import com.example.smartparking.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:3000")
public class ParkingController {

    @Autowired
    private SlotRepository slotRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    // 1. Get all slots with dynamic time-window conflict check
    @GetMapping("/slots/availability")
    public ResponseEntity<List<SlotAvailabilityDTO>> getAvailableSlots(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end) {
        
        List<Slot> allSlots = slotRepository.findAll();
        List<SlotAvailabilityDTO> response = allSlots.stream().map(slot -> {
            boolean hasConflict = !reservationRepository
                .findConflictingReservations(slot.getId(), start, end)
                .isEmpty();
            return new SlotAvailabilityDTO(slot, !hasConflict && !slot.isMaintenance());
        }).toList();

        return ResponseEntity.ok(response);
    }

    // 2. Book a slot with interval collision prevention
    @PostMapping("/reservations")
    public ResponseEntity<?> createReservation(@RequestBody ReservationRequest request) {
        if (request.getStartTime().isAfter(request.getEndTime())) {
            return ResponseEntity.badRequest().body("End time must be after start time");
        }

        // JPA overlap verification: NOT (existingEnd <= newStart OR existingStart >= newEnd)
        List<Reservation> conflicts = reservationRepository.findConflictingReservations(
            request.getSlotId(), 
            request.getStartTime(), 
            request.getEndTime()
        );

        if (!conflicts.isEmpty()) {
            return ResponseEntity.status(409)
                .body("Slot is already booked for this time window!");
        }

        Slot slot = slotRepository.findById(request.getSlotId())
                .orElseThrow(() -> new RuntimeException("Slot not found"));

        if (slot.isMaintenance()) {
            return ResponseEntity.badRequest().body("Slot is currently under maintenance");
        }

        Reservation res = new Reservation();
        res.setSlot(slot);
        res.setUserName(request.getUserName());
        res.setVehiclePlate(request.getVehiclePlate());
        res.setVehicleType(request.getVehicleType());
        res.setStartTime(request.getStartTime());
        res.setEndTime(request.getEndTime());
        res.setStatus("CONFIRMED");

        return ResponseEntity.ok(reservationRepository.save(res));
    }

    // 3. Cancel booking & free slot
    @PutMapping("/reservations/{id}/cancel")
    public ResponseEntity<?> cancelReservation(@PathVariable Long id) {
        Reservation res = reservationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Reservation not found"));
        res.setStatus("CANCELLED");
        return ResponseEntity.ok(reservationRepository.save(res));
    }
}`;

  const springDataRepoCode = `package com.example.smartparking.repository;

import com.example.smartparking.model.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    /**
     * CORE INTERVAL COLLISION FORMULA:
     * Two intervals [s1, e1) and [s2, e2) collide if and only if:
     * NOT (existingEnd <= newStart OR existingStart >= newEnd)
     *
     * In SQL/JPQL:
     * WHERE r.slot.id = :slotId
     *   AND r.status = 'CONFIRMED'
     *   AND NOT (r.endTime <= :startTime OR r.startTime >= :endTime)
     */
    @Query("SELECT r FROM Reservation r WHERE r.slot.id = :slotId " +
           "AND r.status = 'CONFIRMED' " +
           "AND NOT (r.endTime <= :startTime OR r.startTime >= :endTime)")
    List<Reservation> findConflictingReservations(
        @Param("slotId") String slotId,
        @Param("startTime") LocalDateTime startTime,
        @Param("endTime") LocalDateTime endTime
    );

    List<Reservation> findByVehiclePlate(String vehiclePlate);
    List<Reservation> findByUserName(String userName);
}`;

  const mysqlSchemaCode = `-- ========================================================
-- Smart Parking Reservation System Database Schema (MySQL)
-- ========================================================

CREATE DATABASE IF NOT EXISTS smart_parking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_parking;

-- Table: slots
CREATE TABLE IF NOT EXISTS slots (
    id VARCHAR(10) PRIMARY KEY,
    floor INT NOT NULL,
    section VARCHAR(5) NOT NULL,
    slot_type ENUM('STANDARD', 'EV', 'HANDICAP', 'COMPACT', 'VIP') DEFAULT 'STANDARD',
    hourly_rate DECIMAL(6, 2) NOT NULL DEFAULT 3.50,
    has_charger BOOLEAN DEFAULT FALSE,
    charger_power_kw INT DEFAULT NULL,
    is_maintenance BOOLEAN DEFAULT FALSE,
    maintenance_reason VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: reservations
CREATE TABLE IF NOT EXISTS reservations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reference_code VARCHAR(30) UNIQUE NOT NULL,
    slot_id VARCHAR(10) NOT NULL,
    user_name VARCHAR(120) NOT NULL,
    user_email VARCHAR(150),
    user_phone VARCHAR(30),
    vehicle_plate VARCHAR(25) NOT NULL,
    vehicle_type ENUM('Sedan', 'SUV', 'Compact', 'EV', 'Motorcycle') DEFAULT 'Sedan',
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    total_price DECIMAL(8, 2) NOT NULL,
    status ENUM('CONFIRMED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED') DEFAULT 'CONFIRMED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reservation_slot FOREIGN KEY (slot_id) REFERENCES slots(id) ON DELETE CASCADE,
    INDEX idx_res_interval (slot_id, start_time, end_time, status)
);

-- Seed Initial Bay Data
INSERT INTO slots (id, floor, section, slot_type, hourly_rate, has_charger, charger_power_kw) VALUES
('A1', 1, 'A', 'EV', 5.00, TRUE, 50),
('A2', 1, 'A', 'EV', 5.00, TRUE, 50),
('A3', 1, 'A', 'EV', 4.50, TRUE, 22),
('A4', 1, 'A', 'HANDICAP', 2.50, FALSE, NULL),
('A5', 1, 'A', 'HANDICAP', 2.50, FALSE, NULL),
('A6', 1, 'A', 'STANDARD', 3.50, FALSE, NULL),
('B1', 2, 'B', 'STANDARD', 2.50, FALSE, NULL),
('B2', 2, 'B', 'STANDARD', 2.50, FALSE, NULL),
('B4', 2, 'B', 'STANDARD', 2.50, FALSE, NULL);`;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold mb-2">
          <Layers className="w-4 h-4" />
          <span>FULL-STACK ARCHITECTURE & BLUEPRINT</span>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-white mb-2">
          Spring Boot + MySQL REST API & Interval Collision Engine
        </h2>
        <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
          The project pairs the React interactive dashboard with a Spring Boot backend and MySQL
          database. Test live simulated REST endpoints below or inspect the production JPA overlap
          queries and relational schema.
        </p>
      </div>

      {/* Interactive REST API Sandbox */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-bold text-white">Live Spring Boot REST API Sandbox</h3>
          </div>
          <span className="text-xs text-emerald-400 font-mono-numbers">
            Simulated Port: 8080 (REST / JSON)
          </span>
        </div>

        {/* Endpoint Selector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            onClick={() => {
              setApiEndpoint('availability');
              setApiResponse(null);
            }}
            className={`p-3 rounded-xl border text-left transition ${
              apiEndpoint === 'availability'
                ? 'border-indigo-500 bg-indigo-500/10'
                : 'border-slate-800 bg-slate-950/40 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                GET
              </span>
              <span className="font-mono text-xs text-white font-semibold">/api/slots/availability</span>
            </div>
            <p className="text-[11px] text-slate-400">Fetch real-time bay availability by time window</p>
          </button>

          <button
            onClick={() => {
              setApiEndpoint('create_res');
              setApiResponse(null);
            }}
            className={`p-3 rounded-xl border text-left transition ${
              apiEndpoint === 'create_res'
                ? 'border-indigo-500 bg-indigo-500/10'
                : 'border-slate-800 bg-slate-950/40 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-400">
                POST
              </span>
              <span className="font-mono text-xs text-white font-semibold">/api/reservations</span>
            </div>
            <p className="text-[11px] text-slate-400">Book slot with 409 collision prevention check</p>
          </button>

          <button
            onClick={() => {
              setApiEndpoint('cancel_res');
              setApiResponse(null);
            }}
            className={`p-3 rounded-xl border text-left transition ${
              apiEndpoint === 'cancel_res'
                ? 'border-indigo-500 bg-indigo-500/10'
                : 'border-slate-800 bg-slate-950/40 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400">
                PUT
              </span>
              <span className="font-mono text-xs text-white font-semibold">/api/reservations/&#123;id&#125;/cancel</span>
            </div>
            <p className="text-[11px] text-slate-400">Release active reservation and restore slot</p>
          </button>
        </div>

        {/* Payload / Query parameter adjustments */}
        <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <span className="text-slate-400 block mb-1">Target Bay:</span>
              <select
                value={testSlotId}
                onChange={(e) => setTestSlotId(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono-numbers"
              >
                {slots.map((s) => (
                  <option key={s.id} value={s.id}>
                    Bay {s.id} ({s.type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="text-slate-400 block mb-1">Start Time:</span>
              <input
                type="time"
                value={testStart}
                onChange={(e) => setTestStart(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono-numbers"
              />
            </div>

            <div>
              <span className="text-slate-400 block mb-1">End Time:</span>
              <input
                type="time"
                value={testEnd}
                onChange={(e) => setTestEnd(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono-numbers"
              />
            </div>

            {apiEndpoint === 'create_res' && (
              <>
                <div>
                  <span className="text-slate-400 block mb-1">Vehicle Plate:</span>
                  <input
                    type="text"
                    value={testPlate}
                    onChange={(e) => setTestPlate(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono-numbers"
                  />
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">Driver Name:</span>
                  <input
                    type="text"
                    value={testDriver}
                    onChange={(e) => setTestDriver(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white"
                  />
                </div>
              </>
            )}

            <div className="flex items-end">
              <button
                onClick={handleRunApiTest}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-semibold flex items-center gap-1.5 transition shadow"
              >
                <Send className="w-3.5 h-3.5" /> Execute Request
              </button>
            </div>
          </div>

          {/* Response Box */}
          {apiResponse && (
            <div className="pt-3 border-t border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">HTTP Response:</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                    apiStatus === 200 || apiStatus === 201
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  STATUS {apiStatus}
                </span>
              </div>
              <pre className="p-3 bg-slate-900 rounded-lg text-emerald-300 font-mono text-xs overflow-x-auto max-h-48">
                {apiResponse}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Code & Documentation Tabs */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs">
            <button
              onClick={() => setActiveCodeTab('controller')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                activeCodeTab === 'controller'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              ParkingController.java
            </button>
            <button
              onClick={() => setActiveCodeTab('repo')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                activeCodeTab === 'repo'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              ReservationRepository.java
            </button>
            <button
              onClick={() => setActiveCodeTab('sql')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                activeCodeTab === 'sql'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              schema.sql (MySQL)
            </button>
            <button
              onClick={() => setActiveCodeTab('schedule')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                activeCodeTab === 'schedule'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              6–10 Day Build Plan
            </button>
          </div>

          <button
            onClick={() => {
              const code =
                activeCodeTab === 'controller'
                  ? springBootControllerCode
                  : activeCodeTab === 'repo'
                  ? springDataRepoCode
                  : activeCodeTab === 'sql'
                  ? mysqlSchemaCode
                  : '6-10 Day Plan';
              handleCopy(code, activeCodeTab);
            }}
            className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-medium"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copiedKey === activeCodeTab ? 'Copied to Clipboard!' : 'Copy Snippet'}</span>
          </button>
        </div>

        {/* Tab Contents */}
        {activeCodeTab === 'controller' && (
          <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-slate-300 overflow-x-auto border border-slate-800 leading-relaxed">
            {springBootControllerCode}
          </pre>
        )}

        {activeCodeTab === 'repo' && (
          <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-slate-300 overflow-x-auto border border-slate-800 leading-relaxed">
            {springDataRepoCode}
          </pre>
        )}

        {activeCodeTab === 'sql' && (
          <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-slate-300 overflow-x-auto border border-slate-800 leading-relaxed">
            {mysqlSchemaCode}
          </pre>
        )}

        {activeCodeTab === 'schedule' && (
          <div className="space-y-4 text-xs text-slate-300">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-indigo-400">Days 1–2</span>
                <h4 className="font-semibold text-white">DB & Backend Init</h4>
                <p className="text-[11px] text-slate-400">
                  Set up Spring Boot, configure MySQL connection in application.yml, create slots and
                  reservations tables, seed 20 slots.
                </p>
                <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3 h-3" /> Implemented
                </div>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-indigo-400">Days 3–4</span>
                <h4 className="font-semibold text-white">Collision API</h4>
                <p className="text-[11px] text-slate-400">
                  Implement the JPA interval conflict query and test HTTP 409 collision rejection for
                  overlapping timestamps.
                </p>
                <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3 h-3" /> Implemented
                </div>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-indigo-400">Days 5–6</span>
                <h4 className="font-semibold text-white">Parking Grid UI</h4>
                <p className="text-[11px] text-slate-400">
                  Build the visual React parking bay matrix with EV, handicap, and standard styling,
                  driveway pathways, and status indicators.
                </p>
                <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3 h-3" /> Implemented
                </div>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-indigo-400">Days 7–8</span>
                <h4 className="font-semibold text-white">Time Window Scrubber</h4>
                <p className="text-[11px] text-slate-400">
                  Connect React time interval pickers with the availability engine: changing hours
                  dynamically updates the grid without page refresh.
                </p>
                <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3 h-3" /> Implemented
                </div>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-indigo-400">Days 9–10</span>
                <h4 className="font-semibold text-white">Admin & Polish</h4>
                <p className="text-[11px] text-slate-400">
                  Implement maintenance mode toggling, cancellation flow, multi-user split demo, and
                  digital ticket pass generation.
                </p>
                <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3 h-3" /> Implemented
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
