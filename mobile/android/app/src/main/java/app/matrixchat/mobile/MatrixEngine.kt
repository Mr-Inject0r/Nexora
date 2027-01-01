package app.matrixchat.mobile

import android.content.Intent
import android.net.Uri
import android.util.Base64
import android.provider.OpenableColumns
import com.facebook.react.bridge.ReactApplicationContext
import java.io.File
import java.net.URI
import java.util.UUID
import kotlinx.coroutines.*
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.sync.withPermit
import com.facebook.react.bridge.Promise
import org.json.JSONArray
import org.json.JSONObject
import org.matrix.rustcomponents.sdk.*
import uniffi.matrix_sdk_base.EncryptionState

private const val CALLBACK = "app.matrixchat.nexora://auth/callback"
private const val SITE = "https://mr-inject0r.github.io/Nexora/"
private fun event(type: String) = JSONObject().put("type",type)

class MatrixEngine(private val context: ReactApplicationContext) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val commands = Channel<JSONObject>(64)
    private val refresh = Channel<Unit>(Channel.CONFLATED)
    private val vault = SessionVault(context)
    @Volatile private var client: Client? = null
    private var login: Client? = null
    private var sso: SsoHandler? = null
    private var awaiting = false
    private var sync: TaskHandle? = null
    private var watchdog: Job? = null
    @Volatile private var lastSync = 0L
    private var listener: TaskHandle? = null
    private var timeline: Timeline? = null
    private var rows: NativeTimeline? = null
    @Volatile private var selected: String? = null
    private var roomList = JSONArray()
    private var spaces = JSONArray()
    private val requests = kotlinx.coroutines.sync.Semaphore(3)
    fun directory(payload:String,promise:Promise) {
        val current=client
        if(current==null) { promise.reject("AUTH","Signed out");return }
        scope.launch {
            try {
                val req=JSONObject(payload)
                val result=withTimeout(30000L) {
                    requests.withPermit {
                        check(current===client)
                        browse(current,req)
                    }
                }
                check(current===client)
                if(req.getString("op") !in setOf("users","profile","public","members","children","rights","ignored","account"))
                    refresh.trySend(Unit)
                promise.resolve(result.toString())
            } catch (e:Exception) {
                promise.reject("MATRIX",e.javaClass.simpleName)
            }
        }
    }
    private var connected = false
    private var pendingFile: JSONObject? = null
    private var pendingSave: MediaSource? = null
    private var historyDone = false
    private val app = context.applicationContext as Nexora
    private val voice = Voice(context,scope,::emit)
    private var verification: Verification? = null
    private val foreground = object : com.facebook.react.bridge.LifecycleEventListener {
        override fun onHostResume() {
            if (client != null && MessageService.enabled(context) && !MessageService.running)
                runCatching { MessageService.set(context,true) }
        }
        override fun onHostPause() { voice.cancel() }
        override fun onHostDestroy() { voice.cancel() }
    }
    private val prefs = context.getSharedPreferences("ui",0)
    private fun emit(value: JSONObject) {
        if (scope.isActive) context.emitDeviceEvent("matrixState",value.toString())
    }

    init {
        context.addLifecycleEventListener(foreground)
        scope.launch {
            for(q in commands) {
                try {
                    withTimeout(if(q.optString("op") in listOf("upload","voiceSend")) 120000L else 40000L) { runCommand(q) }
                    if(q.has("id")) emit(event("ack").put("id",q.getString("id")).put("ok",true))
                } catch (e: Exception) {
                    if (!isActive) break
                    android.util.Log.w("Nexora",q.optString("op")+" failed "+e.javaClass.simpleName)
                    if(q.has("id")) emit(event("ack").put("id",q.getString("id")).put("ok",false))
                    else if(q.optString("op") !in listOf("rooms","update","read","typing","thumbnail"))
                        emit(event("error").put("op",q.optString("op")))
                }
            }
        }
        scope.launch {
            for (tick in refresh) {
                delay(250)
                commands.send(JSONObject().put("op","rooms"))
            }
        }
    }
    fun command(payload: String) {
        val q = JSONObject(payload)
        if (!commands.trySend(q).isSuccess) emit(event("error").put("op","busy"))
    }
    fun close() {
        context.removeLifecycleEventListener(foreground)
        verification?.stop()
        voice.cancel()
        context.runOnUiQueueThread { app.calls.close() }
        context.stopService(Intent(context,MessageService::class.java))
        listener?.cancel()
        sync?.cancel()
        scope.cancel()
        commands.close()
        refresh.close()
    }
    private suspend fun build(server: String): Client {
        val url = URI(if(server.startsWith("https://")) server else "https://"+server)
        require(url.host!=null && url.scheme=="https" && url.userInfo==null && url.fragment==null && url.query==null)
        val folder = prefs.getString("folder",null) ?: UUID.randomUUID().toString().also {
            check(prefs.edit().putString("folder",it).commit())
        }
        val data = File(context.noBackupFilesDir,folder).apply { mkdirs() }
        val cache = File(context.cacheDir,folder).apply { mkdirs() }
        return ClientBuilder().serverNameOrHomeserverUrl(server)
            .sqliteStore(SqliteStoreBuilder(data.path,cache.path).passphrase(vault.password()))
            .setSessionDelegate(vault).slidingSyncVersionBuilder(SlidingSyncVersionBuilder.NONE)
            .build().also { require(it.homeserver().startsWith("https://")) }
    }
    private suspend fun activate(c: Client) {
        vault.enabled = true
        vault.saveSessionInKeychain(c.session())
        client=c
        login=null
        awaiting=false
        sso=null
        verification = Verification(c,scope,::emit).also { it.listen() }
        scope.launch {
            try {
                c.registerNotificationHandler(Incoming(c.userId()) { room,call ->
                    context.runOnUiQueueThread {
                        if (client !== c) return@runOnUiQueueThread
                        val visible = (context.currentActivity as? MainActivity)?.ready() == true
                        if (call && visible) emit(event("ring").put("room",room))
                        else if (!visible || room != selected) runCatching { MessageService.alert(context,room,call) }
                    }
                })
            } catch (_: Exception) { if(client === c) emit(event("error").put("op","alerts")) }
        }
        withContext(Dispatchers.Main) { foreground.onHostResume() }
        startSync(c)
        watchdog?.cancel()
        watchdog = scope.launch {
            while (isActive && client === c) {
                delay(45000)
                if (android.os.SystemClock.elapsedRealtime()-lastSync > 90000)
                    commands.send(event("watchdog").put("op","watchdog"))
            }
        }
        publish()
        loadRooms(c)
    }
    private fun startSync(c: Client) {
        sync?.cancel()
        lastSync = android.os.SystemClock.elapsedRealtime()
        sync = c.syncV2(SyncSettingsV2(timeoutMs=30000uL),object: SyncListenerV2 {
            override fun onUpdate(response: SyncResponseV2) {
                if (client !== c) return
                lastSync = android.os.SystemClock.elapsedRealtime()
                (response.rooms.joined + response.rooms.left).forEach { previews.remove(it) }
                refresh.trySend(Unit)
            }
        })
    }
    // /sync v2 may deliver membership before it has populated latestEvent().
    // Load missing previews only for visible rows, with two requests at most.
    private val previewSlots = kotlinx.coroutines.sync.Semaphore(2)
    private val previews = java.util.concurrent.ConcurrentHashMap<String,JSONObject>()
    private val fetching = java.util.concurrent.ConcurrentHashMap.newKeySet<String>()
    private fun preview(c: Client, id: String) {
        if (id in previews.keys || !fetching.add(id)) return
        scope.launch {
            previewSlots.acquire()
            try {
                if (c !== client) return@launch
                withTimeout(12000) {
                    val r=c.getRoom(id) ?: return@withTimeout
                    if (r.membership()!=Membership.JOINED) return@withTimeout
                    val t=r.timeline()
                    val available=CompletableDeferred<JSONObject>()
                    val stream=NativeTimeline(c.userId()) { items ->
                        items.messages().optJSONObject(0)?.let { available.complete(it) }
                    }
                    val task=t.addListener(stream)
                    try {
                        if (!available.isCompleted) t.paginateBackwards(10u)
                        val latest=withTimeoutOrNull(1500) { available.await() }
                        if(c===client && latest!=null) {
                            previews.putIfAbsent(id,latest)
                            refresh.trySend(Unit)
                        }
                    } finally { task.cancel() }
                }
            } catch (_: Exception) {
                // Retry when the row comes back into view.
            } finally {
                fetching.remove(id)
                previewSlots.release()
            }
        }
    }
    private suspend fun loadRooms(c: Client) {
        val summaries = c.rooms().filter { it.membership() in setOf(Membership.JOINED,Membership.INVITED) }
            .map { r ->
                val info=r.roomInfo()
                val space=r.isSpace()
                val direct=!space && (info.isDm || info.isDirect)
                val e=if(space) null else r.latestEvent()
                val preview=when(e) {
                    is LatestEventValue.Remote -> e.content.message()
                    is LatestEventValue.Local -> e.content.message()
                    else -> null
                }
                val ts=when(e) {
                    is LatestEventValue.Remote -> e.timestamp.toLong()
                    is LatestEventValue.Local -> e.timestamp.toLong()
                    else -> 0L
                }
                val fallback=previews[r.id()]?.takeIf { it.optLong("ts")>=ts }
                JSONObject().put("id",r.id()).put("name",info.displayName ?: info.rawName ?: r.id())
                    .put("avatar",info.avatarUrl).put("unread",info.numUnreadMessages.toLong())
                    .put("encrypted",info.encryptionState==EncryptionState.ENCRYPTED)
                    .put("members",info.joinedMembersCount.toLong()).put("direct",direct)
                    .put("calling",!space && r.hasActiveRoomCall())
                    .put("space",space).put("favorite",info.isFavourite).put("alias",info.canonicalAlias)
                    .put("marked",info.isMarkedUnread).put("pinIds",JSONArray(info.pinnedEventIds.orEmpty()))
                    .put("peer",if(direct) peer(r,info) else null)
                    .put("invited",info.membership==Membership.INVITED).put("topic",info.topic)
                    .put("ts",fallback?.optLong("ts") ?: ts).put("preview",(fallback?.optString("text") ?: preview?.body())?.take(130))
                    .put("locked",fallback?.optBoolean("encrypted") ?: (preview?.kind is MsgLikeKind.UnableToDecrypt))
            }.sortedByDescending { it.optLong("ts") }
        if (selected!=null && summaries.none { it.optString("id")==selected && !it.optBoolean("space") }) clearRoom()
        roomList = JSONArray(summaries.filterNot { it.optBoolean("space") })
        spaces = JSONArray(summaries.filter { it.optBoolean("space") })
        publish()
    }
    private fun publish() {
        val c=client ?: return
        emit(event("data").put("rooms",roomList).put("spaces",spaces).put("user",c.userId()).put("active",selected)
            .put("writable",timeline!=null).put("messages",rows?.messages() ?: JSONArray())
            .put("historyDone",historyDone).put("offline",!connected))
    }
    private fun clearRoom() {
        voice.cancel()
        listener?.cancel()
        listener=null
        timeline=null
        rows=null
        selected=null
        historyDone=false
        pendingFile=null
        pendingSave=null
    }
    private suspend fun open(c: Client,id: String) {
        clearRoom()
        if(id.isBlank() || id=="null") { publish();return }
        val room=requireNotNull(c.getRoom(id))
        check(!room.isSpace())
        MessageService.read(context,id)
        selected=id
        if(room.membership()!=Membership.JOINED) { publish();return }
        val t=room.timeline()
        val stream=NativeTimeline(c.userId()) {
            commands.trySend(JSONObject().put("op","update").put("room",id))
        }
        rows=stream
        timeline=t
        listener=t.addListener(stream)
        publish()
        if(stream.messages().length()==0) historyDone=t.paginateBackwards(30u)
    }

    private suspend fun auth(q: JSONObject) {
        check(client==null)
        when(q.getString("op")) {
            "discover" -> {
                awaiting=false
                sso=null
                login?.close()
                login=null
                val c=build(q.getString("server"))
                val info=c.homeserverLoginDetails()
                login=c
                emit(event("methods").put("password",info.supportsPasswordLogin())
                    .put("browser",info.supportsOauthLogin()||info.supportsSsoLogin())
                    .put("register",info.supportsOauthLogin() && info.supportedOauthPrompts().contains(OAuthPrompt.Create))
                    .put("host",c.homeserver()))
            }
            "password" -> {
                val c=requireNotNull(login)
                c.login(q.getString("user"),q.getString("password"),"Nexora Android",null)
                activate(c)
            }
            "browser" -> {
                val c=requireNotNull(login)
                val url=if(c.homeserverLoginDetails().supportsOauthLogin()) {
                    val config=OAuthConfiguration("Nexora",CALLBACK,SITE,null,null,null,emptyMap())
                    c.urlForOauth(config,if(q.optBoolean("register")) OAuthPrompt.Create else null,null,null,null).loginUrl()
                } else c.startSsoLogin(CALLBACK,null).also { sso=it }.url()
                require(URI(url).scheme=="https")
                awaiting=true
                withContext(Dispatchers.Main) {
                    requireNotNull(context.currentActivity).startActivity(Intent(Intent.ACTION_VIEW,Uri.parse(url)))
                }
                emit(event("waiting"))
            }
            "callback" -> {
                val url=q.getString("url")
                if(!awaiting || url.substringBefore('?')!=CALLBACK) return
                awaiting=false
                val c=requireNotNull(login)
                sso?.finish(url) ?: c.loginWithOauthCallback(url)
                activate(c)
            }
        }
    }

    private suspend fun picker(save: Boolean, name: String) {
        val intent=if(save) Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/octet-stream")
            .putExtra(Intent.EXTRA_TITLE,name.substringAfterLast('/').take(100))
            else Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*")
        withContext(Dispatchers.Main) {
            requireNotNull(context.currentActivity).startActivityForResult(intent.addCategory(Intent.CATEGORY_OPENABLE),if(save) 42 else 41)
        }
    }

    private suspend fun upload(uri: Uri,t: Timeline) {
        val job=pendingFile ?: return
        pendingFile=null
        require(uri.scheme=="content" && job.optString("room")==selected)
        val resolver=context.contentResolver
        val name=resolver.query(uri,arrayOf(OpenableColumns.DISPLAY_NAME),null,null,null)?.use {
            if(it.moveToFirst()) it.getString(0) else null
        }?.substringAfterLast('/')?.take(128) ?: "file"
        val bytes=requireNotNull(resolver.openInputStream(uri)).use { input ->
            val out=java.io.ByteArrayOutputStream()
            val buffer=ByteArray(32768)
            while(true) {
                val n=input.read(buffer)
                if(n<0) break
                require(out.size()+n<=16*1024*1024)
                out.write(buffer,0,n)
            }
            out.toByteArray()
        }
        val params=UploadParameters(UploadSource.Data(bytes,name),null,null,null,job.optString("reply").ifBlank { null })
        val mime=resolver.getType(uri)
        val size=bytes.size.toULong()
        if(mime?.startsWith("image/")==true) {
            val options=android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds=true }
            android.graphics.BitmapFactory.decodeByteArray(bytes,0,bytes.size,options)
            require(options.outWidth>0 && options.outHeight>0)
            t.sendImage(params,null,ImageInfo(options.outHeight.toULong(),options.outWidth.toULong(),mime,size,null,null,null,null)).join()
        } else t.sendFile(params,FileInfo(mime,size,null,null)).join()
        emit(event("uploaded"))
    }
    private val thumbnails = kotlinx.coroutines.sync.Semaphore(3)
    private fun thumbnail(c: Client,q: JSONObject) {
        val key=q.getString("key")
        val src=if(key.startsWith("mxc://")) MediaSource.fromUrl(key) else rows?.source(key) ?: return
        scope.launch {
            thumbnails.acquire()
            try {
                val px=if(key.startsWith("mxc://")) 112uL else 420uL
                val bytes=withTimeout(12000) { c.getMediaThumbnail(src,px,px) }
                if(client===c && bytes.size<=768*1024)
                    emit(event("thumb").put("key",key).put("uri","data:image/jpeg;base64,"+Base64.encodeToString(bytes,Base64.NO_WRAP)))
            } catch (_: Exception) {
                // A missing thumbnail leaves the initials or filename visible.
            } finally { thumbnails.release() }
        }
    }
    // Android can deliver the permission result before the permission window has lost focus.
    private suspend fun visibleActivity(): MainActivity = withContext(Dispatchers.Main) {
        val screen = context.currentActivity as MainActivity
        withTimeout(2000) {
            while (!screen.ready()) {
                check(context.currentActivity === screen && !screen.isLocked && !screen.isFinishing)
                delay(32)
            }
        }
        screen
    }
    private suspend fun runCommand(q: JSONObject) {
        val op=q.getString("op")
        if(op=="sync") {
            if(client!=null) { publish();return }
            val session=vault.session()
            if(session==null) emit(event("auth"))
            else {
                val c=build(session.homeserverUrl)
                c.restoreSession(session)
                activate(c)
            }
            return
        }
        if(op in listOf("discover","password","browser","callback")) { auth(q);return }
        val c=client ?: return
        val id=q.optString("room")
        val eid=q.optString("event")
        when(op) {
            "watchdog" -> if(android.os.SystemClock.elapsedRealtime()-lastSync > 90000) {
                connected=false
                publish()
                startSync(c)
            }
            "settings" -> {
                val pinEnabled = context.getSharedPreferences("app_gate",0).contains("tag")
                emit(event("settings").put("locked",pinEnabled).put("alerts",MessageService.running)
                    .put("device",c.deviceId()).put("verified",c.encryption().verificationState()==VerificationState.VERIFIED))
            }
            "notification" -> withContext(Dispatchers.Main) {
                (context.currentActivity as? MainActivity)?.takeRoom()?.let { room ->
                    if (room.startsWith("!") && room.length<=255) emit(event("notice").put("room",room))
                }
            }
            "alerts" -> withContext(Dispatchers.Main) {
                MessageService.set(context,q.getBoolean("enabled"))
                command("""{"op":"settings"}""")
            }
            "lock" -> withContext(Dispatchers.Main) {
                (context.currentActivity as MainActivity).configureLock()
            }
            "verify" -> requireNotNull(verification).action(q.getString("action"),q.optString("proof"))
            "audioStop" -> voice.cancel()
            "rooms" -> { connected=true;loadRooms(c) }
            "preview" -> preview(c,id)
            "update" -> if(id==selected) {
                val latest=rows?.messages()?.optJSONObject(0)
                if (latest==null) previews.remove(id) else previews[id]=latest
                publish()
                refresh.trySend(Unit)
            }
            "thumbnail" -> thumbnail(c,q)
            "open" -> open(c,id)
            "logout" -> {
                c.logout()
                watchdog?.cancel()
                verification?.stop()
                verification=null
                withContext(Dispatchers.Main) {
                    MessageService.set(context,false)
                    app.calls.close()
                }
                sync?.cancel()
                clearRoom()
                client=null
                connected=false
                previews.clear()
                roomList=JSONArray()
                spaces=JSONArray()
                vault.clear()
                prefs.edit().remove("folder").commit()
                c.close()
                emit(event("auth"))
            }
            "recover" -> { c.encryption().recover(q.getString("key"));emit(event("recovered")) }
            "new" -> {
                val target=q.getString("target")
                val room=if(target.startsWith("@")) c.getDmRoom(target) ?: run {
                    val created=c.createRoom(CreateRoomParameters(name=null,isEncrypted=true,isDirect=true,
                        visibility=RoomVisibility.Private,preset=RoomPreset.TRUSTED_PRIVATE_CHAT,invite=listOf(target)))
                    c.getRoom(created) ?: c.awaitRoomRemoteEcho(created)
                } else c.joinRoomByIdOrAlias(target,emptyList())
                loadRooms(c)
                emit(event("joined").put("room",room.id()).put("space",room.isSpace()))
            }
            "accept","leave" -> {
                val room=requireNotNull(c.getRoom(id))
                if(op=="accept") room.join() else room.leave()
                loadRooms(c)
                if(op=="accept") open(c,id)
            }
            else -> {
                check(id==selected && c.getRoom(id)?.membership()==Membership.JOINED)
                val t=requireNotNull(timeline)
                when(op) {
                    "send" -> {
                        val text=q.getString("text")
                        require(text.isNotBlank())
                        val msg=messageEventContentFromMarkdown(text)
                        when {
                            q.has("edit") -> c.getRoom(id)!!.edit(q.getString("edit"),msg)
                            q.has("reply") -> t.sendReply(msg,q.getString("reply"))
                            else -> t.send(msg)
                        }
                    }
                    "read" -> t.sendReadReceipt(ReceiptType.READ_PRIVATE,eid)
                    "react" -> t.toggleReaction(EventOrTransactionId.EventId(eid),q.getString("key"))
                    "delete" -> t.redactEvent(EventOrTransactionId.EventId(eid),null)
                    "older" -> {
                        if(!historyDone) historyDone=t.paginateBackwards(40u)
                        publish()
                        emit(event("older"))
                    }
                    "call" -> {
                        voice.cancel()
                        try {
                            app.calls.show(c,id,q.optBoolean("video"),q.optBoolean("joining"),visibleActivity())
                        } catch (_: LinkageError) { error("Unsupported RTC runtime") }
                    }
                    "voiceStart" -> withContext(Dispatchers.Main) {
                        check(visibleActivity().ready() && app.calls.controller?.state?.value == null)
                        voice.start(id)
                    }
                    "retry" -> {
                        check(t.retrySend(EventOrTransactionId.TransactionId(eid),SendTarget.Event))
                        c.getRoom(id)?.enableSendQueue(true)
                    }
                    "voiceSend" -> voice.send(id,q.optString("reply").ifBlank { null },t)
                    "play" -> voice.play(c,eid,requireNotNull(rows?.source(eid)))
                    "attach" -> { pendingFile=q;picker(false,"") }
                    "upload" -> upload(Uri.parse(q.getString("uri")),t)
                    "download" -> {
                        pendingSave=requireNotNull(rows?.source(eid))
                        picker(true,q.getString("name"))
                    }
                    "save" -> {
                        val src=pendingSave ?: return
                        pendingSave=null
                        val uri=Uri.parse(q.getString("uri"))
                        require(uri.scheme=="content")
                        c.getMediaFile(src,null,"application/octet-stream",false,context.cacheDir.path,null).use { handle ->
                            File(handle.path()).inputStream().use { input ->
                                requireNotNull(context.contentResolver.openOutputStream(uri)).use { input.copyTo(it) }
                            }
                        }
                        emit(event("saved"))
                    }
                }
            }
        }
    }
}
