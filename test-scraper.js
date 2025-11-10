// Quick test script to verify scraping works
const puppeteer = require("puppeteer");

async function testScrape() {
  console.log("🧪 Testing PEOPLE.com comment scraper...\n");
  
  const testUrl = "https://people.com/politics/donald-trump-jr-fiancee-bettina-anderson-shares-first-photo-of-baby-daughter/";
  
  let browser;
  try {
    console.log("🚀 Launching browser...");
    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    
    const page = await browser.newPage();
    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    );
    
    console.log(`📄 Navigating to: ${testUrl}\n`);
    await page.goto(testUrl, { waitUntil: "domcontentloaded", timeout: 15000 });
    
    // Check for 404
    const notFound = await page.$("h2.mntl-not-found-content__heading.text-headline-400");
    if (notFound) {
      console.log("❌ Page not found (404)");
      return;
    }
    
    // Get comment count
    const commentNumber = await page
      .$eval(".comment-counter__number", (el) => el.innerText.trim())
      .catch(() => null);
    console.log(`💬 Comment count on page: ${commentNumber || "Not found"}`);
    
    // Check for comment link
    const commentLink = await page.$(".mntl-comment-counter__link");
    if (!commentLink) {
      console.log("❌ No comment link found");
      return;
    }
    
    const linkText = await page.evaluate((el) => el.innerText.trim(), commentLink);
    console.log(`🔗 Comment link text: "${linkText}"`);
    
    if (linkText.toLowerCase() === "leave a comment") {
      console.log("ℹ️  No comments on this article");
      return;
    }
    
    // Click to load comments
    console.log("🖱️  Clicking comment link...");
    await commentLink.click();
    
    // Wait for comments to load
    try {
      await page.waitForSelector(
        "div.vf-content-text.vf-comment__content-editor, div.vf-comment__content",
        { timeout: 10000 }
      );
      console.log("✅ Comments loaded!");
    } catch {
      console.log("⏱️  Timeout waiting for comments");
      return;
    }
    
    // Extract comments
    const comments = await page.$$eval(
      "div.vf-content-text.vf-comment__content-editor, div.vf-comment__content",
      (ps) => ps.map((p) => p.innerText.trim()).filter(Boolean)
    );
    
    console.log(`\n📊 Found ${comments.length} comments\n`);
    
    if (comments.length > 0) {
      console.log("First 3 comments:");
      comments.slice(0, 3).forEach((comment, i) => {
        console.log(`\n${i + 1}. ${comment.substring(0, 100)}${comment.length > 100 ? "..." : ""}`);
      });
    }
    
    console.log("\n✅ Test completed successfully!");
    
  } catch (err) {
    console.error("❌ Error:", err.message);
  } finally {
    if (browser) await browser.close();
  }
}

testScrape();

