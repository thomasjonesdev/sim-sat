import { SatelliteTelemetry, SatellitePosition, EARTH_RADIUS_KM } from '@sim-sat/shared';
import { SunPosition } from './PositionCalculator.js';

/**
 * TelemetryGenerator - Simulates realistic satellite telemetry data
 * 
 * This class is responsible for:
 * - Generating realistic telemetry for satellite systems
 * - Simulating power systems (battery, solar panels, voltage)
 * - Modeling thermal behavior based on sunlight exposure
 * - Simulating attitude control system behavior
 * - Modeling communications signal quality
 * - Applying system failures and anomalies
 * 
 * Key Systems Simulated:
 * - Power: Battery charging/discharging, solar panel output, power consumption
 * - Thermal: Core temperature, solar panel temperature, battery temperature
 * - Attitude: Roll, pitch, yaw angles and angular rates
 * - Communications: Signal strength, data rate, packet loss
 */

export interface TelemetryState {
  telemetry: SatelliteTelemetry;
  lastUpdate: number;
  inSunlight: boolean;
  failures: Set<string>;
}

export class TelemetryGenerator {
  private satelliteTelemetryStates = new Map<string, TelemetryState>();

  /**
   * Initialize telemetry for a new satellite
   */
  initializeSatelliteTelemetry(satelliteName: string): SatelliteTelemetry {
    const telemetry: SatelliteTelemetry = {
      attitude: { 
        roll: 0, 
        pitch: 0, 
        yaw: 0, 
        rate: 0 
      },
      power: { 
        battery: 85 + Math.random() * 10, // Start with 85-95% battery
        solar: 0, // Will be calculated based on sunlight
        voltage: 28.5 + (Math.random() - 0.5) * 1, // 28-29V nominal
        draw: 120 + (Math.random() - 0.5) * 20 // 110-130W nominal
      },
      thermal: { 
        core: 22 + (Math.random() - 0.5) * 4, // Room temperature start
        solar: 0, // Will be calculated based on sunlight
        battery: 28 + (Math.random() - 0.5) * 4 // Slightly warm battery
      },
      communications: { 
        signal: 95, // Start with good signal
        dataRate: 2048, // 2 Kbps nominal
        packetLoss: 0.1 // Low packet loss initially
      }
    };

    this.satelliteTelemetryStates.set(satelliteName, {
      telemetry,
      lastUpdate: Date.now(),
      inSunlight: false,
      failures: new Set()
    });

    return telemetry;
  }

  /**
   * Update telemetry for a satellite based on its current state
   */
  updateSatelliteTelemetry(
    satelliteName: string,
    position: SatellitePosition,
    sunPosition: SunPosition,
    simulationTime: Date,
    failures: Set<string>
  ): SatelliteTelemetry {
    let state = this.satelliteTelemetryStates.get(satelliteName);
    
    if (!state) {
      // Initialize if not exists
      const telemetry = this.initializeSatelliteTelemetry(satelliteName);
      state = this.satelliteTelemetryStates.get(satelliteName)!;
    }

    const telemetry = state.telemetry;
    const time = simulationTime.getTime();
    const deltaTime = time - state.lastUpdate;
    const deltaMinutes = deltaTime / (1000 * 60); // Convert to minutes

    // Skip very small delta times to prevent jitter
    if (deltaMinutes < 0.0001) {
      return telemetry;
    }

    // Update sunlight exposure
    state.inSunlight = this.isInSunlight(position, sunPosition);

    // Store previous attitude for debugging
    const prevAttitude = { ...telemetry.attitude };

    // Update all telemetry subsystems
    this.updateAttitudeSystem(telemetry.attitude, deltaMinutes);
    this.updatePowerSystem(telemetry.power, state.inSunlight, deltaMinutes);
    this.updateThermalSystem(telemetry.thermal, state.inSunlight, telemetry.power, deltaMinutes);
    this.updateCommunicationsSystem(telemetry.communications, position, deltaMinutes);

    // Apply any active failures
    this.applyFailures(telemetry, failures);



    state.lastUpdate = time;
    state.failures = new Set(failures);

    return telemetry;
  }

