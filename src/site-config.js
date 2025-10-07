export const siteConfigs = {
  // Rule for Twitter
  "x.com": {
    contentTypes: [
      {
        type: "tweet",
        containerSelector: "[data-testid='tweetText']",
        authorSelector: "[data-testid='User-Name']",
        quotedTweetSelector: "div[role='link']",
        textSelector: null,
      },
      {
        type: "followSuggestion",
        containerSelector: "[data-testid='UserCell']",
        authorSelector: ".r-1awozwy.r-18u37iz.r-dnmrzs .css-1jxf684.r-dnmrzs",
        textSelector: ".r-1habvwh",
      },
    ],
    selectorsToIgnore: ["[data-testid='sidebarColumn']"],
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
          ".feed-shared-inline-show-more-text",
        ],
      },
    ],
    selectorsToIgnore: [".ad", "nav", "footer"],
  },

  // Rule for Facebook
  "facebook.com": {
    contentTypes: [
      {
        type: "post",
        containerSelector: "[role='main'] div[data-ad-comet-preview='message']",
        authorSelector: '[data-ad-rendering-role="profile_name"] strong',
        textSelector: 'div[data-ad-preview="message"] > div > div > span',
      },
    ],
    selectorsToIgnore: [],
  },

  // The default rules for any other website
  default: {
    contentTypes: [
      {
        type: "general",
        containerSelector: "p, h1, h2, h3",
        authorSelector: null,
        textSelector: null,
      },
    ],
    selectorsToIgnore: ["nav", "footer", ".ad", "#sidebar"],
  },
};
