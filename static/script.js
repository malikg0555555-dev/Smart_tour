// Global Variables
let chatHistory = [];
let currentTheme = 'light';
let isSidebarCollapsed = false;
let currentTipsCategory = 'pakistan-culture';

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    hideLoadingScreen();
    initializePakistanTips();
    loadPakistanDestinations();
    autoResizeTextarea();
    initializeModals();
    initializeHistory();
    loadChatHistory();
    setDefaultTipsCategory();
    initializeMobileOptimizations();
    
    // Set default to Pakistan culture tips
    showTipsCategory('pakistan-culture');
});

// ===== LOADING SCREEN =====
function hideLoadingScreen() {
    setTimeout(() => {
        const loadingScreen = document.getElementById('loadingScreen');
        loadingScreen.classList.add('hidden');
        setTimeout(() => {
            loadingScreen.style.display = 'none';
        }, 500);
    }, 1000);
}

// ===== PAKISTAN TIPS SYSTEM =====
function initializePakistanTips() {
    // Pakistan-specific tips by category
    const pakistanTips = {
        'pakistan-culture': [
            "🤝 Greet with 'As-salamu alaykum' and respond with 'Wa alaykumu s-salam'",
            "🕌 Dress modestly, especially when visiting mosques and religious sites",
            "🙅 Avoid public displays of affection",
            "👫 Men and women often socialize separately in traditional settings",
            "🍽️ Accept tea or food when offered - it's considered polite",
            "🕌 Remove shoes before entering homes and mosques",
            "📅 Friday is the Muslim day of prayer - plan accordingly",
            "🌙 During Ramadan, be respectful of fasting hours",
            "🤲 Use your right hand for eating and greeting",
            "💬 Learn basic Urdu phrases for better interaction"
        ],
        'pakistan-safety': [
            "📞 Save emergency numbers: Police (15), Ambulance (115)",
            "🏨 Stay in reputable hotels with good security",
            "💰 Use hotel safes for valuables and travel documents",
            "🚗 Use registered taxis or ride-sharing apps in cities",
            "🌃 Avoid walking alone at night in unfamiliar areas",
            "📱 Keep embassy/consulate contacts handy",
            "🗺️ Inform someone of your travel plans",
            "💧 Drink bottled water and avoid ice in drinks",
            "🍛 Eat at busy restaurants with good hygiene standards",
            "🚫 Respect local laws and customs"
        ],
        'pakistan-transport': [
            "✈️ Domestic flights connect major cities (Islamabad, Karachi, Lahore)",
            "🚌 Daewoo Express offers comfortable intercity bus service",
            "🚗 Hire cars with drivers for long-distance travel",
            "🏍️ Use Careem or Uber in major cities for convenience",
            "🚂 Pakistan Railways offer scenic train journeys",
            "🛺 Auto-rickshaws are common for short distances",
            "⛽ Keep fuel stations in mind for long road trips",
            "🛣️ Northern roads can be challenging - hire experienced drivers",
            "🎫 Book domestic flights well in advance",
            "🗺️ Download offline maps for areas with poor connectivity"
        ],
        'pakistan-food': [
            "🍛 Must-try: Biryani (Karachi style), Nihari (Lahore style), Chapli Kabab",
            "🥖 Fresh naan and roti from local tandoor bakeries",
            "☕ Pakistani chai (tea) is a cultural experience",
            "🥛 Lassi (yogurt drink) is refreshing in hot weather",
            "🌶️ Pakistani food can be spicy - specify 'kam mirch' for less spice",
            "🥗 Try street food in clean, busy areas",
            "🍢 Seekh kabab and tikka are popular grilled items",
            "🍨 Kulfi (traditional ice cream) for dessert",
            "🥭 Fresh seasonal fruits are delicious and safe",
            "💧 Drink bottled water with street food"
        ]
    };

    // Load tips into their respective containers
    Object.keys(pakistanTips).forEach(category => {
        const tipsList = document.getElementById(`${category}-tips`);
        if (tipsList) {
            tipsList.innerHTML = '';
            pakistanTips[category].forEach(tip => {
                const li = document.createElement('li');
                li.textContent = tip;
                li.onclick = () => askAbout(tip);
                tipsList.appendChild(li);
            });
        }
    });
}

function setDefaultTipsCategory() {
    document.querySelector('.category-tab.active').classList.remove('active');
    document.querySelector('.category-tab[onclick*="pakistan-culture"]').classList.add('active');
}

