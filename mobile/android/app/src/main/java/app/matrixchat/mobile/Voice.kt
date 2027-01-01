package app.matrixchat.mobile

import android.content.Context
import android.media.MediaPlayer
import android.media.MediaRecorder
import android.os.SystemClock
import kotlinx.coroutines.*
import org.json.JSONObject
import org.matrix.rustcomponents.sdk.*
import java.io.File
import java.time.Duration

/** Audio resources belong to the visible room. A background transition discards unfinished recordings. */
internal class Voice(private val context: Context, private val scope: CoroutineScope, private val emit: (JSONObject) -> Unit) {
    private var recorder: MediaRecorder? = null
    private var path: File? = null
    private var player: MediaPlayer? = null
    private var job: Job? = null
    private var generation = 0
    private var started = 0L
    private var room = ""
    private val levels = mutableListOf<Float>()
    private fun display(state: String, id: String = "") {
        emit(JSONObject().put("type","audio").put("state",state).put("id",id))
    }
    @Synchronized fun cancel() {
        generation++
        job?.cancel()
        job = null
        player?.release()
        player = null
        recorder?.release()
        recorder = null
        path?.delete()
        path = null
        display("idle")
    }
    @Suppress("DEPRECATION")
    @Synchronized fun start(id: String) {
        cancel()
        room = id
        val file = File.createTempFile("nx-record-", ".m4a", context.cacheDir)
        path = file
        val rec = MediaRecorder()
        recorder = rec
        try {
            rec.setAudioSource(MediaRecorder.AudioSource.MIC)
            rec.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            rec.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            rec.setAudioSamplingRate(44100)
            rec.setAudioEncodingBitRate(64000)
            rec.setOutputFile(file.path)
            rec.setMaxDuration(600000)
            rec.setOnInfoListener { r, what, _ ->
                synchronized(this) { if (r === recorder && what == MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED) {
                    cancel()
                    display("limit")
                } }
            }
            rec.setOnErrorListener { r, _, _ ->
                synchronized(this) { if (r === recorder) { cancel();display("failed") } }
            }
            rec.prepare()
            rec.start()
            started = SystemClock.elapsedRealtime()
            levels.clear()
            job = scope.launch {
                while (isActive) {
                    delay(100)
                    synchronized(this@Voice) {
                        if (recorder === rec) levels.add((runCatching { rec.maxAmplitude }.getOrDefault(0)/32767f).coerceIn(0f,1f))
                    }
                }
            }
            display("recording")
        } catch (e: Exception) { cancel(); throw e }
    }
    @Synchronized private fun finish(id: String): Triple<ByteArray,Duration,List<Float>> {
        try {
            check(room == id)
            val duration = SystemClock.elapsedRealtime()-started
            requireNotNull(recorder).stop()
            require(duration in 700..601000)
            val file = requireNotNull(path)
            require(file.length() in 1..8388608L)
            val bins = levels.chunked((levels.size+99).coerceAtLeast(100)/100).map { it.max() }
            return Triple(file.readBytes(),Duration.ofMillis(duration),bins.ifEmpty { listOf(0f) })
        } finally { cancel() }
    }
    suspend fun send(id: String, reply: String?, timeline: Timeline) {
        val (bytes,duration,wave) = finish(id)
        val params = UploadParameters(UploadSource.Data(bytes,"Voice.m4a"),null,null,null,reply)
        timeline.sendVoiceMessage(params,AudioInfo(duration,bytes.size.toULong(),"audio/mp4"),wave).join()
        emit(JSONObject().put("type","uploaded"))
    }
    @Synchronized fun play(client: Client, event: String, source: MediaSource) {
        cancel()
        val attempt = generation
        display("loading",event)
        job = scope.launch {
            try {
                withTimeout(60000) {
                    client.getMediaFile(source,null,"audio/mp4",false,context.cacheDir.path,null).use { handle ->
                        val file = File(handle.path())
                        require(file.length() in 1..16777216L)
                        val p = MediaPlayer()
                        try {
                            file.inputStream().use { p.setDataSource(it.fd) }
                            p.prepare()
                            synchronized(this@Voice) {
                                if (attempt == generation) {
                                    player = p
                                    p.setOnCompletionListener { end(attempt,false) }
                                    p.setOnErrorListener { _,_,_ -> end(attempt,true);true }
                                    p.start()
                                    display("playing",event)
                                } else p.release()
                            }
                        } catch (e: Exception) { p.release(); throw e }
                    }
                }
            } catch (_: Exception) { end(attempt,true) }
        }
    }
    @Synchronized private fun end(attempt: Int, failed: Boolean) {
        if (generation != attempt) return
        cancel()
        if (failed) display("failed")
    }
}
