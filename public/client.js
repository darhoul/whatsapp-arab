// ثوابت وإعدادات
const socket = io();
const EMOJIS = {
    faces: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥸', '🤩', '🥳'],
    hands: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🙏'],
    hearts: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝'],
    objects: ['📱', '💻', '⌚', '📷', '🎥', '📹', '📼', '💾', '📀', '📠', '📺', '📻', '🎙️', '🎚️', '🎛️', '🧭', '⏱️', '⏲️', '⏰', '🕰️']
};

// حالة التطبيق
const appState = {
    currentUser: null,
    currentChat: {
        type: 'general', // 'general' أو 'private'
        roomId: 'general_chat',
        targetUser: null
    },
    onlineUsers: [],
    unreadMessages: {},
    settings: {
        notifications: true,
        sound: true,
        darkMode: false,
        privacy: 'all',
        messagePrivacy: 'all'
    },
    typingTimeout: null,
    selectedAvatar: '1'
};

// عناصر DOM
const elements = {
    // الشاشات
    loginSection: document.getElementById('loginSection'),
    chatSection: document.getElementById('chatSection'),
    settingsSection: document.getElementById('settingsSection'),
    
    // الدخول
    usernameInput: document.getElementById('usernameInput'),
    avatarOptions: document.querySelectorAll('.avatar-option'),
    
    // الدردشة
    chatTitle: document.getElementById('chatTitle'),
    usersCount: document.getElementById('usersCount'),
    onlineBadge: document.getElementById('onlineBadge'),
    messagesContainer: document.getElementById('messagesContainer'),
    messageInput: document.getElementById('messageInput'),
    sendButton: document.getElementById('sendButton'),
    typingIndicator: document.getElementById('typingIndicator'),
    usersList: document.getElementById('usersList'),
    userSearch: document.getElementById('userSearch'),
    chatPartnerInfo: document.getElementById('chatPartnerInfo'),
    partnerName: document.getElementById('partnerName'),
    partnerStatus: document.getElementById('partnerStatus'),
    
    // القائمة الجانبية
    sideMenu: document.getElementById('sideMenu'),
    menuUsername: document.getElementById('menuUsername'),
    menuStatus: document.getElementById('menuStatus'),
    contactsCount: document.getElementById('contactsCount'),
    unreadCount: document.getElementById('unreadCount'),
    
    // الشريط الجانبي للمستخدمين
    usersSidebar: document.getElementById('usersSidebar'),
    countAll: document.getElementById('countAll'),
    countOnline: document.getElementById('countOnline'),
    countOffline: document.getElementById('countOffline'),
    
    // منتقي الإيموجي
    emojiPicker: document.getElementById('emojiPicker'),
    emojiContainer: document.getElementById('emojiContainer'),
    
    // الإعدادات
    settingUsername: document.getElementById('settingUsername'),
    settingAvatar: document.getElementById('settingAvatar'),
    notificationsToggle: document.getElementById('notificationsToggle'),
    soundToggle: document.getElementById('soundToggle'),
    darkModeToggle: document.getElementById('darkModeToggle'),
    privacySelect: document.getElementById('privacySelect'),
    messagePrivacySelect: document.getElementById('messagePrivacySelect'),
    
    // الإشعارات والنوافذ
    notification: document.getElementById('notification'),
    confirmationModal: document.getElementById('confirmationModal'),
    userInfoModal: document.getElementById('userInfoModal'),
    infoUsername: document.getElementById('infoUsername'),
    infoStatus: document.getElementById('infoStatus')
};

// --- وظائف أساسية ---

// تهيئة التطبيق
function initApp() {
    loadSettings();
    setupEventListeners();
    initEmojiPicker();
    
    // استعادة الجلسة إن وجدت
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        try {
            const userData = JSON.parse(savedUser);
            elements.usernameInput.value = userData.username;
            appState.selectedAvatar = userData.avatar;
            updateAvatarSelection();
        } catch (e) {
            localStorage.removeItem('currentUser');
        }
    }
}

// تحميل الإعدادات
function loadSettings() {
    const savedSettings = localStorage.getItem('chatSettings');
    if (savedSettings) {
        appState.settings = { ...appState.settings, ...JSON.parse(savedSettings) };
        applySettings();
    }
}

