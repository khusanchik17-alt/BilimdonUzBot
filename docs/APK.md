# 📱 BILIMDON — Android APK yaratish

BILIMDON Mini App'ni ikki usulda APK'ga aylantirish mumkin.

---

## Usul 1 — Capacitor (tavsiya etiladi, 10–15 daqiqa)

Mini App statik build'ini Android loyihasiga joylash.

### Talablar

- Node.js 20+
- **Android Studio** (yoki Android SDK + JDK 17)
- Internet (birinchi marta `npm` paketlari uchun)

### Qadamlar

```bash
cd frontend
npm run build

# Capacitor o'rnatish
npm install @capacitor/core @capacitor/cli @capacitor/android

# Loyihani yaratish (manzil = backend serveringiz)
npx cap init "BILIMDON" "uz.bilimdon.app" --web-dir=dist
npx cap add android

# Backend manzilini kiriting:
# android/app/src/main/assets/public/index.html o'rniga
# cap.config.json ichida server.url qiymatini tekshiring:
#   "server": { "url": "https://your-domain.com" }
npx cap sync android
```

`npx cap open android` → Android Studio ochiladi → **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

APK manzili:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

Production uchun: **Build → Generate Signed Bundle / APK** (kalit yarating).

### Muhim

- Backend **HTTPS** bo'lishi shart (Android WebView xavfsizlik talabi).
- API'ga ulanish uchun `WEB_APP_URL` = backend domeni.
- `capacitor.config.json`:
  ```json
  {
    "appId": "uz.bilimdon.app",
    "appName": "BILIMDON",
    "webDir": "dist",
    "server": { "url": "https://your-domain.com" }
  }
  ```

---

## Usul 2 — Telegram TWA (Telegram'siz ham ochiladi)

Telegram Web App'ni **Trusted Web Activity** sifatida o'rnatish.

1. [PWABuilder](https://www.pwabuilder.com/) → `https://your-domain.com` manzilini kiriting → **Android package** yuklab oling.
2. Olingan loyihani Android Studio'da oching.
3. `android/app/build.gradle` da `applicationId` ni o'zgartiring: `uz.bilimdon.app`
4. Build → APK.

---

## Usul 3 — Oddiy WebView ilovasi (kod bilan)

Minimal `app/src/main/java/uz/bilimdon/app/MainActivity.java`:

```java
package uz.bilimdon.app;

import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebSettings;
import androidx.appcompat.app.AppCompatActivity;

public class MainActivity extends AppCompatActivity {
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);   // javoblar zaxirasi uchun

        webView.getSettings().setMixedContentMode(
            WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        webView.loadUrl("https://your-domain.com");
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }
}
```

`AndroidManifest.xml` ga:
```xml
<uses-permission android:name="android.permission.INTERNET" />
```

---

## Tekshirish ro'yxati

- [ ] Backend HTTPS'da ochiladi
- [ ] Mini App ro'yxatdan o'tish ishlaydi
- [ ] Test boshlash / javob saqlash / natija
- [ ] Internet uzilganda javoblar tiklanadi
- [ ] Admin panel brauzerda ochiladi

## Eslatma

- APK'ni faqat **o'zingiz** yoki jamoangiz uchun tarqating; Google Play'ga qo'yish uchun Play Console kerak.
- Telegram ichidagi Mini App uchun APK shart emas — faqat `WEB_APP_URL` yetarli.
