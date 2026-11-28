/**
 * app.js - MyNewsLens Client Controller
 * Real-time news ingestion, filtering, and local AI synthesis
 */

class MyNewsLensApp {
    constructor() {
        this.allStories = [];
        this.activeCategory = 'all';
        this.activeSource = 'all';
        this.searchQuery = '';
        this.refreshInterval = 180; // 3 minutes auto-refresh
        this.refreshSecondsRemaining = 180;
        this.lastActivityTime = Date.now();
        this.idleThresholdMs = 25000; // 25s idle requirement before refreshing
        this.refreshTimer = null;
        this.countdownTimer = null;
        this.storyDigests = new Map(); // id -> digest markdown
        const isGithubPages = window.location.hostname.includes('github.io');
        const savedModel = localStorage.getItem('mynewslens_model');
        if (isGithubPages && savedModel === 'local-qwen') {
            this.currentModel = 'Llama-3.2-1B-Instruct-q4f16_1-MLC';
        } else {
            this.currentModel = savedModel || 'Llama-3.2-1B-Instruct-q4f16_1-MLC';
        }

        // If WebGPU is not supported by the browser, default to instant-smart
        if (!navigator.gpu && (this.currentModel.startsWith('Llama-') || this.currentModel.startsWith('Qwen2.5-'))) {
            this.currentModel = 'instant-smart';
        }

        const urlParams = new URLSearchParams(window.location.search);
        this.currentTheme = urlParams.get('theme') || localStorage.getItem('mynewslens_theme') || 'night';
        this.activeTimeFilter = urlParams.get('time') || 'all';
        this.webgpuEngine = null;
        this.isLoadingEngine = false;
        this.webllmModule = null;

        this.initDOMElements();
        this.applyTheme(this.currentTheme);
        this.attachEventListeners();
        this.startClock();
        this.startCountdown();
        this.loadNews();

        if (urlParams.get('weather') === '1' || urlParams.get('modal') === 'weather') {
            setTimeout(() => this.openWeatherModal(), 200);
        }
    }

    initDOMElements() {
        this.engineBadge = document.getElementById('engineBadge');
        this.modelSelector = document.getElementById('modelSelector');
        this.gpuProgressWrap = document.getElementById('gpuProgressWrap');
        this.gpuProgressFill = document.getElementById('gpuProgressFill');
        this.gpuProgressLabel = document.getElementById('gpuProgressLabel');
        this.countdownLabel = document.getElementById('countdownLabel');
        this.btnRefreshNow = document.getElementById('btnRefreshNow');
        this.btnThemeToggle = document.getElementById('btnThemeToggle');
        this.themeToggleIcon = document.getElementById('themeToggleIcon');
        this.themeToggleText = document.getElementById('themeToggleText');
        this.timeFilterPills = document.getElementById('timeFilterPills');
        
        this.btnWeatherMap = document.getElementById('btnWeatherMap');
        this.weatherModal = document.getElementById('weatherModal');
        this.weatherIframe = document.getElementById('weatherIframe');
        this.btnCloseWeather = document.getElementById('btnCloseWeather');
        this.linkWeatherPopout = document.getElementById('linkWeatherPopout');
        
        this.briefingSection = document.getElementById('briefingSection');
        this.btnGenerateBriefing = document.getElementById('btnGenerateBriefing');
        this.briefingContent = document.getElementById('briefingContent');
        this.briefingLoading = document.getElementById('briefingLoading');
        this.briefingBody = document.getElementById('briefingBody');

        this.searchInput = document.getElementById('searchInput');
        this.btnClearSearch = document.getElementById('btnClearSearch');
        this.categoryPills = document.getElementById('categoryPills');
        this.sourcePills = document.getElementById('sourcePills');

        this.storiesStatusLabel = document.getElementById('storiesStatusLabel');
        this.liveClock = document.getElementById('liveClock');
        this.newsGrid = document.getElementById('newsGrid');

        this.countAll = document.getElementById('countAll');
        this.countWorld = document.getElementById('countWorld');
        this.countTech = document.getElementById('countTech');
        this.countMarkets = document.getElementById('countMarkets');
        this.countUS = document.getElementById('countUS');
        this.countSports = document.getElementById('countSports');
        this.countSpace = document.getElementById('countSpace');
        this.countScience = document.getElementById('countScience');

        // Apply saved model selection
        if (this.modelSelector) {
            const isGithubPages = window.location.hostname.includes('github.io');
            if (isGithubPages) {
                const optLocal = this.modelSelector.querySelector('option[value="local-qwen"]');
                if (optLocal) optLocal.text = "Local Qwen 27B (Local GMKTec Only)";
            }
            this.modelSelector.value = this.currentModel;
            this.handleModelSwitch();
        }
    }