  /**
   * Simulate attitude control system
   * Models spacecraft rotation and stabilization
   */
  private updateAttitudeSystem(
    attitude: { roll: number; pitch: number; yaw: number; rate: number },
    deltaMinutes: number
  ): void {
    // Store previous angles to calculate angular rate
    const prevRoll = attitude.roll;
    const prevPitch = attitude.pitch;
    const prevYaw = attitude.yaw;
    
    // Simulate attitude changes due to:
    // - Atmospheric drag (at low altitudes)
    // - Solar radiation pressure
    // - Magnetic field interactions
    // - Thruster firing for station-keeping
    // - Natural orbital motion and gravity gradient effects

    // More noticeable attitude changes for better visualization
    const baseChangeRate = 2.0; // degrees per minute base rate
    const maxChange = baseChangeRate * deltaMinutes;
    
    // Add some variation and drift to make it more realistic
    const rollDrift = (Math.random() - 0.5) * maxChange;
    const pitchDrift = (Math.random() - 0.5) * maxChange;
    const yawDrift = (Math.random() - 0.5) * maxChange;
    
    // Add orbital motion effects (satellites naturally rotate due to gravity gradient)
    const orbitalRate = 0.25; // degrees per minute orbital rotation
    const orbitalDrift = orbitalRate * deltaMinutes;
    
    attitude.roll += rollDrift + (Math.sin(Date.now() / 10000) * orbitalDrift);
    attitude.pitch += pitchDrift + (Math.cos(Date.now() / 15000) * orbitalDrift);
    attitude.yaw += yawDrift + (Math.sin(Date.now() / 8000) * orbitalDrift);

    // Keep angles within reasonable bounds (-180 to 180 degrees)
    attitude.roll = this.normalizeAngle(attitude.roll);
    attitude.pitch = this.normalizeAngle(attitude.pitch);
    attitude.yaw = this.normalizeAngle(attitude.yaw);

    // Calculate actual angular rate (degrees per second)
    if (deltaMinutes > 0) {
      const rollRate = Math.abs(attitude.roll - prevRoll) / (deltaMinutes * 60);
      const pitchRate = Math.abs(attitude.pitch - prevPitch) / (deltaMinutes * 60);
      const yawRate = Math.abs(attitude.yaw - prevYaw) / (deltaMinutes * 60);
      
      // Overall angular rate magnitude
      attitude.rate = Math.sqrt(rollRate * rollRate + pitchRate * pitchRate + yawRate * yawRate);
    }
  }

  /**
   * Simulate power system including battery, solar panels, and power consumption
   */
  private updatePowerSystem(
    power: { battery: number; solar: number; voltage: number; draw: number },
    inSunlight: boolean,
    deltaMinutes: number
  ): void {
    // Solar panel power generation
    if (inSunlight) {
      // Generate 150-250W when in sunlight with some variability
      const maxSolarPower = 250;
      const minSolarPower = 150;
      const solarEfficiency = 0.85 + Math.random() * 0.15; // 85-100% efficiency
      power.solar = (minSolarPower + Math.random() * (maxSolarPower - minSolarPower)) * solarEfficiency;
    } else {
      power.solar = 0;
    }

    // Power consumption variations
    // Base load + variations for communications, attitude control, payload operations
    const basePowerDraw = 100;
    const variablePowerDraw = 50 * Math.random();
    power.draw = basePowerDraw + variablePowerDraw;

    // Battery management
    const netPower = power.solar - power.draw; // Watts
    const batteryCapacity = 1000; // Wh (hypothetical)
    const batteryChangeRate = (netPower / batteryCapacity) * deltaMinutes * 60; // %/minute

    if (netPower > 0 && power.battery < 100) {
      // Charging - slow down as battery gets full
      const chargingEfficiency = Math.max(0.1, 1.0 - power.battery / 120);
      power.battery += batteryChangeRate * chargingEfficiency;
    } else if (netPower < 0) {
      // Discharging
      power.battery += batteryChangeRate; // batteryChangeRate is negative
    }

    // Clamp battery between 0 and 100%
    power.battery = Math.max(0, Math.min(100, power.battery));

    // Voltage variations based on battery level and load
    const baseVoltage = 28.0;
    const batteryFactor = 0.8 + (power.battery / 100) * 0.2; // 80-100% of base voltage
    const loadFactor = Math.max(0.95, 1.0 - (power.draw - 100) / 1000); // Voltage sag under load
    
    power.voltage = baseVoltage * batteryFactor * loadFactor + (Math.random() - 0.5) * 0.5;
  }

