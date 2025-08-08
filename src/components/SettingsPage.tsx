import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FiSave, FiRefreshCw, FiX, FiSettings, FiMessageSquare } from 'react-icons/fi';

interface SettingsPageProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsUpdate: (settings: AgentSettings) => void;
  currentSettings: AgentSettings;
}

export interface AgentSettings {
  agentId: string;
  agentDescription: string;
  projectUrl: string;
  systemPrompt: string;
}

// Environment variables for predefined agents
const DEFAULT_AGENT_ID = import.meta.env.VITE_AGENT_ID;
const DEFAULT_AGENT_DESCRIPTION = import.meta.env.VITE_AGENT_DESCRIPTION;
const DEFAULT_PROJECT_URL = import.meta.env.VITE_PROJECT_URL;
const DEFAULT_SYSTEM_PROMPT = import.meta.env.VITE_SYSTEM_PROMPT;

export const SettingsPage: React.FC<SettingsPageProps> = ({
  isOpen,
  onClose,
  onSettingsUpdate,
  currentSettings
}) => {
  const [formData, setFormData] = useState<AgentSettings>(currentSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // Load form data when component opens
  useEffect(() => {
    if (isOpen) {
      setFormData(currentSettings);
    }
  }, [isOpen, currentSettings]);

  const handleInputChange = (field: keyof AgentSettings, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    setSaveStatus('idle'); // Reset save status when user makes changes
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setSaveStatus('idle');

      // Update the settings in the parent component (this updates the realtime session)
      onSettingsUpdate(formData);
      
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 2000);
      
    } catch (error) {
      console.error('Error saving settings:', error);
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setFormData(currentSettings);
    setSaveStatus('idle');
  };

  // Get predefined agents from environment variables
  const predefinedAgents = [
    {
      name: DEFAULT_AGENT_DESCRIPTION || "Default Agent",
      agentId: DEFAULT_AGENT_ID || "",
      description: DEFAULT_AGENT_DESCRIPTION || "Default Agent",
      projectUrl: DEFAULT_PROJECT_URL || "",
      systemPrompt: DEFAULT_SYSTEM_PROMPT || "You are a helpful AI assistant."
    }
  ].filter(agent => agent.agentId); // Only include if agent ID is available

  const handlePredefinedAgent = (agent: typeof predefinedAgents[0]) => {
    setFormData({
      agentId: agent.agentId,
      agentDescription: agent.description,
      projectUrl: agent.projectUrl,
      systemPrompt: agent.systemPrompt
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FiSettings className="w-5 h-5 text-gray-600" />
            <h2 className="text-xl font-semibold text-gray-900">Agent Settings</h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <FiX className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-6 space-y-8">
          {/* Predefined Agents */}
          {predefinedAgents.length > 0 ? (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Setup - Predefined Agents</h3>
              <div className="grid gap-3">
                {predefinedAgents.map((agent) => (
                  <div
                    key={agent.agentId}
                    className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors cursor-pointer"
                    onClick={() => handlePredefinedAgent(agent)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-gray-900">{agent.name}</h4>
                        <p className="text-sm text-gray-600 mt-1">ID: {agent.agentId}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {agent.systemPrompt.substring(0, 80)}...
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        Use Agent
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <FiSettings className="w-4 h-4 text-yellow-600 mt-0.5" />
                <div>
                  <h3 className="text-sm font-medium text-yellow-800">No Predefined Agents Available</h3>
                  <p className="text-xs text-yellow-700 mt-1">
                    Set VITE_AGENT_ID, VITE_AGENT_DESCRIPTION, VITE_PROJECT_URL, and VITE_SYSTEM_PROMPT 
                    environment variables to see predefined agent options here.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Custom Agent Configuration */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Custom Agent Configuration</h3>
            <div className="space-y-6">
              {/* Agent ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Supervisor Agent ID
                </label>
                <input
                  type="text"
                  value={formData.agentId}
                  onChange={(e) => handleInputChange('agentId', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., asst_lr6aqSa9vSKQBklOAQ56MQrU"
                />
                <p className="text-xs text-gray-500 mt-1">
                  The Azure AI Projects agent ID to use for specialized queries
                </p>
              </div>

              {/* Agent Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Agent Description
                </label>
                <input
                  type="text"
                  value={formData.agentDescription}
                  onChange={(e) => handleInputChange('agentDescription', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Tax Advisor Agent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Human-readable name for the agent
                </p>
              </div>

              {/* Project URL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Azure AI Project URL
                </label>
                <input
                  type="text"
                  value={formData.projectUrl}
                  onChange={(e) => handleInputChange('projectUrl', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., https://xtechazureai.services.ai.azure.com/api/projects/xtechazureai-demo"
                />
                <p className="text-xs text-gray-500 mt-1">
                  The Azure AI Projects endpoint URL
                </p>
              </div>

              {/* System Prompt */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <FiMessageSquare className="w-4 h-4 text-gray-600" />
                  <label className="block text-sm font-medium text-gray-700">
                    GPT-4o Realtime System Prompt
                  </label>
                </div>
                <textarea
                  value={formData.systemPrompt}
                  onChange={(e) => handleInputChange('systemPrompt', e.target.value)}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical"
                  placeholder="Define how the GPT-4o realtime assistant should behave..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Instructions for the GPT-4o realtime model. This defines the assistant's personality, behavior, and how it should interact with users. Changes will be applied immediately to active sessions.
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-200">
            <div className="flex items-center gap-2">
              {saveStatus === 'success' && (
                <Badge variant="default" className="bg-green-100 text-green-800 border-green-200">
                  Settings updated successfully! 
                  {formData.systemPrompt !== currentSettings.systemPrompt ? ' System prompt applied to active session.' : ''}
                </Badge>
              )}
              {saveStatus === 'error' && (
                <Badge variant="destructive">
                  Error saving settings
                </Badge>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleReset}
                disabled={isSaving}
              >
                Reset
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-2 text-black"
              >
                {isSaving ? (
                  <>
                    <FiRefreshCw className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <FiSave className="w-4 h-4" />
                    Save Settings
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
