package app.matrixchat.mobile

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONArray
import org.json.JSONObject
import org.matrix.rustcomponents.sdk.*
import uniffi.matrix_sdk_ui.SpaceRoomListPaginationState
import uniffi.ruma_events.StateEventType

private fun card(id:String,name:String?,avatar:String?) =
    JSONObject().put("id",id).put("name",name?.takeIf { it.isNotBlank() } ?: id).put("avatar",avatar)

internal suspend fun peer(room:Room,info:RoomInfo): JSONObject? {
    val own=room.ownUserId()
    info.heroes.firstOrNull { it.userId!=own }?.let { return card(it.userId,it.displayName,it.avatarUrl) }
    info.inviter?.takeIf { it.userId!=own }?.let { return card(it.userId,it.displayName,it.avatarUrl) }
    val member=room.membersNoSync().use { it.nextChunk(12u)?.firstOrNull { m ->
        m.userId!=own && (m.membership is MembershipState.Join || m.membership is MembershipState.Invite)
    }} ?: return null
    return card(member.userId,member.displayName,member.avatarUrl)
}

private suspend fun directory(c:Client,term:String,limit:Int):JSONArray {
    val result=CompletableDeferred<Unit>()
    val items=mutableListOf<RoomDescription>()
    val search=c.roomDirectorySearch()
    val listener=search.results(object:RoomDirectorySearchEntriesListener {
        override fun onUpdate(roomEntriesUpdate:List<RoomDirectorySearchEntryUpdate>) {
            synchronized(items) {
                for (d in roomEntriesUpdate) when(d) {
                    is RoomDirectorySearchEntryUpdate.Append -> items.addAll(d.values)
                    is RoomDirectorySearchEntryUpdate.Clear -> items.clear()
                    is RoomDirectorySearchEntryUpdate.PushFront -> items.add(0,d.value)
                    is RoomDirectorySearchEntryUpdate.PushBack -> items.add(d.value)
                    is RoomDirectorySearchEntryUpdate.PopFront -> items.removeAt(0)
                    is RoomDirectorySearchEntryUpdate.PopBack -> items.removeAt(items.lastIndex)
                    is RoomDirectorySearchEntryUpdate.Insert -> items.add(d.index.toInt(),d.value)
                    is RoomDirectorySearchEntryUpdate.Set -> items[d.index.toInt()]=d.value
                    is RoomDirectorySearchEntryUpdate.Remove -> items.removeAt(d.index.toInt())
                    is RoomDirectorySearchEntryUpdate.Truncate -> items.subList(d.length.toInt(),items.size).clear()
                    is RoomDirectorySearchEntryUpdate.Reset -> { items.clear();items.addAll(d.values) }
                }
                if(items.isNotEmpty()) result.complete(Unit)
            }
        }
    })
    try {
        search.search(term.ifBlank { null },limit.toUInt(),null)
        withTimeoutOrNull(1500){ result.await() }
        return JSONArray(synchronized(items){items.toList()}.map { r ->
            card(r.roomId,r.name ?: r.alias,r.avatarUrl).put("alias",r.alias).put("topic",r.topic)
                .put("members",r.joinedMembers.toLong())
        })
    } finally { listener.cancel(); search.close() }
}

