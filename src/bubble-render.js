// Track existing bubble positions to avoid overlaps
const existingBubbles = [];

// Create a loading bubble with animated dots
export function createLoadingBubble(textRect, BUBBLE_MAX_WIDTH, sourceElement) {
  if (!textRect || (textRect.width === 0 && textRect.height === 0)) {
    return null;
  }
  
  const loadingBubble = document.createElement("div");
  loadingBubble.className = "cynic-bubble cynic-bubble--loading";
  
  // Create three animated dots
  const dotsContainer = document.createElement("div");
  dotsContainer.className = "cynic-bubble__loading-dots";
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement("span");
    dot.className = "cynic-bubble__loading-dot";
    dot.style.animationDelay = `${i * 0.15}s`;
    dotsContainer.appendChild(dot);
  }
  loadingBubble.appendChild(dotsContainer);
  
  // Store reference to source element
  if (sourceElement) {
    const sourceId = Math.random().toString(36).substr(2, 9);
    loadingBubble.dataset.sourceElement = sourceId;
    sourceElement.dataset.cynicSource = sourceId;
  }
  
  // Position the loading bubble
  document.body.appendChild(loadingBubble);
  const bubbleRect = loadingBubble.getBoundingClientRect();
  
  // Simple centering above the text
  const bubbleLeft = textRect.left + (textRect.width - bubbleRect.width) / 2;
  const bubbleTop = textRect.top - bubbleRect.height - 8;
  
  loadingBubble.style.left = `${bubbleLeft + window.scrollX}px`;
  loadingBubble.style.top = `${bubbleTop + window.scrollY}px`;
  
  return loadingBubble;
}

