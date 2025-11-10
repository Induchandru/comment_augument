// Global state
let allResults = [];
let currentFilter = "warranted";
let executionTime = 0;

// DOM Elements
const urlInput = document.getElementById("urlInput");
const urlCounter = document.getElementById("urlCounter");
const analyzeBtn = document.getElementById("analyzeBtn");
const clearBtn = document.getElementById("clearBtn");
const progressSection = document.getElementById("progressSection");
const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");
const resultsSection = document.getElementById("resultsSection");
const resultsBody = document.getElementById("resultsBody");
const totalUrls = document.getElementById("totalUrls");
const warrantedCount = document.getElementById("warrantedCount");
const totalComments = document.getElementById("totalComments");
const executionTimeEl = document.getElementById("executionTime");
const exportPdfBtn = document.getElementById("exportPdfBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const tabBtns = document.querySelectorAll(".tab-btn");

// Event Listeners
analyzeBtn.addEventListener("click", startAnalysis);
clearBtn.addEventListener("click", clearAll);
exportPdfBtn.addEventListener("click", exportPDF);
exportCsvBtn.addEventListener("click", exportCSV);
urlInput.addEventListener("input", updateUrlCounter);

tabBtns.forEach((btn) => {
  btn.addEventListener("click", (e) => {
    tabBtns.forEach((b) => b.classList.remove("active"));
    e.target.classList.add("active");
    currentFilter = e.target.dataset.filter;
    renderResults();
  });
});

// Update URL counter
function updateUrlCounter() {
  const urls = urlInput.value
    .split("\n")
    .map((u) => u.trim())
    .filter((u) => u.length > 0);

  const uniqueUrls = [...new Set(urls)];
  const duplicateCount = urls.length - uniqueUrls.length;

  if (urls.length === 0) {
    urlCounter.textContent = "0 URLs entered";
    urlCounter.className = "url-counter";
  } else if (urls.length > 50) {
    urlCounter.textContent = `⚠️ ${urls.length} URLs (Maximum 50 allowed)`;
    urlCounter.className = "url-counter error";
  } else if (duplicateCount > 0) {
    urlCounter.textContent = `⚠️ ${urls.length} URLs (${duplicateCount} duplicate${duplicateCount > 1 ? 's' : ''})`;
    urlCounter.className = "url-counter warning";
  } else {
    urlCounter.textContent = `✅ ${urls.length} URL${urls.length > 1 ? 's' : ''} entered`;
    urlCounter.className = "url-counter success";
  }
}

// Clear all data
function clearAll() {
  urlInput.value = "";
  allResults = [];
  progressSection.classList.add("hidden");
  resultsSection.classList.add("hidden");
  analyzeBtn.disabled = false;
  updateUrlCounter();
}

// Start analysis
async function startAnalysis() {
  const urls = urlInput.value
    .split("\n")
    .map((u) => u.trim())
    .filter((u) => u.length > 0);

  if (urls.length === 0) {
    alert("⚠️ Please enter at least one URL");
    return;
  }

  if (urls.length > 50) {
    alert(`⚠️ Maximum 50 URLs allowed!\n\nYou entered ${urls.length} URLs. Please remove ${urls.length - 50} URL(s).`);
    return;
  }

  // Check for duplicate URLs
  const uniqueUrls = [...new Set(urls)];
  const duplicateCount = urls.length - uniqueUrls.length;

  if (duplicateCount > 0) {
    const proceed = confirm(
      `⚠️ Duplicate URLs Detected!\n\n` +
      `You have ${duplicateCount} duplicate URL(s).\n\n` +
      `Total URLs: ${urls.length}\n` +
      `Unique URLs: ${uniqueUrls.length}\n\n` +
      `Do you want to proceed with only the unique URLs?`
    );

    if (!proceed) {
      return;
    }

    // Update the textarea with unique URLs only
    urlInput.value = uniqueUrls.join("\n");

    // Show success message
    alert(`✅ Removed ${duplicateCount} duplicate(s).\n\nProceeding with ${uniqueUrls.length} unique URL(s).`);
  }

  // Use unique URLs for processing
  const finalUrls = duplicateCount > 0 ? uniqueUrls : urls;

  // Reset state
  allResults = [];
  analyzeBtn.disabled = true;
  progressSection.classList.remove("hidden");
  resultsSection.classList.add("hidden");
  progressFill.style.width = "0%";
  progressText.textContent = `0 / ${finalUrls.length} URLs processed`;

  // Start SSE connection
  const urlParams = new URLSearchParams({ urls: finalUrls.join(",") });
  const eventSource = new EventSource(`/progress-comments?${urlParams}`);

  eventSource.onmessage = (event) => {
    const data = JSON.parse(event.data);

    if (data.error) {
      alert(`Error: ${data.error}`);
      eventSource.close();
      analyzeBtn.disabled = false;
      return;
    }

    if (data.executionTime) {
      executionTime = data.executionTime;
    }

    if (data.done) {
      eventSource.close();
      analyzeBtn.disabled = false;
      progressSection.classList.add("hidden");
      resultsSection.classList.remove("hidden");
      updateStats();
      renderResults();
      return;
    }

    if (data.result) {
      // Add result to global state
      data.result.comments.forEach((c) => {
        allResults.push({
          url: data.result.url,
          comment: c.comment,
          classification: c.classification,
          commentCount: data.result.commentCount, // Store comment count
        });
      });

      // Update progress
      const percent = (data.progress / data.total) * 100;
      progressFill.style.width = `${percent}%`;
      progressText.textContent = `${data.progress} / ${data.total} URLs processed`;
    }
  };

  eventSource.onerror = () => {
    eventSource.close();
    alert("Connection error. Please try again.");
    analyzeBtn.disabled = false;
  };
}

// Update statistics
function updateStats() {
  const warranted = allResults.filter((r) => r.classification === "Does Warrant");
  totalUrls.textContent = new Set(allResults.map((r) => r.url)).size;
  warrantedCount.textContent = warranted.length;
  totalComments.textContent = allResults.length;
  executionTimeEl.textContent = executionTime;
}

// Render results based on current filter
function renderResults() {
  let filtered = [];

  if (currentFilter === "warranted") {
    filtered = allResults.filter((r) => r.classification === "Does Warrant");
  } else if (currentFilter === "not-warranted") {
    filtered = allResults.filter((r) => r.classification === "Does Not Warrant");
  } else if (currentFilter === "no-comments") {
    filtered = allResults.filter((r) =>
      r.classification === "No comments" ||
      r.classification === "Page Not Found" ||
      r.classification === "Error"
    );
  } else {
    filtered = allResults;
  }

  resultsBody.innerHTML = "";

  if (filtered.length === 0) {
    resultsBody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; padding: 2rem; color: #666;">
          No comments found for this filter
        </td>
      </tr>
    `;
    return;
  }

  // Group comments by URL
  const groupedByUrl = {};
  filtered.forEach((item) => {
    if (!groupedByUrl[item.url]) {
      groupedByUrl[item.url] = [];
    }
    groupedByUrl[item.url].push(item);
  });

  // Render grouped results
  Object.keys(groupedByUrl).forEach((url) => {
    const comments = groupedByUrl[url];
    const totalComments = comments.length;
    const displayComments = comments.slice(0, 5); // Show only first 5
    const hasMore = totalComments > 5;
    const totalRows = displayComments.length + (hasMore ? 1 : 0);

    // Get the actual comment count from the first comment (from server)
    const actualCommentCount = displayComments[0].commentCount;

    // Only show badge if commentCount is a valid number (not null)
    const commentBadge = (actualCommentCount !== null && actualCommentCount !== undefined)
      ? `<span class="comment-count-badge">${actualCommentCount}</span>`
      : '';

    // Create URL row with comment count
    const urlRow = document.createElement("tr");
    urlRow.className = "url-group-header";

    urlRow.innerHTML = `
      <td rowspan="${totalRows}" class="url-cell-grouped">
        <div class="url-header">
          <a href="${url}" target="_blank" rel="noopener noreferrer" class="url-link">
            ${url}
          </a>
          ${commentBadge}
        </div>
      </td>
      <td class="comment-cell">${escapeHtml(displayComments[0].comment)}</td>
      <td class="classification-cell">
        <span class="badge ${displayComments[0].classification === "Does Warrant" ? "warranted" : displayComments[0].classification === "Does Not Warrant" ? "not-warranted" : "other"}">${displayComments[0].classification}</span>
      </td>
    `;
    resultsBody.appendChild(urlRow);

    // Render remaining comments (2-5)
    for (let i = 1; i < displayComments.length; i++) {
      const item = displayComments[i];
      const commentRow = document.createElement("tr");
      commentRow.className = "comment-row";

      const classColor =
        item.classification === "Does Warrant" ? "warranted" :
        item.classification === "Does Not Warrant" ? "not-warranted" :
        "other";

      commentRow.innerHTML = `
        <td class="comment-cell">${escapeHtml(item.comment)}</td>
        <td class="classification-cell">
          <span class="badge ${classColor}">${item.classification}</span>
        </td>
      `;
      resultsBody.appendChild(commentRow);
    }

    // Add "view more" row if there are more than 5 comments
    if (hasMore) {
      const moreRow = document.createElement("tr");
      moreRow.className = "view-more-row";
      moreRow.innerHTML = `
        <td colspan="2" class="view-more-cell">
          <a href="${url}" target="_blank" rel="noopener noreferrer" class="view-more-link">
            + ${totalComments - 5} more comment${totalComments - 5 > 1 ? 's' : ''} - view on article
          </a>
        </td>
      `;
      resultsBody.appendChild(moreRow);
    }
  });
}

// Export to PDF
async function exportPDF() {
  const warranted = allResults.filter((r) => r.classification === "Does Warrant");
  
  if (warranted.length === 0) {
    alert("No warranted comments to export");
    return;
  }

  try {
    const response = await fetch("/export-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: warranted }),
    });

    if (!response.ok) throw new Error("Export failed");

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "warranted_comments.pdf";
    a.click();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    alert("Failed to export PDF: " + err.message);
  }
}

// Export to CSV
async function exportCSV() {
  const warranted = allResults.filter((r) => r.classification === "Does Warrant");
  
  if (warranted.length === 0) {
    alert("No warranted comments to export");
    return;
  }

  try {
    const response = await fetch("/export-csv", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: warranted }),
    });

    if (!response.ok) throw new Error("Export failed");

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "warranted_comments.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    alert("Failed to export CSV: " + err.message);
  }
}

// Utility functions
function truncateUrl(url) {
  if (url.length > 50) {
    return url.substring(0, 47) + "...";
  }
  return url;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

