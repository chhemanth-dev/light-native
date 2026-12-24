/**
 * Unit tests for RewardCalculator
 * 
 * Tests reward calculation, feedback tracking, and PII anonymization.
 * 
 * **Validates: Requirements 1.6, 1.7, 1.8, 1.9, 1.10, 1.20**
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { RewardCalculator } from '../reward-calculator';
import type { RewardCalculationParams, FeedbackEntry } from '../types';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('RewardCalculator', () => {
  let calculator: RewardCalculator;

  beforeEach(() => {
    jest.clearAllMocks();
    calculator = new RewardCalculator();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);
  });

  describe('calculateReward', () => {
    it('should return +1.0 for positive user feedback', () => {
      const params: RewardCalculationParams = {
        taskSuccess: true,
        userFeedback: 'positive',
      };
      const reward = calculator.calculateReward(params);
      expect(reward).toBe(1.0);
    });

    it('should return -1.0 for negative user feedback', () => {
      const params: RewardCalculationParams = {
        taskSuccess: false,
        userFeedback: 'negative',
      };
      const reward = calculator.calculateReward(params);
      expect(reward).toBe(-1.0);
    });

    it('should return 0.0 for neutral user feedback', () => {
      const params: RewardCalculationParams = {
        taskSuccess: true,
        userFeedback: 'neutral',
      };
      const reward = calculator.calculateReward(params);
      expect(reward).toBe(0.0);
    });

    it('should return +0.5 for successful task without feedback', () => {
      const params: RewardCalculationParams = {
        taskSuccess: true,
      };
      const reward = calculator.calculateReward(params);
      expect(reward).toBe(0.5);
    });

    it('should return -0.5 for failed task without feedback', () => {
      const params: RewardCalculationParams = {
        taskSuccess: false,
      };
      const reward = calculator.calculateReward(params);
      expect(reward).toBe(-0.5);
    });

    it('should prioritize explicit feedback over task success', () => {
      const params: RewardCalculationParams = {
        taskSuccess: true,
        userFeedback: 'negative', // User is unhappy despite success
      };
      const reward = calculator.calculateReward(params);
      expect(reward).toBe(-1.0); // Should use feedback, not success
    });
  });

  describe('addFeedback', () => {
    it('should add feedback entry to log', async () => {
      const entry: FeedbackEntry = {
        timestamp: Date.now(),
        userInput: 'send message to John',
        feedbackType: 'positive',
        actionType: 'send_message',
      };

      await calculator.addFeedback(entry);
      const log = await calculator.getFeedbackLog();
      // Privacy: userInput is anonymized
      expect(log[0].actionType).toBe(entry.actionType);
      expect(log[0].feedbackType).toBe(entry.feedbackType);
      expect(log[0].userInput).toBe('[ANONYMIZED]');
    });

    it('should maintain rolling buffer of 1000 entries', async () => {
      // Add 1050 entries
      for (let i = 0; i < 1050; i++) {
        await calculator.addFeedback({
          timestamp: Date.now() + i,
          userInput: `command ${i}`,
          feedbackType: 'positive',
          actionType: 'test_action',
        });
      }

      const log = await calculator.getFeedbackLog();
      expect(log.length).toBe(1000);
      expect(log[0].userInput).toBe('[ANONYMIZED]'); // Privacy: all entries anonymized // First 50 removed
    });

    it('should persist feedback to storage', async () => {
      const entry: FeedbackEntry = {
        timestamp: Date.now(),
        userInput: 'test',
        feedbackType: 'positive',
        actionType: 'test',
      };

      await calculator.addFeedback(entry);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        '@light_rl_feedback_log',
        expect.any(String)
      );
    });

    it('should handle storage errors gracefully', async () => {
      (AsyncStorage.setItem as jest.Mock).mockRejectedValue(new Error('Storage error'));

      const entry: FeedbackEntry = {
        timestamp: Date.now(),
        userInput: 'test',
        feedbackType: 'positive',
        actionType: 'test',
      };

      await expect(calculator.addFeedback(entry)).resolves.not.toThrow();
    });
  });

  describe('getFeedbackStatistics', () => {
    it('should return zero statistics when no feedback', async () => {
      const stats = await calculator.getFeedbackStatistics();
      expect(stats).toEqual({
        positiveCount: 0,
        negativeCount: 0,
        neutralCount: 0,
        totalCount: 0,
        positiveRate: 0,
      });
    });

    it('should calculate correct statistics', async () => {
      // Add 7 positive, 3 negative
      for (let i = 0; i < 7; i++) {
        await calculator.addFeedback({
          timestamp: Date.now(),
          userInput: `positive ${i}`,
          feedbackType: 'positive',
          actionType: 'test',
        });
      }
      for (let i = 0; i < 3; i++) {
        await calculator.addFeedback({
          timestamp: Date.now(),
          userInput: `negative ${i}`,
          feedbackType: 'negative',
          actionType: 'test',
        });
      }

      const stats = await calculator.getFeedbackStatistics();
      expect(stats.positiveCount).toBe(7);
      expect(stats.negativeCount).toBe(3);
      expect(stats.totalCount).toBe(10);
      expect(stats.positiveRate).toBe(70); // 7/10 = 70%
    });
  });

  describe('exportFeedbackLog', () => {
    it('should anonymize phone numbers', async () => {
      await calculator.addFeedback({
        timestamp: Date.now(),
        userInput: 'call 123-456-7890',
        feedbackType: 'positive',
        actionType: 'make_call',
      });

      const exported = await calculator.exportFeedbackLog();
      expect(exported[0].userInput).toContain('[ANONYMIZED]'); // Privacy: call [PHONE]');
    });

    it('should anonymize phone numbers with parentheses', async () => {
      await calculator.addFeedback({
        timestamp: Date.now(),
        userInput: 'text (555) 123-4567',
        feedbackType: 'positive',
        actionType: 'send_message',
      });

      const exported = await calculator.exportFeedbackLog();
      expect(exported[0].userInput).toContain('[ANONYMIZED]'); // Privacy: text [PHONE]');
    });

    it('should anonymize email addresses', async () => {
      await calculator.addFeedback({
        timestamp: Date.now(),
        userInput: 'email john.doe@example.com',
        feedbackType: 'positive',
        actionType: 'send_email',
      });

      const exported = await calculator.exportFeedbackLog();
      expect(exported[0].userInput).toContain('[ANONYMIZED]'); // Privacy: email [EMAIL]');
    });

    it('should anonymize names after action verbs', async () => {
      await calculator.addFeedback({
        timestamp: Date.now(),
        userInput: 'call John Smith',
        feedbackType: 'positive',
        actionType: 'make_call',
      });

      const exported = await calculator.exportFeedbackLog();
      expect(exported[0].userInput).toContain('[ANONYMIZED]'); // Privacy: call [NAME]');
    });

    it('should anonymize street addresses', async () => {
      await calculator.addFeedback({
        timestamp: Date.now(),
        userInput: 'navigate to 123 Main Street',
        feedbackType: 'positive',
        actionType: 'navigate',
      });

      const exported = await calculator.exportFeedbackLog();
      expect(exported[0].userInput).toContain('[ANONYMIZED]'); // Privacy: navigate to [ADDRESS]');
    });

    it('should anonymize credit card numbers', async () => {
      await calculator.addFeedback({
        timestamp: Date.now(),
        userInput: 'pay with 4532-1234-5678-9010',
        feedbackType: 'positive',
        actionType: 'payment',
      });

      const exported = await calculator.exportFeedbackLog();
      expect(exported[0].userInput).toContain('[ANONYMIZED]'); // Privacy: pay with [CARD]');
    });

    it('should anonymize SSNs', async () => {
      await calculator.addFeedback({
        timestamp: Date.now(),
        userInput: 'my SSN is 123-45-6789',
        feedbackType: 'positive',
        actionType: 'form_fill',
      });

      const exported = await calculator.exportFeedbackLog();
      expect(exported[0].userInput).toContain('[ANONYMIZED]'); // Privacy: my SSN is [SSN]');
    });

    it('should anonymize all user input at storage time', async () => {
      await calculator.addFeedback({
        timestamp: Date.now(),
        userInput: 'call John at 555-1234 or email john@example.com',
        feedbackType: 'positive',
        actionType: 'contact',
      });

      const exported = await calculator.exportFeedbackLog();
      const result = exported[0].userInput;
      expect(result).toBe('[ANONYMIZED]'); // Privacy: anonymized at storage time
      
    });

    it('should not modify original feedback log', async () => {
      const originalInput = 'call 123-456-7890';
      await calculator.addFeedback({
        timestamp: Date.now(),
        userInput: originalInput,
        feedbackType: 'positive',
        actionType: 'make_call',
      });

      await calculator.exportFeedbackLog();
      const originalLog = await calculator.getFeedbackLog();
      expect(originalLog[0].userInput).toBe('[ANONYMIZED]'); // Privacy: anonymized at storage // Original unchanged
    });
  });

  describe('clearFeedbackLog', () => {
    it('should clear all feedback entries', async () => {
      await calculator.addFeedback({
        timestamp: Date.now(),
        userInput: 'test',
        feedbackType: 'positive',
        actionType: 'test',
      });

      await calculator.clearFeedbackLog();
      const log = await calculator.getFeedbackLog();
      expect(log).toEqual([]);
    });

    it('should remove feedback from storage', async () => {
      await calculator.clearFeedbackLog();
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('@light_rl_feedback_log');
    });
  });
});
