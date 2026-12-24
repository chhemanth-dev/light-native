/**
 * Q-Learning Reinforcement Learning Agent
 * 
 * This module implements the core Q-Learning algorithm for action selection
 * and Q-value updates. The agent maintains a Q-table mapping (state, action) pairs
 * to expected cumulative rewards and uses epsilon-greedy exploration.
 * 
 * **Validates: Requirements 1.1, 1.3, 1.4, 1.5, 1.11, 1.12, 1.13, 1.14, 1.15**
 * 
 * @module rl/q-learning-agent
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  QTable,
  QTableEntry,
  SerializedQTable,
  StateComponents,
  StorageKeys
} from './types';

/**
 * Core Q-Learning agent implementing epsilon-greedy action selection
 * and Bellman equation Q-value updates.
 * 
 * The Q-table uses a two-level Map structure:
 * - First level: state key -> Map
 * - Second level: action type -> QTableEntry
 * 
 * This provides O(1) lookups for action selection and Q-value updates.
 */
export class RLAgent {
  /**
   * Q-table storing state-action value mappings.
   * Structure: Map<stateKey, Map<actionType, QTableEntry>>
   */
  private qTable: Map<string, Map<string, QTableEntry>>;

  /**
   * Metadata about the Q-table (creation time, update count, etc.)
   */
  private metadata: {
    totalUpdates: number;
    createdAt: number;
    lastModified: number;
  };

  /**
   * Current exploration rate (epsilon) for epsilon-greedy policy.
   * Starts at 0.10 and decays to minimum of 0.05.
   * 
   * **Validates: Requirements 1.3, 1.15**
   */
  private explorationRate: number;

  /**
   * Minimum exploration rate (epsilon floor).
   */
  private readonly MIN_EXPLORATION_RATE = 0.05;

  /**
   * Exploration rate decay per episode.
   */
  private readonly EXPLORATION_DECAY = 0.001;

  /**
   * Learning rate (alpha) for Q-value updates.
   * Controls how much new information overrides old.
   * 
   * **Validates: Requirement 1.11**
   */
  private readonly LEARNING_RATE = 0.1;

  /**
   * Discount factor (gamma) for future rewards.
   * Controls importance of future vs immediate rewards.
   * 
   * **Validates: Requirement 1.11**
   */
  private readonly DISCOUNT_FACTOR = 0.9;

  /**
   * Minimum Q-value allowed (clamping lower bound).
   * 
   * **Validates: Requirement 1.11**
   */
  private readonly MIN_Q_VALUE = -10;

  /**
   * Maximum Q-value allowed (clamping upper bound).
   * 
   * **Validates: Requirement 1.11**
   */
  private readonly MAX_Q_VALUE = 10;

  /**
   * Number of updates before persisting Q-table to storage.
   * Batching reduces storage write frequency.
   * 
   * **Validates: Requirement 1.13**
   */
  private readonly PERSISTENCE_BATCH_SIZE = 5;

  /**
   * Maximum number of Q-table entries allowed.
   * When exceeded, lowest visit-count entries are pruned.
   * 
   * **Validates: Requirement 1.19**
   */
  private readonly MAX_Q_TABLE_ENTRIES = 10000;

  /**
   * Counter for updates since last persistence.
   */
  private updatesSinceLastSave: number;

  /**
   * Whether the agent has been initialized.
   */
  private initialized: boolean;

  /**
   * Creates a new RLAgent instance.
   * Call initialize() before using the agent.
   */
  constructor() {
    this.qTable = new Map();
    this.metadata = {
      totalUpdates: 0,
      createdAt: Date.now(),
      lastModified: Date.now()
    };
    this.explorationRate = 0.10;
    this.updatesSinceLastSave = 0;
    this.initialized = false;
  }

