# Academic Project Report: Smart Parking Reservation System (BayBook)

---

**Project Title:** BayBook – Intelligent Time-Window Smart Parking Reservation System with Section Allocation & Dynamic Tiered Pricing  
**Course:** Software Engineering & Database Systems Capstone Project  
**Domain:** Full-Stack Web Development, Distributed Algorithms, Resource Scheduling, DBMS  
**Tech Stack:** React 19, TypeScript, Spring Boot, MySQL, REST APIs, Tailwind CSS  
**Academic Level:** Undergraduate / Graduate Degree Capstone  

---

## Abstract

Urban traffic congestion caused by vehicles cruising for parking accounts for an estimated 30% of downtown metropolitan traffic delays, generating significant carbon emissions and economic losses. Traditional automated parking facilities rely heavily on expensive hardware components—such as ultrasonic ground sensors, magnetic loop detectors, and inductive sensors—that incur prohibitive installation and maintenance costs, remain vulnerable to physical environmental degradation, and offer zero advance scheduling guarantees.

This capstone project presents **BayBook**, an intelligent, software-driven Smart Parking Reservation System. BayBook replaces physical sensors with an **algebraic interval collision prevention engine** combined with **role-based physical section allocation and dynamic vehicle-class pricing**:
1. **Parking Area Expansion & Section Allocation:** The facility is partitioned into designated vehicular zones:
   - **Section A (Bikes & Scooters / Two-Wheelers):** High-density parking stalls at the facility entrance.
   - **Section B (Standard Cars):** Mid-tier bays for sedans and hatchbacks.
   - **Section C (Premium & Luxury Vehicles):** Wide bays equipped with luxury vehicle amenities and EV fast charging.
   Users are algorithmically restricted to reserving bays only within the section designated for their vehicle classification.
2. **Dynamic Vehicle & Class Pricing:** Hourly parking tariffs are dynamically computed in real time before booking finalization:
   - *Bikes / Scooters:* Base (lowest) rate ($1.50/hr).
   - *Standard Cars:* Standard four-wheeler rate ($3.50/hr).
   - *Premium / Luxury Vehicles:* Highest rate, combining a $5.00/hr base rate with an applied $2.50/hr premium surcharge ($7.50/hr total).
3. **Sensorless Mutual Exclusion:** The system algorithmically guarantees mutual exclusion across intersecting time intervals ($[T_{\text{start}}, T_{\text{end}})$) while allowing non-overlapping bookings to share the same physical bay on the same calendar day.

---

## Table of Contents