    attachEventListeners() {
        if (this.modelSelector) {
            this.modelSelector.addEventListener('change', (e) => {
                this.currentModel = e.target.value;
                localStorage.setItem('mynewslens_model', this.currentModel);
                this.handleModelSwitch();
            });
        }

        this.btnRefreshNow.addEventListener('click', () => {
            this.resetRefreshTimer();
            this.loadNews(true);
        });

        // Reset refresh timer anytime any button on the page is clicked
        document.addEventListener('click', (e) => {
            if (e.target.closest('button')) {
                this.resetRefreshTimer();
            }
        });

        // User Activity Tracking (mouse move, clicks, keyboard, scroll, touch)
        const recordActivity = () => {
            this.lastActivityTime = Date.now();
        };
        window.addEventListener('mousemove', recordActivity, { passive: true });
        window.addEventListener('mousedown', recordActivity, { passive: true });
        window.addEventListener('keydown', recordActivity, { passive: true });
        window.addEventListener('scroll', recordActivity, { passive: true });
        window.addEventListener('touchstart', recordActivity, { passive: true });

        this.btnGenerateBriefing.addEventListener('click', () => {
            this.handleGenerateBriefing();
        });

        this.searchInput.addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase().trim();
            this.btnClearSearch.style.display = this.searchQuery ? 'block' : 'none';
            this.applyFilters();
        });

        this.btnClearSearch.addEventListener('click', () => {
            this.searchInput.value = '';
            this.searchQuery = '';
            this.btnClearSearch.style.display = 'none';
            this.applyFilters();
        });

        // Category Pills
        this.categoryPills.querySelectorAll('.cat-pill').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const pill = e.currentTarget;
                this.categoryPills.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                this.activeCategory = pill.dataset.cat;
                this.applyFilters();
            });
        });

        // Time-of-Day Filter Pills (Day / Night / All)
        if (this.timeFilterPills) {
            this.timeFilterPills.querySelectorAll('.time-pill').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const pill = e.currentTarget;
                    this.timeFilterPills.querySelectorAll('.time-pill').forEach(p => p.classList.remove('active'));
                    pill.classList.add('active');
                    this.activeTimeFilter = pill.dataset.time;
                    this.applyFilters();
                });
            });
        }

        // Theme Toggle (Day Mode / Night Mode)
        if (this.btnThemeToggle) {
            this.btnThemeToggle.addEventListener('click', () => {
                const newTheme = this.currentTheme === 'day' ? 'night' : 'day';
                this.applyTheme(newTheme);
            });
        }

        // Weather Radar Modal Triggers
        if (this.btnWeatherMap) {
            this.btnWeatherMap.addEventListener('click', () => {
                this.openWeatherModal();
            });
        }

        if (this.btnCloseWeather) {
            this.btnCloseWeather.addEventListener('click', () => {
                this.closeWeatherModal();
            });
        }

        if (this.weatherModal) {
            this.weatherModal.addEventListener('click', (e) => {
                if (e.target === this.weatherModal) {
                    this.closeWeatherModal();
                }
            });
        }

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.weatherModal && this.weatherModal.style.display !== 'none') {
                this.closeWeatherModal();
            }
        });
    }

    openWeatherModal() {
        if (!this.weatherModal || !this.weatherIframe) return;
        const weatherUrl = './weather/';
        
        if (this.weatherIframe.getAttribute('src') === 'about:blank' || !this.weatherIframe.src.includes('/weather/')) {
            this.weatherIframe.src = weatherUrl;
        }
        if (this.linkWeatherPopout) {
            this.linkWeatherPopout.href = weatherUrl;
        }
        this.weatherModal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }

    closeWeatherModal() {
        if (this.weatherModal) {
            this.weatherModal.style.display = 'none';
            document.body.style.overflow = '';
        }
    }

    applyTheme(theme) {
        this.currentTheme = theme;
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('mynewslens_theme', theme);

        if (this.themeToggleIcon && this.themeToggleText) {
            if (theme === 'day') {
                this.themeToggleIcon.innerText = '🌙';
                this.themeToggleText.innerText = 'Night Mode';
                this.btnThemeToggle.title = 'Switch to Night Mode (Dark)';
            } else {
                this.themeToggleIcon.innerText = '☀️';
                this.themeToggleText.innerText = 'Day Mode';
                this.btnThemeToggle.title = 'Switch to Day Mode (Light)';
            }
        }
    }

    startClock() {
        const updateClock = () => {
            const now = new Date();
            this.liveClock.innerText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        };
        updateClock();
        setInterval(updateClock, 1000);
    }

    resetRefreshTimer() {
        this.refreshSecondsRemaining = this.refreshInterval;
        this.lastActivityTime = Date.now();
        const mins = Math.floor(this.refreshSecondsRemaining / 60);
        const secs = this.refreshSecondsRemaining % 60;
        const timeStr = mins > 0 ? (secs > 0 ? `${mins}m ${secs}s` : `${mins}m`) : `${secs}s`;
        if (this.countdownLabel) {
            this.countdownLabel.innerText = `Refreshing in ${timeStr}`;
        }
    }

    startCountdown() {
        this.countdownTimer = setInterval(() => {
            const now = Date.now();
            const isUserActive = (now - this.lastActivityTime) < this.idleThresholdMs;
            const isSearching = document.activeElement === this.searchInput || !!this.searchQuery;
            const isBusy = this.isLoadingEngine || (this.briefingLoading && this.briefingLoading.style.display !== 'none');

            // If user is actively using the page (moving mouse, scrolling, typing, reading), pause auto-refresh
            if (isUserActive || isSearching || isBusy) {
                if (this.refreshSecondsRemaining <= 15) {
                    // Hold countdown at 15s until user finishes and becomes idle
                    this.refreshSecondsRemaining = 15;
                    this.countdownLabel.innerHTML = `<span style="color: var(--accent-amber); font-weight: 700;">⏸️ Paused (Active)</span>`;
                    return;
                }
            }

            this.refreshSecondsRemaining--;

            if (this.refreshSecondsRemaining <= 0) {
                if (isUserActive || isSearching || isBusy) {
                    this.refreshSecondsRemaining = 15;
                    this.countdownLabel.innerHTML = `<span style="color: var(--accent-amber); font-weight: 700;">⏸️ Paused (Active)</span>`;
                    return;
                }
                this.refreshSecondsRemaining = this.refreshInterval; // 180s (3m)
                this.loadNews();
            }

            const mins = Math.floor(this.refreshSecondsRemaining / 60);
            const secs = this.refreshSecondsRemaining % 60;
            const timeStr = mins > 0 ? (secs > 0 ? `${mins}m ${secs}s` : `${mins}m`) : `${secs}s`;
            this.countdownLabel.innerText = `Refreshing in ${timeStr}`;
        }, 1000);
    }

    // Load News from /api/news with static cached fallback (for GitHub Pages) and client-side ingestion
    async loadNews(isManual = false) {
        if (isManual) {
            this.btnRefreshNow.disabled = true;
            this.btnRefreshNow.innerHTML = `<span class="spinner"></span> Ingesting...`;
        }

        try {
            let data = null;

            // 1. First attempt: local server /api/news (when running under local server.ps1)
            try {
                const res = await fetch('/api/news', { cache: 'no-store' });
                if (res.ok) {
                    const json = await res.json();
                    if (Array.isArray(json) && json.length > 0) {
                        data = json;
                    }
                }
            } catch (e) {
                // Not running local PowerShell server
            }

            // 2. Second attempt: static data/news.json snapshot (bundled for GitHub Pages / static hosting)
            if (!data || data.length === 0) {
                try {
                    const staticRes = await fetch('./data/news.json');
                    if (staticRes.ok) {
                        const json = await staticRes.json();
                        if (Array.isArray(json) && json.length > 0) {
                            data = json;
                        }
                    }
                } catch (e) {
                    console.warn("Static news.json fallback failed:", e);
                }
            }

            // 3. Third attempt: dynamic client-side RSS ingestion (if manual refresh on GitHub Pages or static failed)
            if (!data || data.length === 0 || (isManual && window.location.hostname.includes('github.io'))) {
                try {
                    const liveData = await this.fetchLiveFeedsClientSide();
                    if (liveData && liveData.length > 0) {
                        data = liveData;
                    }
                } catch (e) {
                    console.warn("Client-side RSS ingestion error:", e);
                }
            }

            if (!data || !Array.isArray(data) || data.length === 0) {
                throw new Error("Unable to load stories from local API or static data.");
            }

            this.allStories = data;
            this.updateCounts();
            this.renderSourcePills();
            this.applyFilters();
            this.storiesStatusLabel.innerText = `Showing ${this.getFilteredStories().length} of ${this.allStories.length} live stories`;
        } catch (err) {
            console.error("Feeds fetch error:", err);
            this.storiesStatusLabel.innerText = `⚠️ Feeds temporarily unreachable: ${err.message}`;
        } finally {
            if (isManual) {
                this.btnRefreshNow.disabled = false;
                this.btnRefreshNow.innerHTML = `<span class="btn-icon">🔄</span> Refresh`;
            }
        }
    }

    // Client-side fallback RSS parser for GitHub Pages and static deployments
    async fetchLiveFeedsClientSide() {
        const feeds = [
            { name: "BBC", url: "https://feeds.bbci.co.uk/news/world/rss.xml", cat: "World", color: "#bb1919" },
            { name: "NPR", url: "https://feeds.npr.org/1001/rss.xml", cat: "World", color: "#2b7cb6" },
            { name: "ArsTechnica", url: "https://feeds.arstechnica.com/arstechnica/index", cat: "Tech", color: "#ff4e00" },
            { name: "HackerNews", url: "https://news.ycombinator.com/rss", cat: "Tech", color: "#ff6600" },
            { name: "Bloomberg", url: "https://news.google.com/rss/search?q=source:Bloomberg&hl=en-US&gl=US&ceid=US:en", cat: "Markets", color: "#1d4ed8" },
            { name: "Reuters", url: "https://news.google.com/rss/search?q=source:Reuters&hl=en-US&gl=US&ceid=US:en", cat: "Markets", color: "#ea580c" },
            { name: "CNBC", url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114", cat: "Markets", color: "#005594" },
            { name: "FoxNews", url: "https://moxie.foxnews.com/google-publisher/latest.xml", cat: "US", color: "#003366" },
            { name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/rss.xml", cat: "Sports", color: "#eab308" },
            { name: "ESPN", url: "https://www.espn.com/espn/rss/news", cat: "Sports", color: "#dc2626" },
            { name: "Space.com", url: "https://www.space.com/feeds/all", cat: "Space", color: "#6366f1" },
            { name: "NASA", url: "https://www.nasa.gov/news-release/feed/", cat: "Space", color: "#0b3d91" },
            { name: "SciTechDaily", url: "https://scitechdaily.com/feed/", cat: "Science", color: "#059669" },
            { name: "Live Science", url: "https://www.livescience.com/feeds/all", cat: "Science", color: "#0d9488" }
        ];

        const allItems = [];
        const cleanText = (str) => {
            if (!str) return "";
            const div = document.createElement("div");
            div.innerHTML = str;
            const text = div.textContent || div.innerText || "";
            return text.replace(/\s+/g, " ").trim();
        };

        const calcRelativeTime = (pubDateStr) => {
            const dt = new Date(pubDateStr);
            if (isNaN(dt.getTime())) return "Recently";
            const diffMin = Math.round((Date.now() - dt.getTime()) / 60000);
            if (diffMin < 1) return "Just now";
            if (diffMin < 60) return `${diffMin}m ago`;
            const diffHours = Math.round(diffMin / 60);
            if (diffHours < 24) return `${diffHours}h ago`;
            return `${Math.round(diffHours / 24)}d ago`;
        };

        const fetchFeed = async (feed) => {
            try {
                // Try rss2json proxy first
                const r2jUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`;
                const r = await fetch(r2jUrl, { signal: AbortSignal.timeout(6000) });
                if (r.ok) {
                    const data = await r.json();
                    if (data.status === 'ok' && Array.isArray(data.items)) {
                        return data.items.slice(0, 20).map((item, idx) => ({
                            id: `${feed.name.toLowerCase()}_${Date.now()}_${idx}`,
                            title: cleanText(item.title).replace(/\s+-\s+(?:Reuters|Bloomberg(?:\.com)?|BBC News)$/i, ''),
                            description: cleanText(item.description),
                            link: item.link || item.guid || '',
                            pubDate: item.pubDate || new Date().toISOString(),
                            relativeTime: calcRelativeTime(item.pubDate),
                            source: feed.name,
                            category: feed.cat,
                            color: feed.color
                        }));
                    }
                }
            } catch (e) {
                // Fallback to allorigins raw XML
            }

            try {
                const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(feed.url)}`;
                const r = await fetch(proxyUrl, { signal: AbortSignal.timeout(6000) });
                if (r.ok) {
                    const text = await r.text();
                    const parser = new DOMParser();
                    const xml = parser.parseFromString(text, "text/xml");
                    const items = xml.querySelectorAll("item");
                    const parsed = [];
                    for (let i = 0; i < Math.min(items.length, 20); i++) {
                        const item = items[i];
                        const title = cleanText(item.querySelector("title")?.textContent || "").replace(/\s+-\s+(?:Reuters|Bloomberg(?:\.com)?|BBC News)$/i, '');
                        const description = cleanText(item.querySelector("description")?.textContent || "");
                        const link = (item.querySelector("link")?.textContent || "").trim();
                        const pubDate = item.querySelector("pubDate")?.textContent || "";
                        if (title) {
                            parsed.push({
                                id: `${feed.name.toLowerCase()}_${Date.now()}_${i}`,
                                title,
                                description,
                                link,
                                pubDate,
                                relativeTime: calcRelativeTime(pubDate),
                                source: feed.name,
                                category: feed.cat,
                                color: feed.color
                            });
                        }
                    }
                    return parsed;
                }
            } catch (e) {
                console.warn(`Failed client-side fetch for ${feed.name}:`, e);
            }
            return [];
        };

        const results = await Promise.allSettled(feeds.map(f => fetchFeed(f)));
        results.forEach(res => {
            if (res.status === 'fulfilled' && Array.isArray(res.value)) {
                allItems.push(...res.value);
            }
        });

        return allItems.length > 0 ? allItems : null;
    }

    updateCounts() {
        if (this.countAll) this.countAll.innerText = this.allStories.length;
        if (this.countWorld) this.countWorld.innerText = this.allStories.filter(s => s.category === 'World').length;
        if (this.countTech) this.countTech.innerText = this.allStories.filter(s => s.category === 'Tech').length;
        if (this.countMarkets) this.countMarkets.innerText = this.allStories.filter(s => s.category === 'Markets').length;
        if (this.countUS) this.countUS.innerText = this.allStories.filter(s => s.category === 'US').length;
        if (this.countSports) this.countSports.innerText = this.allStories.filter(s => s.category === 'Sports').length;
        if (this.countSpace) this.countSpace.innerText = this.allStories.filter(s => s.category === 'Space').length;
        if (this.countScience) this.countScience.innerText = this.allStories.filter(s => s.category === 'Science').length;
    }

    renderSourcePills() {
        const sources = [...new Set(this.allStories.map(s => s.source))];
        this.sourcePills.innerHTML = '';

        const allPill = document.createElement('button');
        allPill.className = `source-pill ${this.activeSource === 'all' ? 'active' : ''}`;
        allPill.innerText = `All Outlets`;
        allPill.addEventListener('click', () => {
            this.activeSource = 'all';
            this.renderSourcePills();
            this.applyFilters();
        });
        this.sourcePills.appendChild(allPill);

        sources.forEach(src => {
            const count = this.allStories.filter(s => s.source === src).length;
            const btn = document.createElement('button');
            btn.className = `source-pill ${this.activeSource === src ? 'active' : ''}`;
            btn.innerText = `${src} (${count})`;
            btn.addEventListener('click', () => {
                this.activeSource = this.activeSource === src ? 'all' : src;
                this.renderSourcePills();
                this.applyFilters();
            });
            this.sourcePills.appendChild(btn);
        });
    }

    getFilteredStories() {
        return this.allStories.filter(story => {
            const matchesCat = this.activeCategory === 'all' || story.category === this.activeCategory;
            const matchesSource = this.activeSource === 'all' || story.source === this.activeSource;
            const matchesSearch = !this.searchQuery || 
                story.title.toLowerCase().includes(this.searchQuery) ||
                (story.description && story.description.toLowerCase().includes(this.searchQuery)) ||
                story.source.toLowerCase().includes(this.searchQuery);

            let matchesTime = true;
            if (this.activeTimeFilter !== 'all' && story.pubDate) {
                const pubDate = new Date(story.pubDate);
                const hour = pubDate.getHours();
                if (this.activeTimeFilter === 'day') {
                    matchesTime = hour >= 6 && hour < 18; // 6:00 AM to 5:59 PM
                } else if (this.activeTimeFilter === 'night') {
                    matchesTime = hour < 6 || hour >= 18; // 6:00 PM to 5:59 AM
                }
            }

            return matchesCat && matchesSource && matchesSearch && matchesTime;
        });
    }

    applyFilters() {
        const filtered = this.getFilteredStories();
        this.storiesStatusLabel.innerText = `Displaying ${filtered.length} live stories`;
        this.renderCards(filtered);
    }

    renderCards(stories) {
        if (stories.length === 0) {
            this.newsGrid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: var(--text-muted);">
                    <div style="font-size: 32px; margin-bottom: 8px;">🔍</div>
                    <h3>No stories match your filter</h3>
                    <p>Try clearing your search query or selecting a different category.</p>
                </div>
            `;
            return;
        }

        this.newsGrid.innerHTML = stories.map(story => {
            const hasDigest = this.storyDigests.has(story.id);
            const digestHtml = hasDigest ? `
                <div class="ai-digest-box">
                    <div class="ai-digest-header">⚡ ${this.getModelDisplayName()} Digest</div>
                    ${this.formatMarkdown(this.storyDigests.get(story.id))}
                </div>
            ` : '';

            const imageHtml = story.imageUrl ? `
                <div class="card-thumb-wrap">
                    <img src="${this.escapeHTML(story.imageUrl)}" alt="${this.escapeHTML(story.title)}" class="card-thumb" loading="lazy" onerror="this.closest('.card-thumb-wrap').style.display='none'">
                </div>
            ` : '';

            return `
                <article class="news-card ${story.imageUrl ? 'has-thumb' : ''}" data-id="${story.id}">
                    ${imageHtml}
                    <div class="card-body">
                        <div class="card-meta-row">
                            <span class="source-tag" style="background-color: ${story.sourceColor || '#38bdf8'};">
                                ${story.source}
                            </span>
                            <span class="time-tag">${story.timeAgo}</span>
                        </div>
                        <h4 class="card-title">
                            <a href="${story.link}" target="_blank" rel="noopener noreferrer">${this.escapeHTML(story.title)}</a>
                        </h4>
                        <p class="card-desc">${this.escapeHTML(story.description || 'No summary available.')}</p>
                        <div id="digest-container-${story.id}">
                            ${digestHtml}
                        </div>
                    </div>
                    <div class="card-actions-row">
                        <button class="btn-card-action btn-digest" data-id="${story.id}">
                            <span>⚡</span> ${hasDigest ? 'Re-Digest' : 'AI Digest'}
                        </button>
                        <a href="${story.link}" target="_blank" rel="noopener noreferrer" class="link-read-source">
                            Read Original ➔
                        </a>
                    </div>
                </article>
            `;
        }).join('');

        // Wire up Digest buttons
        this.newsGrid.querySelectorAll('.btn-digest').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.dataset.id;
                this.handleDigestStory(id, e.currentTarget);
            });
        });
    }

    getModelDisplayName() {
        if (this.currentModel === 'instant-smart') return 'Instant Smart Digest';
        if (this.currentModel === 'local-qwen') return 'Local Qwen 27B (:8081)';
        if (this.currentModel.includes('1B')) return 'WebGPU Llama 3.2 1B';
        if (this.currentModel.includes('3B')) return 'WebGPU Llama 3.2 3B';
        if (this.currentModel.includes('0.5B')) return 'WebGPU Qwen 2.5 0.5B';
        return 'WebGPU AI';
    }

    handleModelSwitch() {
        if (this.currentModel === 'instant-smart') {
            this.engineBadge.innerHTML = `<span class="badge-icon">⚡</span> Instant Smart Digest Ready`;
            this.engineBadge.style.color = "var(--accent-amber)";
            this.gpuProgressWrap.style.display = 'none';
        } else if (this.currentModel === 'local-qwen') {
            this.engineBadge.innerHTML = `<span class="badge-icon">⚡</span> Local Qwen 27B Ready (:8081)`;
            this.engineBadge.style.color = "var(--accent-emerald)";
            this.gpuProgressWrap.style.display = 'none';
        } else {
            const label = this.currentModel.includes('1B') ? 'Llama 3.2 1B' : (this.currentModel.includes('3B') ? 'Llama 3.2 3B' : 'Qwen 0.5B');
            this.engineBadge.innerHTML = `<span class="badge-icon">⚡</span> WebGPU ${label} Active`;
            this.engineBadge.style.color = "var(--accent-cyan)";
            this.webgpuEngine = null; // Reset when switching WebGPU models
        }
    }

    async ensureWebGPUEngineReady() {
        if (this.webgpuEngine) return true;
        if (this.isLoadingEngine) return false;

        if (!navigator.gpu) {
            throw new Error("WebGPU is not supported on this browser or device. Switching to Instant Smart Digest.");
        }

        this.isLoadingEngine = true;
        this.gpuProgressWrap.style.display = 'block';
        this.gpuProgressFill.style.width = '10%';
        this.gpuProgressLabel.innerText = `Initializing ${this.currentModel} on WebGPU...`;

        try {
            if (!this.webllmModule) {
                this.webllmModule = await import('./webllm.js');
            }
            const { CreateMLCEngine } = this.webllmModule;

            this.webgpuEngine = await CreateMLCEngine(this.currentModel, {
                initProgressCallback: (report) => {
                    const pct = Math.round((report.progress || 0) * 100);
                    this.gpuProgressFill.style.width = `${pct}%`;
                    const isCache = (report.text || '').toLowerCase().includes('cache');
                    this.gpuProgressLabel.innerText = isCache
                        ? `Loading from browser GPU cache (${pct}%)...`
                        : `${report.text || 'Loading weights...'} (${pct}%)`;
                }
            }, {
                context_window_size: 4096
            });

            this.isLoadingEngine = false;
            this.gpuProgressWrap.style.display = 'none';
            this.engineBadge.innerHTML = `<span class="badge-icon">⚡</span> WebGPU Active`;
            this.engineBadge.style.color = "var(--accent-emerald)";
            return true;
        } catch (err) {
            this.isLoadingEngine = false;
            this.gpuProgressWrap.style.display = 'none';
            this.engineBadge.innerHTML = `⚠️ WebGPU Error`;
            this.engineBadge.style.color = "var(--accent-rose)";
            throw err;
        }
    }

    // Stream Chat Completion (Instant Smart, Local Qwen 27B, or In-Browser WebGPU)
    async streamChatCompletion(messages, max_tokens, onChunk) {
        if (this.currentModel === 'instant-smart') {
            return this.streamInstantSmart(messages, onChunk);
        } else if (this.currentModel === 'local-qwen') {
            return this.streamLocalQwen(messages, max_tokens, onChunk);
        } else {
            await this.ensureWebGPUEngineReady();
            const chunks = await this.webgpuEngine.chat.completions.create({
                messages,
                max_tokens: max_tokens || 350,
                temperature: 0.3,
                stream: true
            });

            for await (const chunk of chunks) {
                const delta = chunk.choices[0]?.delta?.content || "";
                if (delta) onChunk(delta);
            }
        }
    }

    async streamInstantSmart(messages, onChunk) {
        const userMsg = messages.find(m => m.role === 'user')?.content || '';
        let fullText = "";

        if (userMsg.includes('TOP HEADLINES RIGHT NOW:')) {
            fullText = this.generateSmartBriefingText();
        } else {
            fullText = this.generateSmartStoryDigestText(userMsg);
        }

        const words = fullText.split(' ');
        for (let i = 0; i < words.length; i++) {
            onChunk(words[i] + (i < words.length - 1 ? ' ' : ''));
            if (i % 6 === 0) {
                await new Promise(r => setTimeout(r, 14));
            }
        }
    }

    generateSmartStoryDigestText(userMsg) {
        const titleMatch = userMsg.match(/Story:\s*(.*?)(?=\nSource:|\n|$)/i);
        const sourceMatch = userMsg.match(/Source:\s*(.*?)(?=\nDetails:|\n|$)/i);
        const descMatch = userMsg.match(/Details:\s*([\s\S]*)/i);

        const title = titleMatch ? titleMatch[1].trim() : 'Headline Event';
        const source = sourceMatch ? sourceMatch[1].trim() : 'Wire Source';
        const desc = descMatch ? descMatch[1].trim() : '';

        let what = title;
        if (desc && desc.length > 25) {
            const firstSentence = desc.split(/(?<=[.?!])\s+/)[0];
            if (firstSentence && !what.toLowerCase().includes(firstSentence.toLowerCase().slice(0, 20))) {
                what = `${title} — ${firstSentence}`;
            }
        }

        let why = "Directly impacts sector momentum, institutional stakeholders, and real-time public awareness.";
        if (title.match(/AI|Nvidia|Chip|Tech|Apple|Google|Microsoft|OpenAI/i)) {
            why = "Carries profound implications for hardware supply chains, frontier model deployment, and enterprise technology dominance.";
        } else if (title.match(/Stock|Market|Inflation|Fed|Rate|Dollar|Yield|Economy|Oil|Price|Wall Street/i)) {
            why = "Influences global capital liquidity, central bank monetary policy horizons, and institutional investor risk appetite.";
        } else if (title.match(/Space|NASA|SpaceX|Orbit|Moon|Mars|Rocket|Telescope/i)) {
            why = "Advances aerospace operational velocity and scientific knowledge of planetary systems.";
        } else if (title.match(/Game|Win|Score|Championship|Cup|Team|Coach|Player|NFL|NBA|Premier/i)) {
            why = "Shifts league leaderboard standings, post-season qualification scenarios, and franchise strategies.";
        } else if (title.match(/Study|Discover|DNA|Gene|Quantum|Physics|Health|Virus/i)) {
            why = "Deepens empirical understanding with potential cross-disciplinary applications in medicine, computing, and research.";
        }

        const angle = `Reported via ${source}. Real-time wire dispatch reflects primary reporting; monitor secondary statements for full institutional context.`;

        return `**What Happened:**\n* ${what}\n\n**Why It Matters:**\n* ${why}\n\n**Critical Angle:**\n${angle}`;
    }

    generateSmartBriefingText() {
        const topStories = this.allStories.slice(0, 12);
        const markets = topStories.filter(s => s.category === 'Markets');
        const tech = topStories.filter(s => s.category === 'Tech');
        const world = topStories.filter(s => s.category === 'World' || s.category === 'US');

        let p1 = `Global macro headlines today reflect heightened activity across key sectors. In financial and market wires, real-time coverage from ${markets.map(m => m.source).join(', ') || 'major wires'} is actively guiding investor sentiment. Concurrently, world and domestic affairs are being shaped by rapidly unfolding developments across ${world.map(w => w.title).slice(0, 2).join('; ') || 'international geopolitical centers'}.`;

        let p2 = `In technology and science, accelerated innovation and frontier deployments continue to command industry attention. With ${this.allStories.length} live stories monitored across 14 premier outlets, editorial consensus highlights an active focus on regulatory alignment, technological velocity, and global stability.`;

        return `**Macro Economic & Global Landscape**\n${p1}\n\n**Technology, Science & Structural Horizons**\n${p2}`;
    }

    async streamLocalQwen(messages, max_tokens, onChunk) {
        const payload = {
            model: "qwen3.8-27b",
            messages,
            stream: true,
            temperature: 0.3,
            max_tokens: max_tokens || 350
        };

        const res = await fetch("http://127.0.0.1:8081/v1/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (!res.ok) throw new Error(`HTTP ${res.status} from local GMKTec server.`);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop();

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed || !trimmed.startsWith("data: ")) continue;
                const data = trimmed.slice(6);
                if (data === "[DONE]") break;
                try {
                    const json = JSON.parse(data);
                    const chunk = json.choices?.[0]?.delta?.content || "";
                    if (chunk) onChunk(chunk);
                } catch { }
            }
        }
    }

    // AI Story Digest (Real-Time Token Streaming)
    async handleDigestStory(storyId, buttonElement) {
        const story = this.allStories.find(s => s.id === storyId);
        if (!story) return;

        const container = document.getElementById(`digest-container-${storyId}`);
        if (!container) return;

        buttonElement.disabled = true;
        buttonElement.innerHTML = `<span class="spinner"></span> Streaming...`;

        container.innerHTML = `
            <div class="ai-digest-box">
                <div class="ai-digest-header">⚡ ${this.getModelDisplayName()} Streaming Digest</div>
                <div class="digest-stream-text" id="stream-${storyId}"><span class="spinner"></span> Synthesizing story...</div>
            </div>
        `;

        const streamEl = document.getElementById(`stream-${storyId}`);
        let fullText = "";

        try {
            const systemPrompt = "You are MyNewsLens Quick Digest engine. Summarize the following news item in exactly 2 bullet points (What happened, Why it matters), followed by a 1-line 'Critical Angle' on objectivity or context.";
            const userPrompt = `Story: ${story.title}\nSource: ${story.source}\nDetails: ${story.description}`;

            await this.streamChatCompletion([
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt }
            ], 300, (chunk) => {
                if (fullText === "") streamEl.innerHTML = "";
                fullText += chunk;
                streamEl.innerHTML = this.formatMarkdown(fullText);
            });

            this.storyDigests.set(story.id, fullText);
            buttonElement.innerHTML = `<span>⚡</span> Re-Digest`;
        } catch (err) {
            console.error("Digest error:", err);
            const isLocal = this.currentModel === 'local-qwen';
            const msg = isLocal
                ? `⚠️ Local LLM unreachable: ${err.message}. Make sure Qwen 27B (:8081) is active on your GMKTec.`
                : `⚠️ WebGPU Notice: ${err.message}`;

            container.innerHTML = `
                <div class="ai-digest-box" style="border-color: var(--accent-rose); color: var(--accent-rose);">
                    <div>${msg}</div>
                    <div style="margin-top: 8px;">
                        <button class="btn btn-secondary btn-sm btn-switch-smart" style="font-size: 11px;">⚡ Generate Instant Smart Digest Instead</button>
                    </div>
                </div>
            `;
            container.querySelector('.btn-switch-smart')?.addEventListener('click', () => {
                this.currentModel = 'instant-smart';
                if (this.modelSelector) this.modelSelector.value = 'instant-smart';
                this.handleModelSwitch();
                this.handleDigestStory(story.id, buttonElement);
            });
            buttonElement.innerHTML = `<span>⚡</span> Retry Digest`;
        } finally {
            buttonElement.disabled = false;
        }
    }

    // AI Daily Global Briefing (Real-Time Token Streaming)
    async handleGenerateBriefing() {
        this.briefingContent.style.display = 'block';
        this.briefingLoading.style.display = 'none';
        this.briefingBody.innerHTML = `<div style="color: var(--accent-cyan); display: flex; align-items: center; gap: 8px;"><span class="spinner"></span> Reading across live streams and generating macro briefing...</div>`;
        this.btnGenerateBriefing.disabled = true;
        this.btnGenerateBriefing.innerHTML = `<span class="spinner"></span> Synthesizing Briefing...`;

        try {
            const topHeadlines = this.allStories.slice(0, 14).map(s => `- [${s.source} / ${s.category}] ${s.title}`).join('\n');
            const systemPrompt = "You are MyNewsLens Executive Editor. Provide a sharp, concise 2-paragraph morning news briefing summarizing the overarching world, tech, and market trends right now based on these headlines. Use bold headers for key themes. Be objective, engaging, and professional.";
            const userPrompt = `TOP HEADLINES RIGHT NOW:\n${topHeadlines}\n\nDeliver the Executive Briefing.`;

            let briefingText = "";
            const timeStamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            await this.streamChatCompletion([
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt }
            ], 600, (chunk) => {
                if (briefingText === "") {
                    this.briefingBody.innerHTML = `
                        <div style="font-size: 11.5px; color: var(--accent-cyan); margin-bottom: 8px;">
                            Synthesized from ${this.allStories.length} real-time stories at ${timeStamp} via ${this.getModelDisplayName()}
                        </div>
                        <div id="briefingStreamTarget"></div>
                    `;
                }
                briefingText += chunk;
                const target = document.getElementById('briefingStreamTarget');
                if (target) {
                    target.innerHTML = this.formatMarkdown(briefingText);
                }
            });

            this.btnGenerateBriefing.innerHTML = `<span class="btn-icon">⚡</span> Refresh Briefing`;
        } catch (err) {
            console.error("Briefing error:", err);
            const isLocal = this.currentModel === 'local-qwen';
            const msg = isLocal
                ? `Make sure your local llama-server.exe on port 8081 is active.`
                : `WebGPU may be unavailable or still loading weights.`;
            this.briefingBody.innerHTML = `
                <div style="color: var(--accent-rose);">
                    ⚠️ <strong>Could not generate briefing:</strong> ${err.message}<br>
                    ${msg}
                    <div style="margin-top: 10px;">
                        <button class="btn btn-secondary btn-sm" id="btnSwitchSmartBriefing">⚡ Generate Instant Smart Briefing Instead</button>
                    </div>
                </div>
            `;
            document.getElementById('btnSwitchSmartBriefing')?.addEventListener('click', () => {
                this.currentModel = 'instant-smart';
                if (this.modelSelector) this.modelSelector.value = 'instant-smart';
                this.handleModelSwitch();
                this.handleGenerateBriefing();
            });
            this.btnGenerateBriefing.innerHTML = `<span class="btn-icon">⚡</span> Retry Briefing`;
        } finally {
            this.btnGenerateBriefing.disabled = false;
        }
    }

    escapeHTML(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.innerText = str;
        return div.innerHTML;
    }

    formatMarkdown(raw) {
        if (!raw) return '';
        let escaped = this.escapeHTML(raw);
        // Markdown bold
        escaped = escaped.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // Bullets
        escaped = escaped.replace(/^\* (.*$)/gim, '&bull; $1');
        escaped = escaped.replace(/^- (.*$)/gim, '&bull; $1');
        // Newlines
        escaped = escaped.replace(/\n\n/g, '<br><br>');
        escaped = escaped.replace(/\n/g, '<br>');
        return escaped;
    }
}

// Launch on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    window.newsLens = new MyNewsLensApp();
});