  /**
   * Simulate thermal system including temperature regulation
   */
  private updateThermalSystem(
    thermal: { core: number; solar: number; battery: number },
    inSunlight: boolean,
    power: { battery: number; solar: number; voltage: number; draw: number },
    deltaMinutes: number
  ): void {
    // Core temperature simulation
    const ambientSpaceTemp = -270; // Very cold space background
    const internalHeatGeneration = power.draw * 0.8; // 80% of power becomes heat
    const targetCoreTemp = 20; // Desired operating temperature

    if (inSunlight) {
      // Solar heating + internal heat vs. radiative cooling
      const solarHeating = 50 * Math.random(); // Variable solar heating
      const thermalInput = solarHeating + internalHeatGeneration * 0.01;
      thermal.core += thermalInput * deltaMinutes * 0.1;
    } else {
      // Only internal heat vs. radiative cooling to space
      const radiativeCooling = (thermal.core - ambientSpaceTemp) * 0.001;
      thermal.core -= radiativeCooling * deltaMinutes;
      thermal.core += internalHeatGeneration * 0.005 * deltaMinutes;
    }

    // Thermal control system tries to maintain target temperature
    const tempError = thermal.core - targetCoreTemp;
    const thermalControlAdjustment = -tempError * 0.1 * deltaMinutes;
    thermal.core += thermalControlAdjustment;

    // Solar panel temperature
    if (inSunlight) {
      // Solar panels get hot when generating power
      const solarHeat = 40 + power.solar * 0.2; // Base heat + efficiency losses
      thermal.solar = solarHeat + (Math.random() - 0.5) * 10;
    } else {
      // Cool down to space temperature
      thermal.solar = Math.max(-50, thermal.solar - 20 * deltaMinutes);
    }

    // Battery temperature depends on charging/discharging and core temperature
    const batteryActivity = Math.abs(power.solar - power.draw) * 0.01;
    const batteryHeat = thermal.core * 0.8 + batteryActivity + (power.battery / 100) * 5;
    
    thermal.battery = batteryHeat + (Math.random() - 0.5) * 3;

    // Add some thermal noise
    thermal.core += (Math.random() - 0.5) * 1;
    thermal.solar += (Math.random() - 0.5) * 5;
    thermal.battery += (Math.random() - 0.5) * 2;
  }

  /**
   * Simulate communications system including signal quality and data rates
   */
  private updateCommunicationsSystem(
    communications: { signal: number; dataRate: number; packetLoss: number },
    position: SatellitePosition,
    deltaMinutes: number
  ): void {
    // Signal strength depends on altitude and atmospheric conditions
    const altitude = position.alt * EARTH_RADIUS_KM; // Convert back to km
    const baseSignalStrength = 95;
    
    // Signal degrades with altitude (simplified model)
    const altitudeFactor = Math.max(0, 1 - (altitude - 400) * 0.0001);
    const atmosphericNoise = Math.random() * 5; // Random atmospheric interference
    
    communications.signal = Math.min(100, Math.max(0, 
      baseSignalStrength * altitudeFactor - atmosphericNoise + (Math.random() - 0.5) * 5
    ));

    // Data rate depends on signal strength
    const maxDataRate = 2048; // Kbps
    const signalFactor = communications.signal / 100;
    const dataRateVariation = 1 + (Math.random() - 0.5) * 0.2; // ±10% variation
    
    communications.dataRate = Math.floor(maxDataRate * signalFactor * dataRateVariation);

    // Packet loss inversely related to signal strength
    const basePacketLoss = (100 - communications.signal) * 0.01;
    communications.packetLoss = Math.max(0, basePacketLoss + (Math.random() - 0.5) * 0.2);

    // Add some random variations to simulate real-world conditions
    communications.signal += (Math.random() - 0.5) * 2;
    communications.dataRate += Math.floor((Math.random() - 0.5) * 50);
    communications.packetLoss += (Math.random() - 0.5) * 0.1;

    // Clamp values to reasonable ranges
    communications.signal = Math.max(0, Math.min(100, communications.signal));
    communications.dataRate = Math.max(0, communications.dataRate);
    communications.packetLoss = Math.max(0, Math.min(100, communications.packetLoss));
  }