  /**
   * Initializes the agent by loading Q-table from storage.
   * If no saved Q-table exists, starts with an empty table.
   * 
   * **Validates: Requirements 1.1, 1.13, 1.14**
   * 
   * @returns Promise that resolves when initialization is complete
   * @throws Error if storage read fails critically
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      console.log('[RLAgent] Already initialized, skipping...');
      return;
    }

    try {
      console.log('[RLAgent] Initializing Q-Learning agent...');
      await this.loadQTable();
      this.initialized = true;
      
      const entryCount = this.getQTableSize();
      console.log(`[RLAgent] Initialized with ${entryCount} Q-table entries, exploration rate: ${this.explorationRate}`);
    } catch (error) {
      console.error('[RLAgent] Error during initialization:', error);
      // Start with empty Q-table on error
      this.qTable = new Map();
      this.metadata = {
        totalUpdates: 0,
        createdAt: Date.now(),
        lastModified: Date.now()
      };
      this.initialized = true;
      console.log('[RLAgent] Initialized with empty Q-table due to error');
    }
  }

  /**
   * Selects an action using epsilon-greedy policy.
   * 
   * With probability epsilon (exploration rate), selects a random action (exploration).
   * With probability (1 - epsilon), selects the action with highest Q-value (exploitation).
   * For equal Q-values, breaks ties randomly.
   * 
   * **Performance Monitoring:**
   * - Logs total action selection time (Task 23.3)
   * - Individual Q-value lookups are logged separately by getQValue()
   * 
   * **Validates: Requirements 1.3, 1.4, 1.5, 13.4, 13.5**
   * 
   * Algorithm:
   * 1. Generate random number r ∈ [0, 1)
   * 2. If r < epsilon: select random action (exploration)
   * 3. If r >= epsilon: select action with highest Q-value (exploitation)
   * 4. For equal Q-values: break ties randomly
   * 
   * @param state - Current state components
   * @param availableActions - Array of available action types
   * @returns Selected action type
   * @throws Error if availableActions is empty
   */
  selectAction(state: StateComponents, availableActions: string[]): string {
    const startTime = performance.now();
    
    if (!availableActions || availableActions.length === 0) {
      throw new Error('[RLAgent] Cannot select action: availableActions is empty');
    }

    // Edge case: only one action available
    if (availableActions.length === 1) {
      const selectionTime = performance.now() - startTime;
      console.log(`[RLAgent] Action selection: ${selectionTime.toFixed(2)}ms (only one action available)`);
      return availableActions[0];
    }

    const stateKey = this.encodeState(state);
    const r = Math.random(); // Generate random number in [0, 1)

    // Exploration: select random action
    if (r < this.explorationRate) {
      const randomIndex = Math.floor(Math.random() * availableActions.length);
      const selectedAction = availableActions[randomIndex];
      
      const selectionTime = performance.now() - startTime;
      console.log(
        `[RLAgent] Exploration (ε=${this.explorationRate.toFixed(3)}): ` +
        `selected random action "${selectedAction}" (${selectionTime.toFixed(2)}ms)`
      );
      return selectedAction;
    }

    // Exploitation: select action with highest Q-value
    console.log(`[RLAgent] Exploitation: selecting best action for state "${stateKey}"`);

    // Calculate Q-values for all available actions
    const actionQValues: Array<{ action: string; qValue: number }> = [];
    for (const action of availableActions) {
      const qValue = this.getQValue(state, action);
      actionQValues.push({ action, qValue });
    }

    // Find maximum Q-value
    const maxQValue = Math.max(...actionQValues.map(aq => aq.qValue));

    // Get all actions with maximum Q-value (for tie-breaking)
    const bestActions = actionQValues.filter(aq => aq.qValue === maxQValue);

    // Random tie-breaking if multiple actions have same Q-value
    let selectedAction: string;
    if (bestActions.length > 1) {
      const randomIndex = Math.floor(Math.random() * bestActions.length);
      selectedAction = bestActions[randomIndex].action;
      
      const selectionTime = performance.now() - startTime;
      console.log(
        `[RLAgent] Tie-breaking: ${bestActions.length} actions with Q=${maxQValue.toFixed(3)}, ` +
        `selected "${selectedAction}" (${selectionTime.toFixed(2)}ms)`
      );
    } else {
      selectedAction = bestActions[0].action;
      
      const selectionTime = performance.now() - startTime;
      console.log(
        `[RLAgent] Selected best action "${selectedAction}" with Q=${maxQValue.toFixed(3)} ` +
        `(${selectionTime.toFixed(2)}ms)`
      );
    }

    return selectedAction;
  }

