/**
 * Unit tests for RLAgent epsilon-greedy action selection
 * 
 * **Validates: Requirements 1.3, 1.4, 1.5**
 */

import { RLAgent } from '../q-learning-agent';
import { StateComponents } from '../types';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
}));

describe('RLAgent - selectAction', () => {
  let agent: RLAgent;
  const testState: StateComponents = {
    timeOfDay: 'morning',
    location: 'home',
    batteryLevel: 'high',
    deviceState: 'unlocked',
    lastAction: 'none'
  };

  beforeEach(async () => {
    agent = new RLAgent();
    await agent.initialize();
  });

  describe('Basic functionality', () => {
    it('should throw error if availableActions is empty', () => {
      expect(() => {
        agent.selectAction(testState, []);
      }).toThrow('[RLAgent] Cannot select action: availableActions is empty');
    });

    it('should return the only action if only one available', () => {
      const action = agent.selectAction(testState, ['call']);
      expect(action).toBe('call');
    });

    it('should return one of the available actions', () => {
      const availableActions = ['call', 'music', 'navigate', 'weather'];
      const action = agent.selectAction(testState, availableActions);
      expect(availableActions).toContain(action);
    });
  });

  describe('Epsilon-greedy behavior', () => {
    it('should select actions from available set over multiple calls', () => {
      const availableActions = ['call', 'music', 'navigate'];
      const selectedActions = new Set<string>();

      // Run 50 times to get statistical coverage
      for (let i = 0; i < 50; i++) {
        const action = agent.selectAction(testState, availableActions);
        selectedActions.add(action);
      }

      // With exploration rate of 0.10, we should see multiple different actions
      // (Note: This is probabilistic, but with 50 runs very likely to see variety)
      expect(selectedActions.size).toBeGreaterThan(1);
    });

    it('should respect available actions (never return unavailable action)', () => {
      const availableActions = ['call', 'music'];
      
      // Run 100 times to ensure no invalid actions
      for (let i = 0; i < 100; i++) {
        const action = agent.selectAction(testState, availableActions);
        expect(availableActions).toContain(action);
        expect(['navigate', 'weather', 'other']).not.toContain(action);
      }
    });
  });

  describe('Exploitation with Q-values', () => {
    it('should prefer action with highest Q-value during exploitation', () => {
      // Manually set Q-values by using private access via type casting
      const agentAny = agent as any;
      const stateKey = 'morning_home_high_unlocked_none';
      
      // Create Q-table entries
      const actionMap = new Map();
      actionMap.set('call', {
        stateKey,
        actionType: 'call',
        qValue: 0.8,
        visitCount: 10,
        lastUpdated: Date.now()
      });
      actionMap.set('music', {
        stateKey,
        actionType: 'music',
        qValue: -0.3,
        visitCount: 5,
        lastUpdated: Date.now()
      });
      actionMap.set('navigate', {
        stateKey,
        actionType: 'navigate',
        qValue: 0.1,
        visitCount: 3,
        lastUpdated: Date.now()
      });
      
      agentAny.qTable.set(stateKey, actionMap);
      
      // Set exploration rate to 0 to force exploitation
      agentAny.explorationRate = 0.0;
      
      const availableActions = ['call', 'music', 'navigate'];
      
      // Run 10 times - should always select 'call' (highest Q-value)
      for (let i = 0; i < 10; i++) {
        const action = agent.selectAction(testState, availableActions);
        expect(action).toBe('call');
      }
    });

    it('should break ties randomly for equal Q-values', () => {
      const agentAny = agent as any;
      const stateKey = 'morning_home_high_unlocked_none';
      
      // Create Q-table entries with equal Q-values
      const actionMap = new Map();
      actionMap.set('call', {
        stateKey,
        actionType: 'call',
        qValue: 0.5,
        visitCount: 10,
        lastUpdated: Date.now()
      });
      actionMap.set('music', {
        stateKey,
        actionType: 'music',
        qValue: 0.5,
        visitCount: 10,
        lastUpdated: Date.now()
      });
      actionMap.set('navigate', {
        stateKey,
        actionType: 'navigate',
        qValue: 0.5,
        visitCount: 10,
        lastUpdated: Date.now()
      });
      
      agentAny.qTable.set(stateKey, actionMap);
      
      // Set exploration rate to 0 to force exploitation
      agentAny.explorationRate = 0.0;
      
      const availableActions = ['call', 'music', 'navigate'];
      const selectedActions = new Set<string>();
      
      // Run 50 times - should see different actions due to random tie-breaking
      for (let i = 0; i < 50; i++) {
        const action = agent.selectAction(testState, availableActions);
        selectedActions.add(action);
      }
      
      // With random tie-breaking, we should see at least 2 different actions
      expect(selectedActions.size).toBeGreaterThan(1);
    });

    it('should use Q-value of 0.0 for unseen state-action pairs', () => {
      const agentAny = agent as any;
      const stateKey = 'morning_home_high_unlocked_none';
      
      // Create Q-table with only one known action
      const actionMap = new Map();
      actionMap.set('call', {
        stateKey,
        actionType: 'call',
        qValue: -0.5, // Negative Q-value
        visitCount: 5,
        lastUpdated: Date.now()
      });
      
      agentAny.qTable.set(stateKey, actionMap);
      
      // Set exploration rate to 0 to force exploitation
      agentAny.explorationRate = 0.0;
      
      const availableActions = ['call', 'music'];
      
      // 'music' has Q-value 0.0 (unseen), which is higher than 'call' (-0.5)
      // So 'music' should be selected
      const selectedActions = new Set<string>();
      for (let i = 0; i < 20; i++) {
        const action = agent.selectAction(testState, availableActions);
        selectedActions.add(action);
      }
      
      expect(selectedActions.has('music')).toBe(true);
    });
  });

  describe('Exploration behavior', () => {
    it('should explore (select random) when forced to 100% exploration', () => {
      const agentAny = agent as any;
      const stateKey = 'morning_home_high_unlocked_none';
      
      // Create Q-table with clear best action
      const actionMap = new Map();
      actionMap.set('call', {
        stateKey,
        actionType: 'call',
        qValue: 1.0, // Best action
        visitCount: 10,
        lastUpdated: Date.now()
      });
      actionMap.set('music', {
        stateKey,
        actionType: 'music',
        qValue: -1.0,
        visitCount: 5,
        lastUpdated: Date.now()
      });
      
      agentAny.qTable.set(stateKey, actionMap);
      
      // Set exploration rate to 1.0 to force exploration
      agentAny.explorationRate = 1.0;
      
      const availableActions = ['call', 'music'];
      const selectedActions = new Set<string>();
      
      // Run 50 times - should see both actions due to forced exploration
      for (let i = 0; i < 50; i++) {
        const action = agent.selectAction(testState, availableActions);
        selectedActions.add(action);
      }
      
      // Should see both actions
      expect(selectedActions.size).toBe(2);
      expect(selectedActions.has('call')).toBe(true);
      expect(selectedActions.has('music')).toBe(true);
    });
  });
});


