# AI Investment Research Agent

## Overview

This project is an AI-powered investment research application that helps users analyze a publicly listed company and generates an investment recommendation based on multiple factors. The user simply enters a company name, and the system performs research using multiple AI agents working together to study different aspects of the company.

Instead of relying on a single AI prompt, the application follows a multi-agent workflow where each agent focuses on a specific area such as financial performance, valuation, news, management quality, competition, market sentiment, macroeconomic conditions, and risk analysis. The findings are combined into a final investment report with a recommendation, confidence score, and supporting reasoning.

The frontend also displays the progress of every research step in real time using Server-Sent Events (SSE), making the analysis process transparent to the user.

---

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- Framer Motion

### Backend

- Node.js
- Express.js
- TypeScript
- LangChain.js
- LangGraph.js

### APIs & Services

- OpenRouter (LLM)
- Tavily Search API
- Yahoo Finance
- Wikipedia API

### Deployment

- Frontend → Vercel
- Backend → Render

---

## Features

- Multi-Agent AI workflow using LangGraph
- Parallel execution of research agents
- Company identification and validation
- Financial analysis
- Market sentiment analysis
- News analysis
- Competition analysis
- Valuation analysis
- Risk analysis
- Management quality analysis
- Macroeconomic analysis
- Evidence aggregation
- AI investment recommendation
- Confidence score generation
- Real-time streaming using SSE
- Live progress tracker
- System execution logs
- Dark mode support
- Responsive UI

---

## How to Run

### 1. Clone the Repository

```bash
git clone https://github.com/Guthathulasi1214/ai-investment-terminal_insideIIM.git
```

### 2. Install Dependencies

**Frontend**

```bash
cd client
npm install
```

**Backend**

```bash
cd ../server
npm install
```

### 3. Configure Environment Variables

Create a `.env` file inside the `server` folder:

```env
LLM_PROVIDER=openrouter

OPENROUTER_API_KEY=YOUR_OPENROUTER_API_KEY

OPENROUTER_MODEL=openrouter/auto

TAVILY_API_KEY=YOUR_TAVILY_API_KEY

PORT=3001

NODE_ENV=development

ALLOWED_ORIGIN=http://localhost:5173

RATE_LIMIT_MAX=10

RATE_LIMIT_WINDOW_MS=60000

CACHE_TTL_MS=300000

LOG_LEVEL=info
```

### 4. Run the Backend

```bash
cd server
npm run dev
```

### 5. Run the Frontend

```bash
cd client
npm run dev
```

Open: [http://localhost:5173](http://localhost:5173)

---

## How It Works

The application follows a LangGraph-based multi-agent workflow.

**Step 1** — The user enters a company name.

**Step 2** — The Identify Company agent validates the company and collects basic information.

**Step 3** — Multiple AI agents execute in parallel:

- Financial Analysis Agent
- News Research Agent
- Competition Agent
- Market Sentiment Agent
- Valuation Agent
- Risk Analysis Agent
- Management Analysis Agent
- Macroeconomic Analysis Agent

**Step 4** — The Evidence Aggregator combines the outputs from all research agents.

**Step 5** — The Decision Agent generates an investment recommendation based on the collected evidence.

**Step 6** — A Critique Agent reviews the recommendation and requests improvements if necessary.

**Step 7** — The Final Report Agent prepares the complete investment report.

**Step 8** — The report is streamed back to the frontend while displaying live progress updates.

---

## Project Architecture

```
                 User
                   │
                   ▼
           React Frontend
                   │
        Server-Sent Events (SSE)
                   │
                   ▼
          Express Backend API
                   │
                   ▼
          LangGraph StateGraph
                   │
      ┌────────────────────────────┐
      │   Identify Company Agent   │
      └────────────────────────────┘
                   │
      ┌────────────────────────────┐
      │   Parallel Research Agents │
      │                            │
      │  • Financial Analysis      │
      │  • News Analysis           │
      │  • Competition Analysis    │
      │  • Risk Analysis           │
      │  • Management Analysis     │
      │  • Market Sentiment        │
      │  • Valuation               │
      │  • Macroeconomic Analysis  │
      └────────────────────────────┘
                   │
                   ▼
         Evidence Aggregator
                   │
                   ▼
          Investment Decision
                   │
                   ▼
            Critique Agent
                   │
                   ▼
          Final Report Agent
                   │
                   ▼
      Investment Research Report
```

---

## Key Decisions & Trade-offs

One of the biggest design decisions was using multiple specialized AI agents instead of generating the entire report using a single prompt. This makes the report more structured, easier to understand, and easier to extend in the future.

The application uses LangGraph to manage the workflow because it provides better control over execution order, shared state, retries, and parallel execution.

Server-Sent Events (SSE) were chosen to stream progress updates to the frontend. This allows users to see which research step is currently running instead of waiting for the final result.

Since the application depends on external APIs, some financial information may occasionally be unavailable. Instead of stopping the analysis, the application continues and displays available information.

One trade-off is execution time. Since several AI agents work independently before generating the final report, the analysis takes longer than a single prompt approach. However, this results in better reasoning and a more detailed report.

---

## Example Runs

The application has been tested with several companies including:

- Apple
- Microsoft
- NVIDIA
- Tesla
- Amazon

Each report includes:

- Investment Recommendation
- Confidence Score
- Financial Health
- Company Overview
- Valuation Analysis
- Market Sentiment
- Competition Analysis
- Risk Assessment
- Management Quality
- News Summary
- Supporting Evidence
- Analyst Report
- System Execution Timeline

---

## What I Would Improve With More Time

If I had more time, I would like to add:

- Portfolio management
- Historical stock price charts
- PDF export for reports
- User authentication
- Saved research history
- Better visualization using interactive charts
- Smarter caching for repeated company searches
- Additional fallback strategies for external API failures
- Performance optimizations to reduce overall execution time

---

## AI Usage

AI was intentionally used during the development of this project, as requested in the assignment.

I mainly used AI as a development assistant for exploring implementation approaches, understanding LangGraph concepts, debugging issues, refining prompts, improving the UI, and solving integration problems. The generated suggestions were reviewed, modified where required, tested locally, and then integrated into the application.

The overall workflow, integration of different components, debugging, deployment, and final implementation decisions were completed through multiple iterations during development.

---

## LLM Conversation Logs

As mentioned in the assignment, the development process involved continuous interaction with an LLM.

The conversations mainly included:

- Planning the application architecture
- Designing the LangGraph workflow
- Prompt engineering
- Debugging backend issues
- Fixing frontend problems
- Improving the report generation
- Deployment troubleshooting
- UI improvements
- Performance optimization

The complete chat history has been included separately as part of the submission for reference.

---

## Future Improvements

Some additional ideas that could further improve the project:

- Support for comparing multiple companies side by side
- Portfolio risk analysis
- Scheduled company monitoring
- Email alerts for investment recommendations
- Mobile responsive dashboard improvements
- Better financial visualizations
- Export reports in different formats
- More advanced caching and background processing

---

Thank you for reviewing my submission.