// حفظ الإعدادات
function saveSettings() {
    localStorage.setItem('chatSettings', JSON.stringify(appState.settings));
    applySettings();
}

// تطبيق الإعدادات
function applySettings() {
    // الوضع المظلم
    if (appState.settings.darkMode) {
        document.body.classList.add('dark-mode');
    } else {
        document.body.classList.remove('dark-mode');
    }
    
    // تحديث عناصر الإعدادات
    if (elements.notificationsToggle) {
        elements.notificationsToggle.checked = appState.settings.notifications;
    }
    if (elements.soundToggle) {
        elements.soundToggle.checked = appState.settings.sound;
    }
    if (elements.darkModeToggle) {
        elements.darkModeToggle.checked = appState.settings.darkMode;
    }
    if (elements.privacySelect) {
        elements.privacySelect.value = appState.settings.privacy;
    }
    if (elements.messagePrivacySelect) {
        elements.messagePrivacySelect.value = appState.settings.messagePrivacy;
    }
}

// تبديل الشاشات
function switchScreen(screenId) {
    // إخفاء جميع الشاشات
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.add('hidden');
        screen.classList.remove('active-screen');
    });
    
    // إظهار الشاشة المطلوبة
    const targetScreen = document.getElementById(screenId);
    if (targetScreen) {
        targetScreen.classList.remove('hidden');
        targetScreen.classList.add('active-screen');
        
        // إذا كانت شاشة الدردشة، التركيز على حقل الرسالة
        if (screenId === 'chatSection' && elements.messageInput) {
            setTimeout(() => elements.messageInput.focus(), 100);
        }
    }
}

// --- وظائف الدخول والمستخدمين ---

// الانضمام للدردشة
function joinChat() {
    const username = elements.usernameInput.value.trim();
    const avatar = appState.selectedAvatar;
    
    if (username.length < 3) {
        showNotification('اسم المستخدم يجب أن يكون 3 أحرف على الأقل', 'error');
        return;
    }
    
    // حفظ بيانات المستخدم محلياً
    appState.currentUser = { username, avatar };
    localStorage.setItem('currentUser', JSON.stringify(appState.currentUser));
    
    // تحديث عناصر الواجهة
    if (elements.menuUsername) {
        elements.menuUsername.textContent = username;
    }
    if (elements.settingUsername) {
        elements.settingUsername.textContent = username;
    }
    if (elements.settingAvatar) {
        elements.settingAvatar.className = getAvatarIcon(avatar);
    }
    
    // الاتصال بالسيرفر
    socket.emit('join', { username, avatar });
}

// تحديث اختيار الصورة الرمزية
function updateAvatarSelection() {
    elements.avatarOptions.forEach(option => {
        if (option.dataset.avatar === appState.selectedAvatar) {
            option.classList.add('selected');
        } else {
            option.classList.remove('selected');
        }
    });
}

// الحصول على أيقونة الصورة الرمزية
function getAvatarIcon(avatarId) {
    const icons = {
        '1': 'fas fa-user-circle',
        '2': 'fas fa-user-astronaut',
        '3': 'fas fa-user-tie',
        '4': 'fas fa-user-ninja'
    };
    return icons[avatarId] || 'fas fa-user-circle';
}

// بدء دردشة خاصة
function startPrivateChat(username) {
    if (!appState.currentUser || username === appState.currentUser.username) {
        showNotification('لا يمكنك بدء محادثة مع نفسك', 'error');
        return;
    }
    
    // تحديث حالة التطبيق
    appState.currentChat = {
        type: 'private',
        targetUser: username
    };
    
    // تحديث الواجهة
    updateChatHeader();
    
    // طلب بدء الدردشة الخاصة
    socket.emit('start_private_chat', username);
    
    // إغلاق قائمة المستخدمين في الجوال
    if (window.innerWidth <= 768) {
        toggleUsersList();
    }
}

