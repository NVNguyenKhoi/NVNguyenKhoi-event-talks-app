// Application State
let releaseNotes = [];
let filteredNotes = [];
let currentFilter = 'all';
let searchQuery = '';
let currentSort = 'newest';
let activeTweetNote = null;
let originalTweetText = '';

// DOM Elements
const elements = {
    btnRefresh: document.getElementById('btn-refresh'),
    btnThemeToggle: document.getElementById('btn-theme-toggle'),
    searchInput: document.getElementById('search-input'),
    btnClearSearch: document.getElementById('btn-clear-search'),
    sortSelect: document.getElementById('sort-select'),
    filterPills: document.getElementById('filter-pills'),
    notesGrid: document.getElementById('notes-grid'),
    loadingState: document.getElementById('loading-state'),
    emptyState: document.getElementById('empty-state'),
    emptyStateTitle: document.getElementById('empty-state-title'),
    emptyStateDesc: document.getElementById('empty-state-desc'),
    btnEmptyRetry: document.getElementById('btn-empty-retry'),
    lastUpdatedText: document.getElementById('last-updated-text'),
    
    // Stats
    statTotal: document.getElementById('stat-total'),
    statFeatures: document.getElementById('stat-features'),
    statBreaking: document.getElementById('stat-breaking'),
    statIssues: document.getElementById('stat-issues'),
    
    // Modal
    tweetModal: document.getElementById('tweet-modal'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    charCounter: document.getElementById('char-counter'),
    progressRingCircle: document.getElementById('progress-ring-circle'),
    btnSendTweet: document.getElementById('btn-send-tweet'),
    
    // Modal Helpers
    btnHelperShorten: document.getElementById('btn-helper-shorten'),
    btnHelperHashtags: document.getElementById('btn-helper-hashtags'),
    btnHelperPro: document.getElementById('btn-helper-pro'),
    btnHelperReset: document.getElementById('btn-helper-reset'),
    
    // Container
    toastContainer: document.getElementById('toast-container')
};

// SVG Icons for cards and alerts
const icons = {
    calendar: `<svg class="icon" viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M19,19H5V8H19M16,1V3H8V1H6V3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3H18V1M17,12H12V17H17V12Z"/></svg>`,
    externalLink: `<svg class="icon" viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z"/></svg>`,
    copy: `<svg class="icon" viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z"/></svg>`,
    tweet: `<svg class="icon" viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
    check: `<svg class="icon" viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z"/></svg>`,
    alert: `<svg class="icon" viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M13 14H11V9H13M13 18H11V16H13M1 21H23L12 2H1Z"/></svg>`,
    info: `<svg class="icon" viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M11,9H13V7H11M12,20C7.58,20 4,16.42 4,12C4,7.58 7.58,4 12,4C16.42,4 20,7.58 20,12C20,16.42 16.42,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z"/></svg>`
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    setupEventListeners();
    fetchReleaseNotes(false);
});

// Theme Logic
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeToggleUI(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeToggleUI(newTheme);
    showToast('info', `Switched to ${newTheme === 'dark' ? 'Dark' : 'Light'} Mode`);
}

function updateThemeToggleUI(theme) {
    const sunIcon = elements.btnThemeToggle.querySelector('.sun-icon');
    const moonIcon = elements.btnThemeToggle.querySelector('.moon-icon');
    if (theme === 'dark') {
        sunIcon.style.display = 'inline-block';
        moonIcon.style.display = 'none';
    } else {
        sunIcon.style.display = 'none';
        moonIcon.style.display = 'inline-block';
    }
}

