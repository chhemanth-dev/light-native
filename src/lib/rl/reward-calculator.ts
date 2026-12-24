/**
 * RewardCalculator: Calculates Rewards for RL Episodes
 * 
 * Implements reward calculation based on task success/failure and user feedback.
 * Tracks feedback statistics and exports anonymized feedback logs for cloud sync.
 * 
 * **Validates: Requirements 1.6, 1.7, 1.8, 1.9, 1.10, 1.20**
 * 
 * @module lib/rl/reward-calculator
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RewardCalculationParams, FeedbackEntry } from './types';

const STORAGE_KEY = '@light_rl_feedback_log';
const MAX_FEEDBACK_ENTRIES = 1000;

/**
 * Feedback statistics tracking.
 */
interface FeedbackStatistics {
  positiveCount: number;
  negativeCount: number;
  neutralCount: number;
  totalCount: number;
  positiveRate: number; // percentage
}

/**
 * RewardCalculator class
 * 
 * Calculates rewards based on task outcomes and user feedback.
 */
export class RewardCalculator {
  private feedbackLog: FeedbackEntry[] = [];
  private initialized: boolean = false;

  /**
   * Initialize the reward calculator by loading feedback log.
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          this.feedbackLog = parsed.slice(-MAX_FEEDBACK_ENTRIES);
        }
      }
      this.initialized = true;
    } catch (error) {
      console.error('[RewardCalculator] Failed to load feedback log:', error);
      this.feedbackLog = [];
      this.initialized = true;
    }
  }

  /**
   * Calculate reward based on task outcome and user feedback.
   * 
   * **Validates: Requirements 1.6, 1.7, 1.8, 1.9, 1.10**
   * 
   * Reward Rules:
   * - Explicit positive feedback: +1.0
   * - Explicit negative feedback: -1.0
   * - Automatic success (no feedback): +0.5
   * - Automatic failure (no feedback): -0.5
   * - Neutral feedback: 0.0
   * 
   * @param params - Reward calculation parameters
   * @returns Calculated reward value [-1.0, 1.0]
   */
  calculateReward(params: RewardCalculationParams): number {
    // Explicit user feedback takes priority
    if (params.userFeedback !== undefined) {
      switch (params.userFeedback) {
        case 'positive':
          return 1.0;
        case 'negative':
          return -1.0;
        case 'neutral':
          return 0.0;
      }
    }

    // Automatic reward based on task success/failure
    if (params.taskSuccess) {
      return 0.5; // Success without explicit feedback
    } else {
      return -0.5; // Failure without explicit feedback
    }
  }

  /**
   * Add feedback entry to the log and persist.
   * 
   * **Validates: Requirement 1.20**
   * 
   * @param entry - Feedback entry to add
   */
  async addFeedback(entry: FeedbackEntry): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    // Add to log
    // Privacy: Strip actual user input before storing
    const anonymizedEntry = {
      ...entry,
      userInput: '[ANONYMIZED]', // Only store action metadata, not actual text
    };
    this.feedbackLog.push(anonymizedEntry);

    // Keep only last MAX_FEEDBACK_ENTRIES
    if (this.feedbackLog.length > MAX_FEEDBACK_ENTRIES) {
      this.feedbackLog = this.feedbackLog.slice(-MAX_FEEDBACK_ENTRIES);
    }

    // Persist to storage
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.feedbackLog));
    } catch (error) {
      console.error('[RewardCalculator] Failed to save feedback log:', error);
    }
  }

  /**
   * Get feedback statistics.
   * 
   * **Validates: Requirement 1.20**
   * 
   * @returns Feedback statistics object
   */
  async getFeedbackStatistics(): Promise<FeedbackStatistics> {
    if (!this.initialized) {
      await this.initialize();
    }

    const positiveCount = this.feedbackLog.filter(
      (entry) => entry.feedbackType === 'positive'
    ).length;
    const negativeCount = this.feedbackLog.filter(
      (entry) => entry.feedbackType === 'negative'
    ).length;
    const neutralCount = 0; // Neutral feedback is not stored
    const totalCount = this.feedbackLog.length;

    const positiveRate = totalCount > 0 ? (positiveCount / totalCount) * 100 : 0;

    return {
      positiveCount,
      negativeCount,
      neutralCount,
      totalCount,
      positiveRate: Math.round(positiveRate),
    };
  }

  /**
   * Export feedback log for cloud sync with PII anonymization.
   * 
   * **Validates: Requirement 1.20**
   * 
   * Anonymization rules:
   * - Remove phone numbers (patterns like 123-456-7890, (123) 456-7890)
   * - Remove email addresses
   * - Remove common names (replace with [NAME])
   * - Remove specific addresses (replace with [ADDRESS])
   * 
   * @returns Anonymized feedback log entries
   */
  async exportFeedbackLog(): Promise<FeedbackEntry[]> {
    if (!this.initialized) {
      await this.initialize();
    }

    // Create anonymized copies
    return this.feedbackLog.map((entry) => ({
      ...entry,
      userInput: this.anonymizeText(entry.userInput),
    }));
  }

  /**
   * Anonymize text by removing PII.
   * 
   * @param text - Original text
   * @returns Anonymized text
   */
  private anonymizeText(text: string): string {
    let anonymized = text;

    // Remove phone numbers
    anonymized = anonymized.replace(
      /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g,
      '[PHONE]'
    );
    anonymized = anonymized.replace(
      /\(\d{3}\)\s*\d{3}[-.]?\d{4}\b/g,
      '[PHONE]'
    );

    // Remove 7-digit phone numbers (local format)
    anonymized = anonymized.replace(
      /\b\d{3}[-.]?\d{4}\b/g,
      '[PHONE]'
    );

    // Remove email addresses
    anonymized = anonymized.replace(
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
      '[EMAIL]'
    );

    // Remove common personal names (simple heuristic: capitalized words that might be names)
    // This is a basic approach; more sophisticated NER would be better
    anonymized = anonymized.replace(
      /\b(call|text|message|email|contact)\s+([A-Z][a-z]+(\s+[A-Z][a-z]+)?)/gi,
      (match, action, name) => `${action} [NAME]`
    );

    // Remove specific addresses (street numbers + street names)
    anonymized = anonymized.replace(
      /\b\d+\s+[A-Z][a-z]+\s+(Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr)\b/gi,
      '[ADDRESS]'
    );

    // Remove credit card numbers (basic patterns)
    anonymized = anonymized.replace(
      /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
      '[CARD]'
    );

    // Remove SSNs
    anonymized = anonymized.replace(
      /\b\d{3}-\d{2}-\d{4}\b/g,
      '[SSN]'
    );

    return anonymized;
  }

  /**
   * Clear all feedback log entries.
   * Used for testing or user-requested data deletion.
   */
  async clearFeedbackLog(): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    this.feedbackLog = [];

    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('[RewardCalculator] Failed to clear feedback log:', error);
    }
  }

  /**
   * Get raw feedback log (non-anonymized).
   * For internal use only.
   */
  async getFeedbackLog(): Promise<FeedbackEntry[]> {
    if (!this.initialized) {
      await this.initialize();
    }
    return [...this.feedbackLog];
  }
}

// Export singleton instance
export const rewardCalculator = new RewardCalculator();
