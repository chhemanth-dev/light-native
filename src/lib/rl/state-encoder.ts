/**
 * State Encoder for Q-Learning Reinforcement Learning System
 * 
 * Converts device context (time, location, battery, device state, action history)
 * into discrete state keys for Q-table lookup.
 * 
 * State Key Format: "{timeOfDay}_{location}_{batteryLevel}_{deviceState}_{lastAction}"
 * 
 * Example: "morning_home_high_unlocked_none"
 * 
 * @module rl/state-encoder
 * 
 * **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.9, 2.10**
 */

import { StateComponents, DeviceContext, Coordinates } from './types';

/**
 * State encoding cache entry
 */
interface CacheEntry<T> {
  value: T;
  timestamp: number;
}

/**
 * Location category with coordinates
 */
interface LocationCategory {
  name: 'home' | 'work';
  coordinates: Coordinates;
}

/**
 * StateEncoder class for converting device context to discrete state keys.
 * 
 * Features:
 * - Time-of-day bucketing (4 categories: morning/afternoon/evening/night)
 * - Battery level bucketing (3 categories: low/medium/high)
 * - Location categorization (home/work/other/unknown with 100m radius)
 * - Device state detection (locked/unlocked/in-call/screen-off)
 * - Last action tracking (5-minute window)
 * - Performance caching (1s for state, 30s for location)
 * 
 * **Validates: Requirements 2.1, 2.4, 2.10**
 */
export class StateEncoder {
  // Location categories (home and work coordinates)
  private locationCategories: LocationCategory[] = [];
  
  // Cache for encoded state (1 second TTL)
  private stateCache: CacheEntry<string> | null = null;
  private readonly STATE_CACHE_TTL = 1000; // 1 second
  
  // Cache for location category (30 second TTL)
  private locationCache: CacheEntry<StateComponents['location']> | null = null;
  private readonly LOCATION_CACHE_TTL = 30000; // 30 seconds
  
  // Track unique states encountered
  private uniqueStates = new Set<string>();
  
  /**
   * Time buckets for time-of-day categorization
   * 
   * **Validates: Requirement 2.1**
   */
  private readonly TIME_BUCKETS = {
    morning: { start: 6, end: 12 },   // 6:00-11:59
    afternoon: { start: 12, end: 18 }, // 12:00-17:59
    evening: { start: 18, end: 22 },   // 18:00-21:59
    night: { start: 22, end: 6 }       // 22:00-5:59
  } as const;
  
  /**
   * Battery level thresholds for categorization
   * 
   * **Validates: Requirement 2.4**
   */
  private readonly BATTERY_THRESHOLDS = {
    low: 20,      // 0-20%
    medium: 60    // 21-60%, 61-100% is high
  } as const;
  
  /**
   * Location radius for categorization (in meters)
   * 
   * **Validates: Requirement 2.3**
   */
  private readonly LOCATION_RADIUS_METERS = 100;
  
  /**
   * Last action time window (in milliseconds)
   * 
   * **Validates: Requirement 2.6**
   */
  private readonly LAST_ACTION_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
  
  /**
   * Encode current device context to state key.
   * Uses cached value if available and fresh (< 1 second old).
   * 
   * @returns State key string in format "time_location_battery_device_lastAction"
   * 
   * **Validates: Requirements 2.7, 2.9, 2.10**
   */
  public encodeState(): string {
    const now = Date.now();
    
    // Check cache (1 second TTL)
    if (this.stateCache && (now - this.stateCache.timestamp) < this.STATE_CACHE_TTL) {
      return this.stateCache.value;
    }
    
    // Cache miss - encode fresh state
    // Note: In real implementation, this would call native modules to get actual device context
    // For now, we create a mock context with current time
    const context: DeviceContext = this.getCurrentDeviceContext();
    const stateKey = this.encodeStateFromContext(context);
    
    // Update cache
    this.stateCache = {
      value: stateKey,
      timestamp: now
    };
    
    // Track unique state
    this.uniqueStates.add(stateKey);
    
    return stateKey;
  }
  
