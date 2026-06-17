// Global Application State
let releaseNotes = [];
let selectedUpdateId = null;
let currentFilter = 'all';
let searchQuery = '';

// Constants
const TWITTER_CHAR_LIMIT = 280;
const CIRCLE_CIRCUMFERENCE = 88; // 2 * pi * r (r=14)

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refresh-btn'),
    refreshIcon: document.getElementById('refresh-icon'),
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    categoryFilters: document.getElementById('category-filters'),
    releaseNotesGrid: document.getElementById('release-notes-grid'),
    loadingState: document.getElementById('loading-state'),
    errorState: document.getElementById('error-state'),
    errorMessage: document.getElementById('error-message'),
    retryBtn: document.getElementById('retry-btn'),
    emptyState: document.getElementById('empty-state'),
    clearFiltersBtn: document.getElementById('clear-filters-btn'),
    
    // Stats
    statTotalCount: document.getElementById('stat-total-count'),
    statLastRefreshed: document.getElementById('stat-last-refreshed'),
    
    // Selection Drawer
    selectionDrawer: document.getElementById('selection-drawer'),
    selectionCount: document.getElementById('selection-count'),
    clearSelectionBtn: document.getElementById('clear-selection-btn'),
    tweetSelectionBtn: document.getElementById('tweet-selection-btn'),
    
    // Modal
    tweetModal: document.getElementById('tweet-modal'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    modalCancelBtn: document.getElementById('modal-cancel-btn'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    charCount: document.getElementById('char-count'),
    charProgressCircle: document.getElementById('char-progress-circle'),
    sendTweetBtn: document.getElementById('send-tweet-btn')
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases(false);
    setupEventListeners();
    initCircleProgress();
});

// Setup Circular Progress Ring for Twitter Character Counter
function initCircleProgress() {
    elements.charProgressCircle.style.strokeDasharray = `${CIRCLE_CIRCUMFERENCE} ${CIRCLE_CIRCUMFERENCE}`;
    elements.charProgressCircle.style.strokeDashoffset = CIRCLE_CIRCUMFERENCE;
}

// Fetch Release Notes from Flask Backend
async function fetchReleases(forceRefresh = false) {
    showLoading(true);
    elements.errorState.style.display = 'none';
    elements.emptyState.style.display = 'none';
    
    if (forceRefresh) {
        elements.refreshBtn.classList.add('loading');
        elements.refreshBtn.disabled = true;
    }
    
    const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
    
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        
        if (data.status === 'success') {
            releaseNotes = data.updates;
            updateStats(data);
            renderReleaseNotes();
        } else {
            throw new Error(data.message || 'Failed to fetch release notes.');
        }
    } catch (error) {
        console.error('Error fetching release notes:', error);
        elements.errorMessage.textContent = error.message || 'Could not fetch release notes from server.';
        elements.errorState.style.display = 'flex';
        elements.releaseNotesGrid.style.display = 'none';
    } finally {
        showLoading(false);
        if (forceRefresh) {
            elements.refreshBtn.classList.remove('loading');
            elements.refreshBtn.disabled = false;
        }
    }
}

// Update Header Statistics
function updateStats(data) {
    elements.statTotalCount.textContent = data.count;
    
    const date = new Date(data.timestamp * 1000);
    const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    elements.statLastRefreshed.textContent = timeString;
}

// Show/Hide Loading Indicator
function showLoading(isLoading) {
    if (isLoading) {
        elements.loadingState.style.display = 'flex';
        elements.releaseNotesGrid.style.display = 'none';
    } else {
        elements.loadingState.style.display = 'none';
    }
}

