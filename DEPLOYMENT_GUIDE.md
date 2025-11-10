# Google Cloud Deployment Guide

This guide will help you deploy the People Comment Moderation app to Google Cloud Platform.

## Prerequisites

1. **Google Cloud Account**: Sign up at https://cloud.google.com/
2. **Google Cloud SDK**: Install the `gcloud` CLI tool
3. **Billing Enabled**: You need to enable billing (but there's a free tier)

---

## Option 1: Deploy to Google Cloud Run (Recommended)

Cloud Run is serverless, cost-effective, and scales automatically.

### Step 1: Install Google Cloud SDK

**macOS:**
```bash
brew install --cask google-cloud-sdk
```

**Windows/Linux:**
Download from: https://cloud.google.com/sdk/docs/install

### Step 2: Initialize gcloud

```bash
# Login to your Google account
gcloud auth login

# Set your project (create one if needed)
gcloud config set project YOUR_PROJECT_ID

# Enable required APIs
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
```

### Step 3: Deploy to Cloud Run

```bash
# Build and deploy in one command
gcloud run deploy people-comment-moderation \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 2 \
  --timeout 300 \
  --max-instances 10 \
  --port 8080

# Note: The build process will use the Dockerfile automatically
```

### Step 4: Access Your App

After deployment, you'll get a URL like:
```
https://people-comment-moderation-xxxxx-uc.a.run.app
```

---

## Option 2: Deploy to Google App Engine

App Engine is a fully managed platform (easier but less flexible than Cloud Run).

### Step 1: Initialize gcloud (same as above)

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
```

### Step 2: Deploy to App Engine

```bash
# Deploy using app.yaml
gcloud app deploy

# When prompted, select a region (e.g., us-central)
```

### Step 3: Access Your App

```bash
# Open the deployed app in browser
gcloud app browse
```

Your app will be available at:
```
https://YOUR_PROJECT_ID.appspot.com
```

---

## Important Notes for Puppeteer on Google Cloud

### Memory Requirements
- **Cloud Run**: Use at least 2GB memory (specified in deploy command)
- **App Engine**: Use F2 or higher instance class (already set in app.yaml)

### Puppeteer Configuration
The app is already configured to run Puppeteer in headless mode with the correct flags for Cloud environments.

---

## Cost Estimates

### Cloud Run (Recommended)
- **Free Tier**: 2 million requests/month, 360,000 GB-seconds/month
- **After Free Tier**: ~$0.00002400 per request (very cheap)
- **Estimated Cost**: $0-5/month for light usage

### App Engine
- **Free Tier**: 28 instance hours/day
- **After Free Tier**: ~$0.05-0.10/hour for F2 instances
- **Estimated Cost**: $5-20/month depending on usage

---

## Troubleshooting

### Issue: "Puppeteer fails to launch browser"
**Solution**: Make sure you're using at least 2GB memory in Cloud Run or F2 instance in App Engine.

### Issue: "Timeout errors"
**Solution**: Increase timeout in Cloud Run:
```bash
gcloud run services update people-comment-moderation --timeout 600
```

### Issue: "Out of memory"
**Solution**: Increase memory allocation:
```bash
gcloud run services update people-comment-moderation --memory 4Gi
```

---

## Monitoring & Logs

### View Logs (Cloud Run)
```bash
gcloud run logs read people-comment-moderation --limit 50
```

### View Logs (App Engine)
```bash
gcloud app logs tail -s default
```

### View in Console
- Cloud Run: https://console.cloud.google.com/run
- App Engine: https://console.cloud.google.com/appengine

---

## Environment Variables (Optional)

If you need to add environment variables:

**Cloud Run:**
```bash
gcloud run services update people-comment-moderation \
  --set-env-vars "NODE_ENV=production,OTHER_VAR=value"
```

**App Engine:**
Add to `app.yaml`:
```yaml
env_variables:
  NODE_ENV: 'production'
  OTHER_VAR: 'value'
```

---

## Updating Your Deployment

### Cloud Run
```bash
# Just run the deploy command again
gcloud run deploy people-comment-moderation --source .
```

### App Engine
```bash
# Deploy new version
gcloud app deploy
```

---

## Recommended: Cloud Run

I recommend **Cloud Run** because:
- ✅ Pay only when requests are being processed
- ✅ Scales to zero when not in use (saves money)
- ✅ Better for Puppeteer workloads
- ✅ More control over resources
- ✅ Easier to update and manage

---

## Quick Start Commands

```bash
# 1. Install gcloud CLI (if not installed)
brew install --cask google-cloud-sdk  # macOS

# 2. Login and setup
gcloud auth login
gcloud config set project YOUR_PROJECT_ID

# 3. Enable APIs
gcloud services enable run.googleapis.com cloudbuild.googleapis.com

# 4. Deploy to Cloud Run
gcloud run deploy people-comment-moderation \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 2 \
  --timeout 300 \
  --max-instances 10

# 5. Done! Your app is live 🚀
```

---

## Need Help?

- Google Cloud Run Docs: https://cloud.google.com/run/docs
- Google App Engine Docs: https://cloud.google.com/appengine/docs
- Puppeteer on Cloud Run: https://cloud.google.com/run/docs/tutorials/puppeteer

---

**Ready to deploy?** Follow the steps above and your app will be live in minutes! 🚀