// Fetch Release Notes
async function fetchReleaseNotes(forceRefresh = false) {
    showLoading(true);
    updateSyncIndicator(true);
    
    const url = `/api/release-notes${forceRefresh ? '?refresh=true' : ''}`;
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const result = await response.json();
        
        if (result.status === 'error') {
            throw new Error(result.message);
        }
        
        releaseNotes = result.data;
        
        // Success actions
        updateStats();
        applyFiltersAndRender();
        
        const now = new Date();
        elements.lastUpdatedText.textContent = `Synced: ${now.toLocaleTimeString()}`;
        
        if (forceRefresh) {
            showToast('success', 'Release notes updated successfully!');
        }
    } catch (error) {
        console.error("Error fetching release notes:", error);
        showToast('error', `Failed to load notes: ${error.message}`);
        renderErrorState(error.message);
    } finally {
        showLoading(false);
        updateSyncIndicator(false);
    }
}

// UI State Toggles
function showLoading(isLoading) {
    if (isLoading) {
        elements.loadingState.style.display = 'flex';
        elements.notesGrid.style.display = 'none';
        elements.emptyState.style.display = 'none';
        elements.btnRefresh.querySelector('.spinner-icon').classList.add('spinning');
        elements.btnRefresh.disabled = true;
    } else {
        elements.loadingState.style.display = 'none';
        elements.btnRefresh.querySelector('.spinner-icon').classList.remove('spinning');
        elements.btnRefresh.disabled = false;
    }
}

function updateSyncIndicator(isLoading) {
    const indicator = document.querySelector('.status-indicator');
    if (isLoading) {
        indicator.className = 'status-indicator loading';
        elements.lastUpdatedText.textContent = 'Syncing...';
    } else {
        indicator.className = 'status-indicator live';
    }
}

function renderErrorState(message) {
    elements.loadingState.style.display = 'none';
    elements.notesGrid.style.display = 'none';
    elements.emptyState.style.display = 'flex';
    elements.emptyStateTitle.textContent = 'Fetch failed';
    elements.emptyStateDesc.textContent = `We couldn't load release notes: ${message}. Click below to retry.`;
    elements.btnEmptyRetry.textContent = 'Retry Fetch';
}

// Stats Calculation
function updateStats() {
    elements.statTotal.textContent = releaseNotes.length;
    
    const features = releaseNotes.filter(n => n.type.toLowerCase() === 'feature').length;
    elements.statFeatures.textContent = features;
    
    const breaking = releaseNotes.filter(n => n.type.toLowerCase() === 'breaking').length;
    elements.statBreaking.textContent = breaking;
    
    const issues = releaseNotes.filter(n => n.type.toLowerCase() === 'issue').length;
    elements.statIssues.textContent = issues;
    
    // Update badge counts on filter pills
    const pills = elements.filterPills.querySelectorAll('.pill');
    pills.forEach(pill => {
        const type = pill.dataset.type;
        const countBadge = pill.querySelector('.count');
        
        if (type === 'all') {
            countBadge.textContent = releaseNotes.length;
        } else {
            const count = releaseNotes.filter(n => n.type.toLowerCase() === type.toLowerCase()).length;
            countBadge.textContent = count;
        }
    });
}

// Filters & Sorting & Search Logic
function applyFiltersAndRender() {
    // 1. Apply Filter Tag
    if (currentFilter === 'all') {
        filteredNotes = [...releaseNotes];
    } else {
        filteredNotes = releaseNotes.filter(n => n.type.toLowerCase() === currentFilter.toLowerCase());
    }
    
    // 2. Apply Search Query
    if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        filteredNotes = filteredNotes.filter(n => 
            n.text_content.toLowerCase().includes(query) || 
            n.date.toLowerCase().includes(query) ||
            n.type.toLowerCase().includes(query)
        );
    }
    
    // 3. Apply Sorting
    filteredNotes.sort((a, b) => {
        const dateA = new Date(a.date);
        const dateB = new Date(b.date);
        
        // Fallback to ID sorting if date parsing is identical
        if (dateA.getTime() === dateB.getTime()) {
            return currentSort === 'newest' ? b.id.localeCompare(a.id) : a.id.localeCompare(b.id);
        }
        
        return currentSort === 'newest' ? dateB - dateA : dateA - dateB;
    });
    
    // Render Results
    renderNotes();
}

