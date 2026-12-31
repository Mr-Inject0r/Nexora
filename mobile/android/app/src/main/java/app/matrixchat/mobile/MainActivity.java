// SPDX-License-Identifier: GPL-3.0-only
package app.matrixchat.mobile;

import android.Manifest;
import android.app.Activity;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.view.inputmethod.InputMethodManager;
import com.facebook.react.ReactHost;
import com.facebook.react.interfaces.fabric.ReactSurface;
import android.widget.TextView;
import android.view.View;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import java.io.*;
import java.util.*;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/index.html#/login";
    private WebView web;
    private ReactHost host;
    private ReactSurface screen;
    private WebMessagePort channel;
    private TextView returnBar;
    private boolean panel;
    private String queued;
    private String lastState;
    private void emit(String data) {
        if (host.getCurrentReactContext()!=null)
            host.getCurrentReactContext().emitDeviceEvent("matrixState",data);
    }
    void command(String data) {
        if (data.equals("{\"op\":\"sync\"}")) lastState=null;
        if (channel != null) channel.postMessage(new WebMessage(data));
        else queued = data;
    }
    void showPanel(boolean visible) {
        panel = visible;
        ((InputMethodManager)getSystemService(INPUT_METHOD_SERVICE))
            .hideSoftInputFromWindow(web.getWindowToken(),0);
        returnBar.setVisibility(visible ? View.VISIBLE : View.GONE);
        web.setVisibility(visible ? View.VISIBLE : View.INVISIBLE);
        screen.getView().setVisibility(visible ? View.GONE : View.VISIBLE);
        if (visible) web.requestFocus();
        else {
            emit("{\"type\":\"native\"}");
            if (lastState!=null) emit(lastState);
        }
    }
    private void attachClient() {
        if(channel!=null) channel.close();
        WebMessagePort[] ports=web.createWebMessageChannel();
        channel=ports[0];
        channel.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port, WebMessage message) {
                if(port!=channel || signingIn) return;
                String data=message.getData();
                if(data==null || data.equals(lastState))return;
                if(data.startsWith("{\"type\":\"data\"") || data.startsWith("{\"type\":\"auth\"")) lastState=data;
                emit(data);
            }
        });
        web.postWebMessage(new WebMessage("nexora-v1",new WebMessagePort[]{ports[1]}), Uri.parse("https://"+HOST));
        if(queued!=null){command(queued);queued=null;}
    }
    private TextView authority;
    private boolean signingIn;
    private boolean returnsHere(Uri uri) {
        String callback = uri.getQueryParameter("redirect_uri");
        if (callback == null) callback = uri.getQueryParameter("redirectUrl");
        return callback != null && local(Uri.parse(callback));
    }
    private ValueCallback<Uri[]> files;
    private PermissionRequest capture;
    private static boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority());
    }
    private static String mime(String path) {
        String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (ext) {
            case "js": case "mjs": return "application/javascript";
            case "wasm": return "application/wasm";
            case "json": return "application/json";
            case "woff2": return "font/woff2";
            case "svg": return "image/svg+xml";
            case "css": return "text/css";
            case "html": return "text/html";
            default:
                String m = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                return m == null ? "application/octet-stream" : m;
        }
    }
    private WebResourceResponse asset(WebResourceRequest req) {
        Uri u = req.getUrl();
        if (!local(u)) return null;
        String path = u.getPath();
        if (path == null || path.isEmpty()) path = "/";
        if (path.endsWith("/")) path += "index.html";
        try {
            if (!path.startsWith("/") || path.contains("..") || path.contains("\\") ||
                path.contains("//") || path.indexOf(0) >= 0 || !"GET".equals(req.getMethod()))
                throw new IOException();
            InputStream in = getAssets().open(path.substring(1));
            return new WebResourceResponse(mime(path), null, 200, "OK",
                    Collections.singletonMap("Cache-Control","no-cache"), in);
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                    Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
        }
    }
    private void external(Uri uri) {
        if (!Arrays.asList("https","http","mailto").contains(uri.getScheme())) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (ActivityNotFoundException ignored) { }
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(0xff192536);
        authority = new TextView(this);
        authority.setTextColor(0xffffffff);
        authority.setPadding(20,20,20,20);
        authority.setVisibility(View.GONE);
        layout.addView(authority);
        returnBar=new TextView(this);
        returnBar.setText("  \u2039   Nexora");
        returnBar.setTextColor(0xffffffff);
        returnBar.setTextSize(17);
        returnBar.setGravity(android.view.Gravity.CENTER_VERTICAL);
        returnBar.setVisibility(View.GONE);
        returnBar.setOnClickListener(v -> closePanel());
        layout.addView(returnBar,new LinearLayout.LayoutParams(-1,(int)(48*getResources().getDisplayMetrics().density)));
        FrameLayout frame=new FrameLayout(this);
        layout.addView(frame,new LinearLayout.LayoutParams(-1,0,1));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHorizontalScrollBarEnabled(false);
        web.setVerticalScrollBarEnabled(false);
        web.setVisibility(View.INVISIBLE);
        frame.addView(web);
        host=((Nexora)getApplication()).getReactHost();
        Bundle props=new Bundle();
        props.putString("language",getSharedPreferences("ui",0).getString("language",
                "fa".equals(Locale.getDefault().getLanguage())?"fa":"en"));
        screen=host.createSurface(this,"Nexora",props);
        frame.addView(screen.getView());
        screen.start();
        setContentView(layout);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        if (Build.VERSION.SDK_INT >= 30) layout.setOnApplyWindowInsetsListener((v, w) -> {
            android.graphics.Insets i = w.getInsets(WindowInsets.Type.systemBars() |
                WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left,i.top,i.right,i.bottom);
            return WindowInsets.CONSUMED;
        });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return asset(r);
            }
            @Override public void onPageFinished(WebView v,String url) {
                if (local(Uri.parse(url)) && !signingIn) attachClient();
            }
            @Override public void doUpdateVisitedHistory(WebView view,String url, boolean reload) {
                if(local(Uri.parse(url)) && channel==null) signingIn=false;
            }
            @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon) {
                if(channel!=null) {channel.close();channel=null;}
                lastState=null;
                Uri dest = Uri.parse(url);
                if (local(dest)) signingIn = false;
                authority.setVisibility(local(dest) ? View.GONE : View.VISIBLE);
                authority.setText(dest.getHost());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (!r.isForMainFrame() || local(r.getUrl())) return false;
                Uri dest = r.getUrl();
                if ("https".equals(dest.getScheme()) && (signingIn || returnsHere(dest))) {
                    signingIn = true;
                    return false;
                }
                if (r.hasGesture()) external(dest);
                return true;
            }
        });
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest r) {
                return asset(r);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (files != null || signingIn) return false;
                files = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(i, 20); }
                catch (ActivityNotFoundException e) { files = null; cb.onReceiveValue(null); }
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest request) {
                if (signingIn || !local(request.getOrigin()) || capture != null) { request.deny(); return; }
                List<String> permissions = new ArrayList<>();
                for (String r : request.getResources()) {
                    if (r.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) permissions.add(Manifest.permission.CAMERA);
                    else if (r.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) permissions.add(Manifest.permission.RECORD_AUDIO);
                    else { request.deny(); return; }
                }
                capture = request;
                requestPermissions(permissions.toArray(new String[0]), 21);
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (request == capture) capture = null;
            }
        });
        web.loadUrl(HOME);
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results) {
        if (code != 21 || capture == null) return;
        PermissionRequest p = capture;
        capture = null;
        boolean allow = results.length == p.getResources().length && results.length > 0;
        for (int result : results) allow &= result == PackageManager.PERMISSION_GRANTED;
        if (allow) p.grant(p.getResources()); else p.deny();
    }
    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        if (code!=20 || files==null) return;
        ArrayList<Uri> list = new ArrayList<>();
        if (result == RESULT_OK && data != null) {
            if (data.getClipData()!=null) {
                for (int i=0;i<data.getClipData().getItemCount();i++) list.add(data.getClipData().getItemAt(i).getUri());
            } else if (data.getData()!=null) list.add(data.getData());
        }
        list.removeIf(u -> u==null || !"content".equals(u.getScheme()));
        files.onReceiveValue(list.isEmpty()? null : list.toArray(new Uri[0]));
        files=null;
    }
    @Override public void onBackPressed() {
        if (!panel) { if (!host.onBackPressed()) moveTaskToBack(true); }
        else if (web.canGoBack()) web.goBack(); else closePanel();
    }
    private void closePanel() {
        if(signingIn) web.loadUrl(HOME);
        showPanel(false);
    }
    @Override protected void onResume(){
        super.onResume();
        host.onHostResume(this,()->moveTaskToBack(true));
    }
    @Override public void onConfigurationChanged(android.content.res.Configuration config) {
        super.onConfigurationChanged(config);
        host.onConfigurationChanged(this);
    }
    @Override public void onWindowFocusChanged(boolean focused){
        super.onWindowFocusChanged(focused);
        if(host!=null)host.onWindowFocusChange(focused);
    }
    @Override protected void onPause() {
        host.onHostPause(this);
        CookieManager.getInstance().flush();
        super.onPause();
    }
    @Override protected void onDestroy() {
        ServiceWorkerController.getInstance().setServiceWorkerClient(null);
        if (files != null) files.onReceiveValue(null);
        if (capture != null) capture.deny();
        if(channel!=null)channel.close();
        screen.stop();
        host.onHostDestroy(this);
        web.destroy();
        super.onDestroy();
    }
}
