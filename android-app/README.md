# Cep Platformu Android
Android uygulaması, https://cepplatformu.com/ adresini doğrudan WebView içinde gösterir. Site içeriği APK'ya kopyalanmaz; sunucu güncellemeleri canlı olarak görüntülenir. İlk kullanım ve güncel içerik için internet gerekir. Android 7.0 ve üzeri. Uygulama kimliği: com.cepplatformu.mobile.
## Derleme
JDK 17, Gradle 8.11.1, Android SDK 36. Gradle ile `gradle :app:assembleDebug`. APK: app/build/outputs/apk/debug/app-debug.apk. Bu test imzalı APK'dır; Play Store için kalıcı yükleme anahtarıyla ayrı release AAB imzalanmalıdır.