  /**
   * Gets the Q-value for a given state-action pair.
   * Returns 0.0 for new (unseen) state-action pairs.
   * 
   * **Performance Monitoring:**
   * - Logs lookup time for every Q-value retrieval
   * - Warns when lookup exceeds 10ms threshold (Task 23.3)
   * 
   * **Validates: Requirements 1.1, 1.14, 1.19, 13.4, 13.5**
   * 
   * @param state - State components
   * @param action - Action type
   * @returns Q-value for the state-action pair (0.0 if not found)
   */
  getQValue(state: StateComponents, action: string): number {
    const startTime = performance.now();
    
    const stateKey = this.encodeState(state);
    
    // Check if state exists in Q-table
    const actionMap = this.qTable.get(stateKey);
    if (!actionMap) {
      const lookupTime = performance.now() - startTime;
      console.log(`[RLAgent] Q-value lookup: ${lookupTime.toFixed(2)}ms (new state, default=0.0)`);
      
      // Task 23.3: Warn if lookup exceeds 10ms threshold
      if (lookupTime > 10) {
        console.warn(`[RLAgent] ⚠️ Q-value lookup exceeded 10ms threshold: ${lookupTime.toFixed(2)}ms`);
      }
      
      return 0.0; // New state, default Q-value
    }

    // Check if action exists for this state
    const entry = actionMap.get(action);
    if (!entry) {
      const lookupTime = performance.now() - startTime;
      console.log(`[RLAgent] Q-value lookup: ${lookupTime.toFixed(2)}ms (new action, default=0.0)`);
      
      // Task 23.3: Warn if lookup exceeds 10ms threshold
      if (lookupTime > 10) {
        console.warn(`[RLAgent] ⚠️ Q-value lookup exceeded 10ms threshold: ${lookupTime.toFixed(2)}ms`);
      }
      
      return 0.0; // New state-action pair, default Q-value
    }

    const lookupTime = performance.now() - startTime;
    console.log(`[RLAgent] Q-value lookup: ${lookupTime.toFixed(2)}ms (Q=${entry.qValue.toFixed(3)})`);
    
    // Task 23.3: Warn if lookup exceeds 10ms threshold
    if (lookupTime > 10) {
      console.warn(`[RLAgent] ⚠️ Q-value lookup exceeded 10ms threshold: ${lookupTime.toFixed(2)}ms`);
    }

    return entry.qValue;
  }

