# PEOPLE Magazine - Comment Moderation Tool

A powerful web application for analyzing and moderating comments from PEOPLE.com articles.

## Features

- 🔍 **Web Scraping**: Extracts comments from PEOPLE.com articles using Puppeteer
- 🤖 **Smart Classification**: Automatically categorizes comments as "Does Warrant" or "Does Not Warrant"
- ⚡ **Batch Processing**: Handle up to 50 URLs simultaneously
- 📊 **Real-time Progress**: Server-Sent Events (SSE) for live updates
- 📄 **Export Options**: Generate PDF and CSV reports
- 🎨 **Modern UI**: Clean, responsive interface
- 🚀 **Production Ready**: Optimized for deployment on GCP

## Tech Stack

- **Backend**: Node.js + Express
- **Scraping**: Puppeteer
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Deployment**: Docker + Google Cloud Platform

## Installation

### Local Development

1. **Clone the repository**
```bash
git clone <repository-url>
cd Comment_augument
```

2. **Install dependencies**
```bash
npm install
```

3. **Start the server**
```bash
npm start
```

4. **Open in browser**
```
http://localhost:8080
```

### Development Mode (with auto-reload)
```bash
npm run dev
```

## Usage

1. **Enter URLs**: Paste PEOPLE.com article URLs (one per line, max 50)
2. **Analyze**: Click "Analyze Comments" to start processing
3. **View Results**: See real-time progress and classified comments
4. **Filter**: Toggle between "Warranted", "All", and "Not Warranted" comments
5. **Export**: Download results as PDF or CSV

## Classification Keywords

Comments are classified as "Does Warrant" if they contain:
- Questions (ending with `?`)
- Keywords: `recommend`, `what are the`, `which product`, `can you suggest`
- Spam indicators: `spam`, `error`, `mistake`, `typo`
- Help requests: `help`, `guide`, `support`
- Mentions: `@people`, references to `people.com`
- Negative sentiment: `stupid`, `rethink`, `throw`
- Special cases: `release the epstein files`, `fake botox`

## Deployment

### Docker

1. **Build the image**
```bash
docker build -t people-comment-tool .
```

2. **Run the container**
```bash
docker run -p 8080:8080 people-comment-tool
```

### Google Cloud Platform (App Engine)

1. **Install Google Cloud SDK**
```bash
# Follow: https://cloud.google.com/sdk/docs/install
```

2. **Initialize GCP project**
```bash
gcloud init
gcloud app create
```

3. **Deploy**
```bash
gcloud app deploy
```

4. **View the app**
```bash
gcloud app browse
```

## Project Structure

```
Comment_augument/
├── server.js           # Main Express server
├── index.html          # Web interface
├── public/
│   ├── script.js       # Frontend logic
│   └── styles.css      # Styling
├── package.json        # Dependencies
├── Dockerfile          # Docker configuration
├── app.yaml            # GCP App Engine config
└── README.md           # Documentation
```

## API Endpoints

### GET `/progress-comments`
Server-Sent Events endpoint for real-time comment analysis.

**Query Parameters:**
- `urls` (string): Comma-separated list of URLs

**Response:** SSE stream with progress updates

### POST `/export-pdf`
Export warranted comments as PDF.

**Body:**
```json
{
  "data": [
    {
      "url": "https://...",
      "comment": "...",
      "classification": "Does Warrant"
    }
  ]
}
```

### POST `/export-csv`
Export warranted comments as CSV.

**Body:** Same as `/export-pdf`

## Performance Optimization

- **Browser Reuse**: Single Puppeteer instance per batch
- **Smart Loading**: Detects when all comments are loaded
- **Concurrent Processing**: Handles multiple URLs efficiently
- **Memory Management**: Proper cleanup of browser resources

## Troubleshooting

### Puppeteer Issues
If Puppeteer fails to launch:
```bash
# Install Chrome dependencies (Linux)
sudo apt-get install -y chromium-browser
```

### Port Already in Use
Change the port in `server.js`:
```javascript
const PORT = process.env.PORT || 3000;
```

### Memory Issues
Reduce batch size or increase Node memory:
```bash
node --max-old-space-size=4096 server.js
```

## License

MIT

## Support

For issues or questions, please contact the development team.

