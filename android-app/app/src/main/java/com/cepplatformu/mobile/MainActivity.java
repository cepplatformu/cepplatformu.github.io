package com.cepplatformu.mobile;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.SslErrorHandler;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

public final class MainActivity extends Activity {
    static final String HOME = "https://cepplatformu.com/";
    private WebView web;
    private ProgressBar progress;
    private LinearLayout error;
    private TextView errorMessage;
    private String retryUrl = HOME;
    private boolean failed;
    private volatile boolean offlineMode;

    private final java.util.concurrent.ExecutorService sync =
        java.util.concurrent.Executors.newSingleThreadExecutor();

    private void syncOfflineFiles() {
        sync.execute(() -> {
            if (!hasInternet()) return;
            try {
                String[] names = getAssets().list("offline");
                if (names == null) return;

                java.io.File folder =
                    new java.io.File(getFilesDir(), "offline");
                folder.mkdirs();

                for (String name : names) {
                    if (!hasInternet()) break;
                    if (!name.matches("[a-zA-Z0-9_.-]+")) continue;
                    if (name.equals("admin.html")) continue;

                    java.net.HttpURLConnection connection = null;
                    java.io.File temp =
                        new java.io.File(folder, name + ".tmp");

                    try {
                        connection = (java.net.HttpURLConnection)
                            new java.net.URL(HOME + name).openConnection();
                        connection.setInstanceFollowRedirects(false);
                        connection.setConnectTimeout(10000);
                        connection.setReadTimeout(15000);

                        if (connection.getResponseCode() != 200) continue;
                        long total = 0;

                        try (java.io.InputStream in = connection.getInputStream();
                             java.io.FileOutputStream out =
                                 new java.io.FileOutputStream(temp)) {
                            byte[] buffer = new byte[16384];
                            int count;
                            while ((count = in.read(buffer)) != -1) {
                                total += count;
                                if (total > 20000000)
                                    throw new java.io.IOException("File too large");
                                out.write(buffer, 0, count);
                            }
                        }

                        if (total > 0)
                            temp.renameTo(new java.io.File(folder, name));
                    } catch (Exception ignored) {
                    } finally {
                        temp.delete();
                        if (connection != null) connection.disconnect();
                    }
                }
            } catch (Exception ignored) {}
        });
    }

