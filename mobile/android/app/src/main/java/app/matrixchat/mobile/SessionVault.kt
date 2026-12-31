package app.matrixchat.mobile

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import org.json.JSONObject
import org.matrix.rustcomponents.sdk.*

/** Only wrapped session details and the wrapped database passphrase are persisted. */
class SessionVault(context: Context) : ClientSessionDelegate {
    private val prefs = context.getSharedPreferences("matrix", 0)
    private val key by lazy {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        store.getKey("nexora", null) as? SecretKey ?: KeyGenerator.getInstance("AES", "AndroidKeyStore").run {
            init(KeyGenParameterSpec.Builder("nexora", KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build())
            generateKey()
        }
    }
    private fun encode(b: ByteArray) = Base64.encodeToString(b, Base64.NO_WRAP)
    private fun save(name: String, text: String) {
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.ENCRYPT_MODE, key)
        c.updateAAD(name.toByteArray())
        check(prefs.edit().putString(name, encode(c.iv + c.doFinal(text.toByteArray()))).commit())
    }
    private fun read(name: String): String? {
        val bytes = Base64.decode(prefs.getString(name,null) ?: return null, Base64.NO_WRAP)
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128,bytes,0,12))
        c.updateAAD(name.toByteArray())
        return String(c.doFinal(bytes,12,bytes.size-12), Charsets.UTF_8)
    }
    fun password() = read("store") ?: encode(ByteArray(32).apply { SecureRandom().nextBytes(this) }).also { save("store",it) }
    fun session(): Session? {
        val obj = JSONObject(read("session") ?: return null)
        fun optional(k: String) = if (obj.isNull(k)) null else obj.getString(k)
        return Session(obj.getString("token"),optional("refresh"),obj.getString("user"),
            obj.getString("device"),obj.getString("url"),optional("oauth"),SlidingSyncVersion.valueOf(obj.getString("version")))
    }
    override fun retrieveSessionFromKeychain(userId: String) = requireNotNull(session()).also { check(it.userId == userId) }
    @Synchronized override fun saveSessionInKeychain(session: Session) {
        if (!enabled) return
        save("session",JSONObject().put("token",session.accessToken).put("refresh",session.refreshToken)
            .put("user",session.userId).put("device",session.deviceId).put("url",session.homeserverUrl)
            .put("oauth",session.oauthData).put("version",session.slidingSyncVersion.name).toString())
    }
    @Volatile var enabled = true
    @Synchronized fun clear() {
        enabled = false
        check(prefs.edit().clear().commit())
    }
}
