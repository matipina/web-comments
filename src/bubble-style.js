// Injects the bubble styles into the page
export function injectBubbleStyles(BUBBLE_MAX_WIDTH) {
  if (document.getElementById("cynic-styles")) return;
  const fontUrl = chrome.runtime.getURL('assets/Outfit-VariableFont_wght.ttf');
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
      max-width: ${BUBBLE_MAX_WIDTH}px;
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
