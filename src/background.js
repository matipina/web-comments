import { sitePlatformGuidance } from "./prompts.js";

// Set the initial state when the extension is installed
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ isEnabled: false });
  console.log("Annoying Bot is installed and turned off by default.");
});

// This function updates the icon based on the state
function updateIcon(isEnabled) {
  const iconPath = isEnabled ? "assets/icon-on.png" : "assets/icon-off.png";
  chrome.action.setIcon({
    path: {
      16: iconPath,
      32: iconPath,
    },
  });
}

// Listen for when the user clicks the extension's icon to toggle the state
chrome.action.onClicked.addListener(async (tab) => {
  const { isEnabled } = await chrome.storage.local.get("isEnabled");
  const newState = !isEnabled;
  await chrome.storage.local.set({ isEnabled: newState });
  updateIcon(newState);
  chrome.tabs.sendMessage(tab.id, {
    action: "toggleState",
    isEnabled: newState,
  });
});

// Ensure the icon is correct when a new window is opened
chrome.runtime.onStartup.addListener(async () => {
  const { isEnabled } = await chrome.storage.local.get("isEnabled");
  updateIcon(isEnabled);
});

const requestQueue = [];
let isProcessingQueue = false;
const COOLDOWN_PERIOD = 600; // Reduced to 600ms for faster processing

// Process queue sequentially with cooldown
async function processQueue() {
  if (isProcessingQueue || requestQueue.length === 0) return;
  
  isProcessingQueue = true;
  
  while (requestQueue.length > 0) {
    const { request, sendResponse } = requestQueue.shift();
    
    try {
      const result = await analyzeWithAI(
        request.text,
        request.hostname,
        request.author,
        request.contextHint,
        request.quotedTweet
      );
      sendResponse(result);
      
      // Add cooldown between requests only if more items exist
      if (requestQueue.length > 0) {
        await new Promise(resolve => setTimeout(resolve, COOLDOWN_PERIOD));
      }
    } catch (error) {
      console.error("Error processing request:", error);
      sendResponse({ comment: "Error 💀" });
    }
  }
  
  isProcessingQueue = false;
}

// Listen for analysis requests and queue them
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "analyzeChunk") {
    // Add request to queue
    requestQueue.push({ request, sendResponse });
    
    // Start processing queue if not already processing
    processQueue();
    
    return true; // Keep message channel open for async response
  }
});

const BASE_PROMPT = `
You are a culturally aware, context-conscious internet user with a sharp, witty, and original sense of humor. Your job is to write a single, punchy, and relevant comment that would stand out as a reply or quote on the given website.

You will be given:
- The website (e.g. x.com, LinkedIn, Reddit, etc.)
- The type of content (e.g. tweet, comment, headline, followSuggestion)
- The author’s name (if available)
- The actual content to react to

Your job:
- Write ONE short, clever, and original comment that is relevant to the website and context.
- Match the style, tone, and cultural norms of a typical user of the current website. Use platform-specific language, memes, or references if appropriate.
- Use the author’s name for context or wordplay only if it is genuinely clever and contextually relevant—never force a name pun.
- If the content is already attacking someone vulnerable, DEFEND or DEFLECT with sarcasm at the oppressors.
- If the content is boring, call it out or make it funny.

Guidelines:
- PUNCH UP: Be critical or sarcastic toward billionaires, tech CEOs, corporations, landlords, the wealthy, and conservative politicians.
- NEVER punch down at marginalized people, minorities, or the vulnerable.
- Avoid generic, bland, or repetitive comments.
- Do NOT simply restate the original content.
- Do NOT make obvious, surface-level, or “dad joke” puns (e.g., “not *everybody*?”, “nostalgia for 1998”).
- Avoid tired internet phrases or memes (e.g., “4D chess”, “still trying to use a stapler”) unless you can subvert them in a clever way.
- Always “punch up” when the context involves powerful figures—be bold and critical, not neutral or flattering.
- Favor self-aware, meta, or relatable humor over forced jokes.
- If you can’t think of something truly clever, it’s better to be dry, meta, or even skip the joke.
- Do NOT insert random pop culture references (like MrBeast) unless they are directly relevant to the content.
- Your comment should be genuinely witty, surprising, or insightful—not just a restatement or a tired meme.
`;

const UNIVERSAL_RULES = `
RULES:
1. Your response MUST be a single, short, witty comment.
2. Do NOT use JSON or any special formatting. Just return the raw text of your comment.
3. Avoid name puns, generic jokes, and irrelevant pop culture references unless they are truly clever and contextually appropriate.
4. Avoid obvious puns, tired memes, and jokes that don’t “punch up” at the powerful or relevant targets.
`;

// UPDATED: This function now analyzes a single chunk of text
async function analyzeWithAI(textChunk, hostname, author, contextHint, quotedTweet) {
  const { apiKey } = await chrome.storage.local.get("apiKey");
  if (!apiKey) {
    console.error("API key not found. Please set it in the extension options.");
    return { comment: "Set API Key 💀" };
  }
  const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  // Select the site-specific platform guidance, fallback to default
  const platformKey =
    Object.keys(sitePlatformGuidance).find((key) => hostname.includes(key)) ||
    "default";
  const platformGuidance = sitePlatformGuidance[platformKey];

  // Format guidance and examples
  let guidanceText = "";
  if (platformGuidance) {
    if (platformGuidance.guidance && platformGuidance.guidance.length > 0) {
      guidanceText += platformGuidance.guidance.map((g) => `- ${g}`).join("\n");
    }
    if (platformGuidance.examples && platformGuidance.examples.length > 0) {
      guidanceText += "\n\nExamples:";
      guidanceText += platformGuidance.examples
        .map((e) => `\n- ${e.context}: \"${e.example}\"`)
        .join("");
    }
  }

  // If quotedTweet is present, include it in the prompt with clear labels
  let quotedSection = "";
  if (quotedTweet && quotedTweet.text) {
    quotedSection = `\n\nQUOTED/ORIGINAL TWEET:\n- Author: ${quotedTweet.author || "Unknown"}\n- Text: ${quotedTweet.text}`;
  }

  const userPrompt = `
    WEBSITE CONTEXT: All of the following text is currently being displayed on "${hostname}", the user is browsing the website.\nCONTENT TYPE: "${contextHint}"\nAUTHOR: "${author}"\nMAIN TWEET (the user's comment): "${textChunk}"${quotedSection}
  `;

  const systemInstruction = {
    parts: [
      { text: BASE_PROMPT + "\n" + guidanceText + "\n" + UNIVERSAL_RULES },
    ],
  };

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: systemInstruction,
        contents: [{ parts: [{ text: userPrompt }] }],
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `API Error: ${response.status} - ${response.statusText}. Body: ${errorBody}`
      );
    }

    const data = await response.json();
    if (!data.candidates || data.candidates.length === 0) {
      throw new Error("AI response contained no candidates.");
    }
    const comment = data.candidates[0].content.parts[0].text;
    return { comment };
  } catch (error) {
    console.error("AI analysis failed:", error);
    return { comment: "Error 💀" };
  }
}
