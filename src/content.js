import { injectBubbleStyles } from './bubble-style.js';
import { renderBubble, createLoadingBubble, upgradeLoadingBubble } from './bubble-render.js';
import { siteConfigs } from './site-config.js';
import { isElementInViewport, getConfigForCurrentSite } from './utils.js';

// --- CONFIGURATION ---
const DEBOUNCE_DELAY = 300; // Increased to reduce unnecessary re-analysis
const BUBBLE_MAX_WIDTH = 420;
const MIN_WORD_COUNT = 3; // Skip text with 3 or fewer words

injectBubbleStyles(BUBBLE_MAX_WIDTH);

// --- STATE & INITIALIZATION  ---
let isExtensionActive = false;
let analysisTimeout;
const commentedElements = new WeakSet(); // Track elements that already have comments

// Helper to check if extension context is valid
function isExtensionContextValid() {
  try {
    return chrome.runtime?.id !== undefined;
  } catch {
    return false;
  }
}

// Initialize
chrome.storage.local.get("isEnabled", ({ isEnabled }) => {
  if (isEnabled && isExtensionContextValid()) {
    isExtensionActive = true;
    startListeners();
    runAnalysis();
  }
});
chrome.runtime.onMessage.addListener((request) => {
  if (request.action === "toggleState") {
    isExtensionActive = request.isEnabled;
    if (isExtensionActive) {
      startListeners();
      runAnalysis();
    } else {
      stopListeners();
      clearOldBubbles();
    }
  }
});

// --- CORE FUNCTIONS ---

function startListeners() {
  if (window.cynicListenersActive) return;
  console.log("Starting listeners...");
  window.addEventListener("scroll", handleScroll);
  // NEW: Add a listener to clean up when the page is closed
  window.addEventListener("beforeunload", stopListeners);
  // NEW: Add a click listener for "see more" buttons
  document.body.addEventListener("click", handleSeeMore);
  window.cynicListenersActive = true;
}

function stopListeners() {
  if (!window.cynicListenersActive) return;
  console.log("Stopping listeners...");
  window.removeEventListener("scroll", handleScroll);
  // NEW: Remove the cleanup listener as well
  window.removeEventListener("beforeunload", stopListeners);
  // NEW: Remove the click listener
  document.body.removeEventListener("click", handleSeeMore);
  // NEW: Crucially, cancel any pending analysis timer
  clearTimeout(analysisTimeout);
  window.cynicListenersActive = false;
}

function handleSeeMore(event) {
  const seeMoreButton = event.target.closest(".feed-shared-inline-show-more-text__see-more-less-toggle");
  if (seeMoreButton) {
    // Wait a moment for the content to expand, then re-run analysis
    setTimeout(runAnalysis, 500);
  }
}

function handleScroll() {
  if (!isExtensionActive) return;
  // Don't hide bubbles on scroll - they should stay visible
  clearTimeout(analysisTimeout);
  analysisTimeout = setTimeout(runAnalysis, DEBOUNCE_DELAY);
}

async function runAnalysis() {
  if (!isExtensionActive || !isExtensionContextValid()) return;

  const config = getConfigForCurrentSite(siteConfigs);

  // Loop through each defined content type for the site
  for (const contentType of config.contentTypes) {
    const elements = Array.from(
      document.querySelectorAll(contentType.containerSelector)
    ).filter(isElementInViewport);

    const filteredElements = elements.filter(
      (el) =>
        !config.selectorsToIgnore.some((ignoreSelector) =>
          el.closest(ignoreSelector)
        )
    );

    for (const el of filteredElements) {
      // Pass both the element and its contentType info for processing
      await processElement(el, contentType);
    }
  }
}

