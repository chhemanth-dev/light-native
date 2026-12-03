# Bugfix Requirements Document

## Introduction

This bugfix addresses critical failures in the LightAI assistant's command execution system affecting three core capabilities: app opening, subtask execution (multi-step commands), and web search fallback for factual queries. Users report that commands like "open Instagram," "open YouTube and search cats," and factual questions like "who is Elon Musk" fail to execute properly despite the codebase containing full implementations for these features. The bug prevents the assistant from performing its primary functions, making it essentially non-functional for core use cases.

The root cause appears to be a disconnection in the command routing flow where user intents are recognized but not properly mapped to the execution layer, particularly affecting:
- App opening via AccessibilityModule
- Subtask parsing and sequential execution
- Web search triggering for unknown factual queries

## Bug Analysis

### Current Behavior (Defect)

#### Section 1: App Opening Failures

1.1 WHEN user says "open Instagram" or similar app opening commands THEN the system recognizes the intent but fails to call AccessibilityModule.openApp() resulting in no app being launched

1.2 WHEN user says "open [app name]" for any installed application THEN the command is processed but AccessibilityModule methods are not invoked or permission checks are silently failing

1.3 WHEN isObviousCommand() evaluates app opening patterns THEN the regex pattern `/^(open|launch|start)\s+(instagram|youtube|spotify|camera|settings)/` matches but tryDirectExecution() does not successfully route to openApp()

1.4 WHEN parseOpenAppCommand() identifies an app package name THEN the accessibility.ts openApp() function is not being called from the assistant routing layer

#### Section 2: Subtask Execution Failures

1.5 WHEN user issues multi-step commands like "open YouTube and search cats" THEN the first step (opening YouTube) may execute but the second step (searching) does not trigger

1.6 WHEN routeSubtask() parses play/search subtasks with sub.kind === "play" or sub.kind === "search" THEN SmartActions methods (playYouTubeVideo, playSpotifySong) fail to execute the search query

1.7 WHEN conversationCtx stores lastApp and lastAction THEN subsequent commands that should use this context (like "search cats" after "open YouTube") fail to find the context or timeout

1.8 WHEN splitMultiStep() identifies parts.length > 1 THEN individual parts are not properly sequenced or one failure blocks subsequent steps from executing

#### Section 3: Web Search Not Triggering

1.9 WHEN user asks factual questions like "who is Elon Musk" THEN isFactualQuestion() should return true but the subsequent webSearchEngine.enhancedSearch() call is either not reached or fails silently

1.10 WHEN needsIntelligentResponse() identifies a query requires web search THEN the flow does not reach the "ALWAYS try enhanced web search" block in light-ai-service.ts

1.11 WHEN lightAI.chat() receives factual queries THEN the confidence threshold checks or intent recognition prevent web search from being triggered as a fallback

1.12 WHEN webSearchEngine.enhancedSearch() is called THEN network requests to DuckDuckGo API fail silently or return no results, and error handling does not log failures properly

1.13 WHEN synthesizeAnswer() processes search results THEN results array is empty or malformed preventing answer generation

### Expected Behavior (Correct)

#### Section 2: App Opening Working Correctly

2.1 WHEN user says "open Instagram" or any app opening command with a recognized app name THEN the system SHALL identify the package name, verify installation, check permissions, and call AccessibilityModule.openApp(packageName) successfully

2.2 WHEN parseOpenAppCommand() or parseAppCommandLocally() identifies an app THEN the system SHALL route through smart-action-executor.ts openApp() which calls AccessibilityModule.openApp() and returns ActionResult with success: true

2.3 WHEN isObviousCommand() matches app opening patterns THEN tryDirectExecution() SHALL call actionExecutor.execute('open_app', text) which routes to executeOpenApp() and successfully launches the app

2.4 WHEN permissions for accessibility are missing THEN the system SHALL return a clear error message to the user requesting permission enablement rather than failing silently

#### Section 2: Subtask Execution Working Correctly

2.5 WHEN user issues "open YouTube and search cats" THEN the system SHALL execute splitMultiStep() to identify two parts, execute part 1 (open YouTube), wait for context establishment, then execute part 2 (search cats) using the established lastApp context

2.6 WHEN routeSubtask() identifies sub.kind === "play" or sub.kind === "search" with sub.app and sub.query THEN the system SHALL call SmartActions.playYouTubeVideo(query) or playSpotifySong(query) which opens the search URL and stores conversationCtx

2.7 WHEN a subtask completes successfully THEN conversationCtx SHALL store lastApp, lastQuery, lastAction, and timestamp with LIGHT_CONFIG.context.timeoutMs expiration

2.8 WHEN subsequent "search X" or "play Y" commands arrive without an explicit app name THEN the system SHALL retrieve lastApp from conversationCtx (if not expired) and execute the search in that app context

#### Section 2: Web Search Triggering Correctly

2.9 WHEN user asks factual questions matching patterns like /what is|who is|where is|when is|how much/ THEN isFactualQuestion() SHALL return true and trigger webSearchEngine.enhancedSearch(userMessage)

2.10 WHEN needsIntelligentResponse() returns true for questions and conversations THEN the system SHALL attempt web search after checking recalled knowledge and before falling back to personality responses

2.11 WHEN Light AI confidence is below threshold for recognized intents THEN the system SHALL fall through to the web search block rather than returning low-confidence responses

2.12 WHEN webSearchEngine.enhancedSearch() is invoked THEN it SHALL make parallel requests to DuckDuckGo and Wikipedia APIs, handle network errors gracefully, log failures with error-logger, and return synthesized results or fallback responses

2.13 WHEN DuckDuckGo or Wikipedia APIs return valid data THEN synthesizeAnswer() SHALL extract mainAnswer, keyPoints, sources, and format a natural language response with source attribution

2.14 WHEN network requests fail or return empty results THEN the system SHALL log the error with safeLogError() and return a user-friendly message like "I searched online but couldn't find specific information"

### Unchanged Behavior (Regression Prevention)

#### Section 3: Existing Features Must Continue Working

3.1 WHEN user issues reminder commands like "remind me in 30 minutes" THEN the system SHALL CONTINUE TO parse and schedule reminders correctly using parseReminderLocally() and scheduleReminder()

3.2 WHEN user issues phone call commands with recognized contact names or phone numbers THEN the system SHALL CONTINUE TO execute makePhoneCall() successfully

3.3 WHEN Light AI responds to greetings, thanks, confirmations, and conversational queries THEN it SHALL CONTINUE TO use pattern recognition and learned responses

3.4 WHEN user teaches Light new demonstrations via lightTeacher THEN the system SHALL CONTINUE TO store and retrieve user-taught responses

3.5 WHEN conversationEngine processes inputs THEN deep understanding, sentiment analysis, and context tracking SHALL CONTINUE TO function

3.6 WHEN guidedExecutor has an active task THEN commands SHALL CONTINUE TO be routed to the guided execution flow

3.7 WHEN local intents (time, date, calculator, etc.) are recognized THEN handleLocalIntent() SHALL CONTINUE TO process them without requiring AI or web search

3.8 WHEN system settings commands (WiFi, Bluetooth) are issued THEN executeSystemSetting() SHALL CONTINUE TO open the appropriate settings pages

3.9 WHEN conversation history exceeds LIGHT_CONFIG.history.maxLength THEN the system SHALL CONTINUE TO trim old messages while preserving recent context

3.10 WHEN speak() is called with response text THEN text-to-speech SHALL CONTINUE TO function and setState("idle") after completion
