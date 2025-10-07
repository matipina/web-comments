# AI Web Overlay - Chrome Extension

A Chrome extension that adds AI-powered commentary bubbles to social media posts and articles using Google's Gemini AI. The extension analyzes content from Twitter/X, LinkedIn, Reddit, NY Times and other sites, providing contextual insights in elegant glassmorphic bubbles.

## Features

- 🤖 **AI-Powered Analysis**: Uses Google Gemini 2.5 Pro for intelligent, context-aware commentary
- 🎯 **Smart Positioning**: Bubbles position themselves near source text with collision detection
- ✨ **Loading Animation**: Animated "writing" bubbles with character-by-character typing reveal
- 🎨 **Glassmorphism Design**: Beautiful translucent bubbles with backdrop blur effects
- 🔍 **Hover Highlighting**: Highlights source text when hovering over commentary bubbles
- 🌐 **Multi-Site Support**: Works on Twitter/X, LinkedIn, Reddit, NY Times, and more

## Installation

### Prerequisites
- Node.js and npm installed
- Google Gemini API key ([Get one here](https://aistudio.google.com/app/apikey))
- Chrome browser

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/matipina/web-comments.git
   cd web-comments
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the extension**
   ```bash
   npm run build
   ```

4. **Load in Chrome**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right corner)
   - Click "Load unpacked"
   - Select the project folder
   - The extension icon should appear in your toolbar

5. **Configure your API key**
   - Right-click the extension icon and select "Options"
   - Enter your Google Gemini API key
   - Click "Save"
   - Your API key is stored locally in Chrome and never sent anywhere except Google's API

6. **Activate the extension**
   - Click the extension icon to toggle it on/off
   - Visit supported sites (Twitter/X, LinkedIn, Reddit, NY Times)
   - AI commentary bubbles will appear above text content

### ⚠️ Important: API Key Security
- **Never commit your API key to the repository**
- The API key is stored in Chrome's local storage, not in the code
- Each user must set their own API key via the Options page
- The `.env` file is gitignored to prevent accidental commits

## Development

### Project Structure

```
AI_Web_Overlay/
├── src/
│   ├── content.js          # Main content script - detects text elements
│   ├── background.js       # Service worker - handles Gemini API calls
│   ├── bubble-render.js    # Bubble creation, positioning, animations
│   ├── bubble-style.js     # CSS injection for bubble styling
│   ├── prompts.js          # Site-specific AI prompt guidance
│   ├── site-config.js      # DOM selectors for different sites
│   ├── utils.js            # Helper functions
│   └── options.js          # Extension options page logic
├── assets/                 # Fonts and icons
├── manifest.json           # Extension manifest (Manifest V3)
├── package.json            # Build scripts
└── README.md

```

### Build Commands

```bash
# Build once
npm run build

# Build and watch for changes
npm run watch
```

### How It Works

1. **Detection**: Content script scans pages for text elements based on site-specific selectors
2. **Queueing**: Text is queued for analysis with 600ms cooldown between API calls
3. **Loading State**: Small animated "writing" bubble appears immediately
4. **Analysis**: Background worker sends text to Gemini API with site context
5. **Typing Effect**: Response appears character-by-character (15ms per character)
6. **Positioning**: Smart collision detection keeps bubbles near source text (max 60px away)
7. **Interaction**: Hover to highlight source text, click to dismiss

## Current Development Focus

### Recently Completed ✅
- Optimized code (removed unused functions, simplified logic)
- Improved word counting (ignores special characters like `>`)
- Enhanced typing animation with character-by-character reveal
- Improved transparency for dimmed bubbles (15% opacity)
- Reduced loading bubble size (50px × 32px)
- Loading bubbles appear behind text bubbles (z-index layering)
- Collision detection limited to 60px max displacement
- Curved borders on highlighted text (8px border-radius)

### Known Issues 🐛
- Some bubbles still positioning too far from source text (investigating)
- Occasional variable reference errors in collision tracking

### Upcoming Features 🚀
- Better positioning algorithm to keep bubbles closer to text
- Configurable API key through options page
- Support for additional websites
- Customizable bubble appearance
- Rate limiting improvements

## Configuration

### Adding New Sites

Edit `src/site-config.js` to add selectors for new websites:

```javascript
export const siteConfigs = {
  "yoursite.com": {
    contentTypes: [
      {
        type: "post",
        containerSelector: ".post-container",
        textSelector: ".post-text",
        authorSelector: ".author-name"
      }
    ],
    selectorsToIgnore: [".ads", ".sponsored"]
  }
};
```

### Customizing Prompts

Edit `src/prompts.js` to customize AI behavior per site:

```javascript
export const prompts = {
  yoursite: "Provide insightful commentary on this post..."
};
```

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

MIT License - feel free to use and modify as needed.

## Credits

Built with:
- Google Gemini AI (gemini-2.5-pro)
- esbuild for bundling
- Outfit font family
