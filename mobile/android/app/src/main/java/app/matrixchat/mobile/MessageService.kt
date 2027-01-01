package app.matrixchat.mobile

import android.app.*
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.IBinder
import org.json.JSONObject
import org.matrix.rustcomponents.sdk.*

/** Opt-in continuous sync. Notifications contain no message content or room names. */
class MessageService : Service() {
    companion object {
        private const val SYNC = "nx-sync"
        private const val CHAT = "nx-messages"
        private const val CALL = "nx-ringing"
        private const val ID = 4271
        @Volatile var running = false
            private set
        private fun fa(c: Context) = c.getSharedPreferences("ui",0)
            .getString("language",java.util.Locale.getDefault().language) == "fa"
        private fun manager(c: Context) = c.getSystemService(NotificationManager::class.java)
        private fun intent(c: Context, key: Int, room: String? = null) =
            PendingIntent.getActivity(c,key,Intent(c,MainActivity::class.java)
                .putExtra("notificationRoom",room)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        fun enabled(c: Context) = c.getSharedPreferences("ui",0).getBoolean("alerts",false)
        fun set(c: Context, enable: Boolean) {
            val service = Intent(c,MessageService::class.java)
            if (enable) {
                check(manager(c).areNotificationsEnabled())
                if(Build.VERSION.SDK_INT >= 33) check(c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED)
                c.startForegroundService(service)
            } else {
                running = false
                c.stopService(service)
                manager(c).activeNotifications.filter { it.tag == CHAT || it.tag == CALL }
                    .forEach { manager(c).cancel(it.tag,it.id) }
            }
            c.getSharedPreferences("ui",0).edit().putBoolean("alerts",enable).apply()
        }
        fun read(c: Context, room: String) {
            manager(c).cancel(CHAT,room.hashCode())
            manager(c).cancel(CALL,room.hashCode())
        }
        fun alert(c: Context, room: String, call: Boolean) {
            if (!running || !enabled(c) || !manager(c).areNotificationsEnabled()) return
            val channel = if (call) CALL else CHAT
            val title = if (call) (if(fa(c)) "تماس ورودی" else "Incoming call")
                else (if(fa(c)) "پیام جدید" else "New message")
            val notice = Notification.Builder(c,channel)
                .setSmallIcon(if (call) R.drawable.nx_phone else R.drawable.nx_message_circle)
                .setContentTitle("Nexora").setContentText(title)
                .setCategory(if(call) Notification.CATEGORY_CALL else Notification.CATEGORY_MESSAGE)
                .setContentIntent(intent(c,room.hashCode(),room))
                .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true)
            if (call) notice.setTimeoutAfter(45000L)
            manager(c).notify(channel,room.hashCode(),notice.build())
        }
    }
    override fun onBind(intent: Intent?): IBinder? = null
    override fun onCreate() {
        super.onCreate()
        val ir = fa(this)
        manager(this).createNotificationChannels(listOf(
            NotificationChannel(SYNC,if(ir) "همگام‌سازی" else "Sync", NotificationManager.IMPORTANCE_LOW),
            NotificationChannel(CHAT,if(ir) "پیام‌ها" else "Messages",NotificationManager.IMPORTANCE_DEFAULT),
            NotificationChannel(CALL,if(ir) "تماس‌ها" else "Calls",NotificationManager.IMPORTANCE_HIGH)
        ))
        startForeground(ID, Notification.Builder(this,SYNC).setSmallIcon(R.drawable.nx_message_circle)
            .setContentTitle("Nexora").setContentText(if(ir) "دریافت پیام‌ها در پس‌زمینه" else "Listening for messages")
            .setContentIntent(intent(this,0)).setOngoing(true).build())
        running = true
    }
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int) = START_NOT_STICKY
    override fun onDestroy() { running=false; super.onDestroy() }
}

internal class Incoming(private val self: String,private val show: (String,Boolean)->Unit) : SyncNotificationListener {
    private val since = System.currentTimeMillis()-15000
    private val seen = LinkedHashSet<String>()
    @Synchronized override fun onNotification(notification: NotificationItem, roomId: String) {
        val raw = runCatching { JSONObject(notification.rawEvent) }.getOrNull() ?: return
        if (raw.optString("sender")==self || raw.optLong("origin_server_ts") < since) return
        val id = raw.optString("event_id")
        if (id.isBlank() || !seen.add(id)) return
        if (seen.size>512) seen.remove(seen.first())
        val type = raw.optString("type")
        val call = type == "m.call.invite" || type.endsWith("rtc.notification") || type.endsWith("call.notify")
        if (call && System.currentTimeMillis()-raw.optLong("origin_server_ts") > 45000) return
        show(roomId,call)
    }
}