// التبديل للدردشة العامة
function switchToGeneralChat() {
    appState.currentChat = {
        type: 'general',
        roomId: 'general_chat',
        targetUser: null
    };
    
    // تحديث الواجهة
    updateChatHeader();
    clearMessagesContainer();
    
    // طلب الرسائل العامة
    socket.emit('get_messages', { roomId: 'general_chat' });
    
    showNotification('أنت الآن في الدردشة العامة', 'info');
}

// تحديث رأس المحادثة
function updateChatHeader() {
    if (appState.currentChat.type === 'general') {
        elements.chatTitle.textContent = 'الدردشة العامة';
        elements.partnerName.textContent = 'الدردشة العامة';
        elements.partnerStatus.innerHTML = 'أعضاء متصلون: <span>0</span>';
        
        // تحديث صورة الدردشة العامة
        const partnerAvatar = document.querySelector('.partner-avatar i');
        if (partnerAvatar) {
            partnerAvatar.className = 'fas fa-users';
        }
    } else {
        const targetUsername = appState.currentChat.targetUser;
        elements.chatTitle.textContent = targetUsername;
        elements.partnerName.textContent = targetUsername;
        elements.partnerStatus.innerHTML = '<span class="status-online">متصل الآن</span>';
        
        // تحديث صورة المستخدم
        const partnerAvatar = document.querySelector('.partner-avatar i');
        if (partnerAvatar) {
            partnerAvatar.className = getAvatarIcon(getUserAvatar(targetUsername));
        }
    }
}

// الحصول على صورة رمزية للمستخدم
function getUserAvatar(username) {
    const user = appState.onlineUsers.find(u => u.username === username);
    return user ? user.avatar : '1';
}

// تحديث قائمة المستخدمين
function updateUsersList(users) {
    appState.onlineUsers = users;
    
    // تحديث العداد
    const onlineCount = users.length;
    elements.usersCount.textContent = onlineCount;
    elements.onlineBadge.textContent = onlineCount;
    
    // تحديث إحصائيات المستخدمين
    elements.countAll.textContent = onlineCount;
    elements.countOnline.textContent = onlineCount;
    elements.countOffline.textContent = '0'; // لا يوجد مستخدمين غير متصلين في الوقت الحالي
    
    // تحديث قائمة المستخدمين
    elements.usersList.innerHTML = '';
    
    users.forEach(user => {
        if (user.username === appState.currentUser?.username) return;
        
        const userItem = document.createElement('div');
        userItem.className = 'user-item';
        userItem.dataset.username = user.username;
        
        // التحقق من الرسائل غير المقروءة
        const unreadCount = appState.unreadMessages[user.username] || 0;
        
        userItem.innerHTML = `
            <div class="user-avatar">
                <i class="${getAvatarIcon(user.avatar)}"></i>
            </div>
            <div class="user-info">
                <h4>${user.username}</h4>
                <p class="user-status">
                    <span class="status-indicator online"></span>
                    متصل الآن
                </p>
            </div>
            ${unreadCount > 0 ? `
                <div class="unread-badge">${unreadCount}</div>
            ` : ''}
            <button class="user-action" onclick="showUserInfo('${user.username}')">
                <i class="fas fa-ellipsis-v"></i>
            </button>
        `;
        
        userItem.addEventListener('click', (e) => {
            if (!e.target.closest('.user-action')) {
                startPrivateChat(user.username);
            }
        });
        
        elements.usersList.appendChild(userItem);
    });
}

// البحث عن المستخدمين
function searchUsers() {
    const searchTerm = elements.userSearch.value.toLowerCase();
    const userItems = document.querySelectorAll('.user-item');
    
    userItems.forEach(item => {
        const username = item.dataset.username.toLowerCase();
        if (username.includes(searchTerm)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
}

// تصفية المستخدمين
function filterUsers(filter) {
    const categoryBtns = document.querySelectorAll('.category-btn');
    categoryBtns.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    // في هذا الإصدار البسيط، نعرض جميع المستخدمين
    // يمكن تطوير هذه الوظيفة في المستقبل
}

// --- وظائف الرسائل ---

// إرسال رسالة
function sendMessage() {
    const text = elements.messageInput.value.trim();
    if (!text) return;
    
    const messageData = {
        text: text,
        roomId: appState.currentChat.roomId || 'general_chat',
        type: 'text'
    };
    
    socket.emit('send_message', messageData);
    
    // إضافة الرسالة محلياً للمستخدم الحالي
    addMessage({
        id: Date.now(),
        username: appState.currentUser.username,
        avatar: appState.currentUser.avatar,
        text: text,
        timestamp: new Date().toLocaleTimeString('ar-EG', { 
            hour: '2-digit', 
            minute: '2-digit' 
        }),
        type: 'text',
        isOwn: true
    });
    
    // مسح حقل الإدخال
    elements.messageInput.value = '';
    elements.messageInput.focus();
    
    // إيقاف مؤشر الكتابة
    socket.emit('typing', { 
        roomId: appState.currentChat.roomId || 'general_chat',
        isTyping: false 
    });
}

// إضافة رسالة للشاشة
function addMessage(messageData) {
    // إزالة رسالة الترحيب عند وصول أول رسالة
    const welcomeMessage = document.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.style.display = 'none';
    }
    
    const messageElement = document.createElement('div');
    messageElement.className = `message ${messageData.isOwn ? 'own' : 'other'}`;
    
    // تنسيق الرسالة مع دعم الإيموجي
    let formattedText = messageData.text;
    
    messageElement.innerHTML = `
        <div class="message-header">
            ${!messageData.isOwn ? `
                <div class="message-sender">
                    <div class="sender-avatar">
                        <i class="${getAvatarIcon(messageData.avatar)}"></i>
                    </div>
                    <span class="sender-name">${messageData.username}</span>
                </div>
            ` : ''}
            <span class="message-time">${messageData.timestamp}</span>
        </div>
        <div class="message-content">${formattedText}</div>
        <div class="message-status">
            ${messageData.isOwn ? '<i class="fas fa-check"></i>' : ''}
        </div>
    `;
    
    elements.messagesContainer.appendChild(messageElement);
    
    // التمرير للأسفل
    setTimeout(() => {
        elements.messagesContainer.scrollTop = elements.messagesContainer.scrollHeight;
    }, 100);
}

// مسح حاوية الرسائل
function clearMessagesContainer() {
    elements.messagesContainer.innerHTML = `
        <div class="welcome-message">
            <div class="welcome-icon">
                <i class="fas fa-comments"></i>
            </div>
            <h3>مرحباً بك في واتساب العرب! 👋</h3>
            <p>ابدأ محادثة مع أصدقائك أو انضم للدردشة العامة</p>
            <div class="welcome-tips">
                <div class="tip">
                    <i class="fas fa-user-friends"></i>
                    <span>انقر على أي مستخدم لبدء محادثة خاصة</span>
                </div>
                <div class="tip">
                    <i class="fas fa-globe"></i>
                    <span>استخدم الدردشة العامة للحديث مع الجميع</span>
                </div>
                <div class="tip">
                    <i class="fas fa-shield-alt"></i>
                    <span>محادثاتك مشفرة وآمنة</span>
                </div>
            </div>
        </div>
    `;
}

// مؤشر الكتابة
function handleTyping() {
    if (!appState.currentUser) return;
    
    // إرسال مؤشر الكتابة
    socket.emit('typing', { 
        roomId: appState.currentChat.roomId || 'general_chat',
        isTyping: true 
    });
    
    // إعادة ضبط المؤقت
    clearTimeout(appState.typingTimeout);
    appState.typingTimeout = setTimeout(() => {
        socket.emit('typing', { 
            roomId: appState.currentChat.roomId || 'general_chat',
            isTyping: false 
        });
    }, 1000);
}

// --- وظائف الإيموجي ---

// تهيئة منتقي الإيموجي
function initEmojiPicker() {
    // تحميل الإيموجي للفئة الأولى
    loadEmojis('faces');
    
    // إضافة مستمعات الأحداث لفئات الإيموجي
    document.querySelectorAll('.emoji-category').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.emoji-category').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            loadEmojis(btn.dataset.category);
        });
    });
}