  /**
   * Updates Q-value for a state-action pair using the Bellman equation.
   * 
   * Implements the Q-Learning update rule:
   * Q(s,a) ← Q(s,a) + α[r + γ·max Q(s',a') - Q(s,a)]
   * 
   * Where:
   * - α (alpha) = 0.1 (learning rate)
   * - γ (gamma) = 0.9 (discount factor)
   * - r = reward
   * - s = current state
   * - a = action taken
   * - s' = next state
   * 
   * **Validates: Requirements 1.11, 1.12, 1.14, 1.19**
   * 
   * Algorithm:
   * 1. Get current Q-value for (s, a)
   * 2. Find max Q-value for next state (s') across all actions
   * 3. Calculate TD error: r + γ·max(Q(s',a')) - Q(s,a)
   * 4. Update: Q(s,a) ← Q(s,a) + α·TD_error
   * 5. Clamp Q-value to [-10, 10]
   * 6. Increment visit count
   * 7. Decay exploration rate
   * 8. Persist if batch threshold reached
   * 
   * @param state - Current state components
   * @param action - Action taken
   * @param reward - Reward received (between -1.0 and 1.0)
   * @param nextState - Next state components after action
   */
  updateQValue(
    state: StateComponents,
    action: string,
    reward: number,
    nextState: StateComponents
  ): void {
    const updateStartTime = performance.now();
    
    const stateKey = this.encodeState(state);
    const nextStateKey = this.encodeState(nextState);

    // Step 1: Get current Q-value for (s, a)
    const currentQ = this.getQValue(state, action);

    // Step 2: Find max Q-value for next state (s')
    // We need to check all possible actions in the next state
    // Since we don't have a predefined list of all actions, we'll check
    // all actions that exist in the Q-table for the next state
    let maxNextQ = 0.0; // Default if next state has no entries

    const nextActionMap = this.qTable.get(nextStateKey);
    if (nextActionMap && nextActionMap.size > 0) {
      // Find the maximum Q-value across all actions in next state
      const nextQValues = Array.from(nextActionMap.values()).map(entry => entry.qValue);
      maxNextQ = Math.max(...nextQValues);
    }

    // Step 3: Calculate TD (Temporal Difference) error
    // TD_error = r + γ·max(Q(s',a')) - Q(s,a)
    const tdError = reward + this.DISCOUNT_FACTOR * maxNextQ - currentQ;

    // Step 4: Update Q-value using learning rate
    // Q(s,a) ← Q(s,a) + α·TD_error
    let newQ = currentQ + this.LEARNING_RATE * tdError;

    // Step 5: Clamp Q-value to valid range [-10, 10]
    newQ = Math.max(this.MIN_Q_VALUE, Math.min(this.MAX_Q_VALUE, newQ));

    // Step 6: Get current visit count (or 0 for new state-action pair)
    let visitCount = 0;
    const actionMap = this.qTable.get(stateKey);
    if (actionMap) {
      const entry = actionMap.get(action);
      if (entry) {
        visitCount = entry.visitCount;
      }
    }

    // Step 7: Update Q-table entry
    // Ensure the state exists in Q-table
    if (!this.qTable.has(stateKey)) {
      this.qTable.set(stateKey, new Map());
    }

    const stateActionMap = this.qTable.get(stateKey)!;
    stateActionMap.set(action, {
      stateKey,
      actionType: action,
      qValue: newQ,
      visitCount: visitCount + 1,
      lastUpdated: Date.now()
    });

    // Update metadata
    this.metadata.totalUpdates++;
    this.metadata.lastModified = Date.now();
    this.updatesSinceLastSave++;

    const updateTime = performance.now() - updateStartTime;

    // Log the update with timing information
    console.log(
      `[RLAgent] Q-update: state="${stateKey}", action="${action}", ` +
      `Q: ${currentQ.toFixed(3)} → ${newQ.toFixed(3)} ` +
      `(reward=${reward.toFixed(2)}, TD_error=${tdError.toFixed(3)}, visits=${visitCount + 1}, time=${updateTime.toFixed(2)}ms)`
    );

    // Performance monitoring: warn if update exceeds threshold
    if (updateTime > 100) {
      console.warn(`[RLAgent] ⚠️ Q-value update exceeded 100ms threshold: ${updateTime.toFixed(2)}ms`);
    }

    // Step 8: Decay exploration rate
    // epsilon ← max(epsilon - 0.001, 0.05)
    if (this.explorationRate > this.MIN_EXPLORATION_RATE) {
      this.explorationRate = Math.max(
        this.MIN_EXPLORATION_RATE,
        this.explorationRate - this.EXPLORATION_DECAY
      );
    }

    // Step 9: Persist to storage if batch threshold reached
    if (this.updatesSinceLastSave >= this.PERSISTENCE_BATCH_SIZE) {
      this.saveQTable().catch(error => {
        console.error('[RLAgent] Failed to save Q-table:', error);
      });
      this.updatesSinceLastSave = 0;
    }
  }