  /**
   * Apply system failures to telemetry
   */
  private applyFailures(telemetry: SatelliteTelemetry, failures: Set<string>): void {
    if (failures.has('power')) {
      // Power system failure
      telemetry.power.battery *= 0.99; // Battery drains faster
      telemetry.power.voltage *= 0.95; // Voltage drops
      telemetry.power.solar *= 0.8; // Solar efficiency reduced
    }
    
    if (failures.has('thermal')) {
      // Thermal control failure
      telemetry.thermal.core += 2; // Core overheats
      telemetry.thermal.battery += 1; // Battery overheats
      telemetry.thermal.solar += 5; // Solar panels overheat
    }
    
    if (failures.has('comm')) {
      // Communications failure
      telemetry.communications.signal *= 0.8; // Signal degraded
      telemetry.communications.packetLoss += 1; // More packet loss
      telemetry.communications.dataRate *= 0.7; // Reduced data rate
    }
    
    if (failures.has('attitude')) {
      // Attitude control failure
      telemetry.attitude.roll += (Math.random() - 0.5) * 2; // More random drift
      telemetry.attitude.pitch += (Math.random() - 0.5) * 2;
      telemetry.attitude.yaw += (Math.random() - 0.5) * 2;
      telemetry.attitude.rate *= 1.5; // Higher angular rates
    }
  }

  /**
   * Normalize angle to [-180, 180] range
   */
  private normalizeAngle(angle: number): number {
    while (angle > 180) angle -= 360;
    while (angle < -180) angle += 360;
    return angle;
  }

  /**
   * Check if satellite is in sunlight (simplified calculation)
   */
  private isInSunlight(satellitePosition: SatellitePosition, sunPosition: SunPosition): boolean {
    // Simplified calculation - assumes Earth's shadow is cylindrical
    const satLat = satellitePosition.lat * Math.PI / 180;
    const satLng = satellitePosition.lng * Math.PI / 180;
    const sunLat = sunPosition.lat * Math.PI / 180;
    const sunLng = sunPosition.lng * Math.PI / 180;
    
    // Calculate angle between satellite and sun as seen from Earth center
    const cosAngle = Math.sin(satLat) * Math.sin(sunLat) + 
                    Math.cos(satLat) * Math.cos(sunLat) * Math.cos(satLng - sunLng);
    
    const angle = Math.acos(Math.max(-1, Math.min(1, cosAngle)));
    
    // If angle > 90 degrees, satellite is on night side
    return angle < Math.PI / 2;
  }

  /**
   * Get telemetry state for a satellite
   */
  getTelemetryState(satelliteName: string): TelemetryState | undefined {
    return this.satelliteTelemetryStates.get(satelliteName);
  }

  /**
   * Reset telemetry for a satellite
   */
  resetSatelliteTelemetry(satelliteName: string): void {
    this.satelliteTelemetryStates.delete(satelliteName);
    this.initializeSatelliteTelemetry(satelliteName);
  }

  /**
   * Clear all telemetry states
   */
  clearAllTelemetry(): void {
    this.satelliteTelemetryStates.clear();
  }

  /**
   * Get statistics about power consumption across all satellites
   */
  getPowerStatistics(): {
    totalPowerGeneration: number;
    totalPowerConsumption: number;
    averageBatteryLevel: number;
    satellitesInSunlight: number;
  } {
    let totalGeneration = 0;
    let totalConsumption = 0;
    let totalBattery = 0;
    let inSunlightCount = 0;
    let count = 0;

    for (const state of this.satelliteTelemetryStates.values()) {
      totalGeneration += state.telemetry.power.solar;
      totalConsumption += state.telemetry.power.draw;
      totalBattery += state.telemetry.power.battery;
      if (state.inSunlight) inSunlightCount++;
      count++;
    }

    return {
      totalPowerGeneration: totalGeneration,
      totalPowerConsumption: totalConsumption,
      averageBatteryLevel: count > 0 ? totalBattery / count : 0,
      satellitesInSunlight: inSunlightCount
    };
  }

  /**
   * Get thermal statistics across all satellites
   */
  getThermalStatistics(): {
    averageCoreTemperature: number;
    highestTemperature: number;
    lowestTemperature: number;
    overheatingCount: number;
  } {
    let totalCore = 0;
    let highest = -Infinity;
    let lowest = Infinity;
    let overheating = 0;
    let count = 0;

    for (const state of this.satelliteTelemetryStates.values()) {
      const coreTemp = state.telemetry.thermal.core;
      totalCore += coreTemp;
      highest = Math.max(highest, coreTemp);
      lowest = Math.min(lowest, coreTemp);
      if (coreTemp > 40) overheating++; // Arbitrary overheating threshold
      count++;
    }

    return {
      averageCoreTemperature: count > 0 ? totalCore / count : 0,
      highestTemperature: count > 0 ? highest : 0,
      lowestTemperature: count > 0 ? lowest : 0,
      overheatingCount: overheating
    };
  }
} 