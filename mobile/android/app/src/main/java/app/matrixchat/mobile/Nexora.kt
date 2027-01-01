package app.matrixchat.mobile

import android.app.Application
import android.content.Context
import android.content.Intent
import androidx.activity.ComponentActivity
import androidx.compose.runtime.Composable
import io.element.android.call.api.ElementCallController
import io.element.android.call.impl.ElementCallPictureInPicture
import io.element.android.call.ui.ElementCallActivity
import io.element.android.call.ui.theme.ElementCallStyle
import org.matrix.rustcomponents.sdk.*
import com.facebook.react.*
import com.facebook.react.bridge.*
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint
import com.facebook.react.defaults.DefaultReactHost
import com.facebook.react.shell.MainReactPackage
import com.facebook.react.soloader.OpenSourceMergedSoMapping
import com.facebook.react.uimanager.ViewManager
import com.facebook.soloader.SoLoader

class Nexora : Application(), ReactApplication, ElementCallActivity.Host {
    internal val calls by lazy { Calls(this) }
    override val elementCallController: ElementCallController? get() = calls.controller
    override fun leaveCallScreenIntent(context: Context) =
        Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    override fun onCallActivityCreated(activity: ComponentActivity, controller: ElementCallController) {
        activity.window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
        ElementCallPictureInPicture.attach(activity, controller)
    }
    @Composable override fun CallScreenContent(content: @Composable (ElementCallStyle?) -> Unit) {
        val locale = java.util.Locale.forLanguageTag(getSharedPreferences("ui",0)
            .getString("language",java.util.Locale.getDefault().language) ?: "en")
        val config = android.content.res.Configuration(androidx.compose.ui.platform.LocalConfiguration.current)
        config.setLocale(locale)
        val resources = createConfigurationContext(config).resources
        androidx.compose.runtime.CompositionLocalProvider(
            androidx.compose.ui.platform.LocalConfiguration provides config,
            androidx.compose.ui.platform.LocalResources provides resources,
            androidx.compose.ui.platform.LocalLayoutDirection provides if (locale.language == "fa")
                androidx.compose.ui.unit.LayoutDirection.Rtl else androidx.compose.ui.unit.LayoutDirection.Ltr
        ) { content(null) }
    }

    override val reactHost by lazy {
        DefaultReactHost.getDefaultReactHost(this, listOf(MainReactPackage(), MatrixPackage()), useDevSupport = false)
    }

    override fun onCreate() {
        super.onCreate()
        System.loadLibrary("matrix_sdk_ffi")
        org.matrix.rustsdk.Android.init(applicationContext)
        initPlatform(TracingConfiguration(LogLevel.ERROR, emptyList(), emptyList(), false, null, null), false)
        SoLoader.init(this, OpenSourceMergedSoMapping)
        DefaultNewArchitectureEntryPoint.load()
    }
}

class MatrixPackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
        listOf(MatrixPanel(context))
    override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}

class MatrixPanel(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName() = "MatrixPanel"

    private val engine = MatrixEngine(context)

    @ReactMethod
    fun command(payload: String) = engine.command(payload)

    @ReactMethod
    fun directory(payload: String, promise: Promise) = engine.directory(payload, promise)

    override fun invalidate() {
        engine.close()
        super.invalidate()
    }

    @ReactMethod
    fun locked(promise: Promise) {
        context.runOnUiQueueThread { promise.resolve((context.currentActivity as? MainActivity)?.isLocked() != false) }
    }

    @ReactMethod
    fun theme(dark: Boolean, remember: Boolean) {
        if (remember) context.getSharedPreferences("ui", 0).edit().putBoolean("dark", dark).apply()
        context.runOnUiQueueThread { (context.currentActivity as? MainActivity)?.theme(dark) }
    }

    @ReactMethod
    fun language(code: String) {
        if (code == "fa" || code == "en") {
            context.getSharedPreferences("ui", 0).edit().putString("language", code).apply()
        }
    }
}
