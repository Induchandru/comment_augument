const express = require("express");
const puppeteer = require("puppeteer");
const PDFDocument = require("pdfkit");
const { Parser } = require("json2csv");

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files with no-cache headers for development
app.use(express.static("public", {
  setHeaders: (res, path) => {
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
  }
}));
app.use(express.json());

// -----------------------------
// Classification Logic
// -----------------------------
function classifyComment(text) {
  const c = text.toLowerCase();
  const hasPeopleWord = /\bpeople\b/.test(c);
  const hasPeopleDomain = /\b(?:https?:\/\/)?(?:www\.)?people\.com\b/.test(c);

  if (
    c.includes("recommend") ||
    c.includes("what are the") ||
    c.includes("which product") ||
    c.includes("can you suggest") ||
    c.includes("release the epstein files") ||
    c.includes("spam") ||
    c.includes("error") ||
    c.includes("mistake") ||
    c.includes("fake botox") ||
    c.includes("typo") ||
    c.includes("help") ||
    c.includes("guide") ||
    c.includes("support") ||
    c.includes("@people") ||
    c.includes("stupid") ||
    c.includes("rethink") ||
    c.includes("throw") ||
    hasPeopleWord ||
    hasPeopleDomain ||
    c.endsWith("?")
  )
    return "Does Warrant";

  return "Does Not Warrant";
}

// Helper delay
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// -----------------------------
// Scrape One Article
// -----------------------------
async function scrapeOne(page, url) {
  try {
    // Navigate with retry logic
    let retries = 3;
    let lastError;

    while (retries > 0) {
      try {
        await page.goto(url, {
          waitUntil: "domcontentloaded",
          timeout: 20000
        });
        break; // Success, exit retry loop
      } catch (err) {
        lastError = err;
        retries--;
        if (retries === 0) throw err;
        console.log(`⚠️ Retry navigation (${3 - retries}/3)...`);
        await delay(2000);
      }
    }

    // Step 1: Page not found
    const notFound = await page.$("h2.mntl-not-found-content__heading.text-headline-400");
    if (notFound) {
      return {
        url,
        commentCount: null, // No comment count for 404 pages
        comments: [{ comment: "Page Not Found", classification: "Page Not Found" }],
      };
    }

    // Step 2: Get comment count - check if it exists and has a valid number
    const commentNumber = await page
      .$eval(".comment-counter__number", (el) => el.innerText.trim())
      .catch(() => null);

    let commentCount = null;
    if (commentNumber && /^\d+$/.test(commentNumber)) {
      commentCount = parseInt(commentNumber, 10);
    }

    // Step 3: Comment link check
    const commentLink = await page.$(".mntl-comment-counter__link");
    if (!commentLink) {
      return {
        url,
        commentCount: null, // No comment count element found
        comments: [{ comment: "No comments", classification: "No comments" }],
      };
    }

    const linkText = await page.evaluate((el) => el.innerText.trim(), commentLink);
    if (linkText.toLowerCase() === "leave a comment") {
      return {
        url,
        commentCount: null, // No actual comments
        comments: [{ comment: "No comments", classification: "No comments" }],
      };
    }

    // Step 4: Click and dynamically wait for comments (up to 8s max)
    await commentLink.click();
    try {
      await page.waitForSelector(
        "div.vf-content-text.vf-comment__content-editor, div.vf-comment__content",
        { timeout: 8000 }
      );
    } catch {
      return {
        url,
        commentCount: null, // No comment count for failed load
        comments: [{ comment: "No comments", classification: "No comments" }],
      };
    }

    // Step 5: Load more comments if button exists (limited attempts)
    let loadMoreAttempts = 0;
    const maxLoadMore = 3; // Limit to 3 clicks to prevent timeout

    while (loadMoreAttempts < maxLoadMore) {
      const loadMoreBtn = await page.$("button.vf-load-more__button");
      if (loadMoreBtn) {
        try {
          await loadMoreBtn.click();
          await delay(1000);
          loadMoreAttempts++;
        } catch {
          break;
        }
      } else {
        break;
      }
    }

    // Step 6: Click ALL "Show older replies" buttons repeatedly until none remain
    let olderRepliesRounds = 0;
    const maxOlderRepliesRounds = 10; // Maximum rounds to prevent infinite loops
    let totalOlderRepliesClicked = 0;

    while (olderRepliesRounds < maxOlderRepliesRounds) {
      try {
        const olderReplySpans = await page.$$("span.vf-label.vf-label-upper");
        let clickedInThisRound = 0;

        // Click ALL "Show older replies" buttons in this round
        for (const span of olderReplySpans) {
          try {
            const text = await page.evaluate((el) => el.innerText.trim().toLowerCase(), span);

            if (text === "show older replies") {
              // Check if button is visible and clickable
              const isVisible = await page.evaluate((el) => {
                const rect = el.getBoundingClientRect();
                return rect.width > 0 && rect.height > 0;
              }, span);

              if (isVisible) {
                await page.evaluate((el) => el.click(), span);
                await delay(1000); // Wait for replies to load
                clickedInThisRound++;
                totalOlderRepliesClicked++;
              }
            }
          } catch (err) {
            // Skip this span if error
            continue;
          }
        }

        if (clickedInThisRound === 0) break; // No more buttons found, exit loop
        olderRepliesRounds++;
        await delay(500); // Brief pause between rounds
      } catch {
        break;
      }
    }

    if (totalOlderRepliesClicked > 0) {
      console.log(`   ✅ Expanded ${totalOlderRepliesClicked} "Show older replies" buttons in ${olderRepliesRounds} rounds`);
    }

    // Step 7: Extract comments (includes replies)
    const comments = await page.$$eval(
      "div.vf-content-text.vf-comment__content-editor, div.vf-comment__content",
      (ps) => ps.map((p) => p.innerText.trim()).filter(Boolean)
    );

    if (comments.length > 0) {
      return {
        url,
        commentCount,
        comments: comments.map((comment) => ({
          comment,
          classification: classifyComment(comment),
        })),
      };
    } else {
      return {
        url,
        commentCount: null, // No comments found
        comments: [{ comment: "No comments", classification: "No comments" }],
      };
    }
  } catch (err) {
    console.error(`Error scraping ${url}:`, err.message);
    return {
      url,
      commentCount: null, // Error occurred
      comments: [{ comment: `Error: ${err.message}`, classification: "Error" }],
    };
  }
}

