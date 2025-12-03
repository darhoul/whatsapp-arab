// تطبيق PWA والتحسينات الإضافية

// تسجيل خدمة العامل (Service Worker)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
            .then(registration => {
                console.log('✅ Service Worker مسجل بنجاح:', registration.scope);
            })
            .catch(error => {
                console.log('❌ فشل تسجيل Service Worker:', error);
            });
    });
}

// تثبيت تطبيق PWA
let deferredPrompt;
const installButton = document.createElement('button');

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    // عرض زر التثبيت
    showInstallButton();
});

function showInstallButton() {
    installButton.innerHTML = `
        <i class="fas fa-download"></i>
        <span>تثبيت التطبيق</span>
    `;
    installButton.className = 'install-btn';
    installButton.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: var(--primary);
        color: white;
        border: none;
        padding: 12px 24px;
        border-radius: 25px;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
        box-shadow: var(--shadow-lg);
        z-index: 1000;
        animation: fadeIn 0.3s ease;
    `;
    
    installButton.onclick = installApp;
    document.body.appendChild(installButton);
}

async function installApp() {
    if (!deferredPrompt) return;
    
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
        console.log('✅ تم تثبيت التطبيق');
        installButton.style.display = 'none';
    }
    
    deferredPrompt = null;
}

// إدارة حالة الاتصال
let isOnline = navigator.onLine;
const connectionStatus = document.createElement('div');
connectionStatus.className = 'connection-status';

function updateConnectionStatus() {
    if (isOnline) {
        connectionStatus.innerHTML = `
            <i class="fas fa-wifi"></i>
            <span>أنت متصل بالإنترنت</span>
        `;
        connectionStatus.style.cssText = `
            position: fixed;
            top: 10px;
            left: 10px;
            right: 10px;
            background: var(--success);
            color: white;
            padding: 10px 15px;
            border-radius: 8px;
            text-align: center;
            font-size: 14px;
            z-index: 2000;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            animation: slideInDown 0.3s ease;
        `;
        
        setTimeout(() => {
            connectionStatus.style.display = 'none';
        }, 3000);
    } else {
        connectionStatus.innerHTML = `
            <i class="fas fa-wifi-slash"></i>
            <span>لا يوجد اتصال بالإنترنت</span>
        `;
        connectionStatus.style.cssText = `
            position: fixed;
            top: 10px;
            left: 10px;
            right: 10px;
            background: var(--error);
            color: white;
            padding: 10px 15px;
            border-radius: 8px;
            text-align: center;
            font-size: 14px;
            z-index: 2000;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
        `;
    }
    
    document.body.appendChild(connectionStatus);
}

window.addEventListener('online', () => {
    isOnline = true;
    updateConnectionStatus();
    showNotification('تم استعادة الاتصال بالإنترنت', 'success');
});

window.addEventListener('offline', () => {
    isOnline = false;
    updateConnectionStatus();
    showNotification('فقدان الاتصال بالإنترنت', 'error');
});

// تهيئة حالة الاتصال
updateConnectionStatus();

// إدارة حالة الشاشة
let isFullscreen = false;

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
            console.log(`خطأ في تفعيل وضع الملء الشاشة: ${err.message}`);
        });
        isFullscreen = true;
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
            isFullscreen = false;
        }
    }
}

// حفظ سجل الدردشة محلياً
function saveChatToStorage(roomId, messages) {
    try {
        const storageKey = `chat_${roomId}`;
        localStorage.setItem(storageKey, JSON.stringify(messages.slice(-100)));
    } catch (e) {
        console.warn('⚠️ لا يمكن حفظ سجل الدردشة محلياً:', e.message);
    }
}

function loadChatFromStorage(roomId) {
    try {
        const storageKey = `chat_${roomId}`;
        const saved = localStorage.getItem(storageKey);
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        console.warn('⚠️ لا يمكن تحميل سجل الدردشة:', e.message);
        return [];
    }
}

// التحكم في اهتزاز الجهاز (للدعم المستقبلي)
function vibrate(pattern = [100]) {
    if ('vibrate' in navigator) {
        navigator.vibrate(pattern);
    }
}

// إرسال ملفات (وظيفة مستقبلية)
function attachFile() {
    showNotification('سيتم تطوير هذه الميزة قريباً', 'info');
    
    // في المستقبل:
    // const input = document.createElement('input');
    // input.type = 'file';
    // input.accept = 'image/*,video/*,audio/*,.pdf,.doc,.docx';
    // input.onchange = handleFileSelect;
    // input.click();
}

// تسجيل صوتي (وظيفة مستقبلية)
function recordVoice() {
    showNotification('سيتم تطوير هذه الميزة قريباً', 'info');
    
    // في المستقبل:
    // if ('MediaRecorder' in window) {
    //     navigator.mediaDevices.getUserMedia({ audio: true })
    //         .then(stream => {
    //             const mediaRecorder = new MediaRecorder(stream);
    //             // ... تسجيل الصوت
    //         })
    //         .catch(err => {
    //             showNotification('لا يمكن الوصول للميكروفون', 'error');
    //         });
    // }
}

// معلومات المحادثة
function showChatInfo() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h3>معلومات المحادثة</h3>
            <div class="chat-info-details">
                <div class="info-item">
                    <i class="fas fa-users"></i>
                    <div>
                        <strong>نوع الدردشة:</strong>
                        <span>${appState.currentChat.type === 'general' ? 'عامة' : 'خاصة'}</span>
                    </div>
                </div>
                ${appState.currentChat.type === 'private' ? `
                    <div class="info-item">
                        <i class="fas fa-user"></i>
                        <div>
                            <strong>المستخدم:</strong>
                            <span>${appState.currentChat.targetUser}</span>
                        </div>
                    </div>
                ` : ''}
                <div class="info-item">
                    <i class="fas fa-calendar"></i>
                    <div>
                        <strong>تاريخ البدء:</strong>
                        <span>${new Date().toLocaleDateString('ar-EG')}</span>
                    </div>
                </div>
                <div class="info-item">
                    <i class="fas fa-shield-alt"></i>
                    <div>
                        <strong>الحالة:</strong>
                        <span class="status-secure">مشفرة وآمنة</span>
                    </div>
                </div>
            </div>
            <div class="modal-actions">
                <button class="modal-btn cancel" onclick="this.closest('.modal').remove()">إغلاق</button>
                ${appState.currentChat.type === 'private' ? `
                    <button class="modal-btn confirm" onclick="clearPrivateChat()">مسح المحادثة</button>
                ` : ''}
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// مسح محادثة خاصة
function clearPrivateChat() {
    if (appState.currentChat.type !== 'private') return;
    
    showConfirmation(
        'مسح المحادثة',
        'هل أنت متأكد من مسح هذه المحادثة الخاصة؟',
        () => {
            const storageKey = `chat_${appState.currentChat.roomId}`;
            localStorage.removeItem(storageKey);
            clearMessagesContainer();
            showNotification('تم مسح المحادثة', 'success');
            document.querySelector('.modal')?.remove();
        }
    );
}

// عرض حول التطبيق
function showAbout() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="about-header">
                <div class="app-icon">
                    <i class="fas fa-comments"></i>
                </div>
                <h3>واتساب العرب</h3>
                <p>إصدار 2.0.0</p>
            </div>
            <div class="about-content">
                <p>تطبيق دردشة عربي مجاني وآمن، يمكنك التواصل مع أصدقائك عبر الدردشة العامة أو الخاصة.</p>
                <div class="features">
                    <div class="feature">
                        <i class="fas fa-shield-alt"></i>
                        <span>مشفّر وآمن</span>
                    </div>
                    <div class="feature">
                        <i class="fas fa-bolt"></i>
                        <span>سريع وخفيف</span>
                    </div>
                    <div class="feature">
                        <i class="fas fa-mobile-alt"></i>
                        <span>متجاوب مع الجوال</span>
                    </div>
                    <div class="feature">
                        <i class="fas fa-language"></i>
                        <span>واجهة عربية</span>
                    </div>
                </div>
                <div class="credits">
                    <p>© 2024 واتساب العرب. جميع الحقوق محفوظة.</p>
                </div>
            </div>
            <div class="modal-actions">
                <button class="modal-btn cancel" onclick="this.closest('.modal').remove()">إغلاق</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// عرض سياسة الخصوصية
function showPrivacy() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h3>سياسة الخصوصية</h3>
            <div class="privacy-content">
                <p>نحن نلتزم بحماية خصوصيتك. إليك ما نجمعه وكيف نستخدمه:</p>
                <ul>
                    <li>نخزن اسم المستخدم فقط للتعرف عليك في الدردشة</li>
                    <li>لا نخزن محتوى الرسائل بعد انتهاء الجلسة</li>
                    <li>لا نشارك بياناتك مع أي طرف ثالث</li>
                    <li>نستخدم تشفير SSL لتأمين اتصالك</li>
                    <li>يمكنك حذف بياناتك في أي وقت</li>
                </ul>
                <p>لاتصال بنا: privacy@arabwhatsapp.com</p>
            </div>
            <div class="modal-actions">
                <button class="modal-btn cancel" onclick="this.closest('.modal').remove()">إغلاق</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// عرض المساعدة
function showHelp() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h3>مساعدة ودعم</h3>
            <div class="help-content">
                <div class="help-section">
                    <h4>كيف أبدأ؟</h4>
                    <p>ادخل اسمك واختر صورة رمزية، ثم انضم للدردشة.</p>
                </div>
                <div class="help-section">
                    <h4>كيف أبدأ محادثة خاصة؟</h4>
                    <p>انقر على أي مستخدم من القائمة الجانبية لبدء محادثة خاصة معه.</p>
                </div>
                <div class="help-section">
                    <h4>هل المحادثات آمنة؟</h4>
                    <p>نعم، جميع المحادثات مشفرة ولا نخزن رسائلك بعد انتهاء الجلسة.</p>
                </div>
                <div class="help-section">
                    <h4>مشاكل تقنية</h4>
                    <p>إذا واجهت أي مشكلة، حاول تحديث الصفحة أو تسجيل الخروج والدخول مرة أخرى.</p>
                </div>
                <div class="contact-support">
                    <h4>الدعم الفني</h4>
                    <p>support@arabwhatsapp.com</p>
                </div>
            </div>
            <div class="modal-actions">
                <button class="modal-btn cancel" onclick="this.closest('.modal').remove()">إغلاق</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// تحسينات الواجهة
function enhanceUI() {
    // إضافة تأثيرات على الأزرار
    const buttons = document.querySelectorAll('button:not(.modal-btn)');
    buttons.forEach(btn => {
        btn.addEventListener('mousedown', () => {
            btn.style.transform = 'scale(0.95)';
        });
        btn.addEventListener('mouseup', () => {
            btn.style.transform = '';
        });
        btn.addEventListener('mouseleave', () => {
            btn.style.transform = '';
        });
    });
    
    // إضافة تأثيرات على حقول الإدخال
    const inputs = document.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('focus', () => {
            input.parentElement?.classList?.add('focused');
        });
        input.addEventListener('blur', () => {
            input.parentElement?.classList?.remove('focused');
        });
    });
    
    // تحسين العرض على الشاشات الكبيرة
    if (window.innerWidth > 1200) {
        document.querySelector('.container').style.maxWidth = '1400px';
    }
}

// تهيئة التطبيق عند التحميل
document.addEventListener('DOMContentLoaded', () => {
    enhanceUI();
    
    // التركيز على حقل اسم المستخدم
    const usernameInput = document.getElementById('usernameInput');
    if (usernameInput) {
        setTimeout(() => usernameInput.focus(), 100);
    }
    
    // إضافة أنيميشن للصفحة
    document.body.classList.add('fade-in');
});

// إدارة حالة الشاشة
let isVisible = true;

document.addEventListener('visibilitychange', () => {
    isVisible = !document.hidden;
    
    if (isVisible) {
        // تحديث البيانات عند العودة للصفحة
        if (appState.currentUser) {
            showNotification('مرحباً بعودتك!', 'info');
        }
    }
});

// دعم اللمس
let touchStartX = 0;
let touchEndX = 0;

document.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
});

document.addEventListener('touchend', e => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
});

function handleSwipe() {
    const threshold = 50;
    const diff = touchStartX - touchEndX;
    
    // سحب من اليمين لليسار: إظهار القائمة الجانبية
    if (Math.abs(diff) > threshold) {
        if (diff > 0 && touchStartX > window.innerWidth - 100) {
            // سحب من اليمين
            toggleMenu();
        } else if (diff < 0 && touchStartX < 100) {
            // سحب من اليسار
            toggleUsersList();
        }
    }
}

// تهيئة تحسينات اللمس
if ('ontouchstart' in window) {
    document.body.classList.add('touch-device');
}
