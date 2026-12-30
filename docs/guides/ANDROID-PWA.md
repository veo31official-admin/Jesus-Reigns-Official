# Jesus Reigns Android installation

## Install as an Android app (PWA)
1. Open https://jesus-reigns.pages.dev in Google Chrome on Android.
2. Wait for the page to finish loading.
3. Tap the **Install app** prompt in the header when Chrome offers it, or open Chrome's ⋮ menu and choose **Install app** / **Add to Home screen**.
4. Confirm. Jesus Reigns will open in its own app window.

The PWA uses a web app manifest and a service worker. The app shell is cached for repeat visits; account sign-in, Bible database queries, prayer submissions, maps, and other Supabase-backed features still require an internet connection. Large videos and the photo gallery are deliberately not cached to avoid filling device storage.

## APK packaging
This repository deploys a PWA, not a signed Android APK. To create a distributable APK, submit the live HTTPS URL to PWABuilder (https://www.pwabuilder.com/) and use its Android / Trusted Web Activity package flow. A release APK/AAB must be signed with an Android signing key. Keep that private key and passwords outside GitHub; never commit them to this repository. Google Play distribution generally uses an AAB, while direct sideload distribution can use a signed APK.

## Release maintenance
When changing cached app-shell files, increment `CACHE_NAME` in `service-worker.js` so installed users receive the new version.
