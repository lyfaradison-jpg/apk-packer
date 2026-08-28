package com.lyfaradison.packed

import android.content.pm.PackageManager
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView

    private val requestPermissionsLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { results ->
        // Build a JSON object of permissions -> granted boolean and send back to web page
        val sb = StringBuilder()
        sb.append("{")
        var first = true
        for ((perm, granted) in results) {
            if (!first) sb.append(",")
            sb.append("\"").append(perm).append("\":").append(granted)
            first = false
        }
        sb.append("}")
        val js = "window.__onPermissionResult && window.__onPermissionResult('" + sb.toString().replace("'", "\\'") + "')"
        runOnUiThread { webView.evaluateJavascript(js, null) }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        setContentView(webView)

        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.webViewClient = WebViewClient()
        webView.webChromeClient = WebChromeClient()

        webView.addJavascriptInterface(JSBridge(), "Android")

        webView.loadUrl("file:///android_asset/www/index.html")
    }

    inner class JSBridge {
        @JavascriptInterface
        fun requestPermissions(commaSeparated: String) {
            val perms = commaSeparated.split(",").map { it.trim() }.filter { it.isNotEmpty() }
            val androidPerms = perms.map { p -> if (p.contains(".")) p else "android.permission." + p }
            val needed = androidPerms.filter {
                ContextCompat.checkSelfPermission(this@MainActivity, it) != PackageManager.PERMISSION_GRANTED
            }.toTypedArray()
            if (needed.isNotEmpty()) {
                requestPermissionsLauncher.launch(needed)
            } else {
                // already granted -> send back result
                val sb = StringBuilder()
                sb.append("{")
                var first = true
                for (p in androidPerms) {
                    if (!first) sb.append(",")
                    sb.append("\"").append(p).append("\":true")
                    first = false
                }
                sb.append("}")
                val js = "window.__onPermissionResult && window.__onPermissionResult('" + sb.toString().replace("'", "\\'") + "')"
                runOnUiThread { webView.evaluateJavascript(js, null) }
            }
        }
    }
}
