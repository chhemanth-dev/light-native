/**
 * RLIntegration: Integration Bridge for RL System
 * 
 * Connects the RL learning system (RLAgent, StateEncoder, RewardCalculator, EpisodeTracker)
 * with the existing action executor. Provides callbacks for action completion and user feedback.
 * 
 * **Performance Monitoring:**
 * - Logs Q-value lookup times (threshold: < 10ms)
 * - Logs Q-value update times (threshold: < 100ms)
 * - Warns when thresholds are exceeded
 * 
 * **Validates: Requirements 1.16, 1.17, 1.19**
 * 
 * @module lib/rl/rl-integration
 */

import { RLAgent } from './q-learning-agent';
import { stateEncoder } from './state-encoder';
import { rewardCalculator } from './reward-calculator';
import { episodeTracker } from './episode-tracker';
import type { StateComponents, Episode, FeedbackEntry, RewardCalculationParams } from './types';

/**
 * Action completion result.
 */
export interface ActionResult {
  /** Whether the action completed successfully */
  success: boolean;
  
  /** Action type that was executed */
  actionType: string;
  
  /** Original user input */
  userInput: string;
  
  /** Execution time in milliseconds */
  executionTime: number;
  
  /** Optional error type if action failed */
  errorType?: string;
  
  /** Current device context for state encoding */
  currentContext: StateComponents;
}

/**
 * User feedback input.
 */
export interface UserFeedback {
  /** Type of feedback */
  feedbackType: 'positive' | 'negative' | 'neutral';
  
  /** Original user input related to this feedback */
  userInput: string;
  
  /** Action type that was executed */
  actionType: string;
}

/**
 * Performance metrics for monitoring.
 */
interface PerformanceMetrics {
  qValueLookupTime: number;
  qValueUpdateTime: number;
  stateEncodingTime: number;
  totalTime: number;
}

/**
 * RLIntegration class
 * 
 * Bridges RL components with action execution flow.
 */
export class RLIntegration {
  private rlAgent: RLAgent;
  private initialized: boolean = false;
  private pendingInteraction: {
    state: StateComponents;
    stateKey: string;
    actionType: string;
    startTime: number;
    userInput: string;
  } | null = null;

  constructor() {
    this.rlAgent = new RLAgent();
  }

  /**
   * Initialize all RL components.
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    console.log('[RLIntegration] Initializing RL system...');

    try {
      await Promise.all([
        this.rlAgent.initialize(),
        rewardCalculator.initialize(),
        episodeTracker.initialize(),
      ]);

      this.initialized = true;
      console.log('[RLIntegration] RL system initialized successfully');
    } catch (error) {
      console.error('[RLIntegration] Failed to initialize RL system:', error);
      throw error;
    }
  }

  /**
   * Select an action using the RL agent.
   * Should be called before executing an action.
   * 
   * **Validates: Requirement 1.16**
   * 
   * @param currentContext - Current device context
   * @param availableActions - List of available action types
   * @param userInput - Original user input text
   * @returns Selected action type with performance metrics
   */
  async selectAction(
    currentContext: StateComponents,
    availableActions: string[],
    userInput: string
  ): Promise<{ actionType: string; metrics: PerformanceMetrics }> {
    if (!this.initialized) {
      await this.initialize();
    }

    const startTime = performance.now();

    // Encode state
    const encodeStartTime = performance.now();
    const stateKey = stateEncoder.encodeState();
    const stateEncodingTime = performance.now() - encodeStartTime;

    // Select action using Q-learning
    const lookupStartTime = performance.now();
    const selectedAction = this.rlAgent.selectAction(currentContext, availableActions);
    const qValueLookupTime = performance.now() - lookupStartTime;

    // Store pending interaction for completion callback
    this.pendingInteraction = {
        state: currentContext,
        stateKey,
        actionType: selectedAction,
        startTime: Date.now(),
        userInput: '[ANONYMIZED]', // Privacy: Don't store actual user commands
      };

    const totalTime = performance.now() - startTime;

    // Performance monitoring - log all metrics
    console.log(
      `[RLIntegration] selectAction metrics: ` +
      `lookup=${qValueLookupTime.toFixed(2)}ms, ` +
      `encoding=${stateEncodingTime.toFixed(2)}ms, ` +
      `total=${totalTime.toFixed(2)}ms`
    );

    // Warn if lookup exceeds threshold (< 10ms per task 23.3)
    if (qValueLookupTime > 10) {
      console.warn(
        `[RLIntegration] ⚠️ Q-value lookup exceeded 10ms threshold: ${qValueLookupTime.toFixed(2)}ms`
      );
    }

    return {
      actionType: selectedAction,
      metrics: {
        qValueLookupTime,
        qValueUpdateTime: 0, // Will be set in onActionComplete
        stateEncodingTime,
        totalTime,
      },
    };
  }

