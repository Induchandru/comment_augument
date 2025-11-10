# Testing Guide - Comment Moderation Tool

## ✅ Current Status

**The application IS working!** Based on server logs, the scraper successfully:
- Launches Puppeteer browser
- Navigates to PEOPLE.com articles  
- Extracts comments
- Classifies them based on keywords

## 🧪 How to Test

### Step 1: Access the Application
Open your browser and go to: **`http://localhost:3000`**

### Step 2: Test with These URLs

Try these PEOPLE.com article URLs (paste one per line):

```
https://people.com/royals/kate-middleton-prince-william-latest-news/
https://people.com/movies/dwayne-johnson-says-hes-done-feuding-with-vin-diesel/
https://people.com/health/kate-middleton-cancer-update/
```

### Step 3: Click "Analyze Comments"

Watch for:
1. **Progress Bar** - Shows real-time progress
2. **Statistics** - Total URLs, Warranted Comments, Total Comments
3. **Results Table** - All comments with classifications

## 🔍 What to Look For

### Success Indicators:
- ✅ Progress bar moves from 0% to 100%
- ✅ Statistics update with numbers
- ✅ Table shows comments with "Does Warrant" or "Does Not Warrant" badges
- ✅ You can filter by tabs (Warranted / All / Not Warranted)
- ✅ Export buttons work (PDF/CSV)

### Possible Outcomes:

1. **"Page Not Found"** - The URL returns a 404 error
2. **"No comments"** - The article has no comments section
3. **Actual Comments** - Comments are extracted and classified
4. **"Error: ..."** - Something went wrong (see troubleshooting)

## 📊 Classification Logic

Comments are marked as **"Does Warrant"** if they contain:

### Questions
- Any comment ending with `?`

### Keywords
- `recommend`, `what are the`, `which product`, `can you suggest`
- `spam`, `error`, `mistake`, `typo`
- `help`, `guide`, `support`
- `stupid`, `rethink`, `throw`

### Mentions
- `@people`
- `people.com` or `people` (as a word)

### Special Phrases
- `release the epstein files`
- `fake botox`

## 🐛 Troubleshooting

### Issue: "Connection error. Please try again"

**Cause:** The SSE connection failed or Puppeteer crashed

**Solutions:**
1. Refresh the page (`http://localhost:3000`)
2. Check if server is running (look for "🚀 Server running on http://localhost:3000")
3. Try with a different URL
4. Check server logs in terminal for errors

### Issue: No results showing

**Cause:** The article might not have comments

**Solutions:**
1. Try a different PEOPLE.com article
2. Look for articles with high engagement (celebrity news, royal family, etc.)
3. Check the "All Comments" tab to see if anything was scraped

### Issue: Only seeing "Error" classification

**Cause:** Puppeteer is having trouble navigating

**Solutions:**
1. The URL might be invalid
2. PEOPLE.com might be blocking automated access
3. Network connectivity issues

## 📝 Server Logs

To see what's happening behind the scenes, check your terminal where you ran `npm start`.

You should see logs like:
```
🚀 Launching browser...
✅ Browser launched successfully
📄 Processing 1/3: https://people.com/...
📄 Processing 2/3: https://people.com/...
📄 Processing 3/3: https://people.com/...
✅ All URLs processed
```

## 🎯 Expected Behavior

### For an article WITH comments:
1. Browser launches
2. Navigates to URL
3. Finds comment counter
4. Clicks comment link
5. Waits for comments to load
6. Clicks "Load more" if available
7. Expands "Show older replies"
8. Extracts all comment text
9. Classifies each comment
10. Returns results to frontend

### For an article WITHOUT comments:
1. Browser launches
2. Navigates to URL
3. Finds "Leave a comment" link
4. Returns "No comments"

### For a 404 page:
1. Browser launches
2. Navigates to URL
3. Detects 404 heading
4. Returns "Page Not Found"

## 💡 Tips for Best Results

1. **Use recent articles** - Older articles might have different HTML structure
2. **Try celebrity/royal news** - These tend to have more comments
3. **Test with 2-3 URLs first** - Don't overwhelm with 50 URLs initially
4. **Watch the terminal** - Server logs show what's happening
5. **Be patient** - Each URL takes 10-30 seconds to scrape

## 🚀 Next Steps

Once you confirm it's working:
1. Test with more URLs
2. Verify classification accuracy
3. Test export features (PDF/CSV)
4. Consider deployment to GCP

## ❓ Still Having Issues?

Check:
1. Is the server running? (`http://localhost:3000` should load)
2. Are you using valid PEOPLE.com URLs?
3. Do you have internet connection?
4. Check terminal for error messages

The application is working - the key is testing with the right URLs and understanding what each result means!

