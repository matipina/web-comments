(() => {
  // src/bubble-style.js
  function injectBubbleStyles(BUBBLE_MAX_WIDTH2) {
    if (document.getElementById("cynic-styles"))
      return;
    const fontUrl = chrome.runtime.getURL("assets/Outfit-VariableFont_wght.ttf");
    const style = document.createElement("style");
    style.id = "cynic-styles";
    style.textContent = `
    @font-face {
      font-family: 'Outfit Variable';
      src: url('${fontUrl}') format('truetype');
      font-weight: 100 900;
      font-style: normal;
      font-display: swap;
    }
    .cynic-bubble {
      position: absolute;
      max-width: ${BUBBLE_MAX_WIDTH2}px;
      padding: 10px 14px;
      border-radius: 12px;
      z-index: 9999;
      font-family: 'Outfit Variable', sans-serif;
      font-size: 14px;
      line-height: 1.4;
      color: #ffffff;
      text-shadow: 0px 0px 2px rgba(112, 112, 112, 0.7);
      background: rgba(37, 37, 37, 0.256); /* Glassmorphism background */
      border: 1.5px solid rgba(255,255,255,0.9); /* White glassy border */
      backdrop-filter: blur(12px) saturate(180%);
      -webkit-backdrop-filter: blur(12px) saturate(180%);
      box-shadow: 0 8px 32px 0 rgba(31,38,135,0.18);
      transition: opacity 0.2s ease-in-out, background 0.2s, border-color 0.2s, color 0.2s, backdrop-filter 0.2s;
      font-variation-settings: 'wght' 400;
    }
    .cynic-bubble--hidden {
      opacity: 0;
    }
    .cynic-bubble--dimmed {
      background: rgba(255,255,255,0.002) !important;
      border-color: rgba(255,255,255,0.02) !important;
      color: rgba(17,17,17,0.03) !important;
      backdrop-filter: blur(2px) !important;
      -webkit-backdrop-filter: blur(2px) !important;
      opacity: 0.15 !important;
    }
    .cynic-bubble--loading {
      width: 50px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9998;
    }
    .cynic-bubble__loading-dots {
      display: flex;
      gap: 5px;
    }
    .cynic-bubble__loading-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #666;
      animation: loading-bounce 0.6s infinite ease-in-out;
      transition: background 0.2s, opacity 0.2s;
    }
    .cynic-bubble--dimmed .cynic-bubble__loading-dot {
      background: rgba(102, 102, 102, 0.05);
      opacity: 0.15;
    }
    @keyframes loading-bounce {
      0%, 80%, 100% {
        transform: scale(0.8);
        opacity: 0.5;
      }
      40% {
        transform: scale(1.2);
        opacity: 1;
      }
    }
    .cynic-bubble--typing {
      overflow: hidden;
    }
    .cynic-bubble__typing-text {
      display: inline;
    }
    .cynic-highlighted {
      outline: 2px solid rgba(255, 50, 50, 0.8) !important;
      outline-offset: 2px;
      border-radius: 12px !important;
      transition: outline 0.2s ease-in-out;
    }
  `;
    document.head.appendChild(style);
  }

  // src/bubble-render.js
  var existingBubbles = [];
  function createLoadingBubble(textRect, BUBBLE_MAX_WIDTH2, sourceElement) {
    if (!textRect || textRect.width === 0 && textRect.height === 0) {
      return null;
    }
    const loadingBubble = document.createElement("div");
    loadingBubble.className = "cynic-bubble cynic-bubble--loading";
    const dotsContainer = document.createElement("div");
    dotsContainer.className = "cynic-bubble__loading-dots";
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement("span");
      dot.className = "cynic-bubble__loading-dot";
      dot.style.animationDelay = `${i * 0.15}s`;
      dotsContainer.appendChild(dot);
    }
    loadingBubble.appendChild(dotsContainer);
    if (sourceElement) {
      const sourceId = Math.random().toString(36).substr(2, 9);
      loadingBubble.dataset.sourceElement = sourceId;
      sourceElement.dataset.cynicSource = sourceId;
    }
    document.body.appendChild(loadingBubble);
    const bubbleRect = loadingBubble.getBoundingClientRect();
    const bubbleLeft = textRect.left + (textRect.width - bubbleRect.width) / 2;
    const bubbleTop = textRect.top - bubbleRect.height - 8;
    loadingBubble.style.left = `${bubbleLeft + window.scrollX}px`;
    loadingBubble.style.top = `${bubbleTop + window.scrollY}px`;
    return loadingBubble;
  }
  function upgradeLoadingBubble(loadingBubble, commentText, textRect, BUBBLE_MAX_WIDTH2, sourceElement) {
    if (!loadingBubble)
      return;
    loadingBubble.className = "cynic-bubble cynic-bubble--typing";
    loadingBubble.innerHTML = "";
    loadingBubble.textContent = commentText;
    const finalBubbleRect = loadingBubble.getBoundingClientRect();
    const finalBubbleHeight = finalBubbleRect.height;
    const finalBubbleWidth = finalBubbleRect.width;
    loadingBubble.innerHTML = "";
    const textContainer = document.createElement("span");
    textContainer.className = "cynic-bubble__typing-text";
    loadingBubble.appendChild(textContainer);
    let charIndex = 0;
    const typingSpeed = 15;
    const typeCharacter = () => {
      if (charIndex < commentText.length) {
        textContainer.textContent += commentText[charIndex];
        charIndex++;
        setTimeout(typeCharacter, typingSpeed);
      }
    };
    setTimeout(typeCharacter, 100);
    if (sourceElement) {
      loadingBubble.addEventListener("mouseenter", () => {
        sourceElement.classList.add("cynic-highlighted");
        document.querySelectorAll(".cynic-bubble").forEach((otherBubble) => {
          if (otherBubble !== loadingBubble) {
            otherBubble.classList.add("cynic-bubble--dimmed");
          }
        });
      });
      loadingBubble.addEventListener("mouseleave", () => {
        sourceElement.classList.remove("cynic-highlighted");
        document.querySelectorAll(".cynic-bubble").forEach((otherBubble) => {
          otherBubble.classList.remove("cynic-bubble--dimmed");
        });
      });
    }
    loadingBubble.style.cursor = "pointer";
    loadingBubble.title = "Click to dismiss";
    loadingBubble.addEventListener("click", () => {
      if (sourceElement) {
        sourceElement.classList.remove("cynic-highlighted");
      }
      const absoluteLeft2 = parseFloat(loadingBubble.style.left);
      const absoluteTop2 = parseFloat(loadingBubble.style.top);
      const index = existingBubbles.findIndex(
        (rect) => Math.abs(rect.left - absoluteLeft2) < 1 && Math.abs(rect.top - absoluteTop2) < 1
      );
      if (index > -1) {
        existingBubbles.splice(index, 1);
      }
      loadingBubble.remove();
    });
    const currentBubbleRect = loadingBubble.getBoundingClientRect();
    const currentLeft = currentBubbleRect.left;
    const currentTop = currentBubbleRect.top;
    let sourceElementRect = null;
    if (sourceElement) {
      sourceElementRect = sourceElement.getBoundingClientRect();
    }
    const verticalGap = 8;
    const idealTop = sourceElementRect ? sourceElementRect.top - finalBubbleHeight - verticalGap : currentTop;
    const idealLeft = sourceElementRect ? sourceElementRect.left + (sourceElementRect.width - finalBubbleWidth) / 2 : currentLeft;
    const distanceFromIdeal = Math.sqrt(Math.pow(currentLeft - idealLeft, 2) + Math.pow(currentTop - idealTop, 2));
    let bubbleLeft, bubbleTop;
    if (distanceFromIdeal > 100) {
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const horizontalPadding = 10;
      bubbleLeft = idealLeft;
      if (bubbleLeft < horizontalPadding) {
        bubbleLeft = horizontalPadding;
      } else if (bubbleLeft + finalBubbleWidth > viewportWidth - horizontalPadding) {
        bubbleLeft = viewportWidth - finalBubbleWidth - horizontalPadding;
      }
      bubbleTop = idealTop;
      const adjustedPosition = findNonOverlappingPosition(
        { width: finalBubbleWidth, height: finalBubbleHeight },
        bubbleLeft,
        bubbleTop,
        viewportWidth,
        viewportHeight,
        sourceElementRect
      );
      bubbleLeft = adjustedPosition.left;
      bubbleTop = adjustedPosition.top;
    } else {
      bubbleLeft = currentLeft;
      bubbleTop = currentTop;
    }
    const absoluteLeft = bubbleLeft + window.scrollX;
    const absoluteTop = bubbleTop + window.scrollY;
    loadingBubble.style.left = `${absoluteLeft}px`;
    loadingBubble.style.top = `${absoluteTop}px`;
    const finalRect = {
      left: absoluteLeft,
      top: absoluteTop,
      right: absoluteLeft + finalBubbleWidth,
      bottom: absoluteTop + finalBubbleHeight
    };
    existingBubbles.push(finalRect);
    setTimeout(() => {
      loadingBubble.classList.remove("cynic-bubble--typing");
    }, 1e3);
  }
  function rectanglesOverlap(rect1, rect2, margin = 10) {
    return !(rect1.right + margin < rect2.left || rect1.left - margin > rect2.right || rect1.bottom + margin < rect2.top || rect1.top - margin > rect2.bottom);
  }
  function findNonOverlappingPosition(bubbleRect, preferredLeft, preferredTop, viewportWidth, viewportHeight, sourceElementRect) {
    const horizontalPadding = 10;
    const maxDistance = 60;
    const offsetStep = 10;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    let absoluteSourceRect = null;
    if (sourceElementRect) {
      absoluteSourceRect = {
        left: sourceElementRect.left + scrollX,
        top: sourceElementRect.top + scrollY,
        right: sourceElementRect.right + scrollX,
        bottom: sourceElementRect.bottom + scrollY
      };
    }
    const attempts = Math.ceil(maxDistance / offsetStep);
    for (let i = 0; i <= attempts; i++) {
      const offsets = i === 0 ? [0] : [-i * offsetStep, i * offsetStep];
      for (const offset of offsets) {
        const viewportTop = preferredTop + offset;
        const absoluteTop = viewportTop + scrollY;
        const absoluteLeft = preferredLeft + scrollX;
        const testRect = {
          left: absoluteLeft,
          top: absoluteTop,
          right: absoluteLeft + bubbleRect.width,
          bottom: absoluteTop + bubbleRect.height
        };
        let hasOverlap = false;
        for (const existing of existingBubbles) {
          if (rectanglesOverlap(testRect, existing)) {
            hasOverlap = true;
            break;
          }
        }
        if (!hasOverlap && absoluteSourceRect && rectanglesOverlap(testRect, absoluteSourceRect, 5)) {
          hasOverlap = true;
        }
        if (!hasOverlap && preferredLeft >= horizontalPadding && preferredLeft + bubbleRect.width <= viewportWidth - horizontalPadding && viewportTop >= 0 && viewportTop + bubbleRect.height <= viewportHeight) {
          return { left: preferredLeft, top: viewportTop };
        }
      }
    }
    return { left: preferredLeft, top: preferredTop };
  }

  // src/site-config.js
  var siteConfigs = {
    // Rule for Twitter
    "x.com": {
      contentTypes: [
        {
          type: "tweet",
          containerSelector: "[data-testid='tweetText']",
          authorSelector: "[data-testid='User-Name']",
          quotedTweetSelector: "div[role='link']",
          textSelector: null
        },
        {
          type: "followSuggestion",
          containerSelector: "[data-testid='UserCell']",
          authorSelector: ".r-1awozwy.r-18u37iz.r-dnmrzs .css-1jxf684.r-dnmrzs",
          textSelector: ".r-1habvwh"
        }
      ],
      selectorsToIgnore: ["[data-testid='sidebarColumn']"]
    },
    // Rule for LinkedIn
    "linkedin.com": {
      contentTypes: [
        {
          type: "post",
          containerSelector: ".fie-impression-container",
          authorSelector: ".update-components-actor__title",
          textSelector: [
            ".update-components-text",
            ".feed-shared-inline-show-more-text"
          ]
        }
      ],
      selectorsToIgnore: [".ad", "nav", "footer"]
    },
    // Rule for Facebook
    "facebook.com": {
      contentTypes: [
        {
          type: "post",
          containerSelector: "[role='main'] div[data-ad-comet-preview='message']",
          authorSelector: '[data-ad-rendering-role="profile_name"] strong',
          textSelector: 'div[data-ad-preview="message"] > div > div > span'
        }
      ],
      selectorsToIgnore: []
    },
    // The default rules for any other website
    default: {
      contentTypes: [
        {
          type: "general",
          containerSelector: "p, h1, h2, h3",
          authorSelector: null,
          textSelector: null
        }
      ],
      selectorsToIgnore: ["nav", "footer", ".ad", "#sidebar"]
    }
  };

  // src/utils.js
  function isElementInViewport(el) {
    const rect = el.getBoundingClientRect();
    return rect.top >= 0 && rect.left >= 0 && rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) && rect.right <= (window.innerWidth || document.documentElement.clientWidth);
  }
  function getConfigForCurrentSite(siteConfigs2) {
    const hostname = window.location.hostname;
    for (const domain in siteConfigs2) {
      if (hostname.includes(domain)) {
        return siteConfigs2[domain];
      }
    }
    return siteConfigs2.default;
  }

  // src/content.js
  var DEBOUNCE_DELAY = 300;
  var BUBBLE_MAX_WIDTH = 420;
  var MIN_WORD_COUNT = 3;
  injectBubbleStyles(BUBBLE_MAX_WIDTH);
  var isExtensionActive = false;
  var analysisTimeout;
  var commentedElements = /* @__PURE__ */ new WeakSet();
  function isExtensionContextValid() {
    try {
      return chrome.runtime?.id !== void 0;
    } catch {
      return false;
    }
  }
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
  function startListeners() {
    if (window.cynicListenersActive)
      return;
    console.log("Starting listeners...");
    window.addEventListener("scroll", handleScroll);
    window.addEventListener("beforeunload", stopListeners);
    document.body.addEventListener("click", handleSeeMore);
    window.cynicListenersActive = true;
  }
  function stopListeners() {
    if (!window.cynicListenersActive)
      return;
    console.log("Stopping listeners...");
    window.removeEventListener("scroll", handleScroll);
    window.removeEventListener("beforeunload", stopListeners);
    document.body.removeEventListener("click", handleSeeMore);
    clearTimeout(analysisTimeout);
    window.cynicListenersActive = false;
  }
  function handleSeeMore(event) {
    const seeMoreButton = event.target.closest(".feed-shared-inline-show-more-text__see-more-less-toggle");
    if (seeMoreButton) {
      setTimeout(runAnalysis, 500);
    }
  }
  function handleScroll() {
    if (!isExtensionActive)
      return;
    clearTimeout(analysisTimeout);
    analysisTimeout = setTimeout(runAnalysis, DEBOUNCE_DELAY);
  }
  async function runAnalysis() {
    if (!isExtensionActive || !isExtensionContextValid())
      return;
    const config = getConfigForCurrentSite(siteConfigs);
    for (const contentType of config.contentTypes) {
      const elements = Array.from(
        document.querySelectorAll(contentType.containerSelector)
      ).filter(isElementInViewport);
      const filteredElements = elements.filter(
        (el) => !config.selectorsToIgnore.some(
          (ignoreSelector) => el.closest(ignoreSelector)
        )
      );
      for (const el of filteredElements) {
        await processElement(el, contentType);
      }
    }
  }
  async function processElement(element, contentType) {
    let author = "Someone";
    const contextHint = contentType.type;
    let textEl = null;
    let quotedTweet = null;
    if (window.location.hostname.includes("x.com") && contentType.type === "tweet") {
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
    if (!textEl)
      return;
    if (commentedElements.has(textEl))
      return;
    if (contentType.authorSelector) {
      const container = textEl.closest(contentType.containerSelector) || element;
      if (container) {
        const authorEl = container.querySelector(contentType.authorSelector);
        if (authorEl) {
          author = authorEl.textContent.replace(/\s+/g, " ").trim();
        }
      }
    }
    if (window.location.hostname.includes("x.com") && contentType.quotedTweetSelector) {
      const container = textEl.closest(contentType.containerSelector) || element;
      if (container) {
        const quotedLinks = container.querySelectorAll("div[role='link']");
        for (const quotedEl of quotedLinks) {
          const quotedTextEl = quotedEl.querySelector("[data-testid='tweetText']");
          const quotedAuthorEl = quotedEl.querySelector("[data-testid='User-Name']");
          let quotedText = "";
          let quotedAuthor = "";
          if (quotedTextEl) {
            quotedText = quotedTextEl.textContent.replace(/\s+/g, " ").trim();
          }
          if (quotedAuthorEl) {
            quotedAuthor = quotedAuthorEl.textContent.replace(/\s+/g, " ").trim();
          }
          if (quotedText) {
            quotedTweet = { text: quotedText, author: quotedAuthor };
            break;
          }
        }
      }
    }
    const text = textEl.textContent.replace(/\s+/g, " ").trim();
    if (!text || text.length < 10 || text.startsWith("@") || textEl.offsetHeight < 10) {
      return;
    }
    const words = text.match(/\b[a-zA-Z0-9]+\b/g);
    const wordCount = words ? words.length : 0;
    if (wordCount <= MIN_WORD_COUNT) {
      return;
    }
    commentedElements.add(textEl);
    await analyzeAndRenderChunk(text, textEl, author, contextHint, quotedTweet);
  }
  async function analyzeAndRenderChunk(chunk, parentElement, author, contextHint, quotedTweet) {
    const textRect = measureTextChunk(chunk, parentElement);
    if (!textRect)
      return;
    const loadingBubble = createLoadingBubble(textRect, BUBBLE_MAX_WIDTH, parentElement);
    if (!loadingBubble)
      return;
    let response;
    try {
      response = await chrome.runtime.sendMessage({
        action: "analyzeChunk",
        text: chunk,
        hostname: window.location.hostname,
        author,
        contextHint,
        // Pass the new context hint
        quotedTweet: quotedTweet || null
      });
    } catch (error) {
      if (loadingBubble) {
        loadingBubble.remove();
      }
      return;
    }
    if (response && response.comment && response.comment !== "...") {
      upgradeLoadingBubble(loadingBubble, response.comment, textRect, BUBBLE_MAX_WIDTH, parentElement);
    } else {
      loadingBubble.remove();
    }
  }
  function measureTextChunk(textToMeasure, parentElement) {
    return parentElement.getBoundingClientRect();
  }
  function clearOldBubbles() {
    document.querySelectorAll(".cynic-bubble").forEach((bubble) => bubble.remove());
  }
})();
