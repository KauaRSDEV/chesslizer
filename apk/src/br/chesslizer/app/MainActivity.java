package br.chesslizer.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Vibrator;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Janela do Chesslizer: mostra as telas embutidas no app e libera câmera, voz e arquivos. */
public class MainActivity extends Activity {
    // endereço fictício, atendido só de dentro do app: a câmera exige uma origem https
    static final String HOST = "appassets.androidplatform.net", NUVEM = "api.github.com", HOME = "https://" + HOST + "/index.html";
    static final int CAM = 1, FILE = 2, SAVE = 3, DISK = 4;
    String saving;
    Uri vUri;
    java.io.OutputStream vOut;
    WebView web;
    TextToSpeech tts;
    boolean ttsOk;
    volatile String vName = "";
    volatile float vRate = 1.1f, vPitch = 1f;
    PermissionRequest pending;
    ValueCallback<Uri[]> chooser;
    Link link;
    android.net.wifi.WifiManager.MulticastLock wifi;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC); // os botões do celular mudam o volume do app
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) return null;
                if (NUVEM.equals(u.getHost()) && "https".equals(u.getScheme())) return null; // o progresso na nuvem (nuvem.js)
                String p = u.getPath() == null ? "" : u.getPath().replaceFirst("^/", "");
                if (HOST.equals(u.getHost()) && p.matches("[a-z]+\\.(html|js|wasm|onnx)")) {
                    try {
                        InputStream in = getAssets().open(p);
                        return new WebResourceResponse(p.endsWith("html") ? "text/html" : p.endsWith("js") ? "text/javascript" : "application/octet-stream", p.endsWith("html") || p.endsWith("js") ? "utf-8" : null, in);
                    } catch (Exception e) { /* cai no vazio abaixo */ }
                }
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
            }
            // existe desde o Android 7 (API 24)
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !HOST.equals(r.getUrl().getHost());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(new Runnable() {
                    @Override public void run() { camera(r); }
                });
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                String[] a = p == null ? null : p.getAcceptTypes();
                boolean copy = a != null && a.length > 0 && a[0] != null && a[0].contains("json");
                i.setType(copy ? "*/*" : "video/*");
                try {
                    startActivityForResult(Intent.createChooser(i, copy ? "Escolha a cópia do progresso" : "Escolha o vídeo da partida"), FILE);
                } catch (Exception e) {
                    chooser = null;
                    cb.onReceiveValue(null);
                }
                return true;
            }
        });
        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            @Override public void onInit(int st) {
                if (st != TextToSpeech.SUCCESS || tts == null) return;
                int r = tts.setLanguage(new Locale("pt", "BR"));
                ttsOk = r >= TextToSpeech.LANG_AVAILABLE;
                setVoice();
            }
        });
        link = new Link(new Link.Host() {
            @Override public void event(final String t, final String d) {
                runOnUiThread(new Runnable() {
                    @Override public void run() {
                        if (!isDestroyed()) web.evaluateJavascript("window.__elo&&__elo(" + JSONObject.quote(t) + "," + JSONObject.quote(d) + ")", null);
                    }
                });
            }
            @Override public String load() {
                return getSharedPreferences("elo", MODE_PRIVATE).getString("notebooks", "");
            }
            @Override public void save(String t) {
                getSharedPreferences("elo", MODE_PRIVATE).edit().putString("notebooks", t).apply();
            }
            @Override public String name() {
                String m = android.os.Build.MODEL;
                return m == null || m.length() == 0 ? "Celular" : m;
            }
            @Override public byte[] file(String p) {
                try {
                    InputStream i = getAssets().open("pc/" + p);
                    java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
                    byte[] b = new byte[16384];
                    int n;
                    while ((n = i.read(b)) > 0) o.write(b, 0, n);
                    i.close();
                    return o.toByteArray();
                } catch (Exception e) { return null; }
            }
        });
        web.loadUrl(HOME);
    }

    /** Aplica a voz, a velocidade e o tom escolhidos nos Ajustes. */
    void setVoice() {
        if (tts == null) return;
        try {
            boolean found = false;
            if (vName.length() > 0 && tts.getVoices() != null) for (Voice v : tts.getVoices()) if (vName.equals(v.getName())) {
                found = tts.setVoice(v) == TextToSpeech.SUCCESS;
                break;
            }
            if (found) ttsOk = true;
            else tts.setLanguage(new Locale("pt", "BR"));
            tts.setSpeechRate(vRate);
            tts.setPitch(vPitch);
        } catch (Exception e) { /* fica com a voz padrão */ }
    }

    void camera(PermissionRequest r) {
        boolean video = false;
        for (String x : r.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x)) video = true;
        if (!video || !HOST.equals(r.getOrigin().getHost())) {
            r.deny();
            return;
        }
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        else {
            pending = r;
            requestPermissions(new String[]{Manifest.permission.CAMERA}, CAM);
        }
    }
    @Override public void onRequestPermissionsResult(int code, String[] p, int[] g) {
        if (code != CAM || pending == null) return;
        if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) pending.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        else pending.deny();
        pending = null;
    }
    @Override protected void onActivityResult(int code, int res, Intent d) {
        if (code == SAVE) {
            boolean ok = false;
            if (res == RESULT_OK && d != null && d.getData() != null && saving != null) try {
                java.io.OutputStream o = getContentResolver().openOutputStream(d.getData());
                o.write(saving.getBytes("UTF-8"));
                o.close();
                ok = true;
            } catch (Exception e) { /* avisa a tela */ }
            saving = null;
            web.evaluateJavascript("window.__saved&&__saved(" + ok + ")", null);
            return;
        }
        if (code != FILE || chooser == null) return;
        chooser.onReceiveValue(res == RESULT_OK && d != null && d.getData() != null ? new Uri[]{d.getData()} : null);
        chooser = null;
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.__back?__back():false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); }
        });
    }
    @Override protected void onDestroy() {
        if (link != null) link.stop();
        if (tts != null) {
            tts.shutdown();
            tts = null;
        }
        web.destroy();
        super.onDestroy();
    }

    /** O que as telas podem pedir ao aparelho. */
    class Bridge {
        /** As páginas do GitHub em que se cria o repositório e a chave. */
        @JavascriptInterface public void open(String u) {
            final Uri a = Uri.parse(u == null ? "" : u);
            if (!"https".equals(a.getScheme()) || !"github.com".equals(a.getHost())) return;
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, a)); } catch (Exception e) { /* sem navegador */
                    }
                }
            });
        }
        @JavascriptInterface public boolean speak(String t) {
            if (!ttsOk || tts == null) return false;
            tts.speak(t, TextToSpeech.QUEUE_ADD, null, "c" + System.nanoTime());
            return true;
        }
        /** Vozes em português instaladas no aparelho. */
        @JavascriptInterface public String voices() {
            JSONArray out = new JSONArray();
            try {
                if (tts != null && tts.getVoices() != null) for (Voice v : tts.getVoices()) {
                    if (!"pt".equals(v.getLocale().getLanguage()) && !"por".equals(v.getLocale().getLanguage())) continue;
                    if (v.getFeatures() != null && v.getFeatures().contains("notInstalled")) continue;
                    out.put(new JSONObject().put("id", v.getName()).put("lang", v.getLocale().getCountry().startsWith("B") ? "pt-BR" : "pt-PT").put("net", v.isNetworkConnectionRequired()));
                }
            } catch (Exception e) { /* lista vazia: o app mostra o aviso */ }
            return out.toString();
        }
        @JavascriptInterface public void voice(String name, double rate, double pitch) {
            vName = name == null ? "" : name;
            vRate = (float) rate;
            vPitch = (float) pitch;
            if (ttsOk) setVoice();
        }
        @JavascriptInterface public void ttsSettings() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try { startActivity(new Intent("com.android.settings.TTS_SETTINGS")); } catch (Exception e) {
                        try { startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS)); } catch (Exception x) {
                        }
                    }
                }
            });
        }
        /** Progresso num arquivo do app: grava ao lado e troca, para nunca ficar pela metade. */
        @JavascriptInterface public synchronized void store(String t) {
            try {
                java.io.File f = new java.io.File(getFilesDir(), "progresso.json"), n = new java.io.File(getFilesDir(), "progresso.novo");
                java.io.FileOutputStream o = new java.io.FileOutputStream(n);
                o.write(t.getBytes("UTF-8"));
                o.getFD().sync();
                o.close();
                n.renameTo(f);
            } catch (Exception e) { /* a cópia da página continua valendo */ }
        }
        @JavascriptInterface public synchronized String stored() {
            try {
                java.io.File f = new java.io.File(getFilesDir(), "progresso.json");
                if (!f.exists()) return "";
                byte[] b = new byte[(int) f.length()];
                java.io.DataInputStream i = new java.io.DataInputStream(new java.io.FileInputStream(f));
                i.readFully(b);
                i.close();
                return new String(b, "UTF-8");
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void saveFile(final String name, final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("application/json");
                    i.putExtra(Intent.EXTRA_TITLE, name);
                    saving = text;
                    try { startActivityForResult(i, SAVE); } catch (Exception e) {
                        saving = null;
                        web.evaluateJavascript("window.__saved&&__saved(false)", null);
                    }
                }
            });
        }
        /** Vídeo na galeria (Filmes/Chesslizer), escrito aos poucos. Devolve "ok", "permissao" ou "erro". */
        @JavascriptInterface public synchronized String fileOpen(String name, String mime) {
            fileClose(false);
            try {
                android.content.ContentValues v = new android.content.ContentValues();
                v.put("_display_name", name);
                v.put("title", name);
                v.put("mime_type", mime);
                if (android.os.Build.VERSION.SDK_INT >= 29) {
                    v.put("relative_path", "Movies/Chesslizer");
                    v.put("is_pending", 1);
                } else {
                    if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                        runOnUiThread(new Runnable() {
                            @Override public void run() {
                                requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, DISK);
                            }
                        });
                        return "permissao";
                    }
                    java.io.File d = new java.io.File(android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_MOVIES), "Chesslizer");
                    d.mkdirs();
                    v.put("_data", new java.io.File(d, name).getAbsolutePath());
                }
                vUri = getContentResolver().insert(android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v);
                if (vUri == null) return "erro";
                vOut = getContentResolver().openOutputStream(vUri);
                return vOut == null ? "erro" : "ok";
            } catch (Exception e) {
                fileClose(false);
                return "erro";
            }
        }
        @JavascriptInterface public synchronized boolean fileWrite(String b) {
            try {
                vOut.write(android.util.Base64.decode(b, android.util.Base64.DEFAULT));
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public synchronized boolean fileClose(boolean ok) {
            if (vOut == null) return false;
            boolean good = ok;
            try { vOut.close(); } catch (Exception e) { good = false; }
            vOut = null;
            try {
                if (!good) {
                    getContentResolver().delete(vUri, null, null);
                    vUri = null;
                } else if (android.os.Build.VERSION.SDK_INT >= 29) {
                    android.content.ContentValues v = new android.content.ContentValues();
                    v.put("is_pending", 0);
                    getContentResolver().update(vUri, v, null, null);
                }
            } catch (Exception e) { return false; }
            return good;
        }
        @JavascriptInterface public void fileShare() {
            final Uri u = vUri;
            if (u == null) return;
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("video/mp4");
                    i.putExtra(Intent.EXTRA_STREAM, u);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try { startActivity(Intent.createChooser(i, "Compartilhar vídeo")); } catch (Exception e) {
                    }
                }
            });
        }
        /** Liga ou desliga a conversa com o notebook. */
        @JavascriptInterface public boolean link(boolean on) {
            try {
                if (wifi == null) {
                    wifi = ((android.net.wifi.WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE)).createMulticastLock("chesslizer");
                    wifi.setReferenceCounted(false);
                }
                if (on) wifi.acquire();
                else if (wifi.isHeld()) wifi.release();
            } catch (Exception e) { /* sem isso o notebook ainda acha pelo aviso */ }
            if (on) return link.start();
            link.stop();
            return true;
        }
        @JavascriptInterface public String linkInfo() {
            try {
                return new JSONObject().put("on", link.on()).put("code", link.code).put("ips", new JSONArray(Link.addresses())).put("port", Link.PORT).put("n", link.count()).put("known", link.host.load().length() > 0).toString();
            } catch (Exception e) { return "{}"; }
        }
        @JavascriptInterface public void linkSend(String t) { link.send(t); }
        @JavascriptInterface public int linkFrame(String b) {
            return link.frame(android.util.Base64.decode(b, android.util.Base64.DEFAULT));
        }
        @JavascriptInterface public void linkForget() { link.forget(); }
        @JavascriptInterface public void hush() { if (tts != null) tts.stop(); }
        @JavascriptInterface public void buzz(String p) {
            String[] x = p.split(",");
            long[] t = new long[x.length];
            for (int i = 0; i < x.length; i++) t[i] = Long.parseLong(x[i]);
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (v != null && v.hasVibrator()) v.vibrate(t, -1);
        }
        @JavascriptInterface public void awake(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }
        @JavascriptInterface public void share(final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_SUBJECT, "Partida Chesslizer");
                    i.putExtra(Intent.EXTRA_TEXT, text);
                    try { startActivity(Intent.createChooser(i, "Compartilhar partida")); } catch (Exception e) {
                    }
                }
            });
        }
    }
}