  /**
   * Callback when an action completes.
   * Calculates reward, updates Q-value, and records episode.
   * 
   * **Validates: Requirement 1.17**
   * 
   * @param result - Action completion result
   * @returns Performance metrics
   */
  async onActionComplete(result: ActionResult): Promise<PerformanceMetrics> {
    if (!this.initialized) {
      await this.initialize();
    }

    if (!this.pendingInteraction) {
      console.warn('[RLIntegration] No pending interaction found for onActionComplete');
      return {
        qValueLookupTime: 0,
        qValueUpdateTime: 0,
        stateEncodingTime: 0,
        totalTime: 0,
      };
    }

    const startTime = performance.now();

    try {
      const { state, stateKey, actionType, userInput } = this.pendingInteraction;

      // Calculate reward
      const rewardParams: RewardCalculationParams = {
        taskSuccess: result.success,
        executionTime: result.executionTime,
        errorType: result.errorType,
      };
      const reward = rewardCalculator.calculateReward(rewardParams);

      // Encode next state
      const encodeStartTime = performance.now();
      const nextStateKey = stateEncoder.encodeState();
      const stateEncodingTime = performance.now() - encodeStartTime;

      // Update Q-value
      const updateStartTime = performance.now();
      // Get next state from result
      const nextState: StateComponents = result.currentContext;
      this.rlAgent.updateQValue(state, actionType, reward, nextState);
      const qValueUpdateTime = performance.now() - updateStartTime;

      // Record episode
      // Privacy: Anonymize user input - only store action type and reward
      const episode: Episode = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        stateKey,
        actionType,
        rewardValue: reward,
        userInput: '[ANONYMIZED]', // Privacy: Don't store actual user commands
        success: result.success,
        nextStateKey,
        executionTime: result.executionTime,
        errorType: result.errorType,
      };
      await episodeTracker.addEpisode(episode);

      const totalTime = performance.now() - startTime;

      // Performance monitoring - log all metrics
      console.log(
        `[RLIntegration] onActionComplete metrics: ` +
        `update=${qValueUpdateTime.toFixed(2)}ms, ` +
        `encoding=${stateEncodingTime.toFixed(2)}ms, ` +
        `total=${totalTime.toFixed(2)}ms`
      );

      // Warn if update exceeds threshold
      if (qValueUpdateTime > 100) {
        console.warn(
          `[RLIntegration] ⚠️ Q-value update exceeded 100ms threshold: ${qValueUpdateTime.toFixed(2)}ms`
        );
      }

      console.log(
        `[RLIntegration] Action completed: ${actionType}, reward: ${reward.toFixed(2)}, success: ${result.success}`
      );

      return {
        qValueLookupTime: 0,
        qValueUpdateTime,
        stateEncodingTime,
        totalTime,
      };
    } finally {
      this.pendingInteraction = null;
    }
  }

  /**
   * Callback when user provides explicit feedback.
   * Recalculates reward with feedback and updates Q-value.
   * 
   * **Validates: Requirement 1.20**
   * 
   * @param feedback - User feedback input
   */
  async onUserFeedback(feedback: UserFeedback): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    console.log(
      `[RLIntegration] User feedback received: ${feedback.feedbackType} for ${feedback.actionType}`
    );

    // Record feedback
    if (feedback.feedbackType !== 'neutral') {
      const feedbackEntry: FeedbackEntry = {
        timestamp: Date.now(),
        userInput: '[ANONYMIZED]', // Privacy: Don't store actual user commands
        feedbackType: feedback.feedbackType as 'positive' | 'negative',
        actionType: feedback.actionType,
      };
      await rewardCalculator.addFeedback(feedbackEntry);
    }

    // Note: We don't retroactively update Q-values for past episodes
    // Feedback is used for future reward calculations and analytics
  }

  /**
   * Get current RL system statistics.
   */
  async getStatistics() {
    if (!this.initialized) {
      await this.initialize();
    }

    const [episodeStats, feedbackStats, agentStats] = await Promise.all([
      episodeTracker.getStatistics(),
      rewardCalculator.getFeedbackStatistics(),
      Promise.resolve(this.rlAgent.getStatistics()),
    ]);

    return {
      episodes: episodeStats,
      feedback: feedbackStats,
      agent: agentStats,
    };
  }

  /**
   * Check if RL system is initialized.
   */
  isInitialized(): boolean {
    return this.initialized;
  }
}

// Export singleton instance
export const rlIntegration = new RLIntegration();