internal suspend fun browse(c:Client,q:JSONObject):JSONObject {
    val res=JSONObject()
    val id=q.optString("room")
    val target=q.optString("target").trim()
    val limit=q.optInt("limit",50).coerceIn(1,500)
    val op=q.getString("op")
    fun joined():Room = requireNotNull(c.getRoom(id)).also { check(it.membership()==Membership.JOINED) }
    when(op) {
        "users" -> {
            require(target.length in 2..255)
            val found=c.searchUsers(target,limit.toULong())
            res.put("items",JSONArray(found.results.map { card(it.userId,it.displayName,it.avatarUrl) })).put("more",found.limited)
        }
        "profile" -> {
            val u=c.getProfile(target)
            res.put("person",card(u.userId,u.displayName,u.avatarUrl))
            res.put("ignored",target in c.ignoredUsers())
        }
        "ignored" -> res.put("items",JSONArray(c.ignoredUsers().map {card(it,it,null)}))
        "ignore" -> if(q.getBoolean("enabled")) c.ignoreUser(target) else c.unignoreUser(target)
        "account" -> res.put("name",c.displayName()).put("avatar",c.avatarUrl())
        "displayName" -> { require(target.length in 1..150);c.setDisplayName(target) }
        "public" -> res.put("items",directory(c,target,limit))
        "members" -> {
            val r=joined()
            val members=r.members().use { it.nextChunk((limit+1).toUInt()).orEmpty() }
            res.put("more",members.size>limit)
            res.put("items",JSONArray(members.take(limit).map {
                card(it.userId,it.displayName,it.avatarUrl).put("invited",it.membership is MembershipState.Invite)
                    .put("banned",it.membership is MembershipState.Ban)
            }))
        }
        "children" -> {
            check(joined().isSpace())
            val list=c.spaceService().spaceRoomList(id)
            try {
                val pages=q.optInt("pages",1).coerceIn(1,12)
                for (i in 1..pages) {
                    if((list.paginationState() as? SpaceRoomListPaginationState.Idle)?.endReached==true) break
                    list.paginate()
                }
                val items=list.rooms().filter { it.roomId!=id }.map {
                    card(it.roomId,it.displayName,it.avatarUrl).put("space",it.roomType is RoomType.Space)
                        .put("members",it.numJoinedMembers.toLong()).put("alias",it.canonicalAlias)
                        .put("topic",it.topic).put("via",JSONArray(it.via))
                }
                res.put("items",JSONArray(items)).put("more",pages<12 &&
                    (list.paginationState() as? SpaceRoomListPaginationState.Idle)?.endReached!=true)
            } finally { list.close() }
        }
        "create" -> {
            val name=q.getString("name").trim()
            require(name.length in 1..150)
            val space=q.getBoolean("space")
            val created=c.createRoom(CreateRoomParameters(name=name,topic=q.optString("topic").trim().ifBlank{null},
                isEncrypted=!space,visibility=RoomVisibility.Private,preset=RoomPreset.PRIVATE_CHAT,isSpace=space))
            res.put("id",created).put("space",space).put("encrypted",!space)
        }
        "join" -> {
            val vias=q.optJSONArray("via") ?: JSONArray()
            val room=c.joinRoomByIdOrAlias(target,(0 until minOf(5,vias.length())).map { vias.getString(it) })
            res.put("id",room.id()).put("space",room.isSpace())
        }
        "accept" -> requireNotNull(c.getRoom(id)).join()
        "favorite" -> joined().setIsFavourite(q.getBoolean("enabled"),null)
        "unread" -> joined().setUnreadFlag(q.getBoolean("enabled"))
        "encrypt" -> { check(!joined().isSpace());joined().enableEncryption() }
        "report" -> joined().reportRoom(target)
        "readAll" -> c.markAllRoomsAsRead()
        "pin" -> joined().timeline().use { if(q.getBoolean("enabled")) it.pinEvent(target) else it.unpinEvent(target) }
        "poll" -> {
            val a=q.getJSONArray("answers")
            require(a.length() in 2..10 && target.isNotBlank())
            val answers=(0 until a.length()).map { a.getString(it).trim() }
            require(answers.none(String::isBlank))
            joined().timeline().use { it.createPoll(target,answers,1u,PollKind.DISCLOSED) }
        }
        "endPoll" -> joined().timeline().use { it.endPoll(target,q.getString("text")) }
        "vote" -> joined().timeline().use { it.sendPollResponse(target,listOf(q.getString("answer"))) }
        else -> {
            val r=joined()
            val p=r.getPowerLevels()
            when(op) {
                "rights" -> res.put("invite",p.canOwnUserInvite()).put("kick",p.canOwnUserKick())
                    .put("ban",p.canOwnUserBan()).put("pin",p.canOwnUserPinUnpin())
                    .put("encrypt",p.canOwnUserSendState(StateEventType.RoomEncryption))
                    .put("name",p.canOwnUserSendState(StateEventType.RoomName))
                    .put("topic",p.canOwnUserSendState(StateEventType.RoomTopic))
                    .put("child",r.isSpace() && p.canOwnUserSendState(StateEventType.SpaceChild))
                "rename" -> { check(p.canOwnUserSendState(StateEventType.RoomName));require(target.isNotBlank());r.setName(target) }
                "topic" -> { check(p.canOwnUserSendState(StateEventType.RoomTopic));r.setTopic(target) }
                "invite" -> { check(p.canOwnUserInvite());r.inviteUserById(target) }
                "kick" -> { check(p.canOwnUserKick());r.kickUser(target,null) }
                "ban" -> { check(p.canOwnUserBan());r.banUser(target,null) }
                "unban" -> { check(p.canOwnUserBan());r.unbanUser(target,null) }
                "addChild","removeChild" -> {
                    check(r.isSpace() && p.canOwnUserSendState(StateEventType.SpaceChild) && target!=id)
                    if(op=="addChild") c.spaceService().addChildToSpace(target,id)
                    else c.spaceService().removeChildFromSpace(target,id)
                }
                else -> error("Unknown operation")
            }
        }
    }
    return res
}