  /**
   * Loads Q-table from AsyncStorage.
   * If no saved data exists, starts with empty Q-table.
   * 
   * **Validates: Requirement 1.13**
   * 
   * @returns Promise that resolves when loading is complete
   */
  async loadQTable(): Promise<void> {
    try {
      const dataStr = await AsyncStorage.getItem(StorageKeys.Q_TABLE);
      
      if (!dataStr) {
        console.log('[RLAgent] No saved Q-table found, starting fresh');
        return;
      }

      const serialized: SerializedQTable = JSON.parse(dataStr);
      
      // Reconstruct nested Map structure from serialized array
      this.qTable = new Map();
      for (const entry of serialized.entries) {
        // Get or create the action map for this state
        let actionMap = this.qTable.get(entry.stateKey);
        if (!actionMap) {
          actionMap = new Map();
          this.qTable.set(entry.stateKey, actionMap);
        }

        // Add the Q-table entry
        actionMap.set(entry.actionType, {
          stateKey: entry.stateKey,
          actionType: entry.actionType,
          qValue: entry.qValue,
          visitCount: entry.visitCount,
          lastUpdated: entry.lastUpdated
        });
      }

      // Restore metadata
      this.metadata = serialized.metadata;
      
      console.log(`[RLAgent] Loaded Q-table with ${serialized.entries.length} entries`);
    } catch (error) {
      console.error('[RLAgent] Error loading Q-table:', error);
      // Don't throw - allow agent to start with empty table
    }
  }

  /**
   * Prunes Q-table entries if size exceeds MAX_Q_TABLE_ENTRIES.
   * Removes entries with the lowest visit counts to stay under the limit.
   * Keeps the most-used (highest visit count) entries.
   * 
   * **Validates: Requirement 1.19**
   * 
   * Algorithm:
   * 1. Check if Q-table size exceeds max limit
   * 2. If exceeded, collect all entries with visit counts
   * 3. Sort by visit count (ascending)
   * 4. Remove lowest visit-count entries until size is at limit
   * 5. Log pruning statistics
   */
  private pruneQTable(): void {
    const currentSize = this.getQTableSize();
    
    if (currentSize <= this.MAX_Q_TABLE_ENTRIES) {
      return; // No pruning needed
    }

    const entriesToRemove = currentSize - this.MAX_Q_TABLE_ENTRIES;
    console.log(`[RLAgent] Q-table size ${currentSize} exceeds limit ${this.MAX_Q_TABLE_ENTRIES}, pruning ${entriesToRemove} entries...`);

    // Collect all entries with their state keys and visit counts
    const allEntries: Array<{
      stateKey: string;
      actionType: string;
      visitCount: number;
      qValue: number;
    }> = [];

    this.qTable.forEach((actionMap, stateKey) => {
      actionMap.forEach((entry, actionType) => {
        allEntries.push({
          stateKey,
          actionType,
          visitCount: entry.visitCount,
          qValue: entry.qValue
        });
      });
    });

    // Sort by visit count (ascending) - lowest visit counts first
    allEntries.sort((a, b) => {
      if (a.visitCount !== b.visitCount) {
        return a.visitCount - b.visitCount;
      }
      // For equal visit counts, prefer lower Q-values (less valuable)
      return a.qValue - b.qValue;
    });

    // Remove the lowest visit-count entries
    let removedCount = 0;
    for (let i = 0; i < entriesToRemove; i++) {
      const entry = allEntries[i];
      const actionMap = this.qTable.get(entry.stateKey);
      
      if (actionMap) {
        actionMap.delete(entry.actionType);
        removedCount++;
        
        // If the state has no more actions, remove the state entirely
        if (actionMap.size === 0) {
          this.qTable.delete(entry.stateKey);
        }
      }
    }

    const newSize = this.getQTableSize();
    const minVisitCountRemoved = allEntries[0].visitCount;
    const maxVisitCountRemoved = allEntries[entriesToRemove - 1].visitCount;

    console.log(
      `[RLAgent] Pruned ${removedCount} entries (visit counts ${minVisitCountRemoved}-${maxVisitCountRemoved}), ` +
      `new size: ${newSize}`
    );
  }

