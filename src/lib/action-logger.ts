/**
 * Action Logger - Logs EVERY user action for debugging
 * Tracks ALL actions with detailed timing and status
 */

export interface ActionLog {
  id: string;
  timestamp: number;
  action: string;
  details: string;
  success: boolean;
  duration?: number;
  error?: string;
  stackTrace?: string;
  metadata?: Record<string, any>; // Extra data like query text, response length, etc.
}

const MAX_LOGS = 200; // Increased to 200 for detailed tracking
let actionLogs: ActionLog[] = [];
let listeners: Array<(logs: ActionLog[]) => void> = [];

/**
 * Log any action with full details
 */
export function logAction(
  action: string,
  details: string,
  success: boolean = true,
  error?: string,
  duration?: number,
  metadata?: Record<string, any>
): void {
  const log: ActionLog = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
    action,
    details,
    success,
    error,
    duration,
    metadata,
    stackTrace: error ? new Error().stack : undefined,
  };

  actionLogs.unshift(log);

  if (actionLogs.length > MAX_LOGS) {
    actionLogs = actionLogs.slice(0, MAX_LOGS);
  }

  notifyListeners();

  // Detailed console logging
  const emoji = success ? '✅' : '❌';
  const durationStr = duration ? ` (${duration}ms)` : '';
  console.log(`[ActionLog] ${emoji} ${action}${durationStr}`);
  console.log(`[ActionLog]   Details: ${details}`);
  if (metadata) {
    console.log(`[ActionLog]   Metadata:`, JSON.stringify(metadata, null, 2));
  }
  if (error) {
    console.error(`[ActionLog]   Error: ${error}`);
  }
}

/**
 * Get all action logs
 */
export function getActionLogs(): ActionLog[] {
  return [...actionLogs];
}

/**
 * Clear all logs
 */
export function clearActionLogs(): void {
  actionLogs = [];
  notifyListeners();
}

/**
 * Subscribe to log updates
 */
export function subscribeToActions(listener: (logs: ActionLog[]) => void): () => void {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter(l => l !== listener);
  };
}

function notifyListeners(): void {
  listeners.forEach(listener => listener([...actionLogs]));
}

/**
 * Export logs as text
 */
export function exportActionLogsAsText(): string {
  if (actionLogs.length === 0) {
    return 'No actions logged.';
  }

  let text = `Light Native - Action Logs (${actionLogs.length} actions)\n`;
  text += `Generated: ${new Date().toISOString()}\n`;
  text += '='.repeat(60) + '\n\n';

  actionLogs.forEach((log, index) => {
    const emoji = log.success ? '✅' : '❌';
    const durationStr = log.duration ? ` (${log.duration}ms)` : '';
    text += `[${index + 1}] ${emoji} ${log.action}${durationStr}\n`;
    text += `Time: ${new Date(log.timestamp).toLocaleString()}\n`;
    text += `Details: ${log.details}\n`;
    if (log.error) {
      text += `Error: ${log.error}\n`;
    }
    text += '-'.repeat(60) + '\n\n';
  });

  return text;
}

/**
 * Get statistics
 */
export function getActionStats(): {
  total: number;
  successful: number;
  failed: number;
  byAction: Record<string, number>;
  avgDuration: number;
} {
  const byAction: Record<string, number> = {};
  let totalDuration = 0;
  let countWithDuration = 0;

  actionLogs.forEach(log => {
    byAction[log.action] = (byAction[log.action] || 0) + 1;
    if (log.duration) {
      totalDuration += log.duration;
      countWithDuration++;
    }
  });

  return {
    total: actionLogs.length,
    successful: actionLogs.filter(l => l.success).length,
    failed: actionLogs.filter(l => !l.success).length,
    byAction,
    avgDuration: countWithDuration > 0 ? totalDuration / countWithDuration : 0,
  };
}
