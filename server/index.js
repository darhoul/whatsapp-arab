const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// قاعدة بيانات متقدمة في الذاكرة
const users = new Map(); // key: socket.id
const userSessions = new Map(); // key: username, value: { socketId, lastSeen }
const chatRooms = new Map(); // key: roomId, value: { type, users, messages }
const userContacts = new Map(); // key: username, value: [contactUsernames]
const unreadMessages = new Map(); // key: username, value: { from: count }

// إنشاء معرف فريد للمحادثة
function generateChatId(user1, user2) {
    const sorted = [user1, user2].sort();
    return crypto.createHash('md5').update(sorted.join(':')).digest('hex');
}

// إنشاء غرفة دردشة عامة
const GENERAL_CHAT_ID = 'general_chat';
chatRooms.set(GENERAL_CHAT_ID, {
    type: 'general',
    users: new Set(),
    messages: []
});

// دالة لحفظ الرسالة
function saveMessage(roomId, messageData) {
    const room = chatRooms.get(roomId);
    if (!room) return false;
    
    room.messages.push(messageData);
    
    // الحفاظ على آخر 200 رسالة
    if (room.messages.length > 200) {
        room.messages = room.messages.slice(-200);
    }
    
    // تحديث الرسائل غير المقروءة
    if (room.type === 'private') {
        const otherUser = room.users.find(u => u !== messageData.username);
        if (otherUser) {
            if (!unreadMessages.has(otherUser)) {
                unreadMessages.set(otherUser, new Map());
            }
            const userUnread = unreadMessages.get(otherUser);
            userUnread.set(messageData.username, (userUnread.get(messageData.username) || 0) + 1);
        }
    }
    
    return true;
}

// دالة لتحميل الرسائل السابقة
function getMessages(roomId, limit = 50) {
    const room = chatRooms.get(roomId);
    if (!room) return [];
    return room.messages.slice(-limit);
}

// دالة لجلب قائمة المستخدمين المتصلين
function getOnlineUsers() {
    const onlineUsers = [];
    for (const [socketId, userData] of users.entries()) {
        if (userData.online) {
            onlineUsers.push({
                username: userData.username,
                avatar: userData.avatar,
                lastSeen: userData.lastSeen
            });
        }
    }
    return onlineUsers;
}

// دالة للتحقق من وجود المستخدم
function isUsernameTaken(username) {
    return userSessions.has(username);
}

