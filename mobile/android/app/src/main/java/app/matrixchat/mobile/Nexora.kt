package app.matrixchat.mobile

import android.app.Application
import org.matrix.rustcomponents.sdk.*
import com.facebook.react.*
import com.facebook.react.bridge.*
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint
import com.facebook.react.defaults.DefaultReactHost
import com.facebook.react.shell.MainReactPackage
import com.facebook.react.soloader.OpenSourceMergedSoMapping
import com.facebook.react.uimanager.ViewManager
import com.facebook.soloader.SoLoader

class Nexora : Application(), ReactApplication {
    override val reactHost by lazy {
        DefaultReactHost.getDefaultReactHost(this, listOf(MainReactPackage(), MatrixPackage()), useDevSupport = false)
    }

    override fun onCreate() {
        super.onCreate()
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
