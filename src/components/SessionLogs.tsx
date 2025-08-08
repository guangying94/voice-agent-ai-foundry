import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FiX } from 'react-icons/fi';
import type { LogMessage } from '@/types';

interface SessionLogsProps {
  logs: LogMessage[];
  isOpen: boolean;
  onClose: () => void;
  onClearLogs: () => void;
}

export const SessionLogs: React.FC<SessionLogsProps> = ({
  logs,
  isOpen,
  onClose,
  onClearLogs
}) => {
  if (!isOpen) return null;

  return (
    <div className="w-96 bg-white border-l border-gray-200 flex flex-col h-screen">
      <div className="p-4 border-b border-gray-200 shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Session Logs</h2>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onClearLogs}
              disabled={logs.length === 0}
              className="text-xs bg-white text-gray-900 border-gray-300 hover:bg-gray-50"
            >
              Clear
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="bg-transparent text-gray-600 hover:bg-gray-100"
            >
              <FiX className="w-4 h-4" />
            </Button>
          </div>
        </div>
        <p className="text-sm text-gray-600 mt-1">
          Real-time messages and events from the API
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 min-h-0">
        <div className="space-y-2">
          {logs.length === 0 ? (
            <p className="text-gray-600 text-center py-8 text-sm">
              No logs yet. Start a session to see activity.
            </p>
          ) : (
            logs.map((log) => (
              <div 
                key={log.id}
                className={`p-3 rounded-lg text-xs font-mono border ${
                  log.type === 'error' 
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : log.type === 'success'
                    ? 'bg-green-50 border-green-200 text-green-800'
                    : 'bg-gray-50 border-gray-200 text-gray-800'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-xs opacity-60 shrink-0">
                      {log.timestamp.toLocaleTimeString()}
                    </span>
                    <Badge 
                      variant={log.type === 'error' ? 'destructive' : log.type === 'success' ? 'success' : 'secondary'}
                      className="text-xs py-0 px-1"
                    >
                      {log.type}
                    </Badge>
                  </div>
                  <div className="whitespace-pre-wrap break-words text-left leading-relaxed">
                    {log.message}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