// Render Release Notes Grid based on current filters and search query
function renderReleaseNotes() {
    const filteredNotes = releaseNotes.filter(note => {
        // Filter by category
        const matchesCategory = currentFilter === 'all' || note.type.toLowerCase() === currentFilter.toLowerCase();
        
        // Filter by search query
        const matchesSearch = !searchQuery || 
            note.date.toLowerCase().includes(searchQuery) ||
            note.type.toLowerCase().includes(searchQuery) ||
            note.text.toLowerCase().includes(searchQuery) ||
            note.html.toLowerCase().includes(searchQuery);
            
        return matchesCategory && matchesSearch;
    });
    
    // Clear grid
    elements.releaseNotesGrid.innerHTML = '';
    
    if (filteredNotes.length === 0) {
        elements.emptyState.style.display = 'flex';
        elements.releaseNotesGrid.style.display = 'none';
        return;
    }
    
    elements.emptyState.style.display = 'none';
    elements.releaseNotesGrid.style.display = 'grid';
    
    filteredNotes.forEach(note => {
        const card = document.createElement('div');
        card.className = 'release-card';
        card.setAttribute('data-id', note.id);
        card.setAttribute('data-type', note.type);
        if (selectedUpdateId === note.id) {
            card.classList.add('selected');
        }
        
        // Setup direct HTML structure
        card.innerHTML = `
            <div class="card-header">
                <div class="card-meta-left">
                    <span class="type-badge">${note.type}</span>
                    <span class="card-date">
                        <i class="fa-regular fa-calendar-days"></i> ${note.date}
                    </span>
                </div>
                <div class="card-actions-right">
                    <button class="btn-card-tweet" title="Tweet this update" data-id="${note.id}">
                        <i class="fa-brands fa-x-twitter"></i>
                    </button>
                    <div class="card-select-checkbox">
                        <i class="fa-solid fa-check" style="display: ${selectedUpdateId === note.id ? 'block' : 'none'};"></i>
                    </div>
                </div>
            </div>
            <div class="card-content">
                ${note.html}
            </div>
        `;
        
        // Card click event (Toggle selection)
        card.addEventListener('click', (e) => {
            // Check if user clicked the tweet button specifically
            if (e.target.closest('.btn-card-tweet')) {
                e.stopPropagation();
                openTweetModal(note);
                return;
            }
            // Check if user clicked a link inside the card
            if (e.target.tagName === 'A') {
                e.stopPropagation();
                return;
            }
            
            toggleCardSelection(note.id);
        });
        
        elements.releaseNotesGrid.appendChild(card);
    });
}

// Toggle Selection State of a Release Card
function toggleCardSelection(id) {
    if (selectedUpdateId === id) {
        selectedUpdateId = null;
    } else {
        selectedUpdateId = id;
    }
    
    // Update DOM selection states
    const cards = elements.releaseNotesGrid.querySelectorAll('.release-card');
    cards.forEach(card => {
        const cardId = card.getAttribute('data-id');
        const checkIcon = card.querySelector('.card-select-checkbox i');
        if (cardId === selectedUpdateId) {
            card.classList.add('selected');
            if (checkIcon) checkIcon.style.display = 'block';
        } else {
            card.classList.remove('selected');
            if (checkIcon) checkIcon.style.display = 'none';
        }
    });
    
    // Update Selection Drawer UI
    updateSelectionDrawer();
}

// Update Selection Drawer Visibility and Count
function updateSelectionDrawer() {
    if (selectedUpdateId) {
        elements.selectionCount.textContent = '1';
        elements.selectionDrawer.classList.add('active');
    } else {
        elements.selectionDrawer.classList.remove('active');
    }
}

// Clear active card selection
function clearSelection() {
    selectedUpdateId = null;
    updateSelectionDrawer();
    const cards = elements.releaseNotesGrid.querySelectorAll('.release-card');
    cards.forEach(card => {
        card.classList.remove('selected');
        const checkIcon = card.querySelector('.card-select-checkbox i');
        if (checkIcon) checkIcon.style.display = 'none';
    });
}

// Helper to generate a pre-formatted tweet body within limits
function generateTweetText(update) {
    const header = `📢 BigQuery (${update.date}) - ${update.type}:\n`;
    // Shorten link if possible by removing tracking hash or keeping URL short
    const footer = `\n\nRead more: ${update.link}\n#BigQuery #GCP`;
    
    const reservedChars = header.length + footer.length;
    const allowedSnippetLen = TWITTER_CHAR_LIMIT - reservedChars;
    
    let snippet = update.text;
    if (snippet.length > allowedSnippetLen) {
        snippet = snippet.substring(0, allowedSnippetLen - 3) + "...";
    }
    
    return `${header}${snippet}${footer}`;
}

