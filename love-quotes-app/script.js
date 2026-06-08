// Love Quotes Database
const loveQuotes = [
    {
        text: "Every moment with you is a moment I treasure.",
        author: "Unknown"
    },
    {
        text: "You are my today and all of my tomorrows.",
        author: "Leo Christopher"
    },
    {
        text: "In your eyes, I found my home.",
        author: "Unknown"
    },
    {
        text: "Love is friendship that has caught fire.",
        author: "Ann Landers"
    },
    {
        text: "You are the reason I believe in love.",
        author: "Unknown"
    },
    {
        text: "My heart is yours, forever and always.",
        author: "Unknown"
    },
    {
        text: "You make my heart skip a beat every single time.",
        author: "Unknown"
    },
    {
        text: "I fell in love with you because of a thousand little things that make up who you are.",
        author: "Unknown"
    },
    {
        text: "You are my greatest adventure.",
        author: "Unknown"
    },
    {
        text: "Love is when the other person's happiness is more important than your own.",
        author: "H. Jackson Brown Jr."
    },
    {
        text: "You are my favorite notification.",
        author: "Unknown"
    },
    {
        text: "In a sea of people, my eyes will always search for you.",
        author: "Unknown"
    },
    {
        text: "Your love is the best gift I've ever received.",
        author: "Unknown"
    },
    {
        text: "I choose you, every single day.",
        author: "Unknown"
    },
    {
        text: "You are the one I want to grow old with.",
        author: "Unknown"
    },
    {
        text: "My favorite place is inside your arms.",
        author: "Unknown"
    },
    {
        text: "Love is not finding someone to live with, it's finding someone you can't imagine living without.",
        author: "Unknown"
    },
    {
        text: "You are my sunshine on the darkest days.",
        author: "Unknown"
    },
    {
        text: "I'm not perfect, but I'm perfect for you.",
        author: "Unknown"
    },
    {
        text: "You make me want to be a better person.",
        author: "Unknown"
    },
    {
        text: "Love will find a way through paths where wolves fear to prey.",
        author: "Lord Byron"
    },
    {
        text: "You are my greatest happiness.",
        author: "Unknown"
    },
    {
        text: "All my life, I have been searching for someone like you.",
        author: "Unknown"
    },
    {
        text: "You are the love of my life.",
        author: "Unknown"
    },
    {
        text: "I am crazy, but only for you.",
        author: "Unknown"
    }
];

// DOM Elements
const quoteText = document.getElementById('quoteText');
const quoteAuthor = document.getElementById('quoteAuthor');
const refreshBtn = document.getElementById('refreshBtn');
const likeBtn = document.getElementById('likeBtn');
const shareBtn = document.getElementById('shareBtn');
const likedQuotesContainer = document.getElementById('likedQuotesContainer');

// State
let currentQuote = null;
let likedQuotes = JSON.parse(localStorage.getItem('likedQuotes')) || [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    displayRandomQuote();
    updateLikedSection();
    
    // Event Listeners
    refreshBtn.addEventListener('click', displayRandomQuote);
    likeBtn.addEventListener('click', toggleLikeCurrentQuote);
    shareBtn.addEventListener('click', copyToClipboard);
});

/**
 * Get a random quote from the database
 */
function getRandomQuote() {
    return loveQuotes[Math.floor(Math.random() * loveQuotes.length)];
}

/**
 * Display a random quote
 */
function displayRandomQuote() {
    currentQuote = getRandomQuote();
    
    // Add animation
    quoteText.style.animation = 'none';
    setTimeout(() => {
        quoteText.style.animation = 'fadeIn 0.5s ease-in';
    }, 10);
    
    quoteText.textContent = currentQuote.text;
    quoteAuthor.textContent = `— ${currentQuote.author}`;
    
    // Update like button state
    updateLikeButtonState();
}

/**
 * Check if current quote is liked
 */
function isQuoteLiked(quote) {
    return likedQuotes.some(q => q.text === quote.text && q.author === quote.author);
}

/**
 * Update like button state
 */
function updateLikeButtonState() {
    if (currentQuote && isQuoteLiked(currentQuote)) {
        likeBtn.classList.add('liked');
        likeBtn.innerHTML = '❤️ Liked';
    } else {
        likeBtn.classList.remove('liked');
        likeBtn.innerHTML = '❤️ Like';
    }
}

/**
 * Toggle like for current quote
 */
function toggleLikeCurrentQuote() {
    if (!currentQuote) return;
    
    const index = likedQuotes.findIndex(q => q.text === currentQuote.text && q.author === currentQuote.author);
    
    if (index > -1) {
        // Remove from liked
        likedQuotes.splice(index, 1);
        showToast('Quote removed from favorites', 'info');
    } else {
        // Add to liked
        likedQuotes.push(currentQuote);
        showToast('Quote added to favorites!', 'success');
    }
    
    // Save to localStorage
    localStorage.setItem('likedQuotes', JSON.stringify(likedQuotes));
    
    // Update UI
    updateLikeButtonState();
    updateLikedSection();
}

/**
 * Copy current quote to clipboard
 */
function copyToClipboard() {
    if (!currentQuote) return;
    
    const textToCopy = `"${currentQuote.text}" — ${currentQuote.author}`;
    
    navigator.clipboard.writeText(textToCopy).then(() => {
        showToast('Quote copied to clipboard!', 'success');
    }).catch(err => {
        showToast('Failed to copy quote', 'error');
        console.error('Copy failed:', err);
    });
}

/**
 * Update liked quotes section
 */
function updateLikedSection() {
    if (likedQuotes.length === 0) {
        likedQuotesContainer.innerHTML = '<p class="empty-message">No liked quotes yet. Start liking quotes to save them!</p>';
        return;
    }
    
    likedQuotesContainer.innerHTML = '';
    
    likedQuotes.forEach((quote, index) => {
        const quoteElement = document.createElement('div');
        quoteElement.className = 'liked-quote-item';
        quoteElement.innerHTML = `
            <div class="liked-quote-text">"${quote.text}"</div>
            <div class="liked-quote-author">— ${quote.author}</div>
            <button class="liked-quote-remove" onclick="removeLikedQuote(${index})">Remove</button>
        `;
        likedQuotesContainer.appendChild(quoteElement);
    });
}

/**
 * Remove a liked quote by index
 */
function removeLikedQuote(index) {
    likedQuotes.splice(index, 1);
    localStorage.setItem('likedQuotes', JSON.stringify(likedQuotes));
    updateLikedSection();
    updateLikeButtonState();
    showToast('Quote removed from favorites', 'info');
}

/**
 * Show toast notification
 */
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Add refresh animation
refreshBtn.addEventListener('click', function() {
    this.style.transform = 'rotate(360deg)';
    setTimeout(() => {
        this.style.transform = 'rotate(0)';
    }, 600);
});

// Allow keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        displayRandomQuote();
    }
});