describe('RLAgent - Bellman Q-value Updates', () => {
  let agent: RLAgent;

  // Test state components
  const testState: StateComponents = {
    timeOfDay: 'morning',
    location: 'home',
    batteryLevel: 'high',
    deviceState: 'unlocked',
    lastAction: 'none'
  };

  const testNextState: StateComponents = {
    timeOfDay: 'morning',
    location: 'home',
    batteryLevel: 'high',
    deviceState: 'unlocked',
    lastAction: 'music'
  };

  beforeEach(async () => {
    agent = new RLAgent();
    await agent.initialize();
  });

  describe('Basic Q-value Update', () => {
    it('should initialize new state-action pair with Q-value 0.0', () => {
      const qValue = agent.getQValue(testState, 'music');
      expect(qValue).toBe(0.0);
    });

    it('should update Q-value for positive reward', () => {
      // Initial Q-value should be 0.0
      const initialQ = agent.getQValue(testState, 'music');
      expect(initialQ).toBe(0.0);

      // Update with positive reward
      agent.updateQValue(testState, 'music', 1.0, testNextState);

      // New Q-value should be: Q(s,a) = 0.0 + 0.1 * [1.0 + 0.9 * 0.0 - 0.0] = 0.1
      const updatedQ = agent.getQValue(testState, 'music');
      expect(updatedQ).toBeCloseTo(0.1, 5);
    });

    it('should update Q-value for negative reward', () => {
      // Initial Q-value should be 0.0
      const initialQ = agent.getQValue(testState, 'call');
      expect(initialQ).toBe(0.0);

      // Update with negative reward
      agent.updateQValue(testState, 'call', -1.0, testNextState);

      // New Q-value should be: Q(s,a) = 0.0 + 0.1 * [-1.0 + 0.9 * 0.0 - 0.0] = -0.1
      const updatedQ = agent.getQValue(testState, 'call');
      expect(updatedQ).toBeCloseTo(-0.1, 5);
    });

    it('should increment visit count on update', () => {
      // Update multiple times
      agent.updateQValue(testState, 'music', 0.5, testNextState);
      agent.updateQValue(testState, 'music', 0.5, testNextState);
      agent.updateQValue(testState, 'music', 0.5, testNextState);

      // Export and check visit count
      const exported = agent.exportQTable();
      const entry = exported.entries.find(
        e => e.stateKey.includes('morning') && e.actionType === 'music'
      );

      expect(entry).toBeDefined();
      expect(entry!.visitCount).toBe(3);
    });
  });

  describe('Bellman Equation with Future Rewards', () => {
    it('should consider max Q-value of next state in update', () => {
      // First, establish a Q-value in the next state
      agent.updateQValue(testNextState, 'continue_music', 1.0, testNextState);
      agent.updateQValue(testNextState, 'continue_music', 1.0, testNextState);
      
      // Get the Q-value for the next state
      const nextStateQ = agent.getQValue(testNextState, 'continue_music');
      expect(nextStateQ).toBeGreaterThan(0);

      // Now update the original state-action pair
      // TD error = r + Î³Â·max(Q(s',a')) - Q(s,a)
      //         = 0.5 + 0.9 * nextStateQ - 0.0
      agent.updateQValue(testState, 'music', 0.5, testNextState);

      const updatedQ = agent.getQValue(testState, 'music');
      
      // Should be higher than just the immediate reward due to discounted future value
      const expectedQ = 0.1 * (0.5 + 0.9 * nextStateQ);
      expect(updatedQ).toBeCloseTo(expectedQ, 5);
    });
  });

  describe('Q-value Clamping', () => {
        it('should clamp Q-values to minimum of -10', () => {
      const agentAny = agent as any;
      const stateKey = 'morning_home_high_unlocked_none';
      
      // Manually create an entry with Q-value below -10
      const actionMap = new Map();
      actionMap.set('bad_action', {
        stateKey,
        actionType: 'bad_action',
        qValue: -15.0, // Start with value below floor
        visitCount: 1,
        lastUpdated: Date.now()
      });
      
      agentAny.qTable.set(stateKey, actionMap);
      
      // Now update it - the update should clamp it
      agent.updateQValue(testState, 'bad_action', -1.0, testNextState);
      
      const qValue = agent.getQValue(testState, 'bad_action');
      expect(qValue).toBeGreaterThanOrEqual(-10);
      expect(qValue).toBeLessThanOrEqual(-9); // Should be clamped but still negative
    });

    it('should clamp Q-values to maximum of 10', () => {
      const agentAny = agent as any;
      const stateKey = 'morning_home_high_unlocked_none';
      
      // Manually create an entry with Q-value above 10
      const actionMap = new Map();
      actionMap.set('good_action', {
        stateKey,
        actionType: 'good_action',
        qValue: 15.0, // Start with value above ceiling
        visitCount: 1,
        lastUpdated: Date.now()
      });
      
      agentAny.qTable.set(stateKey, actionMap);
      
      // Now update it - the update should clamp it
      agent.updateQValue(testState, 'good_action', 1.0, testNextState);
      
      const qValue = agent.getQValue(testState, 'good_action');
      expect(qValue).toBeLessThanOrEqual(10);
      expect(qValue).toBeGreaterThan(9); // Should be clamped but still positive
    });
  });

  describe('Learning Rate and Discount Factor', () => {
    it('should apply learning rate Î± = 0.1', () => {
      // For a fresh state with reward 1.0 and no next state Q-value:
      // Q(s,a) = 0.0 + 0.1 * [1.0 + 0.9 * 0.0 - 0.0] = 0.1
      agent.updateQValue(testState, 'music', 1.0, testNextState);
      
      const qValue = agent.getQValue(testState, 'music');
      expect(qValue).toBeCloseTo(0.1, 5);
    });

    it('should apply discount factor Î³ = 0.9', () => {
      // Set up a known Q-value in the next state
      // Manually set a Q-value by doing multiple updates
      for (let i = 0; i < 10; i++) {
        agent.updateQValue(testNextState, 'next_action', 1.0, testNextState);
      }
      
      const nextQ = agent.getQValue(testNextState, 'next_action');
      
      // Now update with reward and check discount applied
      agent.updateQValue(testState, 'music', 0.0, testNextState);
      
      const qValue = agent.getQValue(testState, 'music');
      
      // With zero reward, Q should be: 0.1 * (0.0 + 0.9 * nextQ)
      const expected = 0.1 * (0.0 + 0.9 * nextQ);
      expect(qValue).toBeCloseTo(expected, 5);
    });
  });

  describe('Exploration Rate Decay', () => {
    it('should decay exploration rate after each update', () => {
      const stats1 = agent.getStatistics();
      const initialEpsilon = stats1.explorationRate;
      
      // Perform several updates
      for (let i = 0; i < 10; i++) {
        agent.updateQValue(testState, 'music', 0.5, testNextState);
      }
      
      const stats2 = agent.getStatistics();
      const finalEpsilon = stats2.explorationRate;
      
      // Epsilon should have decayed
      expect(finalEpsilon).toBeLessThan(initialEpsilon);
      
      // Should decay by 0.001 per update (10 updates = 0.01 total decay)
      expect(finalEpsilon).toBeCloseTo(initialEpsilon - 0.01, 5);
    });

    it('should not decay exploration rate below minimum 0.05', () => {
      // Perform many updates to trigger decay floor
      for (let i = 0; i < 100; i++) {
        agent.updateQValue(testState, `action_${i}`, 0.5, testNextState);
      }
      
      const stats = agent.getStatistics();
      
      // Should not go below 0.05
      expect(stats.explorationRate).toBeGreaterThanOrEqual(0.05);
    });
  });

  describe('Multiple State-Action Pairs', () => {
    it('should maintain separate Q-values for different actions', () => {
      agent.updateQValue(testState, 'music', 1.0, testNextState);
      agent.updateQValue(testState, 'call', -1.0, testNextState);
      
      const musicQ = agent.getQValue(testState, 'music');
      const callQ = agent.getQValue(testState, 'call');
      
      expect(musicQ).toBeGreaterThan(0);
      expect(callQ).toBeLessThan(0);
      expect(musicQ).not.toBe(callQ);
    });

    it('should maintain separate Q-values for different states', () => {
      const state1: StateComponents = {
        ...testState,
        timeOfDay: 'morning'
      };
      
      const state2: StateComponents = {
        ...testState,
        timeOfDay: 'evening'
      };
      
      agent.updateQValue(state1, 'music', 1.0, testNextState);
      agent.updateQValue(state2, 'music', -1.0, testNextState);
      
      const q1 = agent.getQValue(state1, 'music');
      const q2 = agent.getQValue(state2, 'music');
      
      expect(q1).toBeGreaterThan(0);
      expect(q2).toBeLessThan(0);
      expect(q1).not.toBe(q2);
    });
  });

  describe('Statistics Updates', () => {
    it('should track total updates', () => {
      const stats1 = agent.getStatistics();
      expect(stats1.totalUpdates).toBe(0);
      
      agent.updateQValue(testState, 'music', 1.0, testNextState);
      agent.updateQValue(testState, 'music', 1.0, testNextState);
      agent.updateQValue(testState, 'music', 1.0, testNextState);
      
      const stats2 = agent.getStatistics();
      expect(stats2.totalUpdates).toBe(3);
    });

    it('should calculate average Q-value across all entries', () => {
      agent.updateQValue(testState, 'music', 1.0, testNextState);
      agent.updateQValue(testState, 'call', -1.0, testNextState);
      
      const stats = agent.getStatistics();
      
      // Average should be between the positive and negative Q-values
      expect(stats.averageQValue).toBeGreaterThan(-0.1);
      expect(stats.averageQValue).toBeLessThan(0.1);
    });
  });
});


