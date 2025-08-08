import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { AIProjectClient } from "@azure/ai-projects";
import { DefaultAzureCredential } from "@azure/identity";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Supervisor Agent Configuration (can be swapped for different agents)
const SUPERVISOR_AGENT_CONFIG = {
  agentId: process.env.SUPERVISOR_AGENT_ID,
  projectUrl: process.env.SUPERVISOR_AGENT_PROJECT_URL,
  description: process.env.SUPERVISOR_AGENT_DESCRIPTION
};


// Middleware
app.use(cors());
app.use(express.json());

// Supervisor Agent API endpoint (generic backend agent)
app.post('/api/supervisor-agent', async (req, res) => {
  try {
    const { question, conversationId, newConversation = false } = req.body;
    
    if (!question) {
      return res.status(400).json({ error: 'Question parameter is required' });
    }

    // Initialize Azure AI Project Client
    const project = new AIProjectClient(
      SUPERVISOR_AGENT_CONFIG.projectUrl,
      new DefaultAzureCredential()
    );

    // Get the supervisor agent
    const agent = await project.agents.getAgent(SUPERVISOR_AGENT_CONFIG.agentId);

    let threadId;

    // Use existing thread ID or create new one
    if (newConversation || !conversationId) {
      // Create a new thread
      const thread = await project.agents.threads.create();
      threadId = thread.id;
      console.log(`🆕 Created NEW thread: ${threadId} (newConversation: ${newConversation}, conversationId: ${conversationId || 'null'})`);
    } else {
      // Use existing thread - conversationId IS the threadId
      threadId = conversationId;
      console.log(`♻️ REUSING existing thread: ${threadId} (conversationId provided)`);
    }

    // Create the user message
    const message = await project.agents.messages.create(threadId, "user", question);

    // Create and run the agent
    let run = await project.agents.runs.create(threadId, agent.id);

    // Poll until the run reaches a terminal status
    while (run.status === "queued" || run.status === "in_progress") {
      // Wait for a second
      await new Promise((resolve) => setTimeout(resolve, 1000));
      run = await project.agents.runs.get(threadId, run.id);
    }

    if (run.status === "failed") {
      console.error(`Run failed: `, run.lastError);
      return res.status(500).json({ 
        error: 'Supervisor agent failed', 
        details: run.lastError 
      });
    }

    // Retrieve the response messages
    const messages = await project.agents.messages.list(threadId, { order: "desc" });
    
    // Find the assistant's response (most recent non-user message)
    let assistantResponse = '';
    for await (const m of messages) {
      if (m.role === 'assistant') {
        const content = m.content.find((c) => c.type === "text" && "text" in c);
        if (content) {
          assistantResponse = content.text.value;
          break;
        }
      }
    }

    if (!assistantResponse) {
      return res.status(500).json({ error: 'No response received from supervisor agent' });
    }

    res.json({
      question,
      answer: assistantResponse,
      agent: agent.name,
      threadId: threadId,
      conversationId: threadId, // Return threadId as conversationId for frontend
      runId: run.id,
      isNewConversation: newConversation || !conversationId
    });

  } catch (error) {
    console.error('Supervisor Agent API error:', error);
    
    // Fallback response
    res.json({
      question: req.body.question,
      answer: "I apologize, but I'm currently unable to access the supervisor agent system. Please try again later or consult with a qualified professional for your specific questions.",
      error: true,
      fallback: true,
      conversationId: req.body.conversationId || null
    });
  }
});

// Clear conversation endpoint
app.post('/api/clear-conversation', (req, res) => {
  try {
    const { conversationId } = req.body;
    
    if (!conversationId) {
      return res.status(400).json({ error: 'Conversation ID is required' });
    }
    
    // Note: Since conversationId IS the threadId, we don't need to clear any cache
    // The conversation will be cleared by simply not passing the threadId in future calls
    console.log(`🗑️ Cleared conversation/thread: ${conversationId}`);
    
    res.json({ success: true, message: 'Conversation cleared successfully' });
  } catch (error) {
    console.error('Error clearing conversation:', error);
    res.status(500).json({ 
      error: 'Failed to clear conversation',
      details: error.message 
    });
  }
});

app.listen(PORT, () => {
  console.log(`Express server running on http://localhost:${PORT}`);
  console.log(`Supervisor Agent API endpoint: http://localhost:${PORT}/api/supervisor-agent`);
  console.log(`Clear conversation endpoint: http://localhost:${PORT}/api/clear-conversation`);
  console.log(`Current supervisor agent: ${SUPERVISOR_AGENT_CONFIG.description} (${SUPERVISOR_AGENT_CONFIG.agentId})`);
});