function renderNotes() {
    elements.notesGrid.innerHTML = '';
    
    if (filteredNotes.length === 0) {
        elements.notesGrid.style.display = 'none';
        elements.emptyState.style.display = 'flex';
        elements.emptyStateTitle.textContent = 'No results found';
        elements.emptyStateDesc.textContent = 'Try adjusting your search criteria or changing filter tabs.';
        elements.btnEmptyRetry.textContent = 'Reset Filters';
    } else {
        elements.emptyState.style.display = 'none';
        elements.notesGrid.style.display = 'grid';
        
        filteredNotes.forEach(note => {
            const card = document.createElement('article');
            const typeClass = `card-${note.type.toLowerCase()}`;
            card.className = `note-card ${typeClass}`;
            card.dataset.id = note.id;
            
            const badgeClass = `badge-${note.type.toLowerCase()}`;
            
            card.innerHTML = `
                <div class="card-meta">
                    <div class="card-meta-left">
                        <span class="type-badge ${badgeClass}">${note.type}</span>
                        <span class="card-date">${icons.calendar} ${note.date}</span>
                    </div>
                    ${note.link ? `<a href="${note.link}" class="card-source-link" target="_blank" rel="noopener noreferrer">${icons.externalLink} View Doc</a>` : ''}
                </div>
                <div class="card-content">
                    ${note.html_content}
                </div>
                <div class="card-actions">
                    <button class="btn btn-primary btn-tweet" onclick="openTweetComposer('${note.id}')">
                        ${icons.tweet}
                        <span>Tweet</span>
                    </button>
                    <button class="btn btn-secondary btn-copy" onclick="copyNoteToClipboard('${note.id}')">
                        ${icons.copy}
                        <span>Copy</span>
                    </button>
                </div>
            `;
            elements.notesGrid.appendChild(card);
        });
    }
}

// Event Listeners
function setupEventListeners() {
    // Refresh click
    elements.btnRefresh.addEventListener('click', () => fetchReleaseNotes(true));
    
    // Theme toggle click
    elements.btnThemeToggle.addEventListener('click', toggleTheme);
    
    // Search input changes
    elements.searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        elements.btnClearSearch.style.display = searchQuery ? 'block' : 'none';
        applyFiltersAndRender();
    });
    
    // Clear search
    elements.btnClearSearch.addEventListener('click', () => {
        elements.searchInput.value = '';
        searchQuery = '';
        elements.btnClearSearch.style.display = 'none';
        elements.searchInput.focus();
        applyFiltersAndRender();
    });
    
    // Sorting change
    elements.sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        applyFiltersAndRender();
    });
    
    // Filtering clicks
    elements.filterPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.pill');
        if (!pill) return;
        
        elements.filterPills.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        
        currentFilter = pill.dataset.type;
        applyFiltersAndRender();
    });
    
    // Empty retry click
    elements.btnEmptyRetry.addEventListener('click', () => {
        if (elements.btnEmptyRetry.textContent === 'Retry Fetch') {
            fetchReleaseNotes(true);
        } else {
            // Reset all search and filter values
            elements.searchInput.value = '';
            searchQuery = '';
            elements.btnClearSearch.style.display = 'none';
            currentFilter = 'all';
            elements.filterPills.querySelectorAll('.pill').forEach(p => {
                p.classList.remove('active');
                if (p.dataset.type === 'all') p.classList.add('active');
            });
            applyFiltersAndRender();
        }
    });
    
    // Tweet composer events
    elements.btnCloseModal.addEventListener('click', closeTweetModal);
    
    // Close modal on escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && elements.tweetModal.style.display === 'flex') {
            closeTweetModal();
        }
    });
    
    // Close modal on clicking backdrop
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) {
            closeTweetModal();
        }
    });
    
    // Textarea input character count tracking
    elements.tweetTextarea.addEventListener('input', updateCharCountUI);
    
    // Send tweet click
    elements.btnSendTweet.addEventListener('click', submitTweet);
    
    // Helper toolbar click events
    elements.btnHelperShorten.addEventListener('click', helperShortenText);
    elements.btnHelperHashtags.addEventListener('click', helperAddHashtags);
    elements.btnHelperPro.addEventListener('click', helperMakePro);
    elements.btnHelperReset.addEventListener('click', helperResetText);
}