// Open Tweet Composer Modal
function openTweetModal(update) {
    const tweetBody = generateTweetText(update);
    elements.tweetTextarea.value = tweetBody;
    elements.tweetModal.classList.add('active');
    updateCharCounter();
    
    // Auto-focus textarea and place cursor at end
    setTimeout(() => {
        elements.tweetTextarea.focus();
        elements.tweetTextarea.setSelectionRange(tweetBody.length, tweetBody.length);
    }, 100);
}

// Close Tweet Composer Modal
function closeTweetModal() {
    elements.tweetModal.classList.remove('active');
}

// Update Twitter Character Count & Progress Ring
function updateCharCounter() {
    const currentLength = elements.tweetTextarea.value.length;
    const remaining = TWITTER_CHAR_LIMIT - currentLength;
    
    elements.charCount.textContent = remaining;
    
    // Progress Ring Dash Offset
    const pct = Math.min(currentLength / TWITTER_CHAR_LIMIT, 1);
    const offset = CIRCLE_CIRCUMFERENCE - (pct * CIRCLE_CIRCUMFERENCE);
    elements.charProgressCircle.style.strokeDashoffset = offset;
    
    // Color states depending on remaining characters
    elements.charCount.className = 'char-count';
    if (remaining <= 20 && remaining > 0) {
        elements.charCount.classList.add('warning');
        elements.charProgressCircle.style.stroke = 'var(--color-issue)';
    } else if (remaining <= 0) {
        elements.charCount.classList.add('danger');
        elements.charProgressCircle.style.stroke = 'var(--color-deprecated)';
    } else {
        elements.charProgressCircle.style.stroke = 'var(--color-primary)';
    }
    
    // Disable send button if empty or over limit
    elements.sendTweetBtn.disabled = currentLength === 0 || remaining < 0;
}

// Open Twitter intent to Tweet the text
function sendTweet() {
    const text = elements.tweetTextarea.value;
    const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
    closeTweetModal();
}

// Setup App Event Listeners
function setupEventListeners() {
    // Refresh Button Click
    elements.refreshBtn.addEventListener('click', () => fetchReleases(true));
    elements.retryBtn.addEventListener('click', () => fetchReleases(true));
    
    // Category Filter Chips
    elements.categoryFilters.addEventListener('click', (e) => {
        const chip = e.target.closest('.filter-chip');
        if (!chip) return;
        
        // Remove active class from all chips
        const chips = elements.categoryFilters.querySelectorAll('.filter-chip');
        chips.forEach(c => c.classList.remove('active'));
        
        // Activate current chip
        chip.classList.add('active');
        currentFilter = chip.getAttribute('data-filter');
        
        renderReleaseNotes();
    });
    
    // Search Bar Input
    elements.searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        elements.clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
        renderReleaseNotes();
    });
    
    // Clear Search Button
    elements.clearSearchBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        searchQuery = '';
        elements.clearSearchBtn.style.display = 'none';
        elements.searchInput.focus();
        renderReleaseNotes();
    });
    
    // Clear Filters Button (empty state)
    elements.clearFiltersBtn.addEventListener('click', () => {
        // Reset category filter
        const chips = elements.categoryFilters.querySelectorAll('.filter-chip');
        chips.forEach(c => c.classList.remove('active'));
        chips[0].classList.add('active'); // 'All' chip
        currentFilter = 'all';
        
        // Reset search
        elements.searchInput.value = '';
        searchQuery = '';
        elements.clearSearchBtn.style.display = 'none';
        
        renderReleaseNotes();
    });
    
    // Selection Drawer Actions
    elements.clearSelectionBtn.addEventListener('click', clearSelection);
    elements.tweetSelectionBtn.addEventListener('click', () => {
        if (!selectedUpdateId) return;
        const selectedUpdate = releaseNotes.find(note => note.id === selectedUpdateId);
        if (selectedUpdate) {
            openTweetModal(selectedUpdate);
        }
    });
    
    // Modal Events
    elements.closeModalBtn.addEventListener('click', closeTweetModal);
    elements.modalCancelBtn.addEventListener('click', closeTweetModal);
    elements.tweetTextarea.addEventListener('input', updateCharCounter);
    elements.sendTweetBtn.addEventListener('click', sendTweet);
    
    // Close modal on clicking overlay background
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) {
            closeTweetModal();
        }
    });
    
    // Close modal on escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && elements.tweetModal.classList.contains('active')) {
            closeTweetModal();
        }
    });
}
