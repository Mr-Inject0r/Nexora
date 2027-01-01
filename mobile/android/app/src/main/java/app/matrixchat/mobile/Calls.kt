package app.matrixchat.mobile

import android.os.Build
import io.element.android.call.api.*
import io.element.android.call.api.rtc.MatrixRtcCallIntent
import io.element.android.call.api.rtc.id.RoomId
import io.element.android.call.impl.ElementCallStack
import io.element.android.call.impl.rtc.MatrixRtcNative
import io.element.android.call.sample.matrix.SdkElementCallRoomContext
import io.element.android.call.sample.matrix.SdkMatrixBackend
import io.element.android.call.ui.ElementCallActivity
import kotlinx.coroutines.*
import org.matrix.rustcomponents.sdk.Client
import org.matrix.rustcomponents.sdk.Membership
import javax.net.ssl.HttpsURLConnection
import java.net.URL

internal class Calls(private val app: Nexora) {
    private var stack: ElementCallStack? = null
    private var session: CoroutineScope? = null
    val controller get() = stack?.controller
    private fun build(client: Client): ElementCallStack {
        check(Build.SUPPORTED_ABIS.first() != "x86")
        MatrixRtcNative.ensureInitialized()
        val scope = MainScope()
        try {
            val backend = SdkMatrixBackend(client, scope, open = { url ->
                (URL(url).openConnection() as HttpsURLConnection).apply {
                    instanceFollowRedirects = false
                    connectTimeout = 10000
                    readTimeout = 15000
                }
            })
            return ElementCallStack.Builder(app, backend)
                .roomContext(SdkElementCallRoomContext(client))
                .options(ElementCallOptions(notification = ElementCallNotificationConfig(
                    smallIcon = R.drawable.nx_phone, contentIntent = { ElementCallActivity.pendingIntent(it) }
                )))
                .build(scope).also { stack = it; session = scope }
        } catch (e: Throwable) {
            scope.cancel()
            throw e
        }
    }

    suspend fun show(client: Client, id: String, video: Boolean, joining: Boolean, activity: MainActivity) {
        val room = requireNotNull(client.getRoom(id))
        check(!room.isSpace() && room.membership() == Membership.JOINED)
        val info = room.roomInfo()
        withContext(Dispatchers.Main) {
            check(activity.ready() && !activity.isFinishing)
            val call = (stack ?: build(client)).controller
            if (call.state.value == null) {
                call.startCall(ElementCallData(RoomId(id),
                    if (video) MatrixRtcCallIntent.VIDEO else MatrixRtcCallIntent.AUDIO,
                    isStartingCall = !joining, isDm = info.isDirect || info.isDm))
            } else {
                check(call.state.value?.callData?.roomId == RoomId(id))
                call.setMaximized(true)
            }
            ElementCallActivity.start(activity)
        }
    }

    fun close() {
        controller?.hangUp()
        stack?.close()
        session?.cancel()
        session = null
        stack = null
    }
}