// Copy Action
function copyNoteToClipboard(noteId) {
    const note = releaseNotes.find(n => n.id === noteId);
    if (!note) return;
    
    const formattedText = `BigQuery Update [${note.type}] (${note.date}):\n\n${note.text_content}\n\nRead more: ${note.link}`;
    
    navigator.clipboard.writeText(formattedText).then(() => {
        showToast('success', 'Note copied to clipboard!');
    }).catch(err => {
        console.error('Could not copy text: ', err);
        showToast('error', 'Failed to copy to clipboard.');
    });
}

// Tweet Composer Modal Management
window.openTweetComposer = function(noteId) {
    const note = releaseNotes.find(n => n.id === noteId);
    if (!note) return;
    
    activeTweetNote = note;
    
    // Build initial tweet text
    // Example: BigQuery Update [Feature] (June 17, 2026):
    // You can enable autonomous embedding generation...
    // Read details: https://...
    
    const titleHeader = `BigQuery [${note.type}] (${note.date}):\n`;
    const footerLink = `\n\nDocs: ${note.link}`;
    
    // Max characters available for description
    const headerFooterLen = titleHeader.length + footerLink.length;
    const maxDescLen = 280 - headerFooterLen;
    
    let description = note.text_content;
    if (description.length > maxDescLen) {
        description = description.slice(0, maxDescLen - 3) + '...';
    }
    
    originalTweetText = `${titleHeader}${description}${footerLink}`;
    
    elements.tweetTextarea.value = originalTweetText;
    elements.tweetModal.style.display = 'flex';
    document.body.style.overflow = 'hidden'; // Stop scrolling
    
    updateCharCountUI();
};

function closeTweetModal() {
    elements.tweetModal.style.display = 'none';
    document.body.style.overflow = 'auto'; // Enable scrolling
    activeTweetNote = null;
}

// Progress Circle & Character Count Computations
function updateCharCountUI() {
    const text = elements.tweetTextarea.value;
    const len = text.length;
    const limit = 280;
    const remaining = limit - len;
    
    elements.charCounter.textContent = remaining;
    
    // Progress Circle computations
    // Radius of circle in HTML is 12, circumference = 2 * PI * r = 2 * 3.14159 * 12 = 75.398
    const circumference = 75.4;
    
    // Set dasharray
    elements.progressRingCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    
    // Calculate offset
    const percentage = Math.min(len / limit, 1);
    const offset = circumference - (percentage * circumference);
    elements.progressRingCircle.style.strokeDashoffset = offset;
    
    // Adjust colors and warnings
    elements.charCounter.className = 'char-counter';
    
    if (remaining <= 0) {
        elements.charCounter.classList.add('danger');
        elements.progressRingCircle.style.stroke = 'var(--breaking-color)';
    } else if (remaining <= 20) {
        elements.charCounter.classList.add('warning');
        elements.progressRingCircle.style.stroke = 'var(--issue-color)';
    } else {
        elements.progressRingCircle.style.stroke = 'var(--feature-color)';
    }
    
    // Disable send button if over limit or empty
    elements.btnSendTweet.disabled = (len > limit || len === 0);
}

