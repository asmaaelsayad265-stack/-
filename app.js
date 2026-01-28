/**
 * Islamic Dhikr App - Main Application Logic
 * Handles state management, UI rendering, and user interactions
 */

// Application state management
class DhikrApp {
    constructor() {
        this.state = {};
        this.activeSection = 'sabah';
        this.sections = ['sabah', 'masa', 'noom'];
        this.init();
    }

    /**
     * Initialize the application
     */
    init() {
        this.loadState();
        this.bindEvents();
        this.showSection(this.activeSection);
    }

    /**
     * Bind event listeners for UI interactions
     */
    bindEvents() {
        // Navigation buttons
        this.sections.forEach(section => {
            const button = document.getElementById(`btn-${section}`);
            if (button) {
                button.addEventListener('click', () => this.showSection(section));
            }
        });

        // Reset button
        const resetBtn = document.querySelector('.fab');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => this.resetAll());
        }

        // Keyboard navigation
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
    }

    /**
     * Handle keyboard navigation for accessibility
     * @param {KeyboardEvent} e - Keyboard event
     */
    handleKeyboard(e) {
        // Tab navigation for buttons
        if (e.key === 'Tab') {
            const focusableElements = document.querySelectorAll('button:not([disabled])');
            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];

            if (e.shiftKey) {
                if (document.activeElement === firstElement) {
                    lastElement.focus();
                    e.preventDefault();
                }
            } else {
                if (document.activeElement === lastElement) {
                    firstElement.focus();
                    e.preventDefault();
                }
            }
        }

        // Enter/Space for button activation
        if ((e.key === 'Enter' || e.key === ' ') && document.activeElement.tagName === 'BUTTON') {
            document.activeElement.click();
            e.preventDefault();
        }
    }

    /**
     * Render adhkar for the specified section
     * @param {string} section - Section name ('sabah', 'masa', 'noom')
     */
    renderAdhkar(section) {
        const container = document.getElementById(section);
        if (!container) return;

        try {
            // Show loading state
            container.innerHTML = '<div class="loading">جاري تحميل الأذكار...</div>';

            // Initialize state for section if not exists
            if (!this.state[section]) {
                this.state[section] = adhkar[section].map(z => ({
                    currentCount: z.count,
                    isDone: false
                }));
            }

            // Simulate loading delay for better UX
            setTimeout(() => {
                const html = this.generateAdhkarHTML(section);
                container.innerHTML = html;
                this.bindAdhkarEvents(section);
                this.checkAllDone(section);
            }, 300);
        } catch (error) {
            console.error('Error rendering adhkar:', error);
            container.innerHTML = '<div class="loading">حدث خطأ في تحميل الأذكار</div>';
        }
    }

    /**
     * Generate HTML for adhkar items
     * @param {string} section - Section name
     * @returns {string} HTML string
     */
    generateAdhkarHTML(section) {
        return adhkar[section].map((zekr, index) => {
            const zekrState = this.state[section][index];
            const isDoneClass = zekrState.isDone ? 'done' : '';
            const buttonText = zekrState.isDone ? '✓ تم' : '✓';

            return `
                <div class="zekr ${isDoneClass}" data-index="${index}" role="article" aria-labelledby="zekr-${section}-${index}">
                    <p id="zekr-${section}-${index}">${zekr.text}</p>
                    <p class="meta">عدد التكرار: ${zekr.count} - ${zekr.reference}</p>
                    <div class="controls">
                        <span class="countLabel" aria-live="polite" aria-label="المتبقي ${zekrState.currentCount}">${zekrState.currentCount}</span>
                        <button class="countBtn" onclick="app.handleCountClick(event, '${section}', ${index})" aria-label="تسجيل التكرار">
                            ${buttonText}
                        </button>
                    </div>
                    <div class="doneMsg ${zekrState.isDone ? 'show' : ''}" aria-live="polite">
                        تم بحمد الله!
                    </div>
                </div>
            `;
        }).join('');
    }

    /**
     * Bind events for adhkar items
     * @param {string} section - Section name
     */
    bindAdhkarEvents(section) {
        const container = document.getElementById(section);
        const buttons = container.querySelectorAll('.countBtn');

        buttons.forEach(button => {
            button.addEventListener('click', (e) => {
                const zekrElement = e.target.closest('.zekr');
                const index = parseInt(zekrElement.dataset.index);
                this.handleCountClick(section, index);
            });
        });
    }

    /**
     * Handle count button click
     * @param {string} section - Section name
     * @param {number} index - Dhikr index
     */
    handleCountClick(section, index) {
        try {
            const zekrState = this.state[section][index];

            // Prevent interaction if already done
            if (zekrState.isDone) return;

            // Decrement count
            zekrState.currentCount--;

            // Update UI
            const zekrElement = document.querySelector(`#${section} .zekr[data-index="${index}"]`);
            if (zekrElement) {
                const countLabel = zekrElement.querySelector('.countLabel');
                const countBtn = zekrElement.querySelector('.countBtn');
                const doneMsg = zekrElement.querySelector('.doneMsg');

                countLabel.textContent = zekrState.currentCount;
                countLabel.setAttribute('aria-label', `المتبقي ${zekrState.currentCount}`);

                // Check if completed
                if (zekrState.currentCount <= 0) {
                    zekrState.currentCount = 0;
                    zekrState.isDone = true;
                    zekrElement.classList.add('done');
                    countBtn.textContent = '✓ تم';
                    countBtn.disabled = true;
                    doneMsg.classList.add('show');

                    this.showToast();
                    this.checkAllDone(section);
                }
            }

            // Save state
            this.saveState();
        } catch (error) {
            console.error('Error handling count click:', error);
        }
    }

    /**
     * Check if all adhkar in section are completed
     * @param {string} section - Section name
     */
    checkAllDone(section) {
        const allDone = this.state[section].every(z => z.isDone);
        if (allDone) {
            this.showToast('أتممت هذا القسم، تقبل الله!');
        }
    }

    /**
     * Switch between sections
     * @param {string} section - Section to show
     */
    showSection(section) {
        try {
            // Hide all sections
            this.sections.forEach(s => {
                const element = document.getElementById(s);
                const button = document.getElementById(`btn-${s}`);
                if (element) element.style.display = 'none';
                if (button) button.classList.remove('active');
            });

            // Show selected section
            const targetElement = document.getElementById(section);
            const targetButton = document.getElementById(`btn-${section}`);
            if (targetElement) targetElement.style.display = 'block';
            if (targetButton) targetButton.classList.add('active');

            this.activeSection = section;
            this.renderAdhkar(section);
        } catch (error) {
            console.error('Error showing section:', error);
        }
    }

    /**
     * Reset all counters
     */
    resetAll() {
        try {
            // Clear localStorage
            localStorage.removeItem('adhkarState');

            // Reset state
            this.state = {};

            // Reset UI
            this.showSection(this.activeSection);
            this.showToast('تم إعادة تعيين جميع الأذكار!');
        } catch (error) {
            console.error('Error resetting app:', error);
        }
    }

    /**
     * Save application state to localStorage
     */
    saveState() {
        try {
            localStorage.setItem('adhkarState', JSON.stringify(this.state));
        } catch (error) {
            console.error('Error saving state:', error);
            // Could implement fallback storage here
        }
    }

    /**
     * Load application state from localStorage
     */
    loadState() {
        try {
            const savedState = localStorage.getItem('adhkarState');
            if (savedState) {
                this.state = JSON.parse(savedState);
            }
        } catch (error) {
            console.error('Error loading state:', error);
            this.state = {};
        }
    }

    /**
     * Show toast notification
     * @param {string} message - Message to display
     */
    showToast(message = 'تم بفضل الله! 🎉') {
        const toast = document.getElementById('toast');
        if (toast) {
            toast.textContent = message;
            toast.classList.add('show');
            setTimeout(() => {
                toast.classList.remove('show');
            }, 3000);
        }
    }
}

// Global app instance
let app;

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    app = new DhikrApp();
});

// Fallback for older browsers
window.onload = () => {
    if (!app) {
        app = new DhikrApp();
    }
};