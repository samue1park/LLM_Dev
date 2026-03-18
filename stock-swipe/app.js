// Elements
const cardContainer = document.getElementById('cardContainer');
const loadingState = document.getElementById('loadingState');
const nopeOverlay = document.getElementById('nopeOverlay');
const likeOverlay = document.getElementById('likeOverlay');
const passBtn = document.getElementById('passBtn');
const buyBtn = document.getElementById('buyBtn');
const badge = document.getElementById('matchBadge');
const matchesModal = document.getElementById('matchesModal');
const viewMatchesBtn = document.getElementById('viewMatchesBtn');
const closeMatchesBtn = document.getElementById('closeMatchesBtn');
const matchesList = document.getElementById('matchesList');

// State
let stocks = [];
let currentCardIndex = 0;
let matches = [];
let isAnimating = false;

// Configs
const SWIPE_THRESHOLD = 100; // pixels drag needed to trigger swipe

// Fetch initial data
async function init() {
    try {
        const response = await fetch('http://localhost:5001/api/stocks');
        if (!response.ok) throw new Error("Failed to fetch stocks");
        
        const data = await response.json();
        stocks = data.stocks;
        
        // Hide loading stat once data is fetched
        loadingState.style.display = 'none';
        
        // Render cards in reverse order so the first one is on top
        renderCards();
        
        // Setup initial interaction for the top card
        setupTopCard();
    } catch (error) {
        console.error("Error loading stocks:", error);
        loadingState.innerHTML = `<p style="color:red">Failed to load market data. Is the server running?</p>`;
    }
}

// Render cards into DOM
function renderCards() {
    // Clear container
    cardContainer.innerHTML = '';
    
    // We render them backwards so index 0 is at the top of the z-index stack
    for (let i = stocks.length - 1; i >= currentCardIndex; i--) {
        const stock = stocks[i];
        const card = document.createElement('div');
        card.className = 'stock-card';
        card.id = `card-${i}`;
        
        // Start fetching bio aggressively for all cards, but it might take a second
        // We'll update their DOM element once fetched.
        if (!stock.bio) {
            fetchBio(stock, i);
        }
        
        // Initial HTML structure
        card.innerHTML = getCardHTML(stock, !stock.bio);
        cardContainer.appendChild(card);
        
        // Only top 3 cards get varying scale/opacity for 3D effect
        const orderFromTop = i - currentCardIndex;
        if (orderFromTop > 0) {
            // Cards behind the top one
            const scale = 1 - (orderFromTop * 0.05);
            const yOffset = orderFromTop * 10;
            card.style.transform = `scale(${scale}) translateY(${yOffset}px)`;
            card.style.zIndex = stocks.length - orderFromTop;
            card.style.opacity = Math.max(0, 1 - (orderFromTop * 0.3));
        } else {
            // Top card
            card.style.zIndex = stocks.length + 1;
        }
    }
}

function getCardHTML(stock, isLoadingBio) {
    // Generate a fallback logo using initials if no valid logo URL
    let logoHTML = '';
    if (stock.logo_url) {
        logoHTML = `<img src="${stock.logo_url}" alt="${stock.symbol} logo" onerror="this.style.display='none'; this.parentElement.innerText=this.alt.split(' ')[0][0]">`;
    } else {
        logoHTML = stock.symbol.substring(0, 2);
    }

    const bioElement = isLoadingBio 
        ? `<div class="ai-bio generating-bio" id="bio-${stock.symbol}">Analyzing fundamentals... (AI generating bio)</div>`
        : `<div class="ai-bio" id="bio-${stock.symbol}">${stock.bio}</div>`;

    return `
        <div class="card-image-wrapper">
            <div class="company-logo">
                ${logoHTML}
            </div>
            <div class="sector-tag">${stock.sector}</div>
        </div>
        
        <div class="card-info">
            <div class="company-header">
                <span class="company-name">${stock.name}</span>
                <span class="ticker-symbol">${stock.symbol}</span>
            </div>
            
            <div class="current-price">
                $<span>${stock.price}</span>
            </div>
            
            ${bioElement}
            
            <div class="stats-grid">
                <div class="stat-item">
                    <span class="stat-label">P/E Ratio</span>
                    <span class="stat-value">${stock.pe_ratio}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Dividend Yield</span>
                    <span class="stat-value">${stock.dividend_yield}</span>
                </div>
            </div>
        </div>
    `;
}

// Fetch AI bio from backend asynchronously
async function fetchBio(stock, index) {
    try {
        const url = `http://localhost:5001/api/generate_bio?symbol=${stock.symbol}&name=${encodeURIComponent(stock.name)}&sector=${encodeURIComponent(stock.sector)}`;
        const response = await fetch(url);
        const data = await response.json();
        
        stock.bio = data.bio;
        
        // Update DOM if card still exists
        const bioEl = document.getElementById(`bio-${stock.symbol}`);
        if (bioEl) {
            bioEl.innerText = data.bio;
            bioEl.classList.remove('generating-bio');
        }
    } catch (e) {
        console.error("Error fetching bio for", stock.symbol, e);
        const bioEl = document.getElementById(`bio-${stock.symbol}`);
        if (bioEl) {
            bioEl.innerText = "Too mysterious for a bio right now.";
            bioEl.classList.remove('generating-bio');
        }
    }
}

// Setup Drag Interactions for the Top Card
let startX = 0;
let currentX = 0;
let isDragging = false;
let topCard = null;

function setupTopCard() {
    if (currentCardIndex >= stocks.length) {
        // Out of cards
        cardContainer.innerHTML = `
            <div class="loading-state">
                <i class="fa-solid fa-chart-line" style="font-size: 3rem; margin-bottom: 20px; color: var(--accent-brand)"></i>
                <h2>Market Closed!</h2>
                <p>You've swiped through all available assets.</p>
                <button onclick="location.reload()" style="margin-top: 20px; padding: 10px 20px; border-radius: 20px; background: var(--accent-brand); color: white; border: none; font-weight: bold; cursor: pointer;">Reset Market</button>
            </div>
        `;
        return;
    }

    topCard = document.getElementById(`card-${currentCardIndex}`);
    
    // Add event listeners for mouse/touch
    topCard.addEventListener('mousedown', dragStart);
    topCard.addEventListener('touchstart', dragStart, {passive: true});

    document.addEventListener('mousemove', dragMove);
    document.addEventListener('touchmove', dragMove, {passive: false});

    document.addEventListener('mouseup', dragEnd);
    document.addEventListener('touchend', dragEnd);
}

function dragStart(e) {
    if (isAnimating) return;
    isDragging = true;
    startX = e.type.includes('mouse') ? e.pageX : e.touches[0].pageX;
    
    // Remove transition for smooth dragging
    topCard.style.transition = 'none';
}

function dragMove(e) {
    if (!isDragging) return;
    
    // Prevent scrolling while swiping horizontally
    e.preventDefault();

    currentX = e.type.includes('mouse') ? e.pageX : e.touches[0].pageX;
    const deltaX = currentX - startX;
    
    // Calculate rotation (-15deg to 15deg)
    const rotate = deltaX * 0.05;
    
    // Apply transform to card
    topCard.style.transform = `translateX(${deltaX}px) rotate(${rotate}deg)`;
    
    // Show Like/Pass Overlays based on drag distance
    if (deltaX > 20) {
        // Dragging Right
        likeOverlay.style.opacity = Math.min(deltaX / SWIPE_THRESHOLD, 1);
        nopeOverlay.style.opacity = 0;
    } else if (deltaX < -20) {
        // Dragging Left
        nopeOverlay.style.opacity = Math.min(Math.abs(deltaX) / SWIPE_THRESHOLD, 1);
        likeOverlay.style.opacity = 0;
    } else {
        likeOverlay.style.opacity = 0;
        nopeOverlay.style.opacity = 0;
    }
}

function dragEnd() {
    if (!isDragging) return;
    isDragging = false;
    
    const deltaX = currentX - startX;
    
    // Check if threshold reached
    if (Math.abs(deltaX) > SWIPE_THRESHOLD) {
        const direction = deltaX > 0 ? 1 : -1; // 1 = right, -1 = left
        handleSwipe(direction);
    } else {
        // Reset card position
        resetCard();
    }
    
    // Reset overlays
    likeOverlay.style.opacity = 0;
    nopeOverlay.style.opacity = 0;
}

function resetCard() {
    isAnimating = true;
    topCard.style.transition = 'transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    topCard.style.transform = 'translateX(0px) rotate(0deg)';
    setTimeout(() => { isAnimating = false; }, 300);
}

function handleSwipe(direction) {
    isAnimating = true;
    const windowWidth = window.innerWidth;
    
    // Throw card off screen
    topCard.style.transition = 'transform 0.4s ease-out, opacity 0.4s';
    topCard.style.transform = `translateX(${direction * windowWidth}px) rotate(${direction * 30}deg)`;
    topCard.style.opacity = 0;
    
    // Process Match
    if (direction === 1) {
        // Swipe Right (BUY)
        addMatch(stocks[currentCardIndex]);
    }
    
    setTimeout(() => {
        // Cleanup old event listeners
        document.removeEventListener('mousemove', dragMove);
        document.removeEventListener('touchmove', dragMove);
        document.removeEventListener('mouseup', dragEnd);
        document.removeEventListener('touchend', dragEnd);
        
        // Remove card from DOM
        topCard.remove();
        
        // Advance current card index
        currentCardIndex++;
        isAnimating = false;
        
        // Shift remaining cards up
        updateCardStack();
        
        // Setup new top card
        setupTopCard();
    }, 400);
}

function updateCardStack() {
    let nextIdx = currentCardIndex;
    let orderFromTop = 0;
    
    while (nextIdx < stocks.length) {
        const card = document.getElementById(`card-${nextIdx}`);
        if (card) {
            // Apply new transform
            if (orderFromTop === 0) {
                card.style.transform = 'scale(1) translateY(0px)';
                card.style.opacity = 1;
            } else {
                const scale = 1 - (orderFromTop * 0.05);
                const yOffset = orderFromTop * 10;
                card.style.transform = `scale(${scale}) translateY(${yOffset}px)`;
                card.style.opacity = Math.max(0, 1 - (orderFromTop * 0.3));
            }
        }
        nextIdx++;
        orderFromTop++;
    }
}

// --- Match Logic ---
function addMatch(stock) {
    matches.push(stock);
    
    // Update badge notification
    badge.innerText = matches.length;
    badge.classList.add('active');
    
    // Pop animation on icon
    viewMatchesBtn.style.transform = 'scale(1.2)';
    setTimeout(() => { viewMatchesBtn.style.transform = 'scale(1)'; }, 200);
}

function updateMatchesList() {
    if (matches.length === 0) {
        matchesList.innerHTML = `<p class="empty-state">No matches yet. Keep swiping!</p>`;
        return;
    }
    
    let html = '';
    matches.forEach(stock => {
        html += `
            <div class="match-item">
                <div class="match-icon">${stock.symbol.substring(0, 2)}</div>
                <div class="match-details">
                    <div class="match-name">${stock.name}</div>
                    <div class="match-symbol">${stock.symbol}</div>
                </div>
                <div style="font-weight: bold; color: var(--text-main);">
                    $${stock.price}
                </div>
            </div>
        `;
    });
    
    matchesList.innerHTML = html;
}

// --- Button Controls ---
passBtn.addEventListener('click', () => {
    if (isAnimating || currentCardIndex >= stocks.length) return;
    nopeOverlay.style.opacity = 1;
    setTimeout(() => { nopeOverlay.style.opacity = 0; }, 200);
    handleSwipe(-1);
});

buyBtn.addEventListener('click', () => {
    if (isAnimating || currentCardIndex >= stocks.length) return;
    likeOverlay.style.opacity = 1;
    setTimeout(() => { likeOverlay.style.opacity = 0; }, 200);
    handleSwipe(1);
});

// --- Modal Controls ---
viewMatchesBtn.addEventListener('click', () => {
    updateMatchesList();
    matchesModal.classList.add('visible');
    badge.classList.remove('active'); // clear notification ping
});

closeMatchesBtn.addEventListener('click', () => {
    matchesModal.classList.remove('visible');
});

// Start app
window.addEventListener('DOMContentLoaded', init);