async function processElement(element, contentType) {
  let author = "Someone";
  const contextHint = contentType.type;
  let textEl = null;
  let quotedTweet = null;

  // Special handling for x.com tweets: always use the first tweetText inside the article
  if (window.location.hostname.includes('x.com') && contentType.type === 'tweet') {
    textEl = element.querySelector("[data-testid='tweetText']");
  } else if (Array.isArray(contentType.textSelector)) {
    for (const selector of contentType.textSelector) {
      const foundEl = element.querySelector(selector);
      if (foundEl) {
        textEl = foundEl;
        break;
      }
    }
  } else if (contentType.textSelector) {
    textEl = element.querySelector(contentType.textSelector);
  } else {
    textEl = element;
  }

  if (!textEl) return;

  // Check if this element already has a comment
  if (commentedElements.has(textEl)) return;

  // 2. Find the author
  if (contentType.authorSelector) {
    const container = textEl.closest(contentType.containerSelector) || element;
    if (container) {
      const authorEl = container.querySelector(contentType.authorSelector);
      if (authorEl) {
        author = authorEl.textContent.replace(/\s+/g, " ").trim();
      }
    }
  }

  // 3. Twitter: Extract quoted tweet if present (robust)
  if (window.location.hostname.includes('x.com') && contentType.quotedTweetSelector) {
    const container = textEl.closest(contentType.containerSelector) || element;
    if (container) {
      // Find all div[role='link'] (quote tweet containers)
      const quotedLinks = container.querySelectorAll("div[role='link']");
      for (const quotedEl of quotedLinks) {
        // Look for tweetText and User-Name inside this quoted tweet
        const quotedTextEl = quotedEl.querySelector("[data-testid='tweetText']");
        const quotedAuthorEl = quotedEl.querySelector("[data-testid='User-Name']");
        let quotedText = '';
        let quotedAuthor = '';
        if (quotedTextEl) {
          quotedText = quotedTextEl.textContent.replace(/\s+/g, " ").trim();
        }
        if (quotedAuthorEl) {
          quotedAuthor = quotedAuthorEl.textContent.replace(/\s+/g, " ").trim();
        }
        if (quotedText) {
          quotedTweet = { text: quotedText, author: quotedAuthor };
          break; // Only use the first valid quoted tweet
        }
      }
    }
  }

  // 4. Get and filter the text
  const text = textEl.textContent.replace(/\s+/g, " ").trim();
  
  // Quick validation
  if (!text || text.length < 10 || text.startsWith("@") || textEl.offsetHeight < 10) {
    return;
  }
  
  // Count actual words (alphanumeric sequences), ignoring special characters
  const words = text.match(/\b[a-zA-Z0-9]+\b/g);
  const wordCount = words ? words.length : 0;
  if (wordCount <= MIN_WORD_COUNT) {
    return;
  }

  // Mark this element as commented on
  commentedElements.add(textEl);

  // 5. Analyze (no chunking - one comment per element)
  await analyzeAndRenderChunk(text, textEl, author, contextHint, quotedTweet);
}

// Update analyzeAndRenderChunk to accept quotedTweet
async function analyzeAndRenderChunk(chunk, parentElement, author, contextHint, quotedTweet) {
  const textRect = measureTextChunk(chunk, parentElement);
  if (!textRect) return;

  // Create loading bubble immediately
  const loadingBubble = createLoadingBubble(textRect, BUBBLE_MAX_WIDTH, parentElement);
  if (!loadingBubble) return;

  let response;
  try {
    response = await chrome.runtime.sendMessage({
      action: "analyzeChunk",
      text: chunk,
      hostname: window.location.hostname,
      author: author,
      contextHint: contextHint, // Pass the new context hint
      quotedTweet: quotedTweet || null,
    });
  } catch (error) {
    // Silently handle extension context errors (happens during reload)
    // Remove the loading bubble if there was an error
    if (loadingBubble) {
      loadingBubble.remove();
    }
    return;
  }

  if (response && response.comment && response.comment !== "...") {
    // Upgrade the loading bubble to show the actual comment
    upgradeLoadingBubble(loadingBubble, response.comment, textRect, BUBBLE_MAX_WIDTH, parentElement);
  } else {
    // Remove loading bubble if we didn't get a valid response
    loadingBubble.remove();
  }
}

// Optimized: Just use the parent element's bounding rect instead of measuring exact text
function measureTextChunk(textToMeasure, parentElement) {
  // Simply return the parent element's rect
  // This is much faster and works well enough for positioning
  return parentElement.getBoundingClientRect();
}

// --- HELPER UTILITIES ---
function clearOldBubbles() {
  document.querySelectorAll(".cynic-bubble").forEach((bubble) => bubble.remove());
}

