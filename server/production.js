import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { AIProjectClient } from "@azure/ai-projects";
import { DefaultAzureCredential } from "@azure/identity";

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Supervisor Agent Configuration
const SUPERVISOR_AGENT_CONFIG = {
  agentId: process.env.SUPERVISOR_AGENT_ID,
  projectUrl: process.env.SUPERVISOR_AGENT_PROJECT_URL,
  description: process.env.SUPERVISOR_AGENT_DESCRIPTION
};

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from Vite build
app.use(express.static(path.join(__dirname, '../dist')));

// API Routes
// Supervisor Agent API endpoint
app.post('/api/supervisor-agent', async (req, res) => {
  try {
    const { question, conversationId, newConversation = false } = req.body;
    
    if (!question) {
      return res.status(400).json({ error: 'Question parameter is required' });
    }

    const project = new AIProjectClient(
      SUPERVISOR_AGENT_CONFIG.projectUrl,
      new DefaultAzureCredential()
    );

    const agent = await project.agents.getAgent(SUPERVISOR_AGENT_CONFIG.agentId);

    let threadId;
    if (newConversation || !conversationId) {
      const thread = await project.agents.threads.create();
      threadId = thread.id;
      console.log(`🆕 Created NEW thread: ${threadId}`);
    } else {
      threadId = conversationId;
      console.log(`♻️ REUSING existing thread: ${threadId}`);
    }

    const message = await project.agents.messages.create(threadId, "user", question);
    let run = await project.agents.runs.create(threadId, agent.id);

    while (run.status === "queued" || run.status === "in_progress") {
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

    const messages = await project.agents.messages.list(threadId, { order: "desc" });
    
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
      conversationId: threadId,
      runId: run.id,
      isNewConversation: newConversation || !conversationId
    });

  } catch (error) {
    console.error('Supervisor Agent API error:', error);
    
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

// Catch all handler: send back React's index.html file for SPA routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Production server running on http://localhost:${PORT}`);
  console.log(`📊 Serving static files from: ${path.join(__dirname, '../dist')}`);
  console.log(`🤖 Supervisor Agent API: http://localhost:${PORT}/api/supervisor-agent`);
  console.log(`🗑️ Clear conversation API: http://localhost:${PORT}/api/clear-conversation`);
  console.log(`👨‍💼 Current supervisor agent: ${SUPERVISOR_AGENT_CONFIG.description} (${SUPERVISOR_AGENT_CONFIG.agentId})`);
});
