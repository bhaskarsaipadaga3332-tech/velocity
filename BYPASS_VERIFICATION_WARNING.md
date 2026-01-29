# Quick Fix: Bypass Verification Warning

## The Warning is Normal!

The "Google hasn't verified this app" warning appears because your app is in development/testing mode. This is **completely normal** and expected.

## Option 1: Proceed Anyway (Quick Fix - 30 seconds)

1. Click **"Advanced"** (bottom left of the warning screen)
2. Click **"Go to SkillSwap (unsafe)"** link that appears
3. Click **"Allow"** on the permissions screen
4. Done! ✅

**This is safe for your own development app.**

---

## Option 2: Add Yourself as Test User (Recommended - 2 minutes)

### Step 1: Go to OAuth Consent Screen
1. Visit [Google Cloud Console OAuth Consent](https://console.cloud.google.com/apis/credentials/consent)
2. Make sure project **skillshare-29d16** is selected

### Step 2: Add Test Users
1. Scroll down to **"Test users"** section
2. Click **"+ ADD USERS"**
3. Enter your email: **studyjashu@gmail.com**
4. Click **"SAVE"**

### Step 3: Try Again
1. Go back to your app
2. Sign out and sign in again
3. The warning will still appear, but you can proceed (see Option 1)

---

## Why This Happens

### Unverified App
- Apps in testing mode show this warning
- To remove it completely, you need Google verification
- Verification takes 4-6 weeks and requires:
  - Privacy policy URL
  - Terms of service URL
  - YouTube demo video
  - Detailed explanations

### For Development: Not Needed!
- The warning doesn't affect functionality
- Your app works perfectly fine
- Only affects users not in test user list

---

## For Now: Just Click "Advanced" → "Go to SkillSwap (unsafe)"

**The app works perfectly - this is just Google's security warning for unverified apps.**

When you're ready for production, you can:
1. Submit for verification (long process)
2. Use Firebase Functions proxy (hides OAuth from users)
3. Keep it internal/testing mode (for small groups)

---

## Next Steps After Bypassing Warning

1. ✅ Click "Advanced" → "Go to SkillSwap"
2. ✅ Grant calendar permissions
3. ✅ You'll be redirected back to the app
4. ✅ Try scheduling a session - it should work now!

---

**TL;DR: Click "Advanced" button at bottom left, then click "Go to SkillSwap (unsafe)" - this is normal for development!**
