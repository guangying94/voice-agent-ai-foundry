import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FiSidebar, FiPlay, FiSquare, FiLoader, FiSettings } from 'react-icons/fi';
import { SessionLogs } from './SessionLogs';
import { BreathingCircle } from './BreathingCircle';
import { TranscriptDisplay } from './TranscriptDisplay';
import { SettingsPage, type AgentSettings } from './SettingsPage';
import type { LogMessage, RealtimeEvent } from '@/types';

// Configuration from environment variables
const WEBRTC_URL = import.meta.env.VITE_WEBRTC_URL;
const SESSIONS_URL = import.meta.env.VITE_SESSIONS_URL;
const API_KEY = import.meta.env.VITE_API_KEY;
const DEPLOYMENT = import.meta.env.VITE_DEPLOYMENT;
const VOICE = import.meta.env.VITE_VOICE;

// Default Agent setup from environment variables
const AGENT_ID = import.meta.env.VITE_AGENT_ID;
const AGENT_DESCRIPTION = import.meta.env.VITE_AGENT_DESCRIPTION;
const PROJECT_URL = import.meta.env.VITE_PROJECT_URL;
const SYSTEM_PROMPT = import.meta.env.VITE_SYSTEM_PROMPT;

// API Base URL - use relative path for production, localhost for development
const API_BASE_URL = import.meta.env.DEV ? 'http://localhost:3001' : '';