// AI and Formatting Helpers
function helperShortenText() {
    if (!activeTweetNote) return;
    
    const text = elements.tweetTextarea.value;
    
    // Strip redundant spaces and boilerplate phrases
    let shortened = text
        .replace(/You can enable/gi, 'Enable')
        .replace(/You can use/gi, 'Use')
        .replace(/This feature is/gi, 'Now')
        .replace(/Support for configuring/gi, 'Quotas for')
        .replace(/For more information, see/gi, 'See')
        .replace(/generally available/gi, 'GA')
        .replace(/Generally Available/gi, 'GA');
        
    // If still too long, aggressively crop the central portion of the tweet, preserving headers and links
    const titleHeader = `BigQuery [${activeTweetNote.type}] (${activeTweetNote.date}):\n`;
    const footerLink = `\n\nDocs: ${activeTweetNote.link}`;
    
    const match = shortened.match(new RegExp(`^${escapeRegExp(titleHeader)}([\\s\\S]*?)${escapeRegExp(footerLink)}$`));
    
    if (match && match[1]) {
        let desc = match[1].trim();
        const headerFooterLen = titleHeader.length + footerLink.length;
        const maxDescLen = 280 - headerFooterLen;
        
        if (desc.length > maxDescLen) {
            // Cut at word boundary
            let cut = desc.slice(0, maxDescLen - 3);
            const lastSpace = cut.lastIndexOf(' ');
            if (lastSpace > 50) {
                cut = cut.slice(0, lastSpace);
            }
            desc = cut + '...';
        }
        shortened = `${titleHeader}${desc}${footerLink}`;
    }
    
    elements.tweetTextarea.value = shortened;
    updateCharCountUI();
    showToast('info', 'Text compacted!');
}

function helperAddHashtags() {
    const currentText = elements.tweetTextarea.value;
    const tags = " #BigQuery #GoogleCloud";
    
    // Check if tags already exist
    if (currentText.includes("#BigQuery")) {
        showToast('info', 'Hashtags already added.');
        return;
    }
    
    // Inject before the link or at the end
    if (activeTweetNote && currentText.includes(`Docs: ${activeTweetNote.link}`)) {
        const parts = currentText.split(`\n\nDocs: ${activeTweetNote.link}`);
        elements.tweetTextarea.value = `${parts[0]}${tags}\n\nDocs: ${activeTweetNote.link}`;
    } else {
        elements.tweetTextarea.value = `${currentText}${tags}`;
    }
    
    updateCharCountUI();
    showToast('info', 'Hashtags appended.');
}

function helperMakePro() {
    if (!activeTweetNote) return;
    
    let text = elements.tweetTextarea.value;
    
    // Replacement dictionary for professional sounding technical tweets
    const replacements = [
        { regex: /You can/gi, replacement: "Users can now" },
        { regex: /I would like/gi, replacement: "Updated capability:" },
        { regex: /Support for (.*) has been temporarily disabled/gi, replacement: "Temporary maintenance: $1 is disabled" },
        { regex: /fixed (an issue|a bug)/gi, replacement: "Resolved standard behavior" },
        { regex: /is now generally available/gi, replacement: "has reached General Availability (GA)" },
        { regex: /is in Preview/gi, replacement: "is currently launched in public Preview" }
    ];
    
    replacements.forEach(r => {
        text = text.replace(r.regex, r.replacement);
    });
    
    elements.tweetTextarea.value = text;
    updateCharCountUI();
    showToast('info', 'Refined for professional tone.');
}

function helperResetText() {
    elements.tweetTextarea.value = originalTweetText;
    updateCharCountUI();
    showToast('info', 'Reset to initial tweet proposal.');
}

function submitTweet() {
    const text = elements.tweetTextarea.value;
    if (text.length === 0 || text.length > 280) return;
    
    // Construct Tweet Intent URL
    const tweetUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(tweetUrl, '_blank', 'noopener,noreferrer');
    
    closeTweetModal();
    showToast('success', 'Opening Tweet composer on X!');
}

// Utility: Escape RegExp characters
function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Toast Engine
function showToast(type, message) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = icons.info;
    if (type === 'success') icon = icons.check;
    if (type === 'error') icon = icons.alert;
    
    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <span class="toast-message">${message}</span>
    `;
    
    elements.toastContainer.appendChild(toast);
    
    // Auto remove from DOM after CSS transition finishes
    setTimeout(() => {
        toast.remove();
    }, 3000);
}