  /**
   * Encode specific device context to state key.
   * Useful for testing and manual state encoding.
   * 
   * @param context Device context to encode
   * @returns State key string
   * 
   * **Validates: Requirements 2.1-2.7, 2.9**
   */
  public encodeStateFromContext(context: DeviceContext): string {
    const components: StateComponents = {
      timeOfDay: this.categorizeTimeOfDay(context.time),
      location: this.categorizeLocation(context.location),
      batteryLevel: this.categorizeBatteryLevel(context.batteryLevel),
      deviceState: this.categorizeDeviceState(context),
      lastAction: this.categorizeLastAction(context.lastAction, context.lastActionTimestamp)
    };
    
    // Concatenate components to form state key
    const stateKey = this.componentsToStateKey(components);
    
    return stateKey;
  }
  
  /**
   * Parse state key back to components.
   * Useful for debugging and analysis.
   * 
   * @param stateKey State key string
   * @returns State components object
   */
  public parseStateKey(stateKey: string): StateComponents {
    const parts = stateKey.split('_');
    
    if (parts.length !== 5) {
      throw new Error(`Invalid state key format: ${stateKey}`);
    }
    
    return {
      timeOfDay: parts[0] as StateComponents['timeOfDay'],
      location: parts[1] as StateComponents['location'],
      batteryLevel: parts[2] as StateComponents['batteryLevel'],
      deviceState: parts[3] as StateComponents['deviceState'],
      lastAction: parts[4]
    };
  }
  
  /**
   * Update location categories (home and/or work coordinates).
   * Used to personalize location categorization.
   * 
   * @param home Home coordinates (optional)
   * @param work Work coordinates (optional)
   * 
   * **Validates: Requirement 2.3**
   */
  public updateLocationCategories(home?: Coordinates, work?: Coordinates): void {
    this.locationCategories = [];
    
    if (home) {
      this.locationCategories.push({
        name: 'home',
        coordinates: home
      });
    }
    
    if (work) {
      this.locationCategories.push({
        name: 'work',
        coordinates: work
      });
    }
    
    // Invalidate location cache when categories change
    this.locationCache = null;
  }
  
  /**
   * Get total number of unique states encountered.
   * 
   * @returns Count of unique state keys
   */
  public getUniqueStateCount(): number {
    return this.uniqueStates.size;
  }
  
  /**
   * Clear all caches.
   * Useful for testing and when context changes significantly.
   */
  public clearCaches(): void {
    this.stateCache = null;
    this.locationCache = null;
  }
  
  // ============================================================================
  // Private Helper Methods - Time Categorization
  // ============================================================================
  
  /**
   * Categorize time into time-of-day buckets.
   * 
   * Time buckets:
   * - morning: 6:00-11:59
   * - afternoon: 12:00-17:59
   * - evening: 18:00-21:59
   * - night: 22:00-5:59
   * 
   * @param time Current time
   * @returns Time of day category
   * 
   * **Validates: Requirement 2.1**
   */
  private categorizeTimeOfDay(time: Date): StateComponents['timeOfDay'] {
    const hour = time.getHours();
    
    if (hour >= this.TIME_BUCKETS.morning.start && hour < this.TIME_BUCKETS.morning.end) {
      return 'morning';
    } else if (hour >= this.TIME_BUCKETS.afternoon.start && hour < this.TIME_BUCKETS.afternoon.end) {
      return 'afternoon';
    } else if (hour >= this.TIME_BUCKETS.evening.start && hour < this.TIME_BUCKETS.evening.end) {
      return 'evening';
    } else {
      return 'night';
    }
  }
  
  // ============================================================================
  // Private Helper Methods - Battery Categorization
  // ============================================================================
  
  /**
   * Categorize battery level into buckets.
   * 
   * Battery buckets:
   * - low: 0-20%
   * - medium: 21-60%
   * - high: 61-100%
   * 
   * @param batteryLevel Battery level percentage (0-100)
   * @returns Battery level category
   * 
   * **Validates: Requirement 2.4**
   */
  private categorizeBatteryLevel(batteryLevel: number): StateComponents['batteryLevel'] {
    if (batteryLevel <= this.BATTERY_THRESHOLDS.low) {
      return 'low';
    } else if (batteryLevel <= this.BATTERY_THRESHOLDS.medium) {
      return 'medium';
    } else {
      return 'high';
    }
  }
  
  // ============================================================================
  // Private Helper Methods - Location Categorization
  // ============================================================================
  
