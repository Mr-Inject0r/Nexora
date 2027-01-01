// SPDX-License-Identifier: GPL-3.0-only
package app.matrixchat.mobile;

import androidx.fragment.app.FragmentActivity;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import com.facebook.react.ReactHost;
import com.facebook.react.interfaces.fabric.ReactSurface;
import java.util.Locale;

public final class MainActivity extends FragmentActivity implements com.facebook.react.modules.core.PermissionAwareActivity {
    private AppGate gate;
    private com.facebook.react.modules.core.PermissionListener listener;
    @Override public void requestPermissions(String[] permissions,int request,com.facebook.react.modules.core.PermissionListener callback) {
        listener=callback;
        requestPermissions(permissions,request);
    }
    @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] results) {
        super.onRequestPermissionsResult(request,permissions,results);
        if(listener!=null && listener.onRequestPermissionsResult(request,permissions,results)) listener=null;
    }
    boolean ready() { return !gate.getLocked() && hasWindowFocus(); }
    void configureLock() { gate.configure(); }
    String takeRoom(){
        if(gate.getLocked()) return null;
        String id=getIntent().getStringExtra("notificationRoom");
        getIntent().removeExtra("notificationRoom");
        return id;
    }
    private void protect() {
        if(gate.enabled()) getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
    }
    boolean isLocked() { return gate.getLocked(); }
    void unlocked() {
        protect();
        if(host.getCurrentReactContext()!=null) host.getCurrentReactContext().emitDeviceEvent("nxUnlocked",gate.enabled());
    }
    @Override protected void onStop() {
        gate.stop();
        if(gate.getLocked() && host.getCurrentReactContext()!=null)
            host.getCurrentReactContext().emitDeviceEvent("nxLocked",true);
        super.onStop();
    }
    private ReactHost host;
    private ReactSurface screen;
    private FrameLayout layout;

    void theme(boolean dark) {
        layout.setBackgroundColor(dark ? 0xff212d3b : 0xff517da2);
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        gate=new AppGate(this);
        protect();
        if(gate.getLocked()) getWindow().getDecorView().setVisibility(android.view.View.INVISIBLE);
        layout = new FrameLayout(this);
        layout.setBackgroundColor(0xff477da7);
        host=((Nexora)getApplication()).getReactHost();
        Bundle props=new Bundle();
        props.putBoolean("protectedStart",gate.getLocked());
        props.putString("language",getSharedPreferences("ui",0).getString("language",
                "fa".equals(Locale.getDefault().getLanguage())?"fa":"en"));
        if (getSharedPreferences("ui",0).contains("dark"))
            props.putBoolean("darkTheme",getSharedPreferences("ui",0).getBoolean("dark",false));
        screen=host.createSurface(this,"Nexora",props);
        layout.addView(screen.getView());
        screen.start();
        setContentView(layout);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        if (Build.VERSION.SDK_INT >= 30) layout.setOnApplyWindowInsetsListener((v, w) -> {
            android.graphics.Insets i = w.getInsets(WindowInsets.Type.systemBars() |
                WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left,i.top,i.right,i.bottom);
            return WindowInsets.CONSUMED;
        });

    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if ((request == 41 || request == 42) && result == RESULT_OK && data != null &&
            data.getData()!=null && "content".equals(data.getData().getScheme()) && host.getCurrentReactContext()!=null) {
            host.getCurrentReactContext().emitDeviceEvent(request==41 ? "matrixUpload" : "matrixSave", data.getDataString());
        }
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if(!gate.getLocked()) unlocked();
        if (intent.getData()!=null && host.getCurrentReactContext()!=null)
            host.getCurrentReactContext().emitDeviceEvent("matrixCallback",intent.getDataString());
    }
    @Override public void onBackPressed() {
        if (!host.onBackPressed()) moveTaskToBack(true);
    }
    @Override protected void onResume(){
        super.onResume();
        gate.resume();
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

        super.onPause();
    }
    @Override protected void onDestroy() {
        gate.stop();
        screen.stop();
        host.onHostDestroy(this);
        super.onDestroy();
    }
}