    private java.io.InputStream openSavedFile(String name)
            throws java.io.IOException {
        if (!name.matches("[a-zA-Z0-9_.-]+"))
            throw new java.io.IOException("Invalid file");

        java.io.File saved = new java.io.File(
            new java.io.File(getFilesDir(), "offline"), name);

        if (saved.isFile())
            return new java.io.FileInputStream(saved);

        return getAssets().open("offline/" + name);
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null && hasInternet()) {
            syncOfflineFiles();
            if (offlineMode) load(HOME);
        }
    }

    private boolean hasInternet() {
        android.net.ConnectivityManager cm =
            (android.net.ConnectivityManager)
            getSystemService(CONNECTIVITY_SERVICE);
        android.net.Network n = cm.getActiveNetwork();
        android.net.NetworkCapabilities c =
            n == null ? null : cm.getNetworkCapabilities(n);
        return c != null && c.hasCapability(
            android.net.NetworkCapabilities.NET_CAPABILITY_VALIDATED);
    }

    private void openOffline() {
        offlineMode = true;
        failed = false;
        error.setVisibility(View.GONE);
        web.getSettings().setCacheMode(
            WebSettings.LOAD_CACHE_ELSE_NETWORK);
        web.loadUrl(HOME);
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xFFDCE8FA);
        getWindow().setNavigationBarColor(0xFFDCE8FA);
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | (Build.VERSION.SDK_INT >= 26
                ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFFDCE8FA);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets keyboard = insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));
                return insets;
            });
        }
        web = new WebView(this);
        web.setBackgroundColor(0xFFDCE8FA);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setProgressTintList(android.content.res.ColorStateList.valueOf(0xFF4564CC));
        FrameLayout.LayoutParams line = new FrameLayout.LayoutParams(-1, dp(3), Gravity.TOP);
        root.addView(progress, line);

        error = new LinearLayout(this);
        error.setGravity(Gravity.CENTER);
        error.setOrientation(LinearLayout.VERTICAL);
        error.setPadding(dp(28), dp(24), dp(28), dp(24));
        error.setBackgroundColor(0xFFE7EEFC);
        TextView title = new TextView(this);
        title.setText("Cep Platformu");
        title.setTextColor(0xFF243D85);
        title.setTextSize(26);
        title.setTypeface(null, android.graphics.Typeface.BOLD);
        title.setGravity(Gravity.CENTER);
        error.addView(title);
        errorMessage = new TextView(this);
        errorMessage.setTextColor(0xFF35466C);
        errorMessage.setTextSize(16);
        errorMessage.setGravity(Gravity.CENTER);
        errorMessage.setPadding(0, dp(18), 0, dp(18));
        error.addView(errorMessage);
        Button retry = new Button(this);
        retry.setText("Tekrar dene");
        retry.setOnClickListener(v -> load(retryUrl));
        error.addView(retry);
        error.setVisibility(View.GONE);
        root.addView(error, new FrameLayout.LayoutParams(-1, -1));

        setContentView(root);
        root.requestApplyInsets();

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true); // The live catalog uses JavaScript for search and dialogs.
        settings.setDomStorageEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT); // Respect the origin's HTTP cache expiry.
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        if (Build.VERSION.SDK_INT >= 26) settings.setSafeBrowsingEnabled(true);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                if (!offlineMode && hasInternet()) return null;
                if (!allowed(request.getUrl())) return null;
                if (!"GET".equals(request.getMethod())) return null;

                String path = request.getUrl().getPath();
                if (path == null || path.equals("/")) path = "/index.html";
                if (path.contains("..") || path.contains("\\\\")) return null;

                String name = path.substring(1);
                String ext = android.webkit.MimeTypeMap
                    .getFileExtensionFromUrl(name);
                String mime = android.webkit.MimeTypeMap.getSingleton()
                    .getMimeTypeFromExtension(ext);
                if ("js".equals(ext)) mime = "application/javascript";
                if (mime == null) return null;

                try {
                    return new WebResourceResponse(
                        mime, mime.startsWith("text/") ||
                        "js".equals(ext) ? "UTF-8" : null,
                        openSavedFile(name));
                } catch (java.io.IOException e) {
                    return null;
                }
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return false;
                return route(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return route(Uri.parse(url));
            }
            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                if (allowed(Uri.parse(url))) retryUrl = url;
                failed = false;
                error.setVisibility(View.GONE);
                progress.setVisibility(View.VISIBLE);
            }
            @Override public void onPageFinished(WebView view, String url) {
                progress.setVisibility(View.GONE);
                if (!failed) error.setVisibility(View.GONE);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError problem) {
                if (request.isForMainFrame()) {
                    if (!offlineMode && !hasInternet()) openOffline();
                    else showError("Bu sayfa çevrimdışı kullanılamıyor.");
                }
            }
            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame() && response.getStatusCode() >= 400) {
                    showError("Site şu anda yanıt vermiyor. (" + response.getStatusCode() + ") Tekrar deneyebilirsiniz.");
                }
            }
            @Override public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError problem) {
                handler.cancel();
                showError("Güvenli bağlantı kurulamadı. Lütfen daha sonra tekrar deneyin.");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int value) {
                progress.setProgress(value);
                progress.setVisibility(!failed && value < 100 ? View.VISIBLE : View.GONE);
            }
        });
        web.setDownloadListener((url, userAgent, disposition, mime, length) -> {
            Uri link = Uri.parse(url);
            if ("https".equalsIgnoreCase(link.getScheme())) openExternal(link);
        });

        if (state == null || web.restoreState(state) == null) load(HOME);
    }

    private static boolean allowed(Uri url) {
        String host = url.getHost();
        return "https".equalsIgnoreCase(url.getScheme()) &&
            ("cepplatformu.com".equalsIgnoreCase(host) || "www.cepplatformu.com".equalsIgnoreCase(host)) &&
            (url.getPort() == -1 || url.getPort() == 443) && url.getUserInfo() == null;
    }

    private boolean route(Uri url) {
        if (allowed(url)) return false;
        String scheme = url.getScheme();
        if ("https".equalsIgnoreCase(scheme) || "market".equalsIgnoreCase(scheme)
            || "mailto".equalsIgnoreCase(scheme) || "tel".equalsIgnoreCase(scheme)) {
            openExternal(url);
        } else {
            Toast.makeText(this, "Bu bağlantı güvenlik nedeniyle açılamıyor.", Toast.LENGTH_SHORT).show();
        }
        return true;
    }

    private void openExternal(Uri url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException | SecurityException e) {
            Toast.makeText(this, "Bu bağlantıyı açabilecek bir uygulama bulunamadı.", Toast.LENGTH_SHORT).show();
        }
    }

    private void load(String url) {
        retryUrl = allowed(Uri.parse(url)) ? url : HOME;
        error.setVisibility(View.GONE);
        failed = false;
        progress.setVisibility(View.VISIBLE);
        offlineMode = !hasInternet();
        web.getSettings().setCacheMode(offlineMode
            ? WebSettings.LOAD_CACHE_ELSE_NETWORK
            : WebSettings.LOAD_DEFAULT);
        web.loadUrl(retryUrl);
    }

    private void showError(String message) {
        failed = true;
        progress.setVisibility(View.GONE);
        errorMessage.setText(message);
        error.setVisibility(View.VISIBLE);
    }

    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }

    @Override public void onBackPressed() {
        if (failed) {
            if (web.canGoBack()) { failed = false; error.setVisibility(View.GONE); web.goBack(); }
            else super.onBackPressed();
        } else if (web.canGoBack()) {
            web.goBack();
        } else super.onBackPressed();
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        if (web != null && !failed) web.saveState(state);
        super.onSaveInstanceState(state);
    }

    @Override protected void onDestroy() {
        sync.shutdownNow();
        if (web != null) {
            web.stopLoading();
            ((ViewGroup) web.getParent()).removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