  /**
   * Categorize location based on GPS coordinates.
   * Uses distance-based categorization with 100m radius.
   * 
   * Location categories:
   * - home: Within 100m of home coordinates
   * - work: Within 100m of work coordinates
   * - other: GPS available but not home/work
   * - unknown: No GPS permission or no location data
   * 
   * @param location Current GPS coordinates (optional)
   * @returns Location category
   * 
   * **Validates: Requirements 2.2, 2.3**
   */
  private categorizeLocation(location?: Coordinates): StateComponents['location'] {
    // Check cache (30 second TTL)
    const now = Date.now();
    if (this.locationCache && (now - this.locationCache.timestamp) < this.LOCATION_CACHE_TTL) {
      return this.locationCache.value;
    }
    
    // No location data
    if (!location) {
      const category: StateComponents['location'] = 'unknown';
      this.locationCache = { value: category, timestamp: now };
      return category;
    }
    
    // Check if near home or work
    for (const category of this.locationCategories) {
      const distance = this.calculateDistance(location, category.coordinates);
      if (distance <= this.LOCATION_RADIUS_METERS) {
        this.locationCache = { value: category.name, timestamp: now };
        return category.name;
      }
    }
    
    // Not near home or work
    const category: StateComponents['location'] = 'other';
    this.locationCache = { value: category, timestamp: now };
    return category;
  }
  
  /**
   * Calculate distance between two GPS coordinates using Haversine formula.
   * 
   * @param coord1 First coordinate
   * @param coord2 Second coordinate
   * @returns Distance in meters
   */
  private calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
    const R = 6371e3; // Earth radius in meters
    const φ1 = coord1.latitude * Math.PI / 180;
    const φ2 = coord2.latitude * Math.PI / 180;
    const Δφ = (coord2.latitude - coord1.latitude) * Math.PI / 180;
    const Δλ = (coord2.longitude - coord1.longitude) * Math.PI / 180;
    
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c;
  }
  
  // ============================================================================
  // Private Helper Methods - Device State Categorization
  // ============================================================================
  
  /**
   * Categorize device state.
   * 
   * Device states:
   * - locked: Device is locked
   * - in-call: Device is in an active call
   * - screen-off: Screen is off
   * - unlocked: Default state (unlocked, screen on, not in call)
   * 
   * @param context Device context
   * @returns Device state category
   * 
   * **Validates: Requirement 2.5**
   */
  private categorizeDeviceState(context: DeviceContext): StateComponents['deviceState'] {
    // Priority order: locked > in-call > screen-off > unlocked
    if (context.isLocked) {
      return 'locked';
    } else if (context.isInCall) {
      return 'in-call';
    } else if (context.isScreenOff) {
      return 'screen-off';
    } else {
      return 'unlocked';
    }
  }
  
  // ============================================================================
  // Private Helper Methods - Last Action Categorization
  // ============================================================================
  
  /**
   * Categorize last action executed.
   * Only includes actions within 5-minute window.
   * 
   * @param lastAction Last action type (optional)
   * @param lastActionTimestamp Last action timestamp (optional)
   * @returns Last action type or 'none'
   * 
   * **Validates: Requirement 2.6**
   */
  private categorizeLastAction(
    lastAction?: string,
    lastActionTimestamp?: number
  ): string {
    // No last action
    if (!lastAction || !lastActionTimestamp) {
      return 'none';
    }
    
    // Check if within 5-minute window
    const now = Date.now();
    const timeSinceLastAction = now - lastActionTimestamp;
    
    if (timeSinceLastAction > this.LAST_ACTION_WINDOW_MS) {
      return 'none';
    }
    
    return lastAction;
  }
  
  // ============================================================================
  // Private Helper Methods - State Key Construction
  // ============================================================================
  
  /**
   * Convert state components to state key string.
   * 
   * @param components State components
   * @returns State key string
   * 
   * **Validates: Requirement 2.7**
   */
  private componentsToStateKey(components: StateComponents): string {
    return `${components.timeOfDay}_${components.location}_${components.batteryLevel}_${components.deviceState}_${components.lastAction}`;
  }
  
  // ============================================================================
  // Private Helper Methods - Device Context
  // ============================================================================
  
  /**
   * Get current device context.
   * In production, this would call native modules to get actual device state.
   * For now, returns mock context with current time.
   * 
   * @returns Current device context
   */
  private getCurrentDeviceContext(): DeviceContext {
    // TODO: Replace with actual native module calls in production
    return {
      time: new Date(),
      batteryLevel: 50, // Mock battery level
      isLocked: false,
      isInCall: false,
      isScreenOff: false,
      isCharging: false
    };
  }
}

/**
 * Singleton instance for global use
 */
export const stateEncoder = new StateEncoder();