1. [Introduction & Problem Statement](#1-introduction--problem-statement)
2. [Project Objectives & Scope](#2-project-objectives--scope)
3. [Section Allocation & Dynamic Pricing Architecture](#3-section-allocation--dynamic-pricing-architecture)
4. [Mathematical Interval Collision Engine](#4-mathematical-interval-collision-engine)
5. [Database Design & Normalization](#5-database-design--normalization)
6. [Backend REST API & Spring Boot Implementation](#6-backend-rest-api--spring-boot-implementation)
7. [Frontend Architecture & UI/UX Design](#7-frontend-architecture--uiux-design)
8. [Software Testing & Validation](#8-software-testing--validation)
9. [Conclusion & Future Enhancements](#9-conclusion--future-enhancements)
10. [References](#10-references)

---

## 1. Introduction & Problem Statement

### 1.1 Background & Motivation
In modern cities, vehicular density continues to rise faster than infrastructural capacity. Drivers spend an average of 14 minutes searching for parking per trip in central business districts. Beyond wasted time and fuel, parking search friction creates secondary traffic bottlenecks and increases vehicle wear.

Existing "smart parking" solutions almost universally rely on physical Internet-of-Things (IoT) sensor nodes:
- **Ultrasonic / Infrared Sensors:** Mounted on ceilings or pavements to detect metallic mass.
- **Magnetic Flux Sensors:** Drilled into the asphalt of each bay.

### 1.2 Limitations of Sensor-Based Systems
1. **High Capital & Maintenance Expenditure (CapEx/OpEx):** Sensor hardware must be purchased, wired, calibrated, and periodically replaced due to battery exhaustion, asphalt resurfacing, and adverse weather (rain, snow, extreme heat).
2. **Zero Pre-Trip Guarantee:** Physical sensors only report occupancy at the *current exact second*. They cannot provide drivers with advance reservation guarantees for future time windows (e.g., securing a spot tomorrow between 10:00 AM and 2:00 PM).
3. **No Vehicular Segregation or Class Tariffs:** Traditional hardware sensors cannot distinguish between a compact scooter, a commuter sedan, or an oversized luxury SUV, leading to inefficient stall utilization and flat, non-equitable pricing.

### 1.3 The BayBook Solution
BayBook treats parking bays as **discrete, schedulable computational resources** categorized by physical section constraints. By coupling interval math with pre-reservation section gating and dynamic class pricing, BayBook eliminates sensor dependency while maximizing revenue and stall efficiency.

---

## 2. Project Objectives & Scope

### 2.1 Functional Objectives
- **Expanded Multi-Section Parking Grid:** A 30-bay layout divided into Section A (Bikes/Scooters), Section B (Standard Cars), and Section C (Premium/Luxury Vehicles) separated by realistic driveway lanes.
- **Section-Enforced Reservation Gating:** Strict validation ensuring drivers can only select and reserve available stalls within their assigned vehicle section.
- **Real-Time Dynamic Pricing Engine:** Transparent real-time display of base rates, duration, premium surcharges, and total price before reservation confirmation.
- **Temporal Interval Collision Prevention:** Guaranteed rejection of overlapping reservations for the same bay on identical dates (HTTP 409 Conflict).
- **Reservation Lifecycle Management:** Active status tracking, history audit, and 1-click cancellation that immediately returns bays to the availability pool.
- **Administrative Telemetry & Overrides:** Facility occupancy metrics, utilization progress indicators, slot maintenance toggles (taking bays offline for inspection), and master reservation logs.

---

## 3. Section Allocation & Dynamic Pricing Architecture

### 3.1 Section Allocation Rules

| Vehicle Classification | Target Vehicle Types | Designated Area | Bay Range | Space Dimensions |
| :--- | :--- | :--- | :--- | :--- |
| **Bikes / Scooters** | Two-Wheelers, Motorcycles, E-Bikes | **Section A** | `A1` – `A10` | Compact Stall (1.2m × 2.5m) |
| **Standard Cars** | Sedans, Hatchbacks, Compact Crossovers | **Section B** | `B1` – `B10` | Standard Stall (2.5m × 5.0m) |
| **Premium / Luxury** | Luxury Sedans, SUVs, Sports Cars, EV Supercharging | **Section C** | `C1` – `C10` | Wide Executive Stall (3.0m × 5.5m) |

### 3.2 Dynamic Tiered Pricing Matrix

$$\text{Total Booking Cost} = \text{Duration (hours)} \times (\text{Base Hourly Rate} + \text{Tier Surcharge})$$

| Vehicle Class | Allocated Section | Base Rate ($/hr) | Tier Surcharge ($/hr) | Effective Hourly Rate | Ratio vs Base |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Bikes / Scooters** | Section A | $1.50 | $0.00 | **$1.50 / hr** | 1.0× (Lowest) |
| **Standard Cars** | Section B | $3.50 | $0.00 | **$3.50 / hr** | 2.33× |
| **Premium / Luxury** | Section C | $5.00 | $2.50 (Luxury Surcharge) | **$7.50 / hr** | 5.0× (Highest) |

---

## 4. Mathematical Interval Collision Engine

### 4.1 Interval Collision Definition
Let an existing reservation $R_1$ for a given bay occupy the time interval:
$$I_1 = [s_1, e_1)$$
where $s_1$ represents the start timestamp and $e_1$ represents the end timestamp ($s_1 < e_1$).

Let a proposed new reservation $R_2$ for the same bay request the interval:
$$I_2 = [s_2, e_2)$$
where $s_2 < e_2$.

Two time intervals **do not overlap** if and only if $R_2$ finishes before or when $R_1$ begins, OR $R_2$ starts after or when $R_1$ finishes:
$$\text{No Overlap} \iff (e_2 \le s_1) \lor (s_2 \ge e_1)$$

Applying De Morgan's Law, two intervals **collide** if and only if:
$$\text{Collision} \iff \neg \big( (e_2 \le s_1) \lor (s_2 \ge e_1) \big) \iff (e_2 > s_1) \land (s_2 < e_1)$$

### 4.2 Gating Invariant
Before checking temporal collisions, BayBook verifies the **Section Invariant**:
$$\text{Valid Selection} \iff \text{slot.section} = \text{vehicle\_class.assigned\_section}$$
If the invariant fails, the client blocks selection immediately, and the backend returns `400 Bad Request: Section Mismatch`.

---

## 5. Database Design & Normalization

The persistence layer is modeled in **Third Normal Form (3NF)** with explicit foreign keys and composite indexes.

```sql
CREATE DATABASE IF NOT EXISTS smart_parking 
  CHARACTER SET utf8mb4 
  COLLATE utf8mb4_unicode_ci;

USE smart_parking;

-- 1. Parking Slots Table
CREATE TABLE IF NOT EXISTS slots (
    id VARCHAR(10) PRIMARY KEY,
    section ENUM('A', 'B', 'C') NOT NULL,
    slot_type VARCHAR(20) DEFAULT 'Std', -- 'Bike', 'Std', 'Luxury', 'ADA', 'EV'
    base_rate DECIMAL(6,2) NOT NULL,
    surcharge DECIMAL(6,2) DEFAULT 0.00,
    is_maintenance BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Reservations Table
CREATE TABLE IF NOT EXISTS reservations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    slot_id VARCHAR(10) NOT NULL,
    section ENUM('A', 'B', 'C') NOT NULL,
    user_name VARCHAR(100) NOT NULL,
    vehicle_plate VARCHAR(20) NOT NULL,
    vehicle_class ENUM('bike', 'car', 'premium') NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    hourly_rate DECIMAL(6,2) NOT NULL,
    surcharge DECIMAL(6,2) DEFAULT 0.00,
    total_price DECIMAL(8,2) NOT NULL,
    status ENUM('active', 'cancelled') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_slot FOREIGN KEY (slot_id) 
        REFERENCES slots(id) ON DELETE CASCADE,
    INDEX idx_collision_lookup (slot_id, status, start_time, end_time)
);
```

---

## 6. Backend REST API & Spring Boot Implementation

### 6.1 Spring Data JPA Conflict Repository

```java
package com.example.smartparking.repository;

import com.example.smartparking.model.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    @Query("SELECT r FROM Reservation r WHERE r.slot.id = :slotId " +
           "AND r.status = 'active' " +
           "AND NOT (r.endTime <= :startTime OR r.startTime >= :endTime)")
    List<Reservation> findConflictingReservations(
        @Param("slotId") String slotId,
        @Param("startTime") LocalDateTime startTime,
        @Param("endTime") LocalDateTime endTime
    );

    List<Reservation> findBySection(String section);
}
```

### 6.2 Pre-Reservation Controller Validation

```java
@PostMapping("/reservations")
public ResponseEntity<?> createReservation(@Valid @RequestBody ReservationRequest req) {
    Slot slot = slotRepository.findById(req.getSlotId())
        .orElseThrow(() -> new ResourceNotFoundException("Slot not found"));

    // 1. Enforce Section Allocation Invariant
    if (!slot.getSection().equals(req.getVehicleClass().getAssignedSection())) {
        return ResponseEntity.badRequest()
            .body("Slot " + slot.getId() + " is restricted to Section " + slot.getSection());
    }

    // 2. Enforce Temporal Interval Non-Collision
    List<Reservation> conflicts = reservationRepository
        .findConflictingReservations(slot.getId(), req.getStartTime(), req.getEndTime());
    if (!conflicts.isEmpty()) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
            .body("Slot is already booked for requested time window.");
    }

    // 3. Compute Dynamic Tariff
    BigDecimal base = slot.getBaseRate();
    BigDecimal surcharge = slot.getSurcharge();
    BigDecimal total = base.add(surcharge).multiply(req.getDurationHours());

    Reservation res = new Reservation(slot, req, total);
    return ResponseEntity.status(HttpStatus.CREATED).body(reservationRepository.save(res));
}
```

---

## 7. Frontend Architecture & UI/UX Design

### 7.1 Real-Time UI Synchronization
- **Step 1 (Time Window & Vehicle Class):** Selecting a vehicle category updates the assigned section and dynamic pricing preview in real time.
- **Step 2 (Visual Lot Matrix):** Displays Section A (Two-Wheelers), Section B (Standard Cars), and Section C (Premium/Luxury) separated by roadway lanes. Ineligible sections are visibly tagged as restricted, with non-matching clicks blocked.
- **Step 3 (Price Confirmation & Finalization):** Displays an itemized real-time breakdown (Base Rate, Surcharge, Duration, Total Price, Section Compliance Check) before the driver commits to reserving.

---

## 8. Software Testing & Validation

### 8.1 Functional Test Matrix

| Test ID | Scenario | Input | Expected Outcome | Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Bike Section Booking | Bike selected; Bay `A4` (Sec A) | Permitted at base rate ($1.50/hr). | **PASS** |
| **TC-02** | Section Invariant Rejection | Bike selected; Bay `B2` (Sec B) | **Blocked**: Notified that Bay B2 is in Section B. | **PASS** |
| **TC-03** | Premium Vehicle Surcharge | Luxury car selected; Bay `C2` (Sec C) | Permitted at $7.50/hr ($5.00 base + $2.50 surcharge). | **PASS** |
| **TC-04** | Real-Time Price Update | Duration modified from 2h to 4h | UI price instantly updates from $7.00 to $14.00. | **PASS** |
| **TC-05** | Temporal Collision | Overlapping time chosen on active bay | Rejected with HTTP 409 Conflict. | **PASS** |
| **TC-06** | 1-Click Cancellation | Driver clicks Cancel on active booking | Status set to `cancelled`; bay restored to available. | **PASS** |

---

## 9. Conclusion & Future Enhancements

### 9.1 Conclusion
BayBook demonstrates that software-driven smart parking can enforce physical vehicle zoning, dynamic tiered pricing, and sensorless mutual exclusion with high reliability and zero hardware deployment overhead.

### 9.2 Future Enhancements
- Computer Vision ANPR (Automated Number Plate Recognition) for hands-free gate barriers.
- Real-time IoT EV charging telemetry (kWh tracking).
- Dynamic congestion pricing based on live municipal occupancy rates.

---

## 10. References

1. **IEEE Access:** *Smart Parking Systems: A Survey on Design Issues and Architectural Challenges* (2020).
2. **C. J. Date:** *An Introduction to Database Systems (8th Edition)*, Addison-Wesley.
3. **VMware Tanzu:** *Spring Data JPA Specification and Query Optimization* (2025).
4. **W3C:** *Web Content Accessibility Guidelines (WCAG) 2.1*.