// تحميل الإيموجي
function loadEmojis(category) {
    if (!EMOJIS[category]) return;
    
    elements.emojiContainer.innerHTML = '';
    EMOJIS[category].forEach(emoji => {
        const emojiElement = document.createElement('span');
        emojiElement.className = 'emoji';
        emojiElement.textContent = emoji;
        emojiElement.addEventListener('click', () => {
            insertEmoji(emoji);
        });
        elements.emojiContainer.appendChild(emojiElement);
    });
}

// إدخال الإيموجي
function insertEmoji(emoji) {
    const input = elements.messageInput;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    
    input.value = input.value.substring(0, start) + 
                  emoji + 
                  input.value.substring(end);
    
    input.focus();
    input.selectionStart = input.selectionEnd = start + emoji.length;
    
    // إظهار مؤشر الكتابة
    handleTyping();
}

// تبديل منتقي الإيموجي
function toggleEmojiPicker() {
    elements.emojiPicker.classList.toggle('hidden');
}

// --- وظائف واجهة المستخدم ---

// تبديل القائمة الجانبية
function toggleMenu() {
    elements.sideMenu.classList.toggle('hidden');
}

// تبديل قائمة المستخدمين
function toggleUsersList() {
    elements.usersSidebar.classList.toggle('hidden');
}

// عرض إعدادات المستخدم
function showUserInfo(username) {
    const user = appState.onlineUsers.find(u => u.username === username);
    if (!user) return;
    
    elements.infoUsername.textContent = user.username;
    elements.infoStatus.textContent = 'متصل الآن';
    
    elements.userInfoModal.classList.remove('hidden');
    event.stopPropagation();
}

// إغلاق معلومات المستخدم
function closeUserInfo() {
    elements.userInfoModal.classList.add('hidden');
}

// بدء الدردشة من نافذة المعلومات
function startChatFromInfo() {
    const username = elements.infoUsername.textContent;
    startPrivateChat(username);
    closeUserInfo();
}

// عرض الملف الشخصي
function viewProfileFromInfo() {
    // يمكن تطوير هذه الوظيفة في المستقبل
    closeUserInfo();
    showNotification('سيتم تطوير هذه الميزة قريباً', 'info');
}

// عرض الإعدادات
function showSettings() {
    if (appState.currentUser) {
        elements.settingUsername.textContent = appState.currentUser.username;
        elements.settingAvatar.className = getAvatarIcon(appState.currentUser.avatar);
        applySettings();
    }
    switchScreen('settingsSection');
}

// إخفاء الإعدادات
function hideSettings() {
    switchScreen('chatSection');
}

// تسجيل الخروج
function logout() {
    showConfirmation(
        'تسجيل الخروج',
        'هل أنت متأكد من تسجيل الخروج؟',
        () => {
            socket.disconnect();
            localStorage.removeItem('currentUser');
            location.reload();
        }
    );
}

// مسح سجل الدردشة
function clearChatHistory() {
    showConfirmation(
        'مسح سجل الدردشة',
        'هل أنت متأكد من مسح سجل الدردشة؟ لا يمكن التراجع عن هذا الإجراء.',
        () => {
            localStorage.removeItem('chatHistory');
            clearMessagesContainer();
            showNotification('تم مسح سجل الدردشة', 'success');
        }
    );
}

// --- وظائف الإشعارات والنوافذ ---

// عرض إشعار
function showNotification(message, type = 'info') {
    if (!elements.notification) return;
    
    elements.notification.textContent = message;
    elements.notification.className = `notification ${type}`;
    elements.notification.classList.remove('hidden');
    
    // إخفاء تلقائي بعد 3 ثواني
    setTimeout(() => {
        elements.notification.classList.add('hidden');
    }, 3000);
    
    // تشغيل صوت الإشعار إذا كان مفعلاً
    if (appState.settings.sound && type !== 'info') {
        playNotificationSound();
    }
}

// تشغيل صوت الإشعار
function playNotificationSound() {
    try {
        const audio = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEAQB8AAEAfAAABAAgAZGF0YQ');
        audio.play().catch(() => {});
    } catch (e) {
        // تجاهل الأخطاء في تشغيل الصوت
    }
}

