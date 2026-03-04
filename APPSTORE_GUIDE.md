# App Store Submission Guide — Allah App

## Prerequisites

- Mac with Xcode 15+ installed
- Apple Developer account ($99/year) → https://developer.apple.com/programs/
- Node.js 18+ and npm/yarn installed
- Expo CLI and EAS CLI installed

---

## Step 1 — Install Dependencies

```bash
cd ios_allah
npm install

# Install Expo and EAS CLIs globally
npm install -g expo-cli eas-cli

# Log in to your Expo account (create one free at expo.dev)
eas login
```

---

## Step 2 — Configure Your App

### 2a. Update `app.json`
Replace these placeholders with your real values:
- `"bundleIdentifier"`: e.g., `"com.yourname.allah"` — must be unique on App Store
- `"package"`: Same or similar format for Android
- `"projectId"`: Run `eas init` to get this automatically

### 2b. Run EAS init
```bash
eas init
```
This links your project to your Expo account and sets the projectId automatically.

### 2c. Create App Icons & Splash Screen
Place these image files in the `assets/` folder:
| File | Size | Purpose |
|------|------|---------|
| `icon.png` | 1024×1024 px | App icon (no rounded corners — iOS adds them) |
| `adaptive-icon.png` | 1024×1024 px | Android adaptive icon foreground |
| `splash.png` | 1284×2778 px | Splash/loading screen |
| `notification-icon.png` | 96×96 px | Android notification icon (white on transparent) |

**Suggested design:** Green background (`#1B6B32`) with a white crescent/star or Ka'bah silhouette.

---

## Step 3 — Build for iOS

```bash
# Build a production iOS binary (.ipa)
eas build --platform ios --profile production
```

EAS Build runs in the cloud — you don't need a paid Mac or Xcode for the build itself.
It will prompt you to:
- Set up or use an existing Apple Developer account
- Create or import a distribution certificate
- Create or import a provisioning profile

When done, EAS gives you a download link for the `.ipa` file.

---

## Step 4 — Set Up App Store Connect

1. Go to https://appstoreconnect.apple.com
2. Click **+** → **New App**
3. Fill in:
   - **Platform:** iOS
   - **Name:** Allah (see note below)
   - **Primary Language:** English
   - **Bundle ID:** Must match your `app.json` bundle identifier
   - **SKU:** Any unique internal identifier (e.g., `allah-v1`)
4. Complete the app metadata:
   - **Description:** Islamic companion app with Qibla compass, prayer times, and multilingual Quran
   - **Keywords:** quran, prayer times, qibla, compass, islam, salah, mecca
   - **Category:** Reference or Lifestyle → Subcategory: Religion & Spirituality
   - **Age Rating:** 4+
   - **Privacy Policy URL:** Required — host a simple privacy policy page

---

## Step 5 — Submit to App Store

```bash
# Submit the build directly via EAS
eas submit --platform ios --profile production
```

Or manually:
1. Download Transporter from the Mac App Store
2. Open Transporter and upload the `.ipa` file
3. In App Store Connect → your app → select the build
4. Fill in screenshots (required sizes below)
5. Click **Submit for Review**

### Required Screenshots
| Device | Size |
|--------|------|
| iPhone 6.7" (required) | 1290×2796 px |
| iPhone 6.5" (required) | 1242×2688 px |
| iPad Pro 12.9" (if tablet support) | 2048×2732 px |

Use a simulator or Expo Go with screenshot dimensions, or tools like Figma/Canva.

---

## Step 6 — App Review Notes

### ⚠️ App Name Warning
Apple may flag the app name **"Allah"** under their Religious Content guidelines (guideline 1.1.1). Prepare a response explaining that:
- This is a utility app serving the Muslim community
- The name is respectful and used by millions of Muslims worldwide
- Compare to approved apps like "Quran Majeed", "Muslim Pro", etc.

If rejected, consider alternative names: **Salah**, **Qibla & Prayers**, **Muslim Prayer Guide**.

### Required App Review Notes to include:
```
This app is a religious utility for Muslims providing:
1. Qibla compass using GPS and device magnetometer
2. Daily Islamic prayer times calculated from user's location
3. Multilingual Holy Quran (Arabic, English, Urdu, Indonesian)

The app requires location permission for Qibla direction and prayer times.
Notification permission is optional and only requested when user enables prayer reminders.

No account required. No user data is collected or stored externally.
```

---

## Step 7 — Android (Google Play)

```bash
# Build Android AAB (required for Play Store)
eas build --platform android --profile production

# Submit to Google Play
eas submit --platform android --profile production
```

For Google Play:
1. Create a Google Play Console account ($25 one-time fee)
2. Create new app → upload AAB
3. Complete store listing, content rating, and privacy policy
4. Submit for review

---

## Privacy Policy Requirements

Both App Store and Play Store require a Privacy Policy. Minimum content:
- What data is collected (location — only used on-device, never sent to servers)
- That no personal data is stored or sold
- Contact information

Host it on GitHub Pages or any free hosting (e.g., `https://yourname.github.io/allah-privacy`)

---

## Common Issues & Fixes

| Issue | Fix |
|-------|-----|
| Build fails — certificates | Run `eas credentials` to reset |
| Location not working on device | Check Info.plist permissions in `app.json` |
| Compass inaccurate | Ask user to calibrate by moving device in figure-8 |
| Notifications not firing | Check device notification settings, iOS Background App Refresh |
| Quran API offline | The app shows a "Retry" button; consider bundling Quran data locally for offline use |

---

## Useful Links

- Expo EAS Build docs: https://docs.expo.dev/build/introduction/
- App Store Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- Apple Developer Account: https://developer.apple.com/programs/
- App Store Connect: https://appstoreconnect.apple.com
- Google Play Console: https://play.google.com/console
