# Google Calendar OAuth Setup Guide

This guide will help you set up Google Calendar API integration for automatic calendar invites and Google Meet link generation.

## Prerequisites

- Firebase project (already configured)
- Access to Google Cloud Console
- Admin access to Firebase Console

---

## Step 1: Enable Google Calendar API

### 1.1 Go to Google Cloud Console

1. Visit [Google Cloud Console](https://console.cloud.google.com/)
2. Select your Firebase project: **skillshare-29d16**
3. If prompted, enable billing (required for some APIs, but Calendar API has generous free tier)

### 1.2 Enable Calendar API

1. In the left sidebar, go to **APIs & Services** → **Library**
2. Search for "Google Calendar API"
3. Click on **Google Calendar API**
4. Click **Enable** button

---

## Step 2: Configure OAuth Consent Screen

### 2.1 Set up Consent Screen

1. Go to **APIs & Services** → **OAuth consent screen**
2. Select **External** user type (or Internal if you have Google Workspace)
3. Click **Create**

### 2.2 Fill in App Information

**App Information:**
- App name: `SkillSwap`
- User support email: Your email
- App logo: (Optional) Upload your logo

**App Domain:**
- Application home page: `https://skillshare-29d16.firebaseapp.com`
- Privacy policy: `https://skillshare-29d16.firebaseapp.com/privacy`
- Terms of service: `https://skillshare-29d16.firebaseapp.com/terms`

**Developer contact information:**
- Your email address

Click **Save and Continue**

### 2.3 Add Scopes

1. Click **Add or Remove Scopes**
2. Search and select these scopes:
   - `https://www.googleapis.com/auth/calendar.events` (View and edit events)
   - `https://www.googleapis.com/auth/calendar.readonly` (Read calendar)
   - `.../auth/userinfo.email` (should already be selected)
   - `.../auth/userinfo.profile` (should already be selected)

3. Click **Update** → **Save and Continue**

### 2.4 Test Users (if External)

If you selected External user type:
1. Add test user emails who can use the calendar integration
2. Click **Save and Continue**

### 2.5 Summary

Review your settings and click **Back to Dashboard**

---

## Step 3: Configure Firebase Authentication

### 3.1 Update Firebase Auth Settings

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **skillshare-29d16**
3. Go to **Authentication** → **Sign-in method**
4. Click on **Google** provider
5. Make sure it's **Enabled**

### 3.2 Add Authorized Domains

1. In the same Authentication section, go to **Settings** tab
2. Scroll to **Authorized domains**
3. Add your domains:
   - `localhost` (for development)
   - `skillshare-29d16.firebaseapp.com` (Firebase hosting)
   - Your custom domain (if any)

---

## Step 4: Update OAuth Client Configuration

### 4.1 Get OAuth Client ID

1. Go back to Google Cloud Console
2. Navigate to **APIs & Services** → **Credentials**
3. You should see an OAuth 2.0 Client ID created by Firebase
4. Click on it to view details

### 4.2 Add Authorized Redirect URIs

Make sure these redirect URIs are listed:
- `https://skillshare-29d16.firebaseapp.com/__/auth/handler`
- `http://localhost/__/auth/handler`
- `http://localhost:5173/__/auth/handler` (Vite dev server)
- `http://localhost:8080/__/auth/handler`
- `http://localhost:8081/__/auth/handler`
- `http://localhost:8082/__/auth/handler`
- `http://localhost:8083/__/auth/handler`

Click **Save**

---

## Step 5: Update Your Code (Already Done! ✅)

The following code changes have been implemented:

### ✅ Firebase Configuration
- Added Calendar API scopes to Google provider in `firebase.ts`
- Scopes: `calendar.events` and `calendar.readonly`

### ✅ Calendar Service
- Improved OAuth token retrieval
- Added proper error handling for missing tokens
- Graceful fallback when OAuth isn't configured

### ✅ Schedule Dialog
- Already integrated with calendar service
- Auto-generates Google Meet links for video calls
- Sends calendar invites to both participants

---

## Step 6: Testing the Integration

### 6.1 Clear Browser Cache

1. Open DevTools (F12)
2. Go to Application tab
3. Clear storage for localhost
4. Close and reopen browser

### 6.2 Test Sign-In

1. Sign out from the app
2. Sign in again with Google
3. You should see a new permission prompt asking for Calendar access
4. Click **Allow**

### 6.3 Test Session Scheduling

1. Go to **Requests** page
2. Accept a request
3. Click **Schedule** on an accepted request
4. Fill in the session details
5. Click **Schedule Session**

Expected results:
- ✅ Session appears in Firebase `sessions` collection
- ✅ Session appears on your Schedule page
- ✅ Google Meet link is generated (if video call)
- ✅ Calendar invite is sent to both participants
- ✅ Event appears in your Google Calendar

---

## Troubleshooting

### Issue: "Access not configured" error

**Solution:**
1. Make sure Calendar API is enabled in Google Cloud Console
2. Wait 5-10 minutes for API to propagate
3. Try again

### Issue: "Invalid scope" error

**Solution:**
1. Verify scopes are correctly added in OAuth consent screen
2. Make sure Firebase config includes the calendar scopes
3. Sign out and sign in again to get new permissions

### Issue: No calendar invite received

**Solution:**
1. Check console logs for API errors
2. Verify OAuth token is being retrieved (check Network tab)
3. Make sure both users have valid email addresses
4. Check spam folder

### Issue: "Insufficient Permission" error

**Solution:**
1. Make sure user granted calendar permissions during sign-in
2. Sign out and sign in again
3. Check that scopes are requested in firebase.ts

### Issue: Permission prompt doesn't show

**Solution:**
1. Clear browser cache and cookies
2. Revoke app access in [Google Account Settings](https://myaccount.google.com/permissions)
3. Sign in again - you should see the permission prompt

---

## Important Notes

### Free Tier Limits

Google Calendar API free tier:
- **1,000,000 requests/day** - More than enough for most apps
- **1,000 queries/100 seconds/user** - Very generous

### Production Checklist

Before going to production:

1. ☐ Complete OAuth consent screen verification (if External)
2. ☐ Add all production domains to Authorized domains
3. ☐ Add privacy policy and terms of service URLs
4. ☐ Test with multiple users
5. ☐ Monitor API usage in Google Cloud Console
6. ☐ Set up error logging for calendar API failures

### Security Best Practices

1. ✅ Never expose Firebase API keys in public repos
2. ✅ Use environment variables for sensitive config
3. ✅ Implement proper error handling
4. ✅ Validate user permissions before API calls
5. ✅ Rate limit calendar operations
6. ✅ Log all calendar API errors

---

## Alternative: Using Firebase Functions (Advanced)

For better security and token management, consider using Firebase Functions as a proxy for Calendar API:

1. Create a Firebase Cloud Function
2. Function exchanges Firebase ID token for OAuth access token
3. Function makes Calendar API calls server-side
4. Returns results to client

This approach:
- ✅ Better security (tokens stay server-side)
- ✅ Easier token refresh handling
- ✅ Can handle batch operations
- ❌ More complex setup
- ❌ Requires Firebase Blaze plan (pay-as-you-go)

---

## Support

If you encounter issues:

1. Check Firebase Console logs
2. Check Google Cloud Console API logs
3. Review browser DevTools console
4. Verify all configuration steps
5. Test with a fresh browser profile

For more help:
- [Firebase Auth Documentation](https://firebase.google.com/docs/auth)
- [Google Calendar API Documentation](https://developers.google.com/calendar/api/guides/overview)
- [OAuth 2.0 Documentation](https://developers.google.com/identity/protocols/oauth2)

---

## Quick Commands

```bash
# Check Firebase project
firebase projects:list

# Check current project
firebase use

# Deploy Firestore rules
firebase deploy --only firestore:rules

# View Firebase logs
firebase functions:log
```

---

**Note:** After completing all steps, users must sign out and sign in again to grant calendar permissions. The permission prompt will show "SkillSwap wants to access your Google Calendar" with options to Allow or Deny.