async function loadPakistanDestinations() {
    try {
        const response = await fetch('/pakistan_destinations');
        const data = await response.json();
        
        const container = document.getElementById('pakistanDestinations');
        if (container) {
            container.innerHTML = '';
            
            data.destinations.forEach(dest => {
                const card = document.createElement('div');
                card.className = 'destination-card';
                card.onclick = () => askAbout(`${dest.name} travel guide`);
                
                const icon = dest.region.includes('Gilgit') || dest.region.includes('Kashmir') ? 
                    'fa-mountain' : 
                    dest.region.includes('Punjab') ? 'fa-landmark' :
                    dest.region.includes('Sindh') ? 'fa-umbrella-beach' :
                    'fa-map-marker-alt';
                
                card.innerHTML = `
                    <div class="destination-icon">
                        <i class="fas ${icon}"></i>
                    </div>
                    <div class="destination-info">
                        <h5>${dest.name}</h5>
                        <p>${dest.region} • ${dest.best_for}</p>
                        <small>Best: ${dest.best_time}</small>
                    </div>
                `;
                
                container.appendChild(card);
            });
        }
    } catch (error) {
        console.error('Error loading Pakistan destinations:', error);
    }
}

function showTipsCategory(category) {
    // Hide all tips lists
    document.querySelectorAll('.tips-list').forEach(list => {
        list.classList.remove('active');
    });
    
    // Show selected category
    document.getElementById(`${category}-tips`).classList.add('active');
    
    // Update active tab
    document.querySelectorAll('.category-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.textContent.toLowerCase().includes(category.replace('pakistan-', ''))) {
            tab.classList.add('active');
        }
    });
    
    currentTipsCategory = category;
}

// ===== CHAT FUNCTIONS =====
async function sendMessage() {
    const input = document.getElementById('messageInput');
    const message = input.value.trim();
    
    if (!message) {
        showToast('Please enter a message', 'warning');
        return;
    }
    
    // Add user message to chat
    addMessage(message, 'user');
    input.value = '';
    autoResizeTextarea();
    input.focus();
    
    // Show loading indicator
    const loadingId = showLoading();
    
    try {
        const response = await fetch('/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: message })
        });
        
        const data = await response.json();
        
        // Remove loading indicator
        removeLoading(loadingId);
        
        if (data.status === 'success') {
            addMessage(data.response, 'bot');
            saveToChatHistory(message, data.response);
        } else {
            const errorMsg = data.error || 'Sorry, I encountered an error. Please try again.';
            addMessage(errorMsg, 'bot');
            showToast(errorMsg, 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        removeLoading(loadingId);
        const errorMsg = 'Network error. Please check your connection.';
        addMessage(errorMsg, 'bot');
        showToast(errorMsg, 'error');
    }
}

function addMessage(text, sender) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message animate__animated animate__fadeIn`;
    
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const senderName = sender === 'bot' ? 'Pakistan Travel Guide AI' : 'You';
    
    messageDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-${sender === 'bot' ? 'star-and-crescent' : 'user'}"></i>
        </div>
        <div class="message-content">
            <div class="message-header">
                <span class="sender-name">${senderName}</span>
                <span class="message-time">${time}</span>
            </div>
            <div class="message-text markdown-content">
                ${formatMessage(text)}
            </div>
        </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    // Add to local history
    chatHistory.push({
        text: text,
        sender: sender,
        time: time,
        timestamp: new Date().toISOString()
    });
    
    // Limit history to last 50 messages
    if (chatHistory.length > 50) {
        chatHistory = chatHistory.slice(-50);
    }
}

// Enhanced markdown formatting with Pakistan emojis
function formatMessage(text) {
    // Escape HTML
    text = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    
    // Headers
    text = text.replace(/^### (.*$)/gm, '<h3>$1</h3>');
    text = text.replace(/^## (.*$)/gm, '<h2>$1</h2>');
    text = text.replace(/^# (.*$)/gm, '<h1>$1</h1>');
    
    // Bold and italic
    text = text.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    // Lists
    text = text.replace(/^\s*[-*+]\s+(.+)/gm, '<li>$1</li>');
    text = text.replace(/(<li>.*<\/li>\n)+/g, function(match) {
        return '<ul>' + match + '</ul>';
    });
    
    // Numbered lists
    text = text.replace(/^\s*\d+\.\s+(.+)/gm, '<li>$1</li>');
    text = text.replace(/(<li>.*<\/li>\n)+/g, function(match) {
        return '<ol>' + match + '</ol>';
    });
    
    // Links
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    
    // Simple URL detection
    text = text.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    
    // Code blocks
    text = text.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // Blockquotes
    text = text.replace(/^>\s+(.+)/gm, '<blockquote>$1</blockquote>');
    
    // Line breaks
    let inCodeBlock = false;
    const lines = text.split('\n');
    const processedLines = lines.map(line => {
        if (line.includes('```')) inCodeBlock = !inCodeBlock;
        if (!inCodeBlock && line.trim() !== '' && !line.includes('<pre>') && !line.includes('</pre>')) {
            return line + '<br>';
        }
        return line;
    });
    text = processedLines.join('\n');
    
    // Remove extra <br> at the end of certain elements
    text = text.replace(/<\/h[1-6]><br>/g, '</h1>');
    text = text.replace(/<\/ul><br>/g, '</ul>');
    text = text.replace(/<\/ol><br>/g, '</ol>');
    text = text.replace(/<\/blockquote><br>/g, '</blockquote>');
    text = text.replace(/<\/pre><br>/g, '</pre>');
    
    // Pakistan-themed emoji support
    const pakistanEmojiMap = {
        '🇵🇰': '🇵🇰',
        '🏔️': '🏔️',
        '🕌': '🕌',
        '🍛': '🍛',
        '🚗': '🚗',
        '💰': '💰',
        '📱': '📱',
        '🗺️': '🗺️',
        '🎒': '🎒',
        '⏰': '⏰',
        '🤝': '🤝',
        '🌙': '🌙',
        '📸': '📸',
        '🚰': '🚰',
        '🎫': '🎫',
        '🏨': '🏨',
        '✈️': '✈️',
        '🚌': '🚌',
        '🛺': '🛺',
        '⛽': '⛽',
        '🛣️': '🛣️',
        '🥖': '🥖',
        '☕': '☕',
        '🥛': '🥛',
        '🌶️': '🌶️',
        '🥗': '🥗',
        '🍢': '🍢',
        '🍨': '🍨',
        '🥭': '🥭',
        '🤲': '🤲',
        '🙅': '🙅',
        '👫': '👫',
        '🍽️': '🍽️',
        '📅': '📅',
        '💬': '💬',
        '📞': '📞',
        '🌃': '🌃',
        '🚫': '🚫',
        '🚂': '🚂',
        '🏍️': '🏍️'
    };
    
    Object.entries(pakistanEmojiMap).forEach(([code, emoji]) => {
        text = text.replace(new RegExp(code, 'g'), emoji);
    });
    
    return text;
}