// -----------------------------
// SSE Streaming Endpoint
// -----------------------------
app.get("/progress-comments", async (req, res) => {
  const urls = req.query.urls ? req.query.urls.split(",") : [];
  if (!urls.length) return res.status(400).end("No URLs provided");

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  // Keep connection alive
  const keepAliveInterval = setInterval(() => {
    res.write(": keepalive\n\n");
  }, 15000);

  // Track execution time
  const startTime = Date.now();

  let browser, page;
  try {
    console.log("🚀 Launching browser...");

    // Send initial status
    res.write(`data: ${JSON.stringify({ status: "Launching browser..." })}\n\n`);

    browser = await puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage"
      ],
      ignoreHTTPSErrors: true,
      timeout: 60000
    });

    console.log("✅ Browser launched successfully");
    page = await browser.newPage();
    page.setDefaultNavigationTimeout(25000);
    page.setDefaultTimeout(25000);
    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    );

    res.write(`data: ${JSON.stringify({ status: "Browser ready, starting scrape..." })}\n\n`);

    let count = 0;
    for (const url of urls) {
      count++;
      console.log(`📄 Processing ${count}/${urls.length}: ${url}`);

      try {
        const result = await scrapeOne(page, url);
        res.write(`data: ${JSON.stringify({ progress: count, total: urls.length, result })}\n\n`);
      } catch (err) {
        console.error(`❌ Error processing ${url}:`, err.message);
        const errorResult = {
          url,
          commentCount: null,
          comments: [{ comment: `Error: ${err.message}`, classification: "Error" }]
        };
        res.write(`data: ${JSON.stringify({ progress: count, total: urls.length, result: errorResult })}\n\n`);
      }
    }

    // Calculate execution time
    const endTime = Date.now();
    const executionTime = ((endTime - startTime) / 1000).toFixed(2); // in seconds

    console.log(`✅ All URLs processed in ${executionTime}s`);

    // Send execution time
    res.write(`data: ${JSON.stringify({ executionTime })}\n\n`);
  } catch (err) {
    console.error("❌ Fatal Error:", err.message);
    res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
  } finally {
    clearInterval(keepAliveInterval);

    if (page) {
      await page.close().catch(e => console.error("Error closing page:", e));
    }
    if (browser) {
      await browser.close().catch(e => console.error("Error closing browser:", e));
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  }
});