export const RealtimeAgent: React.FC = () => {
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [logs, setLogs] = useState<LogMessage[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [supervisorHtmlContent, setSupervisorHtmlContent] = useState<string>('');
  
  // Agent settings state
  const [agentSettings, setAgentSettings] = useState<AgentSettings>({
    agentId: AGENT_ID,
    agentDescription: AGENT_DESCRIPTION,
    projectUrl: PROJECT_URL,
    systemPrompt: SYSTEM_PROMPT
  });
  
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const currentSystemPromptRef = useRef<string>(SYSTEM_PROMPT);
  const conversationIdRef = useRef<string | null>(null);

  // Sync conversationId state with ref to avoid closure issues
  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  // Add log message
  const addLog = useCallback((message: string, type: LogMessage['type'] = 'info') => {
    const newLog: LogMessage = {
      id: Date.now().toString(),
      message,
      timestamp: new Date(),
      type
    };
    setLogs(prev => [...prev, newLog]);
  }, []);

  // Supervisor agent function that calls our Express API (generic backend agent)
  const askSupervisorAgent = useCallback(async (question: string): Promise<string> => {
    try {
      // Use the ref to get the current conversation ID to avoid closure issues
      const currentConversationId = conversationIdRef.current;
      addLog(`🔍 Calling supervisor agent with conversationId: ${currentConversationId || 'null'}`, 'info');
      
  const response = await fetch(`${API_BASE_URL}/api/supervisor-agent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          question,
          conversationId: currentConversationId,
          newConversation: false // Will use existing thread if available
        }),
      });
      const data = await response.json();
      
      // Update conversation ID if returned (for new conversations)
      if (data.conversationId && data.conversationId !== currentConversationId) {
        setConversationId(data.conversationId);
        conversationIdRef.current = data.conversationId; // Update ref immediately
        addLog(`📝 Updated conversation ID: ${data.conversationId}`, 'info');
      } else if (data.conversationId === currentConversationId) {
        addLog(`♻️ Continuing existing conversation: ${currentConversationId}`, 'info');
      }
      
      if (data.error && !data.fallback) {
        return `Sorry, I couldn't get an answer from the supervisor agent. ${data.error}`;
      }
      
      // Check if the response is JSON with html content
      let supervisorResponse = data.fallback ? data.answer : data.answer;
      let htmlContent = '';
      
      try {
        // Try to parse the supervisor response as JSON
        const parsedResponse = JSON.parse(supervisorResponse);
        if (parsedResponse.response && parsedResponse.html) {
          // Extract the text response and HTML content
          supervisorResponse = parsedResponse.response;
          htmlContent = parsedResponse.html.replace(/\\n/g, '').replace(/\n/g, '');
          
          // Update the HTML content state
          setSupervisorHtmlContent(htmlContent);
          addLog(`Updated dynamic card content from supervisor agent`, 'info');
        }
      } catch (jsonError) {
        // If parsing fails, treat as plain text response
        addLog(`Supervisor response is plain text, no dynamic card content`, 'info');
      }
      
      if (data.fallback) {
        return supervisorResponse;
      }
      
      return `Based on my consultation with the supervisor agent: ${supervisorResponse}`;
    } catch (error) {
      console.error('Supervisor Agent API error:', error);
      // Fallback response
      return `I apologize, but I'm currently unable to access the supervisor agent system. Please try again later or consult with a qualified professional for your specific questions.`;
    }
  }, [addLog]);

  // Start session
  const startSession = useCallback(async () => {
    try {
      setConnectionStatus('connecting');
      addLog('Starting session...', 'info');
      
      const response = await fetch(SESSIONS_URL, {
        method: "POST",
        headers: {
          "api-key": API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: DEPLOYMENT,
          voice: VOICE
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Session creation failed: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      const ephemeralKey = data.client_secret?.value;
      
      if (!ephemeralKey) {
        throw new Error('No ephemeral key received from session');
      }

      addLog("Ephemeral Key Received: ***", 'success');
      addLog(`WebRTC Session Id = ${data.id}`, 'info');
      addLog(`Model: ${DEPLOYMENT}, Voice: ${VOICE}`, 'info');
      
      if (data.client_secret?.expires_at) {
        addLog(`Session expires at: ${data.client_secret.expires_at}`, 'info');
      }

      await initWebRTC(ephemeralKey);
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      addLog(`Error starting session: ${errorMessage}`, 'error');
      setConnectionStatus('disconnected');
    }
  }, [addLog]);

  // Initialize WebRTC connection
  const initWebRTC = useCallback(async (ephemeralKey: string) => {
    try {
      const peerConnection = new RTCPeerConnection();
      peerConnectionRef.current = peerConnection;

      // Set up audio element for playing remote audio
      if (!audioElementRef.current) {
        const audioElement = document.createElement('audio');
        audioElement.autoplay = true;
        audioElement.style.display = 'none';
        document.body.appendChild(audioElement);
        audioElementRef.current = audioElement;
      }

      peerConnection.ontrack = (event) => {
        if (audioElementRef.current) {
          audioElementRef.current.srcObject = event.streams[0];
        }
      };

      // Set up user media
      const clientMedia = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioTrack = clientMedia.getAudioTracks()[0];
      peerConnection.addTrack(audioTrack);

      // Create data channel
      const dataChannel = peerConnection.createDataChannel('realtime-channel');
      dataChannelRef.current = dataChannel;

      dataChannel.addEventListener('open', () => {
        addLog('Data channel is open', 'success');
        updateSession(dataChannel);
        setConnectionStatus('connected');
        setIsSessionActive(true);
      });

      dataChannel.addEventListener('message', (event) => {
        const realtimeEvent: RealtimeEvent = JSON.parse(event.data);
        handleRealtimeEvent(realtimeEvent, dataChannel);
      });

      dataChannel.addEventListener('close', () => {
        addLog('Data channel is closed', 'info');
        setConnectionStatus('disconnected');
        setIsSessionActive(false);
      });

      // Create and set SDP offer
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);

      const sdpResponse = await fetch(`${WEBRTC_URL}?model=${encodeURIComponent(DEPLOYMENT)}`, {
        method: "POST",
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${ephemeralKey}`,
          "Content-Type": "application/sdp",
        },
      });

      const answer = { type: "answer" as RTCSdpType, sdp: await sdpResponse.text() };
      await peerConnection.setRemoteDescription(answer);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      addLog(`Error initializing WebRTC: ${errorMessage}`, 'error');
      setConnectionStatus('disconnected');
    }
  }, [addLog]);

  // Handle realtime events from the server
  const handleRealtimeEvent = useCallback((event: RealtimeEvent, dataChannel: RTCDataChannel) => {
    addLog(`Received server event: ${JSON.stringify(event, null, 2)}`, 'info');

    // Handle transcript updates
    if (event.type === 'response.audio_transcript.delta') {
      setCurrentTranscript(prev => prev + (event.delta || ''));
      setIsAiSpeaking(true);
    } else if (event.type === 'response.audio_transcript.done') {
      // Keep breathing animation going until audio buffer is stopped
      // Explicitly ensure isAiSpeaking stays true
      setIsAiSpeaking(true);
    } else if (event.type === 'output_audio_buffer.stopped') {
      // Stop the breathing animation when audio buffer playback is stopped
      setIsAiSpeaking(false);
    } else if (event.type === 'response.done') {
      // Only stop if we haven't received output_audio_buffer.stopped
      // Add a small delay to allow for proper event sequencing
      setTimeout(() => {
        setIsAiSpeaking(false);
      }, 100);
    } else if (event.type === 'conversation.item.create' || event.type === 'input_audio_buffer.speech_started') {
      // Clear transcript when a new conversation turn starts
      setCurrentTranscript('');
      setIsAiSpeaking(false);
    }

    if (event.type === 'response.function_call_arguments.done') {
      const functionName = event.name;
      const args = event.arguments ? JSON.parse(event.arguments) : {};
      
      if (functionName === 'askSupervisorAgent') {
        // Handle async supervisor agent function
        askSupervisorAgent(args.question).then((supervisorResult: string) => {
          // Send function output back to the conversation
          const functionOutputEvent = {
            type: "conversation.item.create",
            item: {
              type: "function_call_output",
              call_id: event.call_id,
              output: supervisorResult
            }
          };
          dataChannel.send(JSON.stringify(functionOutputEvent));
          addLog(`Sent function output: ${JSON.stringify(functionOutputEvent, null, 2)}`, 'info');
          
          // Request a new response to continue the conversation
          const responseCreateEvent = { type: "response.create" };
          dataChannel.send(JSON.stringify(responseCreateEvent));
        }).catch((error: any) => {
          console.error('Error calling supervisor agent function:', error);
          addLog(`Error calling supervisor agent function: ${error.message}`, 'error');
        });
      }
    } else if (event.type === "session.updated") {
      addLog("Session updated successfully", 'success');
    } else if (event.type === "session.error") {
      addLog(`Error: ${event.error?.message}`, 'error');
    } else if (event.type === "session.end") {
      addLog("Session ended.", 'info');
      stopSession();
    }
  }, [askSupervisorAgent, addLog]);

  // Update session with tools and instructions
  const updateSession = useCallback((dataChannel: RTCDataChannel, customSystemPrompt?: string) => {
    // Use the provided system prompt or get the current one from ref
    const systemPrompt = customSystemPrompt || currentSystemPromptRef.current;
    
    const event = {
      type: "session.update",
      session: {
        instructions: systemPrompt,
        tools: [
          {
            type: "function",
            name: "askSupervisorAgent",
            description: "Get expert advice from a specialized supervisor agent for questions requiring domain expertise, specialized knowledge, or complex problem-solving.",
            parameters: {
              type: "object",
              properties: {
                question: {
                  type: "string",
                  description: "The question to ask the supervisor agent"
                }
              },
              required: ["question"]
            }
          }
        ],
        tool_choice: "auto"
      }
    };
    dataChannel.send(JSON.stringify(event));
    addLog(`Sent client event: ${JSON.stringify(event, null, 2)}`, 'info');
  }, [addLog]);

  // Start new conversation
  const startNewConversation = useCallback(async () => {
    if (conversationId) {
      try {
  await fetch(`${API_BASE_URL}/api/clear-conversation`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ conversationId }),
        });
        addLog(`Cleared previous conversation: ${conversationId}`, 'info');
      } catch (error) {
        console.error('Error clearing conversation:', error);
      }
    }
    setConversationId(null);
    conversationIdRef.current = null; // Clear ref as well
    setSupervisorHtmlContent(''); // Clear HTML content
    addLog('Started new conversation', 'info');
  }, [conversationId, addLog]);

  // Handle settings update
  const handleSettingsUpdate = useCallback((newSettings: AgentSettings) => {
    // Update the ref immediately for future updateSession calls
    currentSystemPromptRef.current = newSettings.systemPrompt;
    
    // Update settings state
    setAgentSettings(newSettings);
    
    addLog(`Settings updated - Agent: ${newSettings.agentDescription}`, 'info');
    
    // If session is active, update the session immediately with new system prompt
    if (isSessionActive && dataChannelRef.current) {
      addLog('Applying new system prompt to active session...', 'info');
      
      // Use updateSession with the new system prompt
      updateSession(dataChannelRef.current, newSettings.systemPrompt);
    } else if (isSessionActive) {
      addLog('Settings updated. Session will be updated when reconnected.', 'info');
    } else {
      addLog('Settings updated. Start a session to apply new system prompt.', 'info');
    }
  }, [isSessionActive, addLog, updateSession]);

  // Stop session
  const stopSession = useCallback(() => {
    if (dataChannelRef.current) {
      dataChannelRef.current.close();
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    if (audioElementRef.current) {
      audioElementRef.current.remove();
      audioElementRef.current = null;
    }
    
    peerConnectionRef.current = null;
    dataChannelRef.current = null;
    setIsSessionActive(false);
    setConnectionStatus('disconnected');
    setCurrentTranscript('');
    setIsAiSpeaking(false);
    // Note: Keep conversationId and HTML content to maintain continuity
    addLog("Session closed.", 'info');
  }, [addLog]);

  // Clear logs
  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const getStatusBadgeColor = (status: typeof connectionStatus) => {
    switch (status) {
      case 'connected': return 'success';
      case 'connecting': return 'secondary';
      case 'disconnected': return 'destructive';
      default: return 'secondary';
    }
  };

  return (
    <div className="min-h-screen w-[70vw] mx-auto flex">
      {/* Main Content */}
      <div className="flex-1 flex flex-col backdrop-blur-sm bg-white/80 rounded-2xl m-4 shadow-2xl border border-white/20">
        {/* Header - Fixed at top */}
        <div className="px-6 pt-8 pb-4">
          <div className="text-left space-y-6">
            <div className="relative">
              <h1 className="text-5xl font-bold tracking-tight text-gray-900 mb-2">Agentic Conversation</h1>
              <div className="absolute top-0 right-0 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsSettingsOpen(true)}
                  className="flex items-center gap-2 bg-white text-gray-900 border-gray-300 hover:bg-gray-50"
                >
                  <FiSettings className="w-4 h-4" />
                  Settings
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={startNewConversation}
                  className="flex items-center gap-2 bg-white text-gray-900 border-gray-300 hover:bg-gray-50"
                  disabled={isSessionActive}
                >
                  New Chat
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  className="flex items-center gap-2 bg-white text-gray-900 border-gray-300 hover:bg-gray-50"
                >
                  <FiSidebar className="w-4 h-4" />
                  {isSidebarOpen ? 'Hide Logs' : 'Show Logs'}
                </Button>
              </div>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Badge variant={getStatusBadgeColor(connectionStatus)}>
                {connectionStatus.charAt(0).toUpperCase() + connectionStatus.slice(1)}
              </Badge>
              <Badge variant="outline">
                Agent: {agentSettings.agentDescription}
              </Badge>
              {conversationId && (
                <Badge variant="secondary">
                  Conversation: {conversationId.substring(0, 8)}...
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Center Canvas Area - Split into left and right */}
        <div className="flex-1 px-6">
          <div className="w-full h-full bg-white/50 backdrop-blur-md rounded-lg border border-white/30 shadow-lg flex">
            {/* Left Side - AI Agent */}
            <div className="flex-1 flex flex-col">
              {/* Fixed breathing circle at top with padding */}
              <div className="pt-8 pb-4 flex justify-center">
                <BreathingCircle 
                  isActive={isAiSpeaking} 
                  isConnected={connectionStatus === 'connected'} 
                />
              </div>
              
              {/* Transcript area with more space */}
              <div className="flex-1 px-6 pb-6">
                <TranscriptDisplay 
                  transcript={currentTranscript}
                  isActive={isAiSpeaking}
                />
              </div>
            </div>
            
            {/* Divider */}
            <div className="w-px bg-white/40 my-8"></div>
            
            {/* Right Side - Supervisor Agent HTML Content */}
            <div className="flex-1 flex flex-col p-6">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Supervisor Agent Dynamic Card</h3>
                {supervisorHtmlContent ? (
                  <Badge variant="success" className="mb-4">
                    Dynamic Card Available
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="mb-4">
                    No Dynamic Card
                  </Badge>
                )}
              </div>
              
              {supervisorHtmlContent ? (
                <div 
                  className="flex-1 bg-white/70 backdrop-blur-sm rounded-lg border border-white/40 p-4 overflow-auto shadow-inner flex items-center justify-center"
                  dangerouslySetInnerHTML={{ __html: supervisorHtmlContent }}
                />
              ) : (
                <div className="flex-1 flex items-center justify-center bg-white/70 backdrop-blur-sm rounded-lg border border-white/40 shadow-inner">
                  <div className="text-center">
                    <p className="text-gray-400 text-sm">Ask a question to see dynamic content here</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Session Controls - Stuck to bottom */}
        <div className="flex justify-center pb-24 pt-8">
          {!isSessionActive ? (
            <Button 
              onClick={startSession}
              disabled={connectionStatus === 'connecting'}
              className="w-16 h-16 rounded-full bg-green-600 text-black hover:bg-green-700 disabled:bg-gray-300 disabled:text-gray-500"
              size="lg"
            >
              {connectionStatus === 'connecting' ? (
                <FiLoader className="w-6 h-6 animate-spin" />
              ) : (
                <FiPlay className="w-6 h-6" />
              )}
            </Button>
          ) : (
            <Button 
              onClick={stopSession}
              className="w-16 h-16 rounded-full bg-red-600 text-black hover:bg-red-700"
              size="lg"
            >
              <FiSquare className="w-6 h-6" />
            </Button>
          )}
        </div>
      </div>

      {/* Session Logs Sidebar */}
      <SessionLogs
        logs={logs}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onClearLogs={clearLogs}
      />

      {/* Settings Page */}
      <SettingsPage
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSettingsUpdate={handleSettingsUpdate}
        currentSettings={agentSettings}
      />
    </div>
  );
};