function showLoading() {
    const chatMessages = document.getElementById('chatMessages');
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message bot-message';
    loadingDiv.id = 'loading-' + Date.now();
    
    loadingDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-star-and-crescent"></i>
        </div>
        <div class="message-content">
            <div class="message-header">
                <span class="sender-name">Pakistan Travel Guide AI</span>
                <span class="message-time">Typing...</span>
            </div>
            <div class="loading">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    
    chatMessages.appendChild(loadingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    return loadingDiv.id;
}

function removeLoading(id) {
    const loadingDiv = document.getElementById(id);
    if (loadingDiv) {
        loadingDiv.remove();
    }
}

// ===== CHAT HISTORY MANAGEMENT =====
function saveToChatHistory(userMessage, botResponse) {
    const history = JSON.parse(localStorage.getItem('pakistanTravelChatHistory') || '[]');
    const chatEntry = {
        user: userMessage,
        bot: botResponse,
        timestamp: new Date().toISOString(),
        date: new Date().toLocaleDateString()
    };
    
    history.unshift(chatEntry);
    
    if (history.length > 100) {
        history.pop();
    }
    
    localStorage.setItem('pakistanTravelChatHistory', JSON.stringify(history));
    updateHistorySidebar();
}

function loadChatHistory() {
    const history = JSON.parse(localStorage.getItem('pakistanTravelChatHistory') || '[]');
    return history;
}

function updateHistorySidebar() {
    const historyContent = document.getElementById('historyContent');
    const history = loadChatHistory();
    
    if (history.length === 0) {
        historyContent.innerHTML = `
            <div class="empty-history">
                <i class="fas fa-history fa-2x"></i>
                <p>No chat history yet</p>
                <small>Your Pakistan travel conversations will appear here</small>
            </div>
        `;
        return;
    }
    
    let html = '';
    
    const groupedByDate = {};
    history.forEach(entry => {
        const date = entry.date || new Date(entry.timestamp).toLocaleDateString();
        if (!groupedByDate[date]) {
            groupedByDate[date] = [];
        }
        groupedByDate[date].push(entry);
    });
    
    Object.entries(groupedByDate).forEach(([date, entries]) => {
        html += `<div class="history-date">${date}</div>`;
        
        entries.forEach((entry, index) => {
            const time = new Date(entry.timestamp).toLocaleTimeString([], { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
            
            html += `
                <div class="history-item" onclick="loadHistoryEntry(${JSON.stringify(entry).replace(/"/g, '&quot;')})">
                    <div class="history-preview">
                        <strong>${entry.user.substring(0, 50)}${entry.user.length > 50 ? '...' : ''}</strong>
                        <span class="history-time">${time}</span>
                    </div>
                    <div class="history-response">
                        ${entry.bot.substring(0, 60)}${entry.bot.length > 60 ? '...' : ''}
                    </div>
                </div>
            `;
        });
    });
    
    historyContent.innerHTML = html;
}

function loadHistoryEntry(entry) {
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.innerHTML = '';
    
    addMessage(entry.user, 'user');
    addMessage(entry.bot, 'bot');
    
    if (window.innerWidth <= 768) {
        toggleChatHistory();
    }
    
    showToast('Loaded from history', 'success');
}

function clearChat() {
    if (confirm('Are you sure you want to clear the current chat?')) {
        const chatMessages = document.getElementById('chatMessages');
        chatMessages.innerHTML = '';
        chatHistory = [];
        
        // Add Pakistan welcome message back
        const welcomeMsg = `🇵🇰 Welcome back to Pakistan Travel Guide! 🏔️
        
I'm ready to help you explore the beautiful landscapes, rich culture, and amazing destinations of Pakistan.

What would you like to know about traveling in Pakistan?`;
        
        addMessage(welcomeMsg, 'bot');
        
        showToast('Chat cleared', 'success');
    }
}

function downloadChat() {
    if (chatHistory.length === 0) {
        showToast('No chat to download', 'warning');
        return;
    }
    
    const chatText = chatHistory.map(msg => {
        const sender = msg.sender === 'bot' ? 'Pakistan Travel Guide AI' : 'You';
        return `[${msg.time}] ${sender}: ${msg.text}`;
    }).join('\n\n');
    
    const blob = new Blob([chatText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pakistan-travel-chat-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Pakistan travel chat downloaded', 'success');
}

// ===== PAKISTAN-SPECIFIC FUNCTIONS =====
async function loadPakistanTips() {
    try {
        const response = await fetch('/pakistan_travel_tips');
        const data = await response.json();
        
        const tipsText = "🇵🇰 **Essential Pakistan Travel Tips:**\n\n" + 
                        data.tips.map((tip, index) => `${index + 1}. ${tip}`).join('\n');
        
        addMessage(tipsText, 'bot');
        
    } catch (error) {
        console.error('Error loading Pakistan tips:', error);
        addMessage('Sorry, could not load Pakistan tips at the moment.', 'bot');
    }
}

// ===== UI CONTROLS =====
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const toggleBtn = document.querySelector('.sidebar-toggle i');
    
    isSidebarCollapsed = !isSidebarCollapsed;
    
    if (isSidebarCollapsed) {
        sidebar.classList.add('collapsed');
        toggleBtn.classList.remove('fa-chevron-left');
        toggleBtn.classList.add('fa-chevron-right');
    } else {
        sidebar.classList.remove('collapsed');
        toggleBtn.classList.remove('fa-chevron-right');
        toggleBtn.classList.add('fa-chevron-left');
    }
}

function toggleTheme() {
    const body = document.body;
    
    if (currentTheme === 'light') {
        body.classList.add('dark-theme');
        currentTheme = 'dark';
        showToast('Dark mode enabled', 'success');
    } else {
        body.classList.remove('dark-theme');
        currentTheme = 'light';
        showToast('Light mode enabled', 'success');
    }
    
    localStorage.setItem('pakistanTravelChatTheme', currentTheme);
}

function toggleSection(sectionId) {
    const section = document.getElementById(sectionId);
    const header = section.previousElementSibling;
    
    if (section.classList.contains('active')) {
        section.classList.remove('active');
        header.classList.remove('active');
    } else {
        section.classList.add('active');
        header.classList.add('active');
    }
}

function toggleChatHistory() {
    const sidebar = document.getElementById('chatHistorySidebar');
    sidebar.classList.toggle('active');
    
    if (sidebar.classList.contains('active')) {
        updateHistorySidebar();
    }
}

// ===== QUICK ACTIONS =====
function askAbout(topic) {
    const input = document.getElementById('messageInput');
    input.value = topic;
    autoResizeTextarea();
    input.focus();
    
    // Auto-send for quick questions
    if (topic.includes('?') || topic.length < 30) {
        setTimeout(() => sendMessage(), 300);
    }
}

function showQuickGuide() {
    showModal('quickGuideModal');
}

function showExampleQuestions() {
    showModal('exampleQuestionsModal');
}

// ===== MODAL SYSTEM =====
function initializeModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal.id);
            }
        });
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.active').forEach(modal => {
                closeModal(modal.id);
            });
        }
    });
}