// التعامل مع اتصال السوكيت
io.on('connection', (socket) => {
    console.log('🔗 مستخدم متصل:', socket.id);
    
    // الانضمام للدردشة
    socket.on('join', async (userData) => {
        const { username, avatar } = userData;
        
        if (!username || username.length < 3) {
            socket.emit('join_error', 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل');
            return;
        }
        
        if (isUsernameTaken(username)) {
            socket.emit('join_error', 'اسم المستخدم موجود بالفعل، الرجاء اختيار اسم آخر');
            return;
        }
        
        // حفظ بيانات المستخدم
        const userInfo = {
            id: socket.id,
            username: username.trim(),
            avatar: avatar || '1',
            online: true,
            lastSeen: new Date(),
            status: 'متصل الآن',
            privacy: {
                showOnline: true,
                allowPrivate: true
            }
        };
        
        users.set(socket.id, userInfo);
        userSessions.set(username, {
            socketId: socket.id,
            lastSeen: new Date()
        });
        
        // الانضمام للدردشة العامة
        socket.join(GENERAL_CHAT_ID);
        chatRooms.get(GENERAL_CHAT_ID).users.add(username);
        
        // إرسال تأكيد النجاح
        socket.emit('joined_success', {
            username,
            avatar,
            onlineUsers: getOnlineUsers(),
            previousMessages: getMessages(GENERAL_CHAT_ID)
        });
        
        // إعلام المستخدمين الآخرين
        socket.to(GENERAL_CHAT_ID).emit('user_joined', {
            username,
            avatar,
            online: true
        });
        
        // تحديث قائمة المستخدمين للجميع
        io.to(GENERAL_CHAT_ID).emit('update_users', getOnlineUsers());
        
        console.log(`✅ ${username} انضم للدردشة`);
    });
    
    // تبديل الدردشة الخاصة
    socket.on('start_private_chat', (targetUsername) => {
        const sender = users.get(socket.id);
        if (!sender) return;
        
        const targetSession = userSessions.get(targetUsername);
        if (!targetSession) {
            socket.emit('private_chat_error', 'المستخدم غير متصل');
            return;
        }
        
        // إنشاء/الحصول على غرفة الدردشة الخاصة
        const chatId = generateChatId(sender.username, targetUsername);
        
        if (!chatRooms.has(chatId)) {
            chatRooms.set(chatId, {
                type: 'private',
                users: [sender.username, targetUsername],
                messages: []
            });
        }
        
        // انضمام كلا المستخدمين للغرفة
        socket.join(chatId);
        const targetSocket = io.sockets.sockets.get(targetSession.socketId);
        if (targetSocket) {
            targetSocket.join(chatId);
        }
        
        // إرسال تأكيد للمستخدمين
        const roomData = {
            roomId: chatId,
            targetUsername,
            previousMessages: getMessages(chatId)
        };
        
        socket.emit('private_chat_started', roomData);
        if (targetSocket) {
            targetSocket.emit('private_chat_started', {
                roomId: chatId,
                targetUsername: sender.username,
                previousMessages: getMessages(chatId)
            });
        }
        
        console.log(`🔐 دردشة خاصة بين ${sender.username} و ${targetUsername}`);
    });
    
    // إرسال رسالة
    socket.on('send_message', (data) => {
        const user = users.get(socket.id);
        if (!user || !data.text || !data.text.trim()) return;
        
        const messageData = {
            id: Date.now() + Math.random(),
            username: user.username,
            avatar: user.avatar,
            text: data.text.trim(),
            timestamp: new Date().toLocaleTimeString('ar-EG', { 
                hour: '2-digit', 
                minute: '2-digit' 
            }),
            date: new Date().toLocaleDateString('ar-EG'),
            type: data.type || 'text'
        };
        
        // تحديد الغرفة
        let roomId = data.roomId || GENERAL_CHAT_ID;
        
        // إذا كانت غرفة خاصة، تحقق من صلاحية المستخدم
        const room = chatRooms.get(roomId);
        if (room && room.type === 'private') {
            if (!room.users.includes(user.username)) {
                socket.emit('message_error', 'ليس لديك صلاحية لإرسال رسالة في هذه الغرفة');
                return;
            }
        }
        
        // حفظ وإرسال الرسالة
        if (saveMessage(roomId, messageData)) {
            io.to(roomId).emit('new_message', {
                ...messageData,
                roomId
            });
            
            // إذا كانت رسالة خاصة، إرسال إشعار
            if (room && room.type === 'private') {
                const otherUser = room.users.find(u => u !== user.username);
                if (otherUser) {
                    socket.to(roomId).emit('private_notification', {
                        from: user.username,
                        message: data.text.substring(0, 50) + (data.text.length > 50 ? '...' : ''),
                        roomId
                    });
                }
            }
        }
    });
    
    // مؤشر الكتابة
    socket.on('typing', (data) => {
        const user = users.get(socket.id);
        if (!user) return;
        
        const { roomId, isTyping } = data;
        socket.to(roomId).emit('user_typing', {
            username: user.username,
            isTyping,
            roomId
        });
    });
    
    // تحديث الحالة
    socket.on('update_status', (status) => {
        const user = users.get(socket.id);
        if (user) {
            user.status = status;
            user.lastSeen = new Date();
            
            // إعلام المستخدمين الآخرين
            socket.broadcast.emit('user_status_changed', {
                username: user.username,
                status,
                lastSeen: user.lastSeen
            });
        }
    });
    
    // تحديث الإعدادات
    socket.on('update_settings', (settings) => {
        const user = users.get(socket.id);
        if (user) {
            user.privacy = { ...user.privacy, ...settings };
            socket.emit('settings_updated', user.privacy);
        }
    });
    
    // طلب الرسائل السابقة
    socket.on('get_messages', (data) => {
        const { roomId, limit } = data;
        const messages = getMessages(roomId, limit || 50);
        socket.emit('previous_messages', {
            roomId,
            messages
        });
    });
    
    // قراءة الرسائل
    socket.on('mark_as_read', (data) => {
        const user = users.get(socket.id);
        const { from } = data;
        
        if (user && from) {
            const userUnread = unreadMessages.get(user.username);
            if (userUnread) {
                userUnread.delete(from);
            }
            socket.emit('unread_updated', {
                counts: userUnread ? Object.fromEntries(userUnread) : {}
            });
        }
    });
    
    // انقطاع الاتصال
    socket.on('disconnect', () => {
        const user = users.get(socket.id);
        if (user) {
            // تحديث حالة المستخدم
            user.online = false;
            user.lastSeen = new Date();
            
            // تحديث الجلسة
            userSessions.set(user.username, {
                socketId: null,
                lastSeen: user.lastSeen
            });
            
            // إعلام المستخدمين الآخرين
            socket.broadcast.emit('user_left', {
                username: user.username,
                lastSeen: user.lastSeen
            });
            
            // تحديث قائمة المستخدمين
            io.emit('update_users', getOnlineUsers());
            
            console.log(`❌ ${user.username} غادر الدردشة`);
        }
    });
});

// الإعدادات
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

server.listen(PORT, HOST, () => {
    console.log(`
    🚀 خادم واتساب العرب يعمل بنجاح!
    🌐 العنوان: http://${HOST}:${PORT}
    📅 الوقت: ${new Date().toLocaleString('ar-EG')}
    ====================================
    `);
});

// معالجة الأخطاء
process.on('uncaughtException', (err) => {
    console.error('خطأ غير معالج:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('وعد مرفوض غير معالج:', promise, 'السبب:', reason);
});
