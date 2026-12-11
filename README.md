# Kirish

Telefon için 3D okçuluk oyunu. Yayı aşağı çekerek ger, yana kaydırarak nişan al, bırakınca ok uçar.
Ağaçlı bölümlerde ok uçarken bir kez kaydırarak falso verilir.

Oyna: https://can-art99.github.io/kirish/

## Mobil uygulama (iOS / Android)

Uygulama `mobile/` klasöründeki Capacitor kurulumuyla paketlenir. Oyun dosyaları, three.js ve yazı tipi uygulamanın içine gömülür; internet olmadan çalışır.

- **iOS TestFlight:** Actions › "iOS TestFlight" › Run workflow. Otomatik çalışmaz, yalnızca elle başlatılır.
- **Android test APK:** Actions › "Android APK (test)" › Run workflow. APK, "android-test" sürümüne eklenir.

Gerekli repo secret'ları: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (App Store Connect API anahtarı).
Bundle ID: `com.canart.kirish`
