package app.matrixchat.mobile

import android.app.Dialog
import android.graphics.Color
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.text.InputFilter
import android.text.InputType
import android.view.*
import android.widget.*
import java.security.KeyStore
import java.security.MessageDigest
import javax.crypto.KeyGenerator
import javax.crypto.Mac
import javax.crypto.SecretKey
import android.util.Base64

class AppGate(private val activity: MainActivity) {
    private val prefs = activity.getSharedPreferences("app_gate",0)
    private var prompt: Dialog? = null
    private val alias = "nexora.app.pin"
    private val fa get() = activity.getSharedPreferences("ui",0).getString("language",java.util.Locale.getDefault().language) == "fa"
    private fun t(en: String, ir: String) = if (fa) ir else en
    fun enabled() = prefs.contains("tag")
    var locked = enabled()
        private set
    private fun tag(pin: String, create: Boolean): ByteArray {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        val key = store.getKey(alias,null) as? SecretKey ?: run {
            check(create)
            KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_HMAC_SHA256,"AndroidKeyStore").apply {
                init(KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_SIGN).build())
            }.generateKey()
        }
        return Mac.getInstance("HmacSHA256").apply { init(key) }.doFinal(pin.toByteArray())
    }
    fun stop() {
        prompt?.dismiss()
        prompt = null
        locked = enabled()
        if (locked) activity.window.decorView.visibility = View.INVISIBLE
    }
    fun resume() {
        if (locked) ask(true)
        else activity.window.decorView.visibility = View.VISIBLE
    }
    fun configure() {
        check(!locked)
        ask(false)
    }
    private fun ask(unlock: Boolean) {
        if (prompt?.isShowing == true) return
        val existing = enabled()
        val dialog = Dialog(activity,android.R.style.Theme_Material_NoActionBar)
        prompt = dialog
        dialog.setCancelable(!unlock)
        dialog.window!!.apply {
            addFlags(WindowManager.LayoutParams.FLAG_SECURE)
            setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE)
        }
        val content = LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(0xff182738.toInt())
        }
        val title = TextView(activity).apply {
            textSize = 23f
            setTextColor(Color.WHITE)
            text = when {
                unlock -> t("Unlock Nexora","باز کردن نکسورا")
                existing -> t("Enter PIN to disable lock","برای برداشتن قفل، رمز را وارد کنید")
                else -> t("Set a 6-digit PIN","یک رمز ۶ رقمی انتخاب کنید")
            }
        }
        val input = EditText(activity).apply {
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
            filters = arrayOf(InputFilter.LengthFilter(6))
            isSaveEnabled = false
            importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO
            gravity = Gravity.CENTER
            textSize = 28f
            setTextColor(Color.WHITE)
            letterSpacing = 0.25f
        }
        val error = TextView(activity).apply { setTextColor(0xffffbdab.toInt()) }
        val button = Button(activity).apply { text = t("Continue","ادامه") }
        var first: String? = null
        button.setOnClickListener {
            val pin = input.text.toString()
            input.text.clear()
            if (!pin.matches(Regex("[0-9]{6}"))) {
                error.text = t("Enter six digits","۶ رقم وارد کنید")
                return@setOnClickListener
            }
            try {
                if (existing) {
                    val now = System.currentTimeMillis()
                    if (prefs.getLong("wait",0) > now) {
                        error.text = t("Try again later","کمی بعد دوباره تلاش کنید")
                        return@setOnClickListener
                    }
                    if (!MessageDigest.isEqual(tag(pin,false),Base64.decode(prefs.getString("tag",null),Base64.NO_WRAP))) {
                        val failures = (prefs.getInt("fails",0)+1).coerceAtMost(12)
                        val wait = if (failures < 5) 0L else 30000L shl (failures-5)
                        prefs.edit().putInt("fails",failures).putLong("wait",now+wait).commit()
                        error.text = t("Incorrect PIN","رمز درست نیست")
                        return@setOnClickListener
                    }
                    if (unlock) check(prefs.edit().remove("wait").remove("fails").commit())
                    else check(prefs.edit().clear().commit())
                } else if (first == null) {
                    first = pin
                    title.text = t("Confirm your PIN","رمز را دوباره وارد کنید")
                    error.text = ""
                    return@setOnClickListener
                } else if (first != pin) {
                    error.text = t("PINs do not match","دو رمز یکسان نیستند")
                    return@setOnClickListener
                } else {
                    check(prefs.edit().putString("tag",Base64.encodeToString(tag(pin,true),Base64.NO_WRAP)).commit())
                }
                locked = false
                dialog.dismiss()
                activity.window.decorView.visibility = View.VISIBLE
                activity.unlocked()
            } catch (_: Exception) {
                error.text = t("Could not access Android Keystore","دسترسی به کلید اندروید ممکن نشد")
            }
        }
        input.setOnEditorActionListener { _,_,event ->
            if (event == null || event.action == KeyEvent.ACTION_DOWN) button.performClick()
            true
        }
        content.addView(title)
        content.addView(input,(218*activity.resources.displayMetrics.density).toInt(),-2)
        content.addView(error)
        content.addView(button)
        dialog.setContentView(content)
        dialog.show()
        input.requestFocus()
    }
}