// عرض نافذة تأكيد
function showConfirmation(title, message, onConfirm) {
    const modal = elements.confirmationModal;
    const titleElement = modal.querySelector('#modalTitle');
    const messageElement = modal.querySelector('#modalMessage');
    const confirmBtn = modal.querySelector('#modalConfirm');
    const cancelBtn = modal.querySelector('#modalCancel');
    
    titleElement.textContent = title;
    messageElement.textContent = message;
    
    // إعداد الأحداث
    const confirmHandler = () => {
        modal.classList.add('hidden');
        onConfirm();
        cleanup();
    };
    
    const cancelHandler = () => {
        modal.classList.add('hidden');
        cleanup();
    };
    
    const cleanup = () => {
        confirmBtn.removeEventListener('click', confirmHandler);
        cancelBtn.removeEventListener('click', cancelHandler);
    };
    
    confirmBtn.addEventListener('click', confirmHandler);
    cancelBtn.addEventListener('click', cancelHandler);
    
    // إظهار النافذة
    modal.classList.remove('hidden');
}

// --- معالجات لوحة المفاتيح ---
function handleLoginKeyPress(event) {
    if (event.key === 'Enter') {
        joinChat();
    }
}

function handleMessageKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

// --- إعداد مستمعات الأحداث ---
function setupEventListeners() {
    // اختيار الصورة الرمزية
    elements.avatarOptions.forEach(option => {
        option.addEventListener('click', () => {
            appState.selectedAvatar = option.dataset.avatar;
            updateAvatarSelection();
        });
    });
    
    // تحديث الإعدادات
    if (elements.notificationsToggle) {
        elements.notificationsToggle.addEventListener('change', (e) => {
            appState.settings.notifications = e.target.checked;
            saveSettings();
        });
    }
    
    if (elements.soundToggle) {
        elements.soundToggle.addEventListener('change', (e) => {
            appState.settings.sound = e.target.checked;
            saveSettings();
        });
    }
    
    if (elements.darkModeToggle) {
        elements.darkModeToggle.addEventListener('change', (e) => {
            appState.settings.darkMode = e.target.checked;
            saveSettings();
        });
    }
    
    if (elements.privacySelect) {
        elements.privacySelect.addEventListener('change', (e) => {
            appState.settings.privacy = e.target.value;
            saveSettings();
        });
    }
    
    if (elements.messagePrivacySelect) {
        elements.messagePrivacySelect.addEventListener('change', (e) => {
            appState.settings.messagePrivacy = e.target.value;
            saveSettings();
        });
    }
    
    // إغلاق النوافذ عند النقر خارجها
    document.addEventListener('click', (e) => {
        if (!elements.emojiPicker.contains(e.target) && 
            !e.target.closest('.tool-btn')) {
            elements.emojiPicker.classList.add('hidden');
        }
        
        if (!elements.userInfoModal.contains(e.target) && 
            !e.target.closest('.user-action')) {
            elements.userInfoModal.classList.add('hidden');
        }
    });
    
    // إغلاق القائمة الجانبية عند النقر خارجها
    document.addEventListener('click', (e) => {
        if (!elements.sideMenu.contains(e.target) && 
            !e.target.closest('.menu-btn') &&
            !elements.sideMenu.classList.contains('hidden')) {
            elements.sideMenu.classList.add('hidden');
        }
    });
}

// --- استقبال الأحداث من السيرفر ---

// الانضمام الناجح
socket.on('joined_success', (data) => {
    appState.currentUser = { 
        username: data.username, 
        avatar: data.avatar 
    };
    appState.onlineUsers = data.onlineUsers;
    
    // تفعيل الدردشة
    elements.messageInput.disabled = false;
    elements.sendButton.disabled = false;
    
    // تحديث الواجهة
    updateUsersList(data.onlineUsers);
    switchScreen('chatSection');
    
    // تحميل الرسائل السابقة
    if (data.previousMessages && data.previousMessages.length > 0) {
        clearMessagesContainer();
        data.previousMessages.forEach(msg => {
            addMessage({
                ...msg,
                isOwn: msg.username === appState.currentUser.username
            });
        });
    }
    
    showNotification(`مرحباً ${data.username}!`, 'success');
});

