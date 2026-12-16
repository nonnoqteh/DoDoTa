import fs from 'node:fs';
import path from 'node:path';

export function patchAndroidManifest(xml) {
  if (xml.includes('android.intent.action.SEND')) return xml;
  const filter = `
            <intent-filter>
                <action android:name="android.intent.action.SEND" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="text/plain" />
            </intent-filter>`;
  let out = xml.replace('</activity>', `${filter}\n        </activity>`);
  if (!out.includes('android:launchMode=')) {
    out = out.replace('<activity', '<activity android:launchMode="singleTask"');
  }
  return out;
}

export function patchMainActivity(kt) {
  if (kt.includes('__DODOTA_SHARED_TEXT__')) return kt;
  const pkgMatch = kt.match(/^package\s+[^\r\n]+/m);
  const pkgLine = pkgMatch ? pkgMatch[0] : 'package ir.dodota.app';
  return `${pkgLine}

import android.content.Intent
import android.os.Bundle
import android.webkit.WebView
import org.json.JSONObject

class MainActivity : TauriActivity() {
  private var activeWebView: WebView? = null
  private var pendingShare: String? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    captureShare(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    captureShare(intent)
    flushShare()
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    activeWebView = webView
    flushShare()
  }

  private fun captureShare(intent: Intent?) {
    if (intent?.action == Intent.ACTION_SEND && intent.type?.startsWith("text/") == true) {
      val txt = intent.getStringExtra(Intent.EXTRA_TEXT)
      if (!txt.isNullOrBlank()) pendingShare = txt
    }
  }

  private fun flushShare() {
    val txt = pendingShare ?: return
    val wv = activeWebView ?: return
    pendingShare = null
    val jsArg = JSONObject.quote(txt)
    wv.post {
      wv.evaluateJavascript(
        "window.__DODOTA_SHARED_TEXT__=$jsArg;window.dispatchEvent(new CustomEvent('dodota-share',{detail:$jsArg}));",
        null
      )
    }
  }
}
`;
}

function findFile(dir, name) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const hit = findFile(p, name);
      if (hit) return hit;
    } else if (entry.name === name) return p;
  }
  return null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const androidMain = path.resolve('src-tauri/gen/android/app/src/main');
  const manifestPath = path.join(androidMain, 'AndroidManifest.xml');
  const mainActPath = findFile(path.join(androidMain, 'java'), 'MainActivity.kt');
  if (fs.existsSync(manifestPath)) {
    fs.writeFileSync(manifestPath, patchAndroidManifest(fs.readFileSync(manifestPath, 'utf8')), 'utf8');
    console.log('Patched AndroidManifest.xml for Share Intent');
  }
  if (mainActPath && fs.existsSync(mainActPath)) {
    fs.writeFileSync(mainActPath, patchMainActivity(fs.readFileSync(mainActPath, 'utf8')), 'utf8');
    console.log('Patched MainActivity.kt for Share Intent');
  }
}
