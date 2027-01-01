package app.matrixchat.mobile

import org.matrix.rustcomponents.sdk.*
import org.json.JSONArray
import org.json.JSONObject

internal fun TimelineItemContent.message() = (this as? TimelineItemContent.MsgLike)?.content
internal fun MsgLikeContent.body(): String? = when (val k = kind) {
    is MsgLikeKind.Message -> k.content.body
    is MsgLikeKind.Sticker -> k.body
    is MsgLikeKind.Poll -> k.question
    is MsgLikeKind.UnableToDecrypt -> ""
    else -> null
}

// Virtual timeline entries must keep their indices until all SDK diffs have been applied.
internal class NativeTimeline(private val user: String, private val changed: (NativeTimeline) -> Unit) : TimelineListener {
    private val rows = ArrayList<JSONObject?>()
    private val sources = mutableMapOf<String, MediaSource>()
    @Synchronized fun source(id: String) = sources[id]
    private fun convert(item: TimelineItem): JSONObject? {
        val e = item.asEvent() ?: return null
        val msg = e.content.message() ?: return null
        val body = msg.body() ?: return null
        val id = when (val v = e.eventOrTransactionId) {
            is EventOrTransactionId.EventId -> v.eventId
            is EventOrTransactionId.TransactionId -> v.transactionId
        }
        val type = (msg.kind as? MsgLikeKind.Message)?.content?.msgType
        val source = when(type) {
            is MessageType.Image -> type.content.source
            is MessageType.File -> type.content.source
            is MessageType.Audio -> type.content.source
            is MessageType.Video -> type.content.source
            else -> (msg.kind as? MsgLikeKind.Sticker)?.source
        }
        if (source != null) sources[id] = source
        val profile = e.senderProfile as? ProfileDetails.Ready
        val poll=msg.kind as? MsgLikeKind.Poll
        return JSONObject().put("id",id)
            .put("answers",poll?.let { JSONArray(it.answers.map { answer ->
                val voters=poll.votes[answer.id].orEmpty()
                JSONObject().put("id",answer.id).put("text",answer.text)
                    .put("votes",voters.size).put("mine",user in voters)
            }) }).put("ended",poll?.endTime!=null).put("disclosed",poll?.kind==PollKind.DISCLOSED).put("sender",e.sender).put("name",profile?.displayName ?: e.sender)
            .put("avatar",profile?.avatarUrl).put("text",body).put("ts",e.timestamp.toLong())
            .put("encrypted",msg.kind is MsgLikeKind.UnableToDecrypt).put("reply",msg.inReplyTo?.eventId())
            .put("editable",e.isEditable).put("media",source!=null).put("image",type is MessageType.Image)
            .put("audio",type is MessageType.Audio)
            .put("duration",(type as? MessageType.Audio)?.content?.info?.duration?.seconds)
            .put("read",e.readReceipts.keys.any { it != user }).put("status",when(e.localSendState) {
                is EventSendState.SendingFailed -> "not_sent"
                is EventSendState.NotSentYet -> "sending"
                else -> if(id.startsWith("$")) null else "sending"
            }).put("reactions",JSONArray(e.reactions.map { r ->
                JSONObject().put("key",r.key).put("count",r.senders.size).put("mine",r.senders.any { it.senderId == user })
            }))
    }

    @Synchronized override fun onUpdate(diff: List<TimelineDiff>) {
        for (d in diff) when (d) {
            is TimelineDiff.Append -> rows.addAll(d.values.map(::convert))
            is TimelineDiff.Clear -> rows.clear()
            is TimelineDiff.PushFront -> rows.add(0,convert(d.value))
            is TimelineDiff.PushBack -> rows.add(convert(d.value))
            is TimelineDiff.PopFront -> rows.removeAt(0)
            is TimelineDiff.PopBack -> rows.removeAt(rows.lastIndex)
            is TimelineDiff.Insert -> rows.add(d.index.toInt(),convert(d.value))
            is TimelineDiff.Set -> rows[d.index.toInt()] = convert(d.value)
            is TimelineDiff.Remove -> rows.removeAt(d.index.toInt())
            is TimelineDiff.Truncate -> rows.subList(d.length.toInt(),rows.size).clear()
            is TimelineDiff.Reset -> { rows.clear(); rows.addAll(d.values.map(::convert)) }
        }
        sources.keys.retainAll(rows.mapNotNull { it?.takeIf { row -> row.optBoolean("media") }?.getString("id") }.toSet())
        changed(this)
    }
    @Synchronized fun messages() = JSONArray(rows.asReversed().filterNotNull())
}