function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

// ===== TOAST NOTIFICATIONS =====
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    
    const typeColors = {
        success: '#4ade80',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#01411C'
    };
    
    toast.style.backgroundColor = typeColors[type] || typeColors.info;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ===== UTILITY FUNCTIONS =====
function autoResizeTextarea() {
    const textarea = document.getElementById('messageInput');
    textarea.style.height = 'auto';
    
    const maxHeight = window.innerWidth <= 768 ? 100 : 120;
    textarea.style.height = Math.min(textarea.scrollHeight, maxHeight) + 'px';
    
    if (textarea.scrollHeight > maxHeight) {
        textarea.style.overflowY = 'auto';
    } else {
        textarea.style.overflowY = 'hidden';
    }
}

function handleKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

function voiceInput() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        
        recognition.start();
        
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            document.getElementById('messageInput').value = transcript;
            autoResizeTextarea();
            showToast('Voice input captured', 'success');
        };
        
        recognition.onerror = (event) => {
            showToast('Voice input failed: ' + event.error, 'error');
        };
    } else {
        showToast('Voice recognition not supported in your browser', 'warning');
    }
}

function attachFile() {
    showToast('File attachment feature coming soon!', 'info');
}

function initializeHistory() {
    // Load saved theme
    const savedTheme = localStorage.getItem('pakistanTravelChatTheme');
    if (savedTheme === 'dark') {
        toggleTheme();
    }
    
    // Check if sidebar should be collapsed on mobile
    if (window.innerWidth <= 768) {
        toggleSidebar();
    }
}

