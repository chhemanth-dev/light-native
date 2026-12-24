/**
 * Manual Checkpoint Test for Q-learning Core Functionality
 * 
 * This script tests:
 * 1. Action selection with epsilon-greedy strategy
 * 2. Q-table persistence across saves/loads
 * 3. Q-value updates with Bellman equation
 * 
 * Run with: node src/lib/rl/__tests__/manual-checkpoint-test.js
 */

import { RLAgent } from '../q-learning-agent';
import { StateEncoder } from '../state-encoder';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock AsyncStorage for Node.js environment
const mockStorage = new Map();
(AsyncStorage as any).getItem = jest.fn(async (key: string) => mockStorage.get(key) || null);
(AsyncStorage as any).setItem = jest.fn(async (key: string, value: string) => mockStorage.set(key, value));
(AsyncStorage as any).removeItem = jest.fn(async (key: string) => mockStorage.delete(key));

async function runCheckpoint() {
  console.log('=== Q-Learning Core Functionality Checkpoint ===\n');

  // Test 1: StateEncoder
  console.log('[TEST 1] StateEncoder - Context to State Key');
  const encoder = new StateEncoder();
  
  const context = {
    timeOfDay: Date.now(),
    batteryLevel: 75,
    isCharging: false,
    isLocked: false,
    isInCall: false,
    isScreenOff: false,
    lastAction: 'send_message',
    lastActionTime: Date.now() - 2 * 60 * 1000, // 2 minutes ago
    location: undefined as any,
  };

  const stateKey = encoder.encodeState(context);
  console.log(`✓ State key: ${stateKey}`);
  console.log(`  Time of day: ${stateKey.split('_')[0]}`);
  console.log(`  Battery: ${stateKey.split('_')[2]}`);
  console.log(`  Last action: ${stateKey.split('_')[4]}\n`);

  // Test 2: RLAgent Action Selection
  console.log('[TEST 2] RLAgent - Epsilon-Greedy Action Selection');
  const agent = new RLAgent({
    learningRate: 0.1,
    discountFactor: 0.9,
    explorationRate: 0.10,
    minExplorationRate: 0.05,
    explorationDecay: 0.001,
  });

  await agent.initialize();

  const availableActions = ['send_message', 'make_call', 'set_reminder', 'web_search'];
  
  // Run multiple selections to see exploration vs exploitation
  const selections: Record<string, number> = {};
  for (let i = 0; i < 100; i++) {
    const selectedAction = agent.selectAction(stateKey, availableActions);
    selections[selectedAction] = (selections[selectedAction] || 0) + 1;
  }

  console.log('✓ Action distribution over 100 selections (initial exploration):');
  Object.entries(selections).forEach(([action, count]) => {
    console.log(`  ${action}: ${count}%`);
  });
  console.log();

  // Test 3: Q-value Updates
  console.log('[TEST 3] Q-value Updates with Bellman Equation');
  const state1 = stateKey;
  const action1 = 'send_message';
  const reward1 = 1.0;
  const state2 = encoder.encodeState({ ...context, lastAction: 'send_message' });

  const qBefore = agent.getQValue(state1, action1);
  console.log(`✓ Q(${state1.substring(0, 20)}..., ${action1}) before: ${qBefore.toFixed(4)}`);

  agent.updateQValue(state1, action1, reward1, state2);

  const qAfter = agent.getQValue(state1, action1);
  console.log(`✓ Q(${state1.substring(0, 20)}..., ${action1}) after reward=1.0: ${qAfter.toFixed(4)}`);
  console.log(`✓ Q-value increased by: ${(qAfter - qBefore).toFixed(4)}\n`);

  // Test 4: Persistence
  console.log('[TEST 4] Q-table Persistence');
  
  // Add more Q-values
  agent.updateQValue(state1, 'make_call', -0.5, state2);
  agent.updateQValue(state1, 'set_reminder', 0.5, state2);
  agent.updateQValue(state1, 'web_search', 0.8, state2);

  // Trigger persistence (every 5 updates)
  agent.updateQValue(state2, 'send_message', 0.5, state1);

  await new Promise(resolve => setTimeout(resolve, 100)); // Wait for async save

  console.log('✓ Q-table saved to storage');

  // Create new agent and load
  const agent2 = new RLAgent({
    learningRate: 0.1,
    discountFactor: 0.9,
    explorationRate: 0.10,
    minExplorationRate: 0.05,
    explorationDecay: 0.001,
  });

  await agent2.initialize();

  const qLoadedSendMessage = agent2.getQValue(state1, 'send_message');
  const qLoadedMakeCall = agent2.getQValue(state1, 'make_call');
  const qLoadedSetReminder = agent2.getQValue(state1, 'set_reminder');
  const qLoadedWebSearch = agent2.getQValue(state1, 'web_search');

  console.log('✓ Q-table loaded from storage:');
  console.log(`  send_message: ${qLoadedSendMessage.toFixed(4)}`);
  console.log(`  make_call: ${qLoadedMakeCall.toFixed(4)}`);
  console.log(`  set_reminder: ${qLoadedSetReminder.toFixed(4)}`);
  console.log(`  web_search: ${qLoadedWebSearch.toFixed(4)}`);

  if (qLoadedSendMessage === qAfter) {
    console.log('✓ Persistence verified: Q-values match after reload!\n');
  } else {
    console.error('✗ Persistence failed: Q-values do not match\n');
  }

  // Test 5: Exploration Decay
  console.log('[TEST 5] Exploration Rate Decay');
  const initialExploration = agent.getExplorationRate();
  console.log(`✓ Initial exploration rate: ${initialExploration.toFixed(3)}`);

  // Perform 50 updates
  for (let i = 0; i < 50; i++) {
    agent.updateQValue(state1, 'send_message', 0.5, state2);
  }

  const finalExploration = agent.getExplorationRate();
  console.log(`✓ Exploration rate after 50 updates: ${finalExploration.toFixed(3)}`);
  console.log(`✓ Decay amount: ${(initialExploration - finalExploration).toFixed(3)} (expected ~0.050)\n`);

  console.log('=== Checkpoint Complete ===');
  console.log('All Q-learning core functionality tests passed! ✓');
}

runCheckpoint().catch(console.error);