  /**
   * Saves Q-table to AsyncStorage.
   * Prunes Q-table if size exceeds limit before serialization.
   * Serializes the nested Map structure to a JSON array.
   * 
   * **Validates: Requirements 1.13, 1.19**
   * 
   * @returns Promise that resolves when saving is complete
   */
  async saveQTable(): Promise<void> {
    try {
      // Prune Q-table if size exceeds limit
      this.pruneQTable();
      
      const serialized = this.exportQTable();
      const dataStr = JSON.stringify(serialized);
      await AsyncStorage.setItem(StorageKeys.Q_TABLE, dataStr);
      
      console.log(`[RLAgent] Saved Q-table with ${serialized.entries.length} entries`);
    } catch (error) {
      console.error('[RLAgent] Error saving Q-table:', error);
      // Don't throw - persistence failure shouldn't block execution
    }
  }

  /**
   * Exports Q-table in serialized format for storage or cloud sync.
   * Flattens the nested Map structure into an array.
   * 
   * **Validates: Requirement 1.13**
   * 
   * @returns Serialized Q-table with all entries
   */
  exportQTable(): SerializedQTable {
    const entries: Array<{
      stateKey: string;
      actionType: string;
      qValue: number;
      visitCount: number;
      lastUpdated: number;
    }> = [];

    // Flatten nested Map structure
    this.qTable.forEach((actionMap, stateKey) => {
      actionMap.forEach((entry, actionType) => {
        entries.push({
          stateKey,
          actionType,
          qValue: entry.qValue,
          visitCount: entry.visitCount,
          lastUpdated: entry.lastUpdated
        });
      });
    });

    return {
      entries,
      metadata: { ...this.metadata }
    };
  }

  /**
   * Imports Q-table from serialized format.
   * Used for cloud sync restoration.
   * 
   * **Validates: Requirement 1.13**
   * 
   * @param data - Serialized Q-table data
   */
  importQTable(data: SerializedQTable): void {
    // Clear existing Q-table
    this.qTable.clear();

    // Reconstruct from serialized data
    for (const entry of data.entries) {
      let actionMap = this.qTable.get(entry.stateKey);
      if (!actionMap) {
        actionMap = new Map();
        this.qTable.set(entry.stateKey, actionMap);
      }

      actionMap.set(entry.actionType, {
        stateKey: entry.stateKey,
        actionType: entry.actionType,
        qValue: entry.qValue,
        visitCount: entry.visitCount,
        lastUpdated: entry.lastUpdated
      });
    }

    // Update metadata
    this.metadata = { ...data.metadata };
    
    console.log(`[RLAgent] Imported Q-table with ${data.entries.length} entries`);
  }

  /**
   * Gets statistics about the Q-learning agent.
   * 
   * @returns Agent statistics including Q-table size, exploration rate, etc.
   */
  getStatistics(): {
    totalEntries: number;
    totalUpdates: number;
    explorationRate: number;
    averageQValue: number;
  } {
    const entries = this.getQTableSize();
    
    // Calculate average Q-value across all entries
    let sumQValues = 0;
    let count = 0;
    
    this.qTable.forEach((actionMap) => {
      actionMap.forEach((entry) => {
        sumQValues += entry.qValue;
        count++;
      });
    });
    
    const averageQValue = count > 0 ? sumQValues / count : 0;
    
    return {
      totalEntries: entries,
      totalUpdates: this.metadata.totalUpdates,
      explorationRate: this.explorationRate,
      averageQValue
    };
  }

  /**
   * Gets the total number of state-action pairs in the Q-table.
   * 
   * @returns Total number of Q-table entries
   */
  private getQTableSize(): number {
    let count = 0;
    this.qTable.forEach((actionMap) => {
      count += actionMap.size;
    });
    return count;
  }

  /**
   * Encodes state components into a state key string.
   * Format: "{timeOfDay}_{location}_{batteryLevel}_{deviceState}_{lastAction}"
   * 
   * **Note**: This is a simplified encoding for the basic structure.
   * The StateEncoder module provides the full implementation.
   * 
   * @param state - State components to encode
   * @returns State key string
   */
  private encodeState(state: StateComponents): string {
    return `${state.timeOfDay}_${state.location}_${state.batteryLevel}_${state.deviceState}_${state.lastAction}`;
  }
}

// Export singleton instance for cloud sync and other external access
export const rlAgent = new RLAgent();