// -----------------------------
// PDF Export Endpoint
// -----------------------------
app.post("/export-pdf", (req, res) => {
  const { data } = req.body;
  if (!data || !Array.isArray(data)) {
    return res.status(400).send("Invalid data");
  }

  const doc = new PDFDocument({ margin: 30, size: 'A4' });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", 'attachment; filename="warranted_comments.pdf"');
  doc.pipe(res);

  // Title
  doc.fontSize(18).text("Warranted Comments Report", { align: "center" });
  doc.moveDown(1.5);

  // Table setup
  const tableTop = doc.y;
  const colWidths = { sno: 40, url: 200, comment: 280 };
  const rowHeight = 20;
  let currentY = tableTop;

  // Helper function to draw table cell
  function drawCell(x, y, width, height, text, options = {}) {
    doc.rect(x, y, width, height).stroke();
    doc.fontSize(options.fontSize || 9)
       .font(options.bold ? 'Helvetica-Bold' : 'Helvetica')
       .text(text, x + 5, y + 5, {
         width: width - 10,
         height: height - 10,
         align: options.align || 'left'
       });
  }

  // Draw table header
  drawCell(30, currentY, colWidths.sno, rowHeight, 'Si.No', { bold: true, fontSize: 10, align: 'center' });
  drawCell(70, currentY, colWidths.url, rowHeight, 'URL', { bold: true, fontSize: 10 });
  drawCell(270, currentY, colWidths.comment, rowHeight, 'Comments', { bold: true, fontSize: 10 });

  currentY += rowHeight;

  // Draw table rows
  data.forEach((item, index) => {
    // Check if we need a new page
    if (currentY > 700) {
      doc.addPage();
      currentY = 50;

      // Redraw header on new page
      drawCell(30, currentY, colWidths.sno, rowHeight, 'Si.No', { bold: true, fontSize: 10, align: 'center' });
      drawCell(70, currentY, colWidths.url, rowHeight, 'URL', { bold: true, fontSize: 10 });
      drawCell(270, currentY, colWidths.comment, rowHeight, 'Comments', { bold: true, fontSize: 10 });
      currentY += rowHeight;
    }

    // Calculate row height based on comment length
    const commentLines = Math.ceil(item.comment.length / 50);
    const dynamicHeight = Math.max(rowHeight, commentLines * 12);

    // Draw cells
    drawCell(30, currentY, colWidths.sno, dynamicHeight, String(index + 1), { align: 'center' });
    drawCell(70, currentY, colWidths.url, dynamicHeight, item.url);
    drawCell(270, currentY, colWidths.comment, dynamicHeight, item.comment);

    currentY += dynamicHeight;
  });

  doc.end();
});

// -----------------------------
// CSV Export Endpoint
// -----------------------------
app.post("/export-csv", (req, res) => {
  const { data } = req.body;
  if (!data || !Array.isArray(data)) {
    return res.status(400).send("Invalid data");
  }

  try {
    // Extract unique URLs only (no quotes, just plain URLs)
    const uniqueUrls = [...new Set(data.map(item => item.url))];

    // Create CSV manually without quotes
    const csvContent = uniqueUrls.join('\n');

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", 'attachment; filename="warranted_comments.csv"');
    res.send(csvContent);
  } catch (err) {
    res.status(500).send("Error generating CSV");
  }
});

// -----------------------------
// Start Server
// -----------------------------
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