// ===== MOBILE OPTIMIZATIONS =====
function initializeMobileOptimizations() {
    const textarea = document.getElementById('messageInput');
    const chatMessages = document.getElementById('chatMessages');
    
    textarea.addEventListener('focus', () => {
        if (window.innerWidth <= 768) {
            setTimeout(() => {
                chatMessages.scrollTop = chatMessages.scrollHeight;
            }, 300);
            
            const hints = document.querySelector('.input-hints');
            if (hints) {
                hints.classList.add('mobile-visible');
            }
        }
    });
    
    textarea.addEventListener('blur', () => {
        if (window.innerWidth <= 768) {
            const hints = document.querySelector('.input-hints');
            if (hints) {
                hints.classList.remove('mobile-visible');
            }
        }
    });
    
    const sendBtn = document.getElementById('sendButton');
    if (sendBtn) {
        sendBtn.addEventListener('click', () => {
            if (window.innerWidth <= 768) {
                sendBtn.classList.add('loading');
                setTimeout(() => {
                    sendBtn.classList.remove('loading');
                }, 1000);
            }
        });
    }
    
    // Adjust textarea for iOS
    if (/iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream) {
        textarea.style.fontSize = '16px';
    }
}

// Handle window resize
window.addEventListener('resize', () => {
    autoResizeTextarea();
    
    if (window.innerWidth <= 768 && !isSidebarCollapsed) {
        toggleSidebar();
    } else if (window.innerWidth > 768 && isSidebarCollapsed) {
        toggleSidebar();
    }
});

// Hide/show quick suggestions based on screen size
function handleQuickSuggestions() {
    const quickSuggestions = document.querySelector('.quick-suggestions');
    if (window.innerWidth <= 576) {
        quickSuggestions?.classList.add('mobile-visible');
    } else {
        quickSuggestions?.classList.remove('mobile-visible');
    }
}

// Call this in DOMContentLoaded
document.addEventListener('DOMContentLoaded', function() {
    // ... existing code ...
    handleQuickSuggestions();
    window.addEventListener('resize', handleQuickSuggestions);
});