// خطأ في الانضمام
socket.on('join_error', (message) => {
    showNotification(message, 'error');
    appState.currentUser = null;
    localStorage.removeItem('currentUser');
});

// تحديث قائمة المستخدمين
socket.on('update_users', (users) => {
    updateUsersList(users);
});

// مستخدم انضم
socket.on('user_joined', (userData) => {
    showNotification(`${userData.username} انضم للدردشة`, 'info');
});

// مستخدم غادر
socket.on('user_left', (userData) => {
    showNotification(`${userData.username} غادر الدردشة`, 'info');
});

// بدء دردشة خاصة
socket.on('private_chat_started', (data) => {
    appState.currentChat.roomId = data.roomId;
    appState.currentChat.targetUser = data.targetUsername;
    
    // تحديث الواجهة
    updateChatHeader();
    clearMessagesContainer();
    
    // تحميل الرسائل السابقة
    if (data.previousMessages && data.previousMessages.length > 0) {
        data.previousMessages.forEach(msg => {
            addMessage({
                ...msg,
                isOwn: msg.username === appState.currentUser.username
            });
        });
    }
    
    // مسح العداد غير المقروء
    if (appState.unreadMessages[data.targetUsername]) {
        delete appState.unreadMessages[data.targetUsername];
        updateUnreadCount();
    }
    
    showNotification(`بدأت محادثة مع ${data.targetUsername}`, 'info');
});

// خطأ في الدردشة الخاصة
socket.on('private_chat_error', (message) => {
    showNotification(message, 'error');
});

// رسالة جديدة
socket.on('new_message', (messageData) => {
    // التحقق مما إذا كانت الرسالة للدردشة الحالية
    const isCurrentChat = messageData.roomId === appState.currentChat.roomId;
    
    if (isCurrentChat) {
        addMessage({
            ...messageData,
            isOwn: messageData.username === appState.currentUser.username
        });
    } else {
        // زيادة العداد غير المقروء
        if (messageData.username !== appState.currentUser.username) {
            if (!appState.unreadMessages[messageData.username]) {
                appState.unreadMessages[messageData.username] = 0;
            }
            appState.unreadMessages[messageData.username]++;
            updateUnreadCount();
            
            // إشعار إذا كانت الإشعارات مفعلة
            if (appState.settings.notifications) {
                showNotification(`رسالة جديدة من ${messageData.username}`, 'info');
            }
        }
    }
});

// مؤشر الكتابة
socket.on('user_typing', (data) => {
    if (data.roomId === appState.currentChat.roomId) {
        if (data.isTyping) {
            elements.typingIndicator.textContent = `${data.username} يكتب...`;
        } else {
            elements.typingIndicator.textContent = '';
        }
    }
});

// تحديث العداد غير المقروء
function updateUnreadCount() {
    const total = Object.values(appState.unreadMessages).reduce((a, b) => a + b, 0);
    if (elements.unreadCount) {
        elements.unreadCount.textContent = total > 0 ? total : '';
    }
}

// إشعار خاص
socket.on('private_notification', (data) => {
    if (appState.settings.notifications) {
        showNotification(`${data.from}: ${data.message}`, 'info');
    }
});

// تحديث الإعدادات
socket.on('settings_updated', (settings) => {
    appState.settings = { ...appState.settings, ...settings };
    saveSettings();
});

// تحديث الرسائل غير المقروءة
socket.on('unread_updated', (data) => {
    appState.unreadMessages = data.counts;
    updateUnreadCount();
});

// خطأ الاتصال
socket.on('connect_error', () => {
    showNotification('فقدان الاتصال بالسيرفر. جارٍ إعادة المحاولة...', 'error');
});

// إعادة الاتصال
socket.on('connect', () => {
    if (appState.currentUser) {
        // إعادة الانضمام بعد إعادة الاتصال
        socket.emit('join', {
            username: appState.currentUser.username,
            avatar: appState.currentUser.avatar
        });
        showNotification('تم إعادة الاتصال', 'success');
    }
});

// --- تهيئة التطبيق ---
document.addEventListener('DOMContentLoaded', initApp);
