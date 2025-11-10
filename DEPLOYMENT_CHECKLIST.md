# Google Cloud Deployment Checklist

Follow these steps to deploy your app to Google Cloud:

## ✅ Pre-Deployment Checklist

- [ ] **Google Cloud Account Created**
  - Sign up at: https://cloud.google.com/
  - Enable billing (required, but has free tier)

- [ ] **Google Cloud SDK Installed**
  - macOS: `brew install --cask google-cloud-sdk`
  - Windows/Linux: https://cloud.google.com/sdk/docs/install
  - Verify: `gcloud --version`

- [ ] **Create a Google Cloud Project**
  - Go to: https://console.cloud.google.com/
  - Click "Select a project" → "New Project"
  - Name it (e.g., "people-comment-moderation")
  - Note your PROJECT_ID

---

## 🚀 Deployment Steps

### Step 1: Login to Google Cloud
```bash
gcloud auth login
```

### Step 2: Set Your Project
```bash
gcloud config set project YOUR_PROJECT_ID
```
Replace `YOUR_PROJECT_ID` with your actual project ID.

### Step 3: Enable Required APIs
```bash
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
```

### Step 4: Deploy Using the Script (Easiest)
```bash
./deploy.sh
```

**OR** Deploy Manually:
```bash
gcloud run deploy people-comment-moderation \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 2 \
  --timeout 300 \
  --max-instances 10
```

### Step 5: Wait for Deployment
- First deployment takes 5-10 minutes (building Docker image)
- Subsequent deployments are faster (2-3 minutes)

### Step 6: Get Your App URL
After deployment, you'll see:
```
Service URL: https://people-comment-moderation-xxxxx-uc.a.run.app
```

---

## 🧪 Testing Your Deployment

1. **Open the URL** in your browser
2. **Upload a CSV** with People.com URLs
3. **Click "Analyze Comments"**
4. **Verify** the results appear correctly

---

## 💰 Cost Estimate

**Cloud Run Free Tier (per month):**
- 2 million requests
- 360,000 GB-seconds of memory
- 180,000 vCPU-seconds

**Expected Cost for Light Usage:** $0-5/month

---

## 📊 Monitoring Your App

### View Logs
```bash
gcloud run logs read people-comment-moderation --limit 50
```

### View in Console
https://console.cloud.google.com/run

### Check Service Status
```bash
gcloud run services describe people-comment-moderation --region us-central1
```

---

## 🔄 Updating Your App

After making code changes:

```bash
# Option 1: Use the script
./deploy.sh

# Option 2: Manual deploy
gcloud run deploy people-comment-moderation --source .
```

---

## ⚠️ Troubleshooting

### Issue: "Permission denied"
**Solution:**
```bash
gcloud auth login
gcloud auth application-default login
```

### Issue: "Billing not enabled"
**Solution:** Enable billing in Google Cloud Console:
https://console.cloud.google.com/billing

### Issue: "Deployment timeout"
**Solution:** This is normal for first deployment. Wait 10 minutes.

### Issue: "Puppeteer crashes"
**Solution:** Already configured! The Dockerfile includes all required dependencies.

---

## 🎯 Quick Commands Reference

```bash
# Login
gcloud auth login

# Set project
gcloud config set project YOUR_PROJECT_ID

# Deploy
./deploy.sh

# View logs
gcloud run logs read people-comment-moderation --limit 50

# Get URL
gcloud run services describe people-comment-moderation \
  --region us-central1 \
  --format 'value(status.url)'

# Delete service (if needed)
gcloud run services delete people-comment-moderation --region us-central1
```

---

## ✨ You're Ready!

Everything is configured and ready to deploy. Just follow the steps above! 🚀

**Estimated Time:** 15-20 minutes for first deployment