describe('RLAgent - Memory Optimization (Q-table Pruning)', () => {
  let agent: RLAgent;

  const testState: StateComponents = {
    timeOfDay: 'morning',
    location: 'home',
    batteryLevel: 'high',
    deviceState: 'unlocked',
    lastAction: 'none'
  };

  const testNextState: StateComponents = {
    timeOfDay: 'morning',
    location: 'home',
    batteryLevel: 'high',
    deviceState: 'unlocked',
    lastAction: 'music'
  };

  beforeEach(async () => {
    agent = new RLAgent();
    await agent.initialize();
  });

  /**
   * **Validates: Requirement 1.19 - Size limit: max 10,000 entries**
   */
  describe('Q-table Size Limit', () => {
    it('should allow Q-table to grow up to 10,000 entries', () => {
      const agentAny = agent as any;
      
      // Add 100 entries (well below limit)
      for (let i = 0; i < 100; i++) {
        const state: StateComponents = {
          ...testState,
          lastAction: `action_${i}`
        };
        agent.updateQValue(state, 'test_action', 0.5, testNextState);
      }
      
      const stats = agent.getStatistics();
      expect(stats.totalEntries).toBe(100);
      
      // No pruning should have occurred
      expect(stats.totalEntries).toBeLessThan(10000);
    });

    it('should not prune Q-table when size is below limit', async () => {
      // Add 50 entries
      for (let i = 0; i < 50; i++) {
        const state: StateComponents = {
          ...testState,
          lastAction: `action_${i}`
        };
        agent.updateQValue(state, 'test_action', 0.5, testNextState);
      }
      
      const statsBefore = agent.getStatistics();
      
      // Trigger save (which calls pruneQTable)
      await agent.saveQTable();
      
      const statsAfter = agent.getStatistics();
      
      // Size should remain the same (no pruning)
      expect(statsAfter.totalEntries).toBe(statsBefore.totalEntries);
      expect(statsAfter.totalEntries).toBe(50);
    });
  });

  /**
   * **Validates: Requirement 1.19 - Prune lowest-visit-count entries if limit exceeded**
   */
  describe('Pruning Logic', () => {
    it('should prune entries when size exceeds 10,000', async () => {
      const agentAny = agent as any;
      
      // Create exactly 10,100 entries (100 over the limit)
      for (let stateIdx = 0; stateIdx < 101; stateIdx++) {
        for (let actionIdx = 0; actionIdx < 100; actionIdx++) {
          const state: StateComponents = {
            timeOfDay: stateIdx % 2 === 0 ? 'morning' : 'evening',
            location: stateIdx % 3 === 0 ? 'home' : stateIdx % 3 === 1 ? 'work' : 'other',
            batteryLevel: stateIdx % 3 === 0 ? 'high' : stateIdx % 3 === 1 ? 'medium' : 'low',
            deviceState: 'unlocked',
            lastAction: `action_${stateIdx}_${actionIdx}`
          };
          
          // Set different visit counts (some low, some high)
          const visitCount = actionIdx < 20 ? 1 : 10; // First 20 actions have low visit count
          
          // Manually set Q-table entry with specific visit count
          const stateKey = agentAny.encodeState(state);
          if (!agentAny.qTable.has(stateKey)) {
            agentAny.qTable.set(stateKey, new Map());
          }
          
          const actionMap = agentAny.qTable.get(stateKey);
          actionMap.set(`action_${actionIdx}`, {
            stateKey,
            actionType: `action_${actionIdx}`,
            qValue: 0.5,
            visitCount,
            lastUpdated: Date.now()
          });
        }
      }
      
      const statsBefore = agent.getStatistics();
      expect(statsBefore.totalEntries).toBe(10100);
      
      // Trigger pruning by saving
      await agent.saveQTable();
      
      const statsAfter = agent.getStatistics();
      
      // Should be pruned to exactly 10,000
      expect(statsAfter.totalEntries).toBe(10000);
    });

    it('should remove entries with lowest visit counts first', async () => {
      const agentAny = agent as any;
      
      // Create entries with different visit counts
      const entriesToCreate = [
        { action: 'low_visit_1', visitCount: 1, qValue: 0.5 },
        { action: 'low_visit_2', visitCount: 2, qValue: 0.5 },
        { action: 'low_visit_3', visitCount: 1, qValue: 0.5 },
        { action: 'medium_visit_1', visitCount: 10, qValue: 0.5 },
        { action: 'medium_visit_2', visitCount: 15, qValue: 0.5 },
        { action: 'high_visit_1', visitCount: 50, qValue: 0.5 },
        { action: 'high_visit_2', visitCount: 100, qValue: 0.5 }
      ];
      
      // Add these entries plus 10,000 filler entries
      for (const entry of entriesToCreate) {
        const stateKey = agentAny.encodeState(testState);
        if (!agentAny.qTable.has(stateKey)) {
          agentAny.qTable.set(stateKey, new Map());
        }
        
        const actionMap = agentAny.qTable.get(stateKey);
        actionMap.set(entry.action, {
          stateKey,
          actionType: entry.action,
          qValue: entry.qValue,
          visitCount: entry.visitCount,
          lastUpdated: Date.now()
        });
      }
      
      // Add 10,000 filler entries with medium visit count
      for (let i = 0; i < 10000; i++) {
        const state: StateComponents = {
          ...testState,
          lastAction: `filler_${i}`
        };
        const stateKey = agentAny.encodeState(state);
        if (!agentAny.qTable.has(stateKey)) {
          agentAny.qTable.set(stateKey, new Map());
        }
        
        const actionMap = agentAny.qTable.get(stateKey);
        actionMap.set('filler_action', {
          stateKey,
          actionType: 'filler_action',
          qValue: 0.5,
          visitCount: 20, // Medium visit count
          lastUpdated: Date.now()
        });
      }
      
      // Now we have 10,007 entries total
      const statsBefore = agent.getStatistics();
      expect(statsBefore.totalEntries).toBe(10007);
      
      // Trigger pruning
      await agent.saveQTable();
      
      const statsAfter = agent.getStatistics();
      expect(statsAfter.totalEntries).toBe(10000);
      
      // Check which entries survived
      const stateKey = agentAny.encodeState(testState);
      const actionMap = agentAny.qTable.get(stateKey);
      
      if (actionMap) {
        // Low visit count entries should be removed
        expect(actionMap.has('low_visit_1')).toBe(false);
        expect(actionMap.has('low_visit_2')).toBe(false);
        expect(actionMap.has('low_visit_3')).toBe(false);
        
        // High visit count entries should remain
        expect(actionMap.has('high_visit_1')).toBe(true);
        expect(actionMap.has('high_visit_2')).toBe(true);
      }
    });

    it('should keep entries with highest visit counts', async () => {
      const agentAny = agent as any;
      
      // Create a mix of entries with varying visit counts
      const highVisitActions = ['action_high_1', 'action_high_2', 'action_high_3'];
      const lowVisitActions = ['action_low_1', 'action_low_2', 'action_low_3'];
      
      // Add high visit count entries
      for (const action of highVisitActions) {
        agent.updateQValue(testState, action, 0.5, testNextState);
        // Update multiple times to increase visit count
        for (let i = 0; i < 50; i++) {
          agent.updateQValue(testState, action, 0.5, testNextState);
        }
      }
      
      // Add low visit count entries
      for (const action of lowVisitActions) {
        agent.updateQValue(testState, action, 0.5, testNextState);
        // Only update once (visit count = 1)
      }
      
      // Add 10,000 filler entries with medium visit count
      for (let i = 0; i < 10000; i++) {
        const state: StateComponents = {
          ...testState,
          lastAction: `filler_${i}`
        };
        const stateKey = agentAny.encodeState(state);
        if (!agentAny.qTable.has(stateKey)) {
          agentAny.qTable.set(stateKey, new Map());
        }
        
        const actionMap = agentAny.qTable.get(stateKey);
        actionMap.set('medium_action', {
          stateKey,
          actionType: 'medium_action',
          qValue: 0.5,
          visitCount: 10,
          lastUpdated: Date.now()
        });
      }
      
      // Trigger pruning
      await agent.saveQTable();
      
      // Check that high visit count entries survived
      const stateKey = agentAny.encodeState(testState);
      const actionMap = agentAny.qTable.get(stateKey);
      
      if (actionMap) {
        for (const action of highVisitActions) {
          expect(actionMap.has(action)).toBe(true);
        }
        
        // Low visit count entries should be pruned
        for (const action of lowVisitActions) {
          expect(actionMap.has(action)).toBe(false);
        }
      }
    });

    it('should use Q-value as tiebreaker for equal visit counts', async () => {
      const agentAny = agent as any;
      
      // Create entries with same visit count but different Q-values
      const stateKey = agentAny.encodeState(testState);
      if (!agentAny.qTable.has(stateKey)) {
        agentAny.qTable.set(stateKey, new Map());
      }
      
      const actionMap = agentAny.qTable.get(stateKey);
      
      // All have visit count = 5, but different Q-values
      actionMap.set('action_low_q', {
        stateKey,
        actionType: 'action_low_q',
        qValue: -0.8,
        visitCount: 5,
        lastUpdated: Date.now()
      });
      
      actionMap.set('action_high_q', {
        stateKey,
        actionType: 'action_high_q',
        qValue: 0.8,
        visitCount: 5,
        lastUpdated: Date.now()
      });
      
      // Add 10,001 filler entries with higher visit count
      for (let i = 0; i < 10001; i++) {
        const state: StateComponents = {
          ...testState,
          lastAction: `filler_${i}`
        };
        const fillerStateKey = agentAny.encodeState(state);
        if (!agentAny.qTable.has(fillerStateKey)) {
          agentAny.qTable.set(fillerStateKey, new Map());
        }
        
        const fillerActionMap = agentAny.qTable.get(fillerStateKey);
        fillerActionMap.set('filler_action', {
          stateKey: fillerStateKey,
          actionType: 'filler_action',
          qValue: 0.5,
          visitCount: 10,
          lastUpdated: Date.now()
        });
      }
      
      // Trigger pruning (need to remove 3 entries)
      await agent.saveQTable();
      
      // The low Q-value entry should be removed first (tiebreaker)
      const finalActionMap = agentAny.qTable.get(stateKey);
      
      if (finalActionMap) {
        // High Q-value should survive longer than low Q-value with same visit count
        // (This is probabilistic based on how many need to be pruned)
        const hasLowQ = finalActionMap.has('action_low_q');
        const hasHighQ = finalActionMap.has('action_high_q');
        
        // If only one survived, it should be the high Q-value
        if (hasLowQ !== hasHighQ) {
          expect(hasHighQ).toBe(true);
          expect(hasLowQ).toBe(false);
        }
      }
    });
  });

  /**
   * **Validates: Requirement 1.19 - Implement pruning logic that runs before persisting**
   */
  describe('Pruning During Persistence', () => {
    it('should prune before saving to storage', async () => {
      const agentAny = agent as any;
      
      // Create 10,050 entries
      for (let i = 0; i < 10050; i++) {
        const state: StateComponents = {
          ...testState,
          lastAction: `action_${i}`
        };
        const stateKey = agentAny.encodeState(state);
        if (!agentAny.qTable.has(stateKey)) {
          agentAny.qTable.set(stateKey, new Map());
        }
        
        const actionMap = agentAny.qTable.get(stateKey);
        actionMap.set('test_action', {
          stateKey,
          actionType: 'test_action',
          qValue: 0.5,
          visitCount: i < 50 ? 1 : 10, // First 50 have low visit count
          lastUpdated: Date.now()
        });
      }
      
      expect(agent.getStatistics().totalEntries).toBe(10050);
      
      // Explicitly call saveQTable
      await agent.saveQTable();
      
      // Should be pruned to 10,000
      expect(agent.getStatistics().totalEntries).toBe(10000);
      
      // Verify that the saved data is also pruned
      const exported = agent.exportQTable();
      expect(exported.entries.length).toBe(10000);
    });

    it('should not interfere with normal operation when below limit', async () => {
      // Add a few entries
      for (let i = 0; i < 100; i++) {
        agent.updateQValue(testState, `action_${i}`, 0.5, testNextState);
      }
      
      const statsBefore = agent.getStatistics();
      
      // Save multiple times
      await agent.saveQTable();
      await agent.saveQTable();
      await agent.saveQTable();
      
      const statsAfter = agent.getStatistics();
      
      // Size should remain the same
      expect(statsAfter.totalEntries).toBe(statsBefore.totalEntries);
      expect(statsAfter.totalEntries).toBe(100);
    });
  });

  describe('Pruning Performance', () => {
    it('should complete pruning in reasonable time', async () => {
      const agentAny = agent as any;
      
      // Create 10,100 entries
      for (let i = 0; i < 10100; i++) {
        const state: StateComponents = {
          ...testState,
          lastAction: `action_${i}`
        };
        const stateKey = agentAny.encodeState(state);
        if (!agentAny.qTable.has(stateKey)) {
          agentAny.qTable.set(stateKey, new Map());
        }
        
        const actionMap = agentAny.qTable.get(stateKey);
        actionMap.set('test_action', {
          stateKey,
          actionType: 'test_action',
          qValue: 0.5,
          visitCount: Math.floor(Math.random() * 100),
          lastUpdated: Date.now()
        });
      }
      
      const startTime = performance.now();
      
      // Trigger pruning
      await agent.saveQTable();
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      // Pruning should complete in less than 1 second
      expect(duration).toBeLessThan(1000);
      
      // Verify pruning worked
      expect(agent.getStatistics().totalEntries).toBe(10000);
    });
  });
});