// Upgrade a loading bubble to show the actual comment with typing animation
export function upgradeLoadingBubble(loadingBubble, commentText, textRect, BUBBLE_MAX_WIDTH, sourceElement) {
  if (!loadingBubble) return;
  
  // Remove loading class and dots
  loadingBubble.className = "cynic-bubble cynic-bubble--typing";
  loadingBubble.innerHTML = "";
  
  // Set the full text temporarily to measure final dimensions
  loadingBubble.textContent = commentText;
  
  // Force a reflow to get accurate measurements
  const finalBubbleRect = loadingBubble.getBoundingClientRect();
  const finalBubbleHeight = finalBubbleRect.height;
  const finalBubbleWidth = finalBubbleRect.width;
  
  // Now clear and create container for typing animation
  loadingBubble.innerHTML = "";
  const textContainer = document.createElement("span");
  textContainer.className = "cynic-bubble__typing-text";
  loadingBubble.appendChild(textContainer);
  
  // Typing effect: reveal text character by character
  let charIndex = 0;
  const typingSpeed = 15; // milliseconds per character
  
  const typeCharacter = () => {
    if (charIndex < commentText.length) {
      textContainer.textContent += commentText[charIndex];
      charIndex++;
      setTimeout(typeCharacter, typingSpeed);
    }
  };
  
  // Start typing after a brief delay
  setTimeout(typeCharacter, 100);
  
  // Add hover listeners and click handler
  if (sourceElement) {
    loadingBubble.addEventListener("mouseenter", () => {
      sourceElement.classList.add("cynic-highlighted");
      document.querySelectorAll(".cynic-bubble").forEach(otherBubble => {
        if (otherBubble !== loadingBubble) {
          otherBubble.classList.add("cynic-bubble--dimmed");
        }
      });
    });
    
    loadingBubble.addEventListener("mouseleave", () => {
      sourceElement.classList.remove("cynic-highlighted");
      document.querySelectorAll(".cynic-bubble").forEach(otherBubble => {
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
    const absoluteLeft = parseFloat(loadingBubble.style.left);
    const absoluteTop = parseFloat(loadingBubble.style.top);
    const index = existingBubbles.findIndex(rect => 
      Math.abs(rect.left - absoluteLeft) < 1 && Math.abs(rect.top - absoluteTop) < 1
    );
    if (index > -1) {
      existingBubbles.splice(index, 1);
    }
    loadingBubble.remove();
  });
  
  // Get current position of the loading bubble
  const currentBubbleRect = loadingBubble.getBoundingClientRect();
  const currentLeft = currentBubbleRect.left;
  const currentTop = currentBubbleRect.top;
  
  // Get fresh source element rect for positioning
  let sourceElementRect = null;
  if (sourceElement) {
    sourceElementRect = sourceElement.getBoundingClientRect();
  }
  
  // Calculate the ideal position based on fresh source element position
  const verticalGap = 8;
  const idealTop = sourceElementRect ? sourceElementRect.top - finalBubbleHeight - verticalGap : currentTop;
  const idealLeft = sourceElementRect ? sourceElementRect.left + (sourceElementRect.width - finalBubbleWidth) / 2 : currentLeft;
  
  // Only reposition if the current position is far from ideal (more than 100px away)
  // This prevents unnecessary repositioning that can move bubbles far away
  const distanceFromIdeal = Math.sqrt(Math.pow(currentLeft - idealLeft, 2) + Math.pow(currentTop - idealTop, 2));
  
  let bubbleLeft, bubbleTop;
  if (distanceFromIdeal > 100) {
    // Source has moved significantly, recalculate position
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
    // Keep current position, just center horizontally if needed
    bubbleLeft = currentLeft;
    bubbleTop = currentTop;
  }
  
  const absoluteLeft = bubbleLeft + window.scrollX;
  const absoluteTop = bubbleTop + window.scrollY;
  
  loadingBubble.style.left = `${absoluteLeft}px`;
  loadingBubble.style.top = `${absoluteTop}px`;
  
  // Track position for collision detection
  const finalRect = {
    left: absoluteLeft,
    top: absoluteTop,
    right: absoluteLeft + finalBubbleWidth,
    bottom: absoluteTop + finalBubbleHeight
  };
  existingBubbles.push(finalRect);
  
  // After a brief moment, remove the typing animation
  setTimeout(() => {
    loadingBubble.classList.remove("cynic-bubble--typing");
  }, 1000);
}

// Helper function to check if two rectangles overlap
function rectanglesOverlap(rect1, rect2, margin = 10) {
  return !(
    rect1.right + margin < rect2.left ||
    rect1.left - margin > rect2.right ||
    rect1.bottom + margin < rect2.top ||
    rect1.top - margin > rect2.bottom
  );
}

// Helper function to find a non-overlapping position
function findNonOverlappingPosition(bubbleRect, preferredLeft, preferredTop, viewportWidth, viewportHeight, sourceElementRect) {
  const horizontalPadding = 10;
  const maxDistance = 60; // Maximum distance to move away from preferred position
  const offsetStep = 10; // Try shifting by this many pixels each attempt
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  
  // Convert source element rect to absolute coordinates if provided
  let absoluteSourceRect = null;
  if (sourceElementRect) {
    absoluteSourceRect = {
      left: sourceElementRect.left + scrollX,
      top: sourceElementRect.top + scrollY,
      right: sourceElementRect.right + scrollX,
      bottom: sourceElementRect.bottom + scrollY
    };
  }
  
  // Try positions in alternating up/down pattern: 0, -10, +10, -20, +20, -30, +30, etc.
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
      
      // Check if this position overlaps with any existing bubble
      let hasOverlap = false;
      for (const existing of existingBubbles) {
        if (rectanglesOverlap(testRect, existing)) {
          hasOverlap = true;
          break;
        }
      }
      
      // Check if overlaps with source element
      if (!hasOverlap && absoluteSourceRect && rectanglesOverlap(testRect, absoluteSourceRect, 5)) {
        hasOverlap = true;
      }
      
      // Also check if within viewport (using viewport coordinates)
      if (!hasOverlap && 
          preferredLeft >= horizontalPadding && 
          preferredLeft + bubbleRect.width <= viewportWidth - horizontalPadding &&
          viewportTop >= 0 &&
          viewportTop + bubbleRect.height <= viewportHeight) {
        return { left: preferredLeft, top: viewportTop };
      }
    }
  }
  
  // If we couldn't find a good spot within maxDistance, return the preferred position anyway
  // This ensures bubbles don't get pushed too far away
  return { left: preferredLeft, top: preferredTop };
}

// Handles rendering of the AI comment bubble
export function renderBubble(commentText, textRect, BUBBLE_MAX_WIDTH, sourceElement) {
  if (!textRect || (textRect.width === 0 && textRect.height === 0)) {
    return;
  }
  const bubble = document.createElement("div");
  bubble.className = "cynic-bubble";
  bubble.textContent = commentText;

  // Store reference to source element for highlighting
  if (sourceElement) {
    const sourceId = Math.random().toString(36).substr(2, 9);
    bubble.dataset.sourceElement = sourceId;
    sourceElement.dataset.cynicSource = sourceId;

    // Add hover listeners to highlight source element and dim other bubbles
    bubble.addEventListener("mouseenter", () => {
      sourceElement.classList.add("cynic-highlighted");
      // Dim all other bubbles
      document.querySelectorAll(".cynic-bubble").forEach(otherBubble => {
        if (otherBubble !== bubble) {
          otherBubble.classList.add("cynic-bubble--dimmed");
        }
      });
    });
    
    bubble.addEventListener("mouseleave", () => {
      sourceElement.classList.remove("cynic-highlighted");
      // Remove dimming from all bubbles
      document.querySelectorAll(".cynic-bubble").forEach(otherBubble => {
        otherBubble.classList.remove("cynic-bubble--dimmed");
      });
    });
  }

  // Allow user to dismiss bubble on click
  bubble.style.cursor = "pointer";
  bubble.title = "Click to dismiss";
  bubble.addEventListener("click", () => {
    if (sourceElement) {
      sourceElement.classList.remove("cynic-highlighted");
    }
    // Remove from tracking when dismissed using absolute position
    const absoluteLeft = parseFloat(bubble.style.left);
    const absoluteTop = parseFloat(bubble.style.top);
    const index = existingBubbles.findIndex(rect => 
      Math.abs(rect.left - absoluteLeft) < 1 && Math.abs(rect.top - absoluteTop) < 1
    );
    if (index > -1) {
      existingBubbles.splice(index, 1);
    }
    bubble.remove();
  });

  // Add to DOM first with visibility hidden so we can measure it
  bubble.style.visibility = "hidden";
  document.body.appendChild(bubble);

  // Now we can get the actual bubble dimensions
  const bubbleRect = bubble.getBoundingClientRect();
  const bubbleHeight = bubbleRect.height;
  const bubbleWidth = bubbleRect.width;

  // Smart positioning logic
  const verticalGap = 8; // Gap between bubble and text
  const horizontalPadding = 10; // Minimum distance from viewport edges
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  // Try to center horizontally relative to the text
  let bubbleLeft = textRect.left + (textRect.width - bubbleWidth) / 2;

  // Keep bubble within viewport horizontally
  if (bubbleLeft < horizontalPadding) {
    bubbleLeft = horizontalPadding;
  } else if (bubbleLeft + bubbleWidth > viewportWidth - horizontalPadding) {
    bubbleLeft = viewportWidth - bubbleWidth - horizontalPadding;
  }

  // Determine vertical position: prefer above, fall back to below if not enough space
  let bubbleTop;
  const spaceAbove = textRect.top;
  const spaceBelow = viewportHeight - textRect.bottom;

  if (spaceAbove >= bubbleHeight + verticalGap) {
    // Place above the text
    bubbleTop = textRect.top - bubbleHeight - verticalGap;
  } else if (spaceBelow >= bubbleHeight + verticalGap) {
    // Not enough space above, place below
    bubbleTop = textRect.bottom + verticalGap;
  } else {
    // Not enough space above or below, place above anyway and let it overlap
    bubbleTop = textRect.top - bubbleHeight - verticalGap;
  }

  // Get source element rect if available
  let sourceElementRect = null;
  if (sourceElement) {
    sourceElementRect = sourceElement.getBoundingClientRect();
  }

  // Check for collisions and adjust position if needed
  const adjustedPosition = findNonOverlappingPosition(
    { width: bubbleWidth, height: bubbleHeight },
    bubbleLeft,
    bubbleTop,
    viewportWidth,
    viewportHeight,
    sourceElementRect
  );

  bubbleLeft = adjustedPosition.left;
  bubbleTop = adjustedPosition.top;

  // Apply final position with scroll offsets (absolute positioning)
  const absoluteLeft = bubbleLeft + window.scrollX;
  const absoluteTop = bubbleTop + window.scrollY;
  
  bubble.style.left = `${absoluteLeft}px`;
  bubble.style.top = `${absoluteTop}px`;
  bubble.style.visibility = "visible";

  // Track this bubble's absolute position for collision detection
  const finalRect = {
    left: absoluteLeft,
    top: absoluteTop,
    right: absoluteLeft + bubbleWidth,
    bottom: absoluteTop + bubbleHeight
  };
  existingBubbles.push(finalRect);
}
