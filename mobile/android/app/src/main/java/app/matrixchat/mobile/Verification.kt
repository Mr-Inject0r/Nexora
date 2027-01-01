package app.matrixchat.mobile

import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONArray
import org.json.JSONObject
import org.matrix.rustcomponents.sdk.*
import java.util.UUID

/** One active self-verification. A button from an earlier comparison cannot approve a new SAS. */
internal class Verification(
    private val client: Client, private val scope: CoroutineScope, private val emit: (JSONObject) -> Unit
) : SessionVerificationControllerDelegate {
    private val mutex = Mutex()
    @Volatile private var current: SessionVerificationController? = null
    private suspend fun controller(): SessionVerificationController = mutex.withLock {
        current ?: run {
            client.encryption().waitForE2eeInitializationTasks()
            val ctl = client.getSessionVerificationController()
            synchronized(this) {
                check(!stopped)
                ctl.setDelegate(this@Verification)
                current = ctl
            }
            ctl
        }
    }
    private var pending: SessionVerificationRequestDetails? = null
    private var phase = "idle"
    private var proof = ""
    private var timeout: Job? = null
    @Volatile private var stopped = false

    fun listen() {
        scope.launch {
            for (pause in listOf(0L,5000L,30000L)) {
                delay(pause)
                if (stopped) return@launch
                try { controller(); return@launch }
                catch (e: CancellationException) { throw e }
                catch (_: Exception) { /* retry after sync */ }
            }
        }
    }
    @Synchronized private fun show(step: String, values: List<String>? = null) {
        if (stopped) return
        phase = step
        proof = UUID.randomUUID().toString()
        timeout?.cancel()
        if (step in listOf("incoming","waiting","compare","confirming")) {
            val guard = proof
            timeout = scope.launch {
                delay(120000)
                if (valid(guard)) cancel()
            }
        }
        emit(JSONObject().put("type","verification").put("step",step).put("proof",proof)
            .put("device",pending?.deviceId).put("label",pending?.deviceDisplayName)
            .put("values",values?.let { JSONArray(it) }))
        if (step in listOf("failed","cancelled","done")) pending = null
    }
    @Synchronized private fun valid(token: String) = !stopped && token == proof
    @Synchronized override fun didReceiveVerificationRequest(details: SessionVerificationRequestDetails) {
        if (stopped || details.senderProfile.userId != client.userId() || details.deviceId == client.deviceId()
            || phase in listOf("incoming","compare","confirming","waiting")) return
        pending = details
        show("incoming")
    }
    @Synchronized override fun didAcceptVerificationRequest() {
        if (phase != "waiting" || stopped || pending != null) return
        scope.launch { try { controller().startSasVerification() } catch (_: Exception) { didFail() } }
    }
    override fun didStartSasVerification() = Unit
    @Synchronized override fun didReceiveVerificationData(data: SessionVerificationData) {
        if (phase != "waiting") return
        val codes = when(data) {
            is SessionVerificationData.Emojis -> data.emojis.map { it.symbol() }.takeIf { it.size == 7 } ?: return didFail()
            is SessionVerificationData.Decimals -> data.values.map { it.toString() }.takeIf { it.size == 3 } ?: return didFail()
        }
        show("compare", codes)
    }
    override fun didFail() = show("failed")
    override fun didCancel() = show("cancelled")
    @Synchronized override fun didFinish() {
        if (stopped || phase != "confirming") return
        val guard = proof
        scope.launch {
            val verified = withTimeoutOrNull(20000) {
                while (client.encryption().verificationState() != VerificationState.VERIFIED) delay(250)
                true
            } ?: false
            synchronized(this@Verification) {
                if (valid(guard)) show(if (verified) "done" else "failed")
            }
        }
    }
    private suspend fun cancel() {
        try { controller().cancelVerification() } finally { show("cancelled") }
    }
    suspend fun action(action: String, token: String) {
        val ctl = controller()
        val request = synchronized(this) {
            if (action == "request") check(phase in listOf("idle","done","cancelled","failed"))
            else check(valid(token))
            val info = pending
            when (action) {
                "request" -> show("waiting")
                "accept" -> { check(phase == "incoming" && info != null); show("waiting") }
                "yes","no" -> { check(phase == "compare"); show("confirming") }
                "cancel" -> Unit
                else -> error("Unknown verification action")
            }
            info
        }
        try {
            when(action) {
                "request" -> ctl.requestDeviceVerification()
                "accept" -> {
                    ctl.acknowledgeVerificationRequest(client.userId(),requireNotNull(request).flowId)
                    ctl.acceptVerificationRequest()
                }
                "yes" -> ctl.approveVerification()
                "no" -> ctl.declineVerification()
                "cancel" -> cancel()
            }
        } catch (_: Exception) { didFail() }
    }
    @Synchronized fun stop() {
        stopped = true
        timeout?.cancel()
        current?.setDelegate(null)
        current = null
    }
}
