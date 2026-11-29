/**
 * app.js - AnimatedWeather Canvas Engine
 * Procedural particles (Rain, Snow, Lightning, Wind) over live US meteorological data
 */

// Simplified continental US border outline polygon [Lon, Lat]
const US_BORDER_OUTLINE = [
    [-124.7, 48.4], [-123.0, 48.8], [-117.0, 49.0], [-104.0, 49.0], [-95.0, 49.3], 
    [-89.5, 48.0], [-84.5, 46.5], [-82.5, 45.3], [-82.5, 42.5], [-79.0, 42.5], 
    [-75.0, 45.0], [-71.0, 45.3], [-67.0, 44.5], [-70.0, 42.8], [-71.0, 41.5], 
    [-74.0, 40.5], [-75.5, 38.5], [-76.0, 37.0], [-75.5, 35.5], [-78.5, 33.8], 
    [-81.0, 31.0], [-80.5, 25.5], [-81.8, 24.5], [-82.5, 28.0], [-84.5, 30.0], 
    [-88.5, 30.2], [-89.5, 29.0], [-94.0, 29.7], [-97.5, 26.0], [-99.5, 26.5], 
    [-102.0, 29.8], [-106.5, 31.8], [-108.2, 31.3], [-111.0, 31.3], [-114.7, 32.7], 
    [-117.2, 32.5], [-120.5, 34.5], [-122.5, 37.8], [-124.4, 40.4], [-124.5, 46.3], 
    [-124.7, 48.4]
];

// Major US Interstate Highway Networks [Lon, Lat]
const US_INTERSTATES = [
    {
        name: "I-90",
        labelPos: [-104.5, 44.5],
        coords: [
            [-122.33, 47.61], [-120.55, 46.99], [-117.42, 47.66], [-116.78, 47.67],
            [-113.99, 46.87], [-111.04, 45.68], [-108.50, 45.78], [-106.96, 44.79],
            [-103.23, 44.08], [-96.73, 43.54], [-91.24, 43.80], [-89.40, 43.07],
            [-87.63, 41.88], [-86.25, 41.68], [-83.54, 41.65], [-81.69, 41.50],
            [-80.08, 42.13], [-78.88, 42.89], [-76.15, 43.05], [-73.76, 42.65], [-71.06, 42.36]
        ]
    },
    {
        name: "I-80",
        labelPos: [-101.5, 41.1],
        coords: [
            [-122.42, 37.77], [-121.49, 38.58], [-119.81, 39.53], [-115.76, 40.83],
            [-111.89, 40.76], [-110.96, 41.27], [-109.22, 41.59], [-105.59, 41.31],
            [-104.82, 41.14], [-100.77, 41.13], [-96.68, 40.81], [-95.94, 41.26],
            [-93.60, 41.59], [-90.58, 41.52], [-88.08, 41.53], [-87.35, 41.60],
            [-83.54, 41.65], [-81.69, 41.50], [-80.65, 41.10], [-79.38, 41.21],
            [-75.19, 40.99], [-74.01, 40.71]
        ]
    },
    {
        name: "I-70",
        labelPos: [-92.5, 38.9],
        coords: [
            [-112.58, 38.60], [-110.16, 38.99], [-108.55, 39.06], [-106.37, 39.64],
            [-104.99, 39.74], [-103.69, 39.26], [-99.33, 38.88], [-97.61, 38.84],
            [-95.69, 39.05], [-94.58, 39.10], [-92.33, 38.95], [-90.20, 38.63],
            [-88.54, 39.12], [-87.41, 39.47], [-86.16, 39.77], [-84.19, 39.76],
            [-82.99, 39.96], [-80.72, 40.06], [-80.00, 40.44], [-78.18, 39.70], [-76.61, 39.29]
        ]
    },
    {
        name: "I-40",
        labelPos: [-94.5, 35.4],
        coords: [
            [-117.02, 34.90], [-114.61, 34.84], [-114.05, 35.19], [-111.65, 35.20],
            [-108.74, 35.53], [-106.65, 35.08], [-104.68, 34.94], [-103.72, 35.17],
            [-101.83, 35.22], [-98.97, 35.51], [-97.52, 35.47], [-94.42, 35.38],
            [-92.29, 34.75], [-90.05, 35.15], [-88.82, 35.61], [-86.78, 36.16],
            [-83.92, 35.96], [-82.55, 35.59], [-80.24, 36.10], [-79.79, 36.07],
            [-78.64, 35.78], [-77.94, 34.23]
        ]
    },
    {
        name: "I-10",
        labelPos: [-100.5, 30.6],
        coords: [
            [-118.24, 34.05], [-117.29, 34.11], [-116.55, 33.83], [-114.60, 33.61],
            [-112.07, 33.45], [-110.97, 32.22], [-106.78, 32.31], [-106.49, 31.76],
            [-102.88, 30.89], [-98.49, 29.42], [-95.37, 29.76], [-94.13, 30.08],
            [-93.22, 30.23], [-91.19, 30.45], [-90.07, 29.95], [-89.09, 30.37],
            [-88.04, 30.69], [-87.22, 30.42], [-84.28, 30.44], [-81.66, 30.33]
        ]
    },
    {
        name: "I-55",
        labelPos: [-90.1, 37.3],
        coords: [
            [-87.63, 41.88], [-88.08, 41.53], [-88.99, 40.48], [-89.65, 39.80],
            [-90.20, 38.63], [-89.52, 37.31], [-89.91, 35.93], [-90.05, 35.15],
            [-89.81, 33.78], [-90.18, 32.30], [-90.44, 31.58], [-90.46, 30.50], [-90.07, 29.95]
        ]
    },
    {
        name: "I-5",
        labelPos: [-121.7, 41.5],
        coords: [
            [-122.75, 49.00], [-122.48, 48.75], [-122.33, 47.61], [-122.44, 47.25],
            [-122.90, 47.04], [-122.68, 45.52], [-123.03, 44.94], [-123.09, 44.05],
            [-122.88, 42.33], [-122.39, 40.59], [-121.49, 38.58], [-121.29, 37.96],
            [-118.24, 34.05], [-117.16, 32.72]
        ]
    },
    {
        name: "I-15",
        labelPos: [-113.8, 38.5],
        coords: [
            [-111.96, 49.00], [-111.28, 47.50], [-112.04, 46.59], [-112.53, 46.00],
            [-112.45, 42.87], [-111.89, 40.76], [-111.66, 40.23], [-113.58, 37.10],
            [-115.14, 36.17], [-117.02, 34.90], [-117.29, 34.11], [-117.16, 32.72]
        ]
    },
    {
        name: "I-35",
        labelPos: [-97.4, 33.5],
        coords: [
            [-92.10, 46.78], [-93.27, 44.98], [-93.37, 43.65], [-93.60, 41.59],
            [-94.58, 39.10], [-97.34, 37.69], [-97.52, 35.47], [-96.80, 32.78],
            [-97.15, 31.55], [-97.74, 30.27], [-98.49, 29.42], [-99.51, 27.51]
        ]
    },
    {
        name: "I-65",
        labelPos: [-86.6, 35.5],
        coords: [
            [-87.35, 41.60], [-86.88, 40.42], [-86.16, 39.77], [-85.76, 38.25],
            [-86.44, 36.99], [-86.78, 36.16], [-86.59, 34.73], [-86.81, 33.52],
            [-86.30, 32.38], [-88.04, 30.69]
        ]
    },
    {
        name: "I-75",
        labelPos: [-84.2, 34.3],
        coords: [
            [-84.35, 46.49], [-84.73, 45.78], [-83.95, 43.42], [-83.05, 42.33],
            [-83.54, 41.65], [-84.19, 39.76], [-84.51, 39.10], [-84.50, 38.04],
            [-83.92, 35.96], [-85.31, 35.05], [-84.39, 33.75], [-83.63, 32.84],
            [-83.28, 30.83], [-82.32, 29.65], [-82.46, 27.95], [-80.84, 26.16]
        ]
    },
    {
        name: "I-95",
        labelPos: [-79.0, 34.5],
        coords: [
            [-67.84, 46.13], [-68.78, 44.80], [-70.26, 43.66], [-70.76, 43.07],
            [-71.06, 42.36], [-71.41, 41.82], [-72.93, 41.31], [-74.01, 40.71],
            [-75.17, 39.95], [-75.55, 39.74], [-76.61, 39.29], [-77.04, 38.91],
            [-77.44, 37.54], [-78.88, 35.05], [-79.76, 34.20], [-81.09, 32.08],
            [-81.66, 30.33], [-81.02, 29.21], [-80.05, 26.72], [-80.19, 25.76]
        ]
    }
];

class AnimatedWeatherCanvas {
    constructor() {
        this.weatherData = null;
        this.statesGeoJSON = null;
        this.stateBordersPath = null;
        this.highwaysPath = null;
        this.currentHourOffset = 0; // 0 to 12
        this.isPlaying = false;
        this.baseSpeed = 0.02; // Cut in half from 0.04
        this.speedMultiplier = 1.0;
        this.playbackSpeed = this.baseSpeed * this.speedMultiplier;
        this.selectedCity = null;

        // Layer Toggles
        this.layers = {
            highways: true,
            states: true,
            precip: true,
            storms: true,
            wind: true,
            thermal: true,
            cities: true
        };

        // Particle Pools
        this.rainParticles = [];
        this.snowParticles = [];
        this.windTracers = [];
        this.lightningBolts = [];
        this.lastLightningTime = 0;

        this.initCanvas();
        this.initDOMElements();
        this.attachEventListeners();
        this.fetchWeatherData();
        this.fetchStatesGeoJSON();
        this.buildHighwaysPath();
        this.initParticles();
        this.startClock();
        this.startAnimationLoop();
    }

    initCanvas() {
        this.canvas = document.getElementById('radarCanvas');
        this.ctx = this.canvas.getContext('2d');

        // Camera Pan & Zoom State
        this.zoom = 1.0;
        this.minZoom = 0.6;
        this.maxZoom = 5.0;
        this.panX = 0;
        this.panY = 0;
        this.isDragging = false;
        this.hasMoved = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.startPanX = 0;
        this.startPanY = 0;

        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    resizeCanvas() {
        this.dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width * this.dpr;
        this.canvas.height = rect.height * this.dpr;
        this.width = rect.width;
        this.height = rect.height;
        if (this.statesGeoJSON) {
            this.buildStateBordersPath();
        }
        this.buildHighwaysPath();
    }

    initDOMElements() {
        this.btnPlayPause = document.getElementById('btnPlayPause');
        this.playIcon = document.getElementById('playIcon');
        this.hourSlider = document.getElementById('hourSlider');
        this.hourReadout = document.getElementById('hourReadout');
        this.timeStepPills = document.getElementById('timeStepPills');
        this.liveClock = document.getElementById('liveClock');
        this.btnRefreshData = document.getElementById('btnRefreshData');
        
        this.cityPopover = document.getElementById('cityPopover');
        this.popCityName = document.getElementById('popCityName');
        this.popCondition = document.getElementById('popCondition');
        this.popTemp = document.getElementById('popTemp');
        this.popWind = document.getElementById('popWind');
        this.popPrecip = document.getElementById('popPrecip');
        this.popHumidity = document.getElementById('popHumidity');
        this.popForecastStrip = document.getElementById('popForecastStrip');

        this.btnGenerateSynopsis = document.getElementById('btnGenerateSynopsis');
        this.deskBody = document.getElementById('deskBody');

        // Map Navigation Controls
        this.btnZoomIn = document.getElementById('btnZoomIn');
        this.btnZoomOut = document.getElementById('btnZoomOut');
        this.btnResetView = document.getElementById('btnResetView');
        this.labelZoomLevel = document.getElementById('labelZoomLevel');
    }

    attachEventListeners() {
        // Play / Pause
        this.btnPlayPause.addEventListener('click', () => {
            this.isPlaying = !this.isPlaying;
            this.playIcon.innerText = this.isPlaying ? '⏸' : '▶';
        });

        // Speed Multipliers
        const speedGroup = document.getElementById('speedPills');
        if (speedGroup) {
            speedGroup.querySelectorAll('.speed-pill').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const mult = parseFloat(e.currentTarget.dataset.multiplier);
                    this.speedMultiplier = mult;
                    this.playbackSpeed = this.baseSpeed * this.speedMultiplier;
                    speedGroup.querySelectorAll('.speed-pill').forEach(p => p.classList.remove('active'));
                    e.currentTarget.classList.add('active');
                });
            });
        }

        // Scrubber Slider
        this.hourSlider.addEventListener('input', (e) => {
            this.currentHourOffset = parseFloat(e.target.value);
            this.isPlaying = false;
            this.playIcon.innerText = '▶';
            this.updateTimeReadout();
        });

        // Time Pills
        this.timeStepPills.querySelectorAll('.time-pill').forEach(pill => {
            pill.addEventListener('click', (e) => {
                const hour = parseFloat(e.currentTarget.dataset.hour);
                this.currentHourOffset = hour;
                this.hourSlider.value = hour;
                this.isPlaying = false;
                this.playIcon.innerText = '▶';
                this.updateTimeReadout();
            });
        });

        // Layer Toggles
        document.querySelectorAll('.layer-pill').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const layer = e.currentTarget.dataset.layer;
                this.layers[layer] = !this.layers[layer];
                e.currentTarget.classList.toggle('active', this.layers[layer]);
            });
        });

        // Manual Refresh
        this.btnRefreshData.addEventListener('click', () => {
            this.fetchWeatherData(true);
        });

        // Interactive Map Pan & Drag
        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return; // Only primary button
            this.isDragging = true;
            this.hasMoved = false;
            this.dragStartX = e.clientX;
            this.dragStartY = e.clientY;
            this.startPanX = this.panX;
            this.startPanY = this.panY;
            this.canvas.classList.add('grabbing');
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.isDragging) return;
            const dx = e.clientX - this.dragStartX;
            const dy = e.clientY - this.dragStartY;
            if (Math.hypot(dx, dy) > 4) {
                this.hasMoved = true;
            }
            this.panX = this.startPanX + dx;
            this.panY = this.startPanY + dy;
        });

        window.addEventListener('mouseup', (e) => {
            if (!this.isDragging) return;
            this.isDragging = false;
            this.canvas.classList.remove('grabbing');
            if (!this.hasMoved) {
                const rect = this.canvas.getBoundingClientRect();
                const mouseX = e.clientX - rect.left;
                const mouseY = e.clientY - rect.top;
                if (mouseX >= 0 && mouseX <= rect.width && mouseY >= 0 && mouseY <= rect.height) {
                    this.handleCanvasClick(mouseX, mouseY);
                }
            }
        });

        // Wheel Zoom (Anchored to Cursor)
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
            this.setZoom(this.zoom * zoomFactor, mouseX, mouseY);
        }, { passive: false });

        // Touch Pan & Pinch Zoom for Mobile / Touchscreens
        let initialTouchDist = 0;
        let initialTouchZoom = 1;
        let touchCenterX = 0;
        let touchCenterY = 0;

        this.canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                this.isDragging = true;
                this.hasMoved = false;
                this.dragStartX = e.touches[0].clientX;
                this.dragStartY = e.touches[0].clientY;
                this.startPanX = this.panX;
                this.startPanY = this.panY;
            } else if (e.touches.length === 2) {
                this.isDragging = false;
                const t1 = e.touches[0];
                const t2 = e.touches[1];
                initialTouchDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
                initialTouchZoom = this.zoom;
                const rect = this.canvas.getBoundingClientRect();
                touchCenterX = ((t1.clientX + t2.clientX) / 2) - rect.left;
                touchCenterY = ((t1.clientY + t2.clientY) / 2) - rect.top;
            }
        }, { passive: true });

        this.canvas.addEventListener('touchmove', (e) => {
            if (e.touches.length === 1 && this.isDragging) {
                const dx = e.touches[0].clientX - this.dragStartX;
                const dy = e.touches[0].clientY - this.dragStartY;
                if (Math.hypot(dx, dy) > 5) {
                    this.hasMoved = true;
                }
                this.panX = this.startPanX + dx;
                this.panY = this.startPanY + dy;
            } else if (e.touches.length === 2 && initialTouchDist > 0) {
                e.preventDefault();
                const t1 = e.touches[0];
                const t2 = e.touches[1];
                const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
                const scale = dist / initialTouchDist;
                this.setZoom(initialTouchZoom * scale, touchCenterX, touchCenterY);
            }
        }, { passive: false });

        this.canvas.addEventListener('touchend', (e) => {
            if (e.touches.length === 0) {
                if (this.isDragging && !this.hasMoved && e.changedTouches.length > 0) {
                    const rect = this.canvas.getBoundingClientRect();
                    const touchX = e.changedTouches[0].clientX - rect.left;
                    const touchY = e.changedTouches[0].clientY - rect.top;
                    this.handleCanvasClick(touchX, touchY);
                }
                this.isDragging = false;
                initialTouchDist = 0;
            }
        });

        // Navigation Toolbar Buttons
        if (this.btnZoomIn) {
            this.btnZoomIn.addEventListener('click', () => {
                this.setZoom(this.zoom * 1.3, this.width / 2, this.height / 2);
            });
        }
        if (this.btnZoomOut) {
            this.btnZoomOut.addEventListener('click', () => {
                this.setZoom(this.zoom / 1.3, this.width / 2, this.height / 2);
            });
        }
        if (this.btnResetView) {
            this.btnResetView.addEventListener('click', () => {
                this.resetView();
            });
        }

        // AI Synopsis Button
        this.btnGenerateSynopsis.addEventListener('click', () => {
            this.handleGenerateSynopsis();
        });
    }

    screenToWorld(sx, sy) {
        const wx = (sx - this.panX - this.width / 2) / this.zoom + this.width / 2;
        const wy = (sy - this.panY - this.height / 2) / this.zoom + this.height / 2;
        return { x: wx, y: wy };
    }

    worldToScreen(wx, wy) {
        const sx = (wx - this.width / 2) * this.zoom + this.width / 2 + this.panX;
        const sy = (wy - this.height / 2) * this.zoom + this.height / 2 + this.panY;
        return { x: sx, y: sy };
    }

    setZoom(newZoom, anchorX, anchorY) {
        const clampedZoom = Math.min(this.maxZoom, Math.max(this.minZoom, newZoom));
        if (anchorX === undefined || anchorY === undefined) {
            anchorX = this.width / 2;
            anchorY = this.height / 2;
        }
        const worldPos = this.screenToWorld(anchorX, anchorY);
        this.panX = anchorX - this.width / 2 - (worldPos.x - this.width / 2) * clampedZoom;
        this.panY = anchorY - this.height / 2 - (worldPos.y - this.height / 2) * clampedZoom;
        this.zoom = clampedZoom;
        this.updateZoomDisplay();
    }

    resetView() {
        this.zoom = 1.0;
        this.panX = 0;
        this.panY = 0;
        this.updateZoomDisplay();
    }

    updateZoomDisplay() {
        if (this.labelZoomLevel) {
            this.labelZoomLevel.innerText = `${Math.round(this.zoom * 100)}%`;
        }
    }

    startClock() {
        const update = () => {
            const now = new Date();
            this.liveClock.innerText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        };
        update();
        setInterval(update, 1000);
    }

    async fetchWeatherData(force = false) {
        try {
            const res = await fetch('/api/weather');
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            this.weatherData = data;
            console.log(`[Weather] Loaded ${data.cityCount} US stations via API.`);
            if (this.selectedCity) {
                this.updatePopover(this.selectedCity);
            }
        } catch (err) {
            console.warn("Local /api/weather unavailable, falling back to direct Open-Meteo client fetch:", err.message);
            await this.fetchClientOpenMeteo();
        }
    }

    async fetchClientOpenMeteo() {
        const usCities = [
            { name: "Seattle", lat: 47.61, lon: -122.33, region: "NW" },
            { name: "Portland", lat: 45.52, lon: -122.68, region: "NW" },
            { name: "San Francisco", lat: 37.77, lon: -122.42, region: "West" },
            { name: "Los Angeles", lat: 34.05, lon: -118.24, region: "SW" },
            { name: "Las Vegas", lat: 36.17, lon: -115.14, region: "SW" },
            { name: "Phoenix", lat: 33.45, lon: -112.07, region: "SW" },
            { name: "Salt Lake City", lat: 40.76, lon: -111.89, region: "Rockies" },
            { name: "Denver", lat: 39.74, lon: -104.99, region: "Rockies" },
            { name: "Minneapolis", lat: 44.98, lon: -93.27, region: "Midwest" },
            { name: "Kansas City", lat: 39.10, lon: -94.58, region: "Plains" },
            { name: "Dallas", lat: 32.78, lon: -96.80, region: "South" },
            { name: "Houston", lat: 29.76, lon: -95.37, region: "South" },
            { name: "New Orleans", lat: 29.95, lon: -90.07, region: "Gulf" },
            { name: "Chicago", lat: 41.88, lon: -87.63, region: "Midwest" },
            { name: "St. Louis", lat: 38.63, lon: -90.20, region: "Midwest" },
            { name: "Memphis", lat: 35.15, lon: -90.05, region: "Mid-South" },
            { name: "Nashville", lat: 36.16, lon: -86.78, region: "Mid-South" },
            { name: "Atlanta", lat: 33.75, lon: -84.39, region: "SE" },
            { name: "Miami", lat: 25.76, lon: -80.19, region: "SE" },
            { name: "Washington DC", lat: 38.91, lon: -77.04, region: "Mid-Atlantic" },
            { name: "New York", lat: 40.71, lon: -74.01, region: "NE" },
            { name: "Boston", lat: 42.36, lon: -71.06, region: "NE" }
        ];

        const lats = usCities.map(c => c.lat).join(',');
        const lons = usCities.map(c => c.lon).join(',');
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,snowfall,weather_code,wind_speed_10m,wind_direction_10m&hourly=temperature_2m,precipitation_probability,precipitation,rain,snowfall,weather_code,wind_speed_10m,wind_direction_10m&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=auto&forecast_days=2`;

        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const apiData = await res.json();
            const dataArray = Array.isArray(apiData) ? apiData : [apiData];

            const citiesPayload = usCities.map((meta, i) => {
                const weather = dataArray[i] || dataArray[0];
                let startIdx = 0;

                if (weather.hourly && weather.hourly.time) {
                    const curTime = String(weather.current.time || '');
                    const curHourStr = curTime.length >= 13 ? curTime.substring(0, 13) + ":00" : "";
                    const matchedIdx = weather.hourly.time.indexOf(curHourStr);
                    if (matchedIdx >= 0) {
                        startIdx = matchedIdx;
                    } else {
                        const nowDt = new Date(curTime || Date.now());
                        let minDiff = Infinity;
                        for (let k = 0; k < weather.hourly.time.length; k++) {
                            const diff = Math.abs(new Date(weather.hourly.time[k]) - nowDt);
                            if (diff < minDiff) {
                                minDiff = diff;
                                startIdx = k;
                            }
                        }
                    }
                }

                const hourlyTimeline = [];
                if (weather.hourly && weather.hourly.time) {
                    for (let h = 0; h <= 12; h += 2) {
                        const targetIdx = Math.min(startIdx + h, weather.hourly.time.length - 1);
                        hourlyTimeline.push({
                            hourOffset: h,
                            time: weather.hourly.time[targetIdx],
                            temp: weather.hourly.temperature_2m[targetIdx],
                            precipProb: weather.hourly.precipitation_probability[targetIdx],
                            precipInches: weather.hourly.precipitation[targetIdx],
                            rain: weather.hourly.rain[targetIdx],
                            snow: weather.hourly.snowfall[targetIdx],
                            code: weather.hourly.weather_code[targetIdx],
                            windSpeed: weather.hourly.wind_speed_10m[targetIdx],
                            windDir: weather.hourly.wind_direction_10m[targetIdx]
                        });
                    }
                }

                return {
                    name: meta.name,
                    region: meta.region,
                    lat: meta.lat,
                    lon: meta.lon,
                    current: {
                        temp: weather.current.temperature_2m,
                        apparentTemp: weather.current.apparent_temperature,
                        humidity: weather.current.relative_humidity_2m,
                        code: weather.current.weather_code,
                        precip: weather.current.precipitation,
                        rain: weather.current.rain,
                        snow: weather.current.snowfall,
                        windSpeed: weather.current.wind_speed_10m,
                        windDir: weather.current.wind_direction_10m
                    },
                    hourly: hourlyTimeline
                };
            });

            this.weatherData = {
                timestamp: new Date().toISOString(),
                cityCount: citiesPayload.length,
                cities: citiesPayload
            };
            console.log(`[Weather] Direct Open-Meteo client load: ${citiesPayload.length} US stations.`);
            if (this.selectedCity) {
                this.updatePopover(this.selectedCity);
            }
        } catch (err) {
            console.error("Direct Open-Meteo client load failed:", err);
        }
    }

    async fetchStatesGeoJSON() {
        try {
            const res = await fetch('./us-states.json');
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            this.statesGeoJSON = await res.json();
            console.log(`[GeoJSON] Loaded ${this.statesGeoJSON.features.length} state boundaries.`);
            this.buildStateBordersPath();
        } catch (err) {
            console.error("Failed to load US states GeoJSON:", err);
        }
    }

    buildStateBordersPath() {
        if (!this.statesGeoJSON || !this.statesGeoJSON.features) return;
        const path = new Path2D();

        const drawRing = (ring) => {
            if (!ring || ring.length === 0) return;
            for (let i = 0; i < ring.length; i++) {
                const lon = ring[i][0];
                const lat = ring[i][1];
                const p = this.project(lat, lon);
                if (i === 0) path.moveTo(p.x, p.y);
                else path.lineTo(p.x, p.y);
            }
        };

        this.statesGeoJSON.features.forEach(feature => {
            const name = feature.properties ? feature.properties.name : "";
            // Skip non-contiguous states / territories for CONUS radar projection
            if (name === "Alaska" || name === "Hawaii" || name === "Puerto Rico") return;

            const geom = feature.geometry;
            if (!geom) return;

            if (geom.type === "Polygon") {
                geom.coordinates.forEach(ring => drawRing(ring));
            } else if (geom.type === "MultiPolygon") {
                geom.coordinates.forEach(polygon => {
                    polygon.forEach(ring => drawRing(ring));
                });
            }
        });

        this.stateBordersPath = path;
    }

    buildHighwaysPath() {
        const path = new Path2D();
        US_INTERSTATES.forEach(hwy => {
            if (!hwy.coords || hwy.coords.length === 0) return;
            for (let i = 0; i < hwy.coords.length; i++) {
                const lon = hwy.coords[i][0];
                const lat = hwy.coords[i][1];
                const p = this.project(lat, lon);
                if (i === 0) path.moveTo(p.x, p.y);
                else path.lineTo(p.x, p.y);
            }
        });
        this.highwaysPath = path;
    }

    // Coordinate Projection: Lat/Lon -> Canvas X/Y (Albers approximation)
    project(lat, lon) {
        const minLon = -125.0, maxLon = -66.5;
        const minLat = 24.0, maxLat = 49.5;

        const xNorm = (lon - minLon) / (maxLon - minLon);
        const yNorm = (maxLat - lat) / (maxLat - minLat);

        // Subtle earth curvature
        const curve = Math.pow((xNorm - 0.5), 2) * 0.08;

        const paddingX = this.width * 0.08;
        const paddingY = this.height * 0.12;
        const drawW = this.width - (paddingX * 2);
        const drawH = this.height - (paddingY * 2);

        return {
            x: paddingX + (xNorm * drawW),
            y: paddingY + ((yNorm + curve) * drawH)
        };
    }

    initParticles() {
        // Wind Tracers
        this.windTracers = [];
        for (let i = 0; i < 200; i++) {
            this.windTracers.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                len: 12 + Math.random() * 20,
                speed: 1.5 + Math.random() * 2,
                opacity: 0.15 + Math.random() * 0.35,
                age: Math.random() * 100
            });
        }

        // Rain Particles
        this.rainParticles = [];
        for (let i = 0; i < 250; i++) {
            this.rainParticles.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                speed: 4 + Math.random() * 5,
                len: 8 + Math.random() * 12
            });
        }

        // Snow Particles
        this.snowParticles = [];
        for (let i = 0; i < 150; i++) {
            this.snowParticles.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                radius: 1.2 + Math.random() * 2,
                speed: 0.8 + Math.random() * 1.5,
                drift: (Math.random() - 0.5) * 1.2
            });
        }
    }

    startAnimationLoop() {
        const loop = (timestamp) => {
            this.updateAnimation();
            this.render(timestamp);
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }

    updateAnimation() {
        if (this.isPlaying) {
            this.currentHourOffset += this.playbackSpeed;
            if (this.currentHourOffset > 12) {
                this.currentHourOffset = 0; // loop
            }
            this.hourSlider.value = this.currentHourOffset;
            this.updateTimeReadout();
        }
    }

    updateTimeReadout() {
        const offset = Math.round(this.currentHourOffset);
        this.hourReadout.innerText = offset === 0 ? "Current Conditions" : `+${offset}h Forecast`;

        // Update active pill
        this.timeStepPills.querySelectorAll('.time-pill').forEach(p => {
            const hour = parseFloat(p.dataset.hour);
            p.classList.toggle('active', Math.abs(hour - offset) < 1.0);
        });

        if (this.selectedCity) {
            this.updatePopover(this.selectedCity);
        }
    }

    // Get interpolated weather for a city at the current hour offset
    getCityWeatherAtOffset(city) {
        if (!city.hourly || city.hourly.length === 0) {
            return city.current;
        }

        const offset = Math.min(12, Math.max(0, this.currentHourOffset));
        const index = Math.min(city.hourly.length - 1, Math.round(offset / 2));
        return city.hourly[index] || city.current;
    }

    render(timestamp) {
        this.ctx.save();
        this.ctx.scale(this.dpr, this.dpr);
        this.ctx.clearRect(0, 0, this.width, this.height);

        // 1. Paint Deep Blue Ocean Background (Full canvas fill)
        const oceanGrad = this.ctx.createLinearGradient(0, 0, this.width, this.height);
        oceanGrad.addColorStop(0, "#081a36");
        oceanGrad.addColorStop(0.5, "#0b264e");
        oceanGrad.addColorStop(1, "#07162b");
        this.ctx.fillStyle = oceanGrad;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Map Camera Transform (Pan and Zoom around center)
        this.ctx.save();
        this.ctx.translate(this.panX, this.panY);
        this.ctx.translate(this.width / 2, this.height / 2);
        this.ctx.scale(this.zoom, this.zoom);
        this.ctx.translate(-this.width / 2, -this.height / 2);

        // 2. Draw Nautical Ocean Labels (Pacific, Atlantic, Gulf of Mexico)
        this.renderOceanLabels();

        // 3. Draw US Map Geography Base
        this.renderMapBase();

        // 4. Draw Superimposed Thermal Heatmap (Freezing Blue to Scorching Red)
        if (this.weatherData && this.weatherData.cities && this.layers.thermal) {
            this.renderThermalHeatmap();
        }

        // 5. Draw State Borders
        if (this.layers.states && this.stateBordersPath) {
            this.renderStateBorders();
        }

        // 6. Draw Major Interstate Highways
        if (this.layers.highways && this.highwaysPath) {
            this.renderInterstates();
        }

        if (this.weatherData && this.weatherData.cities) {
            // 7. Draw Dynamic Wind Streamlines
            if (this.layers.wind) {
                this.renderWindStreamlines();
            }

            // 7. Draw Precipitation (Rain & Snow)
            if (this.layers.precip) {
                this.renderPrecipitation();
            }

            // 8. Draw Thunderstorms & Lightning Arcs
            if (this.layers.storms) {
                this.renderThunderstorms(timestamp);
            }

            // 9. Draw City Pins & Temperature Labels
            if (this.layers.cities) {
                this.renderCityPins();
            }
        }

        this.ctx.restore(); // End Map Camera Transform
        this.ctx.restore(); // End DPR scale
    }

    renderOceanLabels() {
        this.ctx.save();
        this.ctx.fillStyle = "rgba(147, 197, 253, 0.45)"; // Soft luminous marine blue
        this.ctx.font = "bold 13px -apple-system, BlinkMacSystemFont, sans-serif";
        this.ctx.shadowColor = "rgba(8, 26, 54, 0.8)";
        this.ctx.shadowBlur = 6;

        // Pacific Ocean (West)
        this.ctx.save();
        this.ctx.translate(this.width * 0.055, this.height * 0.48);
        this.ctx.rotate(-Math.PI / 14);
        this.ctx.textAlign = "center";
        this.ctx.fillText("PACIFIC  OCEAN", 0, 0);
        this.ctx.restore();

        // Atlantic Ocean (East)
        this.ctx.save();
        this.ctx.translate(this.width * 0.905, this.height * 0.45);
        this.ctx.rotate(Math.PI / 14);
        this.ctx.textAlign = "center";
        this.ctx.fillText("ATLANTIC  OCEAN", 0, 0);
        this.ctx.restore();

        // Gulf of Mexico (South)
        this.ctx.save();
        this.ctx.translate(this.width * 0.60, this.height * 0.88);
        this.ctx.textAlign = "center";
        this.ctx.font = "bold 11.5px -apple-system, BlinkMacSystemFont, sans-serif";
        this.ctx.fillText("GULF  OF  MEXICO", 0, 0);
        this.ctx.restore();

        this.ctx.restore();
    }

    renderMapBase() {
        // Draw Subtle Radar Grid Circles
        this.ctx.strokeStyle = "rgba(56, 189, 248, 0.05)";
        this.ctx.lineWidth = 1;
        const centerX = this.width * 0.5;
        const centerY = this.height * 0.52;
        for (let r = 80; r < this.width * 0.7; r += 90) {
            this.ctx.beginPath();
            this.ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
            this.ctx.stroke();
        }

        // Draw US Landmass Base Fill
        this.ctx.save();
        this.ctx.beginPath();
        US_BORDER_OUTLINE.forEach((coord, i) => {
            const p = this.project(coord[1], coord[0]);
            if (i === 0) this.ctx.moveTo(p.x, p.y);
            else this.ctx.lineTo(p.x, p.y);
        });
        this.ctx.closePath();

        // Solid land base foundation
        this.ctx.fillStyle = "#0c1527";
        this.ctx.fill();
        this.ctx.restore();
    }

    renderThermalHeatmap() {
        // Clip thermal heatmap strictly to continental US landmass
        this.ctx.save();
        this.ctx.beginPath();
        US_BORDER_OUTLINE.forEach((coord, i) => {
            const p = this.project(coord[1], coord[0]);
            if (i === 0) this.ctx.moveTo(p.x, p.y);
            else this.ctx.lineTo(p.x, p.y);
        });
        this.ctx.closePath();
        this.ctx.clip(); // Only paint thermal contours on land!

        // Draw overlapping radial thermal fields for all cities
        this.weatherData.cities.forEach(city => {
            const w = this.getCityWeatherAtOffset(city);
            const temp = w.temp ?? 60;
            const pos = this.project(city.lat, city.lon);

            // Full Blue (Freezing) -> Cyan -> Green -> Yellow -> Orange -> Red (Scorching)
            let colorCore, colorEdge;
            if (temp < 28) {
                // Freezing deep polar blue
                colorCore = "rgba(59, 130, 246, 0.50)";
                colorEdge = "rgba(37, 99, 235, 0.0)";
            } else if (temp < 42) {
                // Cold icy cyan / teal
                colorCore = "rgba(6, 182, 212, 0.45)";
                colorEdge = "rgba(14, 116, 144, 0.0)";
            } else if (temp < 58) {
                // Cool emerald / green
                colorCore = "rgba(16, 185, 129, 0.42)";
                colorEdge = "rgba(4, 120, 87, 0.0)";
            } else if (temp < 72) {
                // Mild golden amber
                colorCore = "rgba(234, 179, 8, 0.45)";
                colorEdge = "rgba(161, 98, 7, 0.0)";
            } else if (temp < 85) {
                // Warm vibrant orange
                colorCore = "rgba(249, 115, 22, 0.48)";
                colorEdge = "rgba(194, 65, 12, 0.0)";
            } else {
                // Scorching crimson red
                colorCore = "rgba(239, 68, 68, 0.55)";
                colorEdge = "rgba(185, 28, 28, 0.0)";
            }

            const grad = this.ctx.createRadialGradient(pos.x, pos.y, 15, pos.x, pos.y, 140);
            grad.addColorStop(0, colorCore);
            grad.addColorStop(1, colorEdge);

            this.ctx.fillStyle = grad;
            this.ctx.beginPath();
            this.ctx.arc(pos.x, pos.y, 140, 0, Math.PI * 2);
            this.ctx.fill();
        });

        this.ctx.restore(); // Restore clip so ocean is preserved

        // Draw glowing neon coastline border over the heatmap
        this.ctx.beginPath();
        US_BORDER_OUTLINE.forEach((coord, i) => {
            const p = this.project(coord[1], coord[0]);
            if (i === 0) this.ctx.moveTo(p.x, p.y);
            else this.ctx.lineTo(p.x, p.y);
        });
        this.ctx.closePath();
        this.ctx.shadowColor = "rgba(56, 189, 248, 0.5)";
        this.ctx.shadowBlur = 10;
        this.ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
        this.ctx.lineWidth = 2.0;
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;
    }

    renderStateBorders() {
        if (!this.stateBordersPath) return;
        this.ctx.save();

        // Clip state borders strictly to continental US landmass boundary
        this.ctx.beginPath();
        US_BORDER_OUTLINE.forEach((coord, i) => {
            const p = this.project(coord[1], coord[0]);
            if (i === 0) this.ctx.moveTo(p.x, p.y);
            else this.ctx.lineTo(p.x, p.y);
        });
        this.ctx.closePath();
        this.ctx.clip();

        // Crisp, semi-translucent luminous state boundary outlines
        this.ctx.strokeStyle = "rgba(226, 232, 240, 0.28)";
        this.ctx.lineWidth = 1.0;
        this.ctx.stroke(this.stateBordersPath);

        this.ctx.restore();
    }

    renderInterstates() {
        if (!this.highwaysPath) return;
        this.ctx.save();

        // Clip highways strictly to US landmass boundary
        this.ctx.beginPath();
        US_BORDER_OUTLINE.forEach((coord, i) => {
            const p = this.project(coord[1], coord[0]);
            if (i === 0) this.ctx.moveTo(p.x, p.y);
            else this.ctx.lineTo(p.x, p.y);
        });
        this.ctx.closePath();
        this.ctx.clip();

        // Dark road casing for contrast against vivid thermal heatmap
        this.ctx.strokeStyle = "rgba(10, 15, 29, 0.7)";
        this.ctx.lineWidth = 2.4;
        this.ctx.stroke(this.highwaysPath);

        // Crisp warm golden highway artery lines
        this.ctx.strokeStyle = "rgba(251, 191, 36, 0.52)"; // Luminous highway amber
        this.ctx.lineWidth = 1.2;
        this.ctx.stroke(this.highwaysPath);

        // Render Interstate Route Shields
        this.ctx.font = "bold 8.5px -apple-system, BlinkMacSystemFont, sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";

        US_INTERSTATES.forEach(hwy => {
            if (!hwy.labelPos) return;
            const pos = this.project(hwy.labelPos[1], hwy.labelPos[0]);

            const badgeW = 23;
            const badgeH = 13;
            const x = pos.x - (badgeW / 2);
            const y = pos.y - (badgeH / 2);

            // Shield pill background
            this.ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
            this.ctx.strokeStyle = "rgba(251, 191, 36, 0.75)";
            this.ctx.lineWidth = 0.8;

            this.ctx.beginPath();
            if (this.ctx.roundRect) {
                this.ctx.roundRect(x, y, badgeW, badgeH, 3);
            } else {
                this.ctx.rect(x, y, badgeW, badgeH);
            }
            this.ctx.fill();
            this.ctx.stroke();

            // Shield text
            this.ctx.fillStyle = "#fef3c7";
            this.ctx.fillText(hwy.name, pos.x, pos.y);
        });

        this.ctx.restore();
    }

    renderWindStreamlines() {
        this.ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
        this.ctx.lineWidth = 1.2;

        this.windTracers.forEach(p => {
            p.x += p.speed;
            p.y += Math.sin(p.x * 0.01) * 0.8; // wave motion across plains

            if (p.x > this.width) {
                p.x = 0;
                p.y = Math.random() * this.height;
            }

            this.ctx.strokeStyle = `rgba(255, 255, 255, ${p.opacity})`;
            this.ctx.beginPath();
            this.ctx.moveTo(p.x, p.y);
            this.ctx.lineTo(p.x - p.len, p.y);
            this.ctx.stroke();
        });
    }

    renderPrecipitation() {
        // Collect cities currently experiencing rain or snow
        const rainZones = [];
        const snowZones = [];

        this.weatherData.cities.forEach(city => {
            const w = this.getCityWeatherAtOffset(city);
            const code = w.code ?? 0;
            const pos = this.project(city.lat, city.lon);

            // Snow codes: 71, 73, 75, 77, 85, 86
            if ([71, 73, 75, 77, 85, 86].includes(code) || (w.snow && w.snow > 0)) {
                snowZones.push(pos);
            }
            // Rain / Drizzle codes: 51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99
            else if ([51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code) || (w.rain && w.rain > 0)) {
                rainZones.push(pos);
            }
        });

        // Animate Rain Streaks
        if (rainZones.length > 0) {
            this.ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
            this.ctx.lineWidth = 1.2;

            this.rainParticles.forEach(p => {
                p.y += p.speed;
                p.x += p.speed * 0.35; // wind slant

                if (p.y > this.height) {
                    p.y = 0;
                    p.x = Math.random() * this.width;
                }

                // Only draw if near an active rain zone
                const nearRain = rainZones.some(z => Math.hypot(p.x - z.x, p.y - z.y) < 140);
                if (nearRain) {
                    this.ctx.beginPath();
                    this.ctx.moveTo(p.x, p.y);
                    this.ctx.lineTo(p.x - (p.len * 0.35), p.y - p.len);
                    this.ctx.stroke();
                }
            });
        }

        // Animate Snowflakes
        if (snowZones.length > 0) {
            this.ctx.fillStyle = "rgba(255, 255, 255, 0.85)";

            this.snowParticles.forEach(p => {
                p.y += p.speed;
                p.x += p.drift;

                if (p.y > this.height) {
                    p.y = 0;
                    p.x = Math.random() * this.width;
                }

                const nearSnow = snowZones.some(z => Math.hypot(p.x - z.x, p.y - z.y) < 150);
                if (nearSnow) {
                    this.ctx.beginPath();
                    this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                    this.ctx.fill();
                }
            });
        }
    }

    renderThunderstorms(timestamp) {
        // Storm codes: 95, 96, 99
        const stormCities = this.weatherData.cities.filter(city => {
            const w = this.getCityWeatherAtOffset(city);
            return [95, 96, 99].includes(w.code);
        });

        stormCities.forEach(city => {
            const pos = this.project(city.lat, city.lon);

            // Pulsing dark cloud cell
            const pulse = (Math.sin(timestamp * 0.003) * 0.2) + 0.8;
            this.ctx.fillStyle = "rgba(30, 41, 59, 0.7)";
            this.ctx.beginPath();
            this.ctx.arc(pos.x, pos.y, 45 * pulse, 0, Math.PI * 2);
            this.ctx.fill();

            // Random lightning strike (every 1.5 - 3 seconds)
            if (timestamp - this.lastLightningTime > 1800 && Math.random() < 0.08) {
                this.lastLightningTime = timestamp;
                this.triggerLightning(pos.x, pos.y);
            }
        });

        // Draw active lightning bolts
        this.lightningBolts = this.lightningBolts.filter(bolt => {
            bolt.opacity -= 0.08;
            if (bolt.opacity <= 0) return false;

            this.ctx.strokeStyle = `rgba(255, 255, 255, ${bolt.opacity})`;
            this.ctx.lineWidth = 2;
            this.ctx.shadowColor = "rgba(56, 189, 248, 0.9)";
            this.ctx.shadowBlur = 12;

            this.ctx.beginPath();
            bolt.segments.forEach((pt, i) => {
                if (i === 0) this.ctx.moveTo(pt.x, pt.y);
                else this.ctx.lineTo(pt.x, pt.y);
            });
            this.ctx.stroke();
            this.ctx.shadowBlur = 0;
            return true;
        });
    }

    triggerLightning(originX, originY) {
        const segments = [{ x: originX, y: originY - 30 }];
        let currX = originX;
        let currY = originY - 30;

        for (let i = 0; i < 6; i++) {
            currX += (Math.random() - 0.5) * 28;
            currY += 12 + Math.random() * 10;
            segments.push({ x: currX, y: currY });
        }

        this.lightningBolts.push({
            segments,
            opacity: 1.0
        });
    }

    renderCityPins() {
        this.weatherData.cities.forEach(city => {
            const w = this.getCityWeatherAtOffset(city);
            const pos = this.project(city.lat, city.lon);
            const temp = Math.round(w.temp ?? 60);
            const isSelected = this.selectedCity && this.selectedCity.name === city.name;

            // Pin Glow & Center
            this.ctx.fillStyle = isSelected ? "var(--accent-cyan)" : "#ffffff";
            this.ctx.beginPath();
            this.ctx.arc(pos.x, pos.y, isSelected ? 5.5 : 3.5, 0, Math.PI * 2);
            this.ctx.fill();

            // Temperature Chip Box
            this.ctx.font = "bold 10px monospace";
            const labelText = `${city.name.split(' ')[0]} ${temp}°`;
            const textWidth = this.ctx.measureText(labelText).width;

            this.ctx.fillStyle = isSelected ? "rgba(56, 189, 248, 0.9)" : "rgba(15, 23, 42, 0.85)";
            this.ctx.strokeStyle = isSelected ? "var(--accent-cyan)" : "rgba(255, 255, 255, 0.15)";
            this.ctx.lineWidth = 1;

            const boxX = pos.x - (textWidth / 2) - 4;
            const boxY = pos.y + 7;
            this.ctx.fillRect(boxX, boxY, textWidth + 8, 14);
            this.ctx.strokeRect(boxX, boxY, textWidth + 8, 14);

            this.ctx.fillStyle = isSelected ? "#060911" : "#f8fafc";
            this.ctx.fillText(labelText, boxX + 4, boxY + 10.5);
        });
    }

    handleCanvasClick(x, y) {
        if (!this.weatherData || !this.weatherData.cities) return;

        // Convert click from screen coordinates to map world coordinates
        const worldPos = this.screenToWorld(x, y);

        // Find nearest city
        let closest = null;
        let minDist = 28 / Math.min(1.5, Math.max(0.7, this.zoom)); // Adaptive hit threshold

        this.weatherData.cities.forEach(city => {
            const pos = this.project(city.lat, city.lon);
            const dist = Math.hypot(worldPos.x - pos.x, worldPos.y - pos.y);
            if (dist < minDist) {
                minDist = dist;
                closest = city;
            }
        });

        if (closest) {
            this.selectedCity = closest;
            this.updatePopover(closest);
            this.cityPopover.style.display = 'block';
        } else {
            this.selectedCity = null;
            this.cityPopover.style.display = 'none';
        }
    }

    updatePopover(city) {
        const w = this.getCityWeatherAtOffset(city);
        this.popCityName.innerText = `${city.name} (${city.region})`;
        this.popTemp.innerText = `${Math.round(w.temp ?? 60)}°F`;
        this.popCondition.innerText = this.getWeatherDescription(w.code);
        this.popWind.innerText = `${Math.round(w.windSpeed ?? 0)} mph`;
        this.popPrecip.innerText = `${w.precipProb ?? 0}% chance`;
        this.popHumidity.innerText = `${w.humidity ?? 65}%`;

        // Hourly forecast chips
        if (city.hourly) {
            this.popForecastStrip.innerHTML = city.hourly.map(h => `
                <div class="forecast-chip">
                    <span>+${h.hourOffset}h</span>
                    <strong>${Math.round(h.temp)}°</strong>
                </div>
            `).join('');
        }
    }

    getWeatherDescription(code) {
        const descriptions = {
            0: "Clear Sky",
            1: "Mainly Clear", 2: "Partly Cloudy", 3: "Overcast",
            45: "Foggy", 48: "Rime Fog",
            51: "Light Drizzle", 53: "Drizzle", 55: "Dense Drizzle",
            61: "Slight Rain", 63: "Moderate Rain", 65: "Heavy Rain",
            71: "Slight Snow", 73: "Moderate Snow", 75: "Heavy Snow",
            80: "Rain Showers", 81: "Moderate Showers", 82: "Violent Showers",
            85: "Snow Showers", 86: "Heavy Snow Showers",
            95: "Thunderstorm", 96: "Thunderstorm w/ Hail", 99: "Heavy Severe Storm"
        };
        return descriptions[code] || "Variable Conditions";
    }

    // AI Synoptic Meteorologist
    async handleGenerateSynopsis() {
        if (!this.weatherData || !this.weatherData.cities) return;

        this.btnGenerateSynopsis.disabled = true;
        this.btnGenerateSynopsis.innerText = "Analyzing Fronts...";
        this.deskBody.innerHTML = `<span style="color: var(--accent-cyan);">🎙️ Synthesizing national radar patterns and storm collisions via local AI...</span>`;

        try {
            const citySummaries = this.weatherData.cities.map(c => {
                const w = this.getCityWeatherAtOffset(c);
                return `${c.name} (${c.region}): ${Math.round(w.temp)}°F, ${this.getWeatherDescription(w.code)}, Wind ${Math.round(w.windSpeed)}mph`;
            }).join(' | ');

            const systemPrompt = "You are a charismatic, professional National TV Chief Meteorologist. Provide a lively, 2-to-3 sentence synoptic weather broadcast of what the radar map is currently showing across the US (cold fronts pushing south, jet stream action, rain bands, or heat domes). Mention specific regions. Be crisp, visual, and punchy.";
            const userPrompt = `Current US Station Observations:\n${citySummaries}\n\nDeliver the live broadcast synopsis.`;

            const payload = {
                model: "qwen3.8-27b",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ],
                stream: true,
                temperature: 0.3,
                max_tokens: 250
            };

            const res = await fetch("http://127.0.0.1:8081/v1/chat/completions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let fullText = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                const chunkStr = decoder.decode(value, { stream: true });
                const lines = chunkStr.split("\n");

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed || !trimmed.startsWith("data: ")) continue;
                    const data = trimmed.slice(6);
                    if (data === "[DONE]") break;
                    try {
                        const json = JSON.parse(data);
                        const delta = json.choices?.[0]?.delta?.content || "";
                        if (delta) {
                            fullText += delta;
                            this.deskBody.innerHTML = fullText;
                        }
                    } catch {}
                }
            }

            this.btnGenerateSynopsis.innerText = "Broadcast Synopsis";
        } catch (err) {
            console.error("Synopsis error:", err);
            this.deskBody.innerHTML = `<span style="color: var(--accent-rose);">⚠️ Could not generate broadcast: ${err.message}. Make sure Qwen 27B (:8081) is active.</span>`;
            this.btnGenerateSynopsis.innerText = "Retry Broadcast";
        } finally {
            this.btnGenerateSynopsis.disabled = false;
        }
    }
}

// Launch on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    window.animatedWeather = new AnimatedWeatherCanvas();

    // Automated test hook for visual verification
    if (window.location.search.includes('testAction=zoomPanCity')) {
        setTimeout(() => {
            if (window.animatedWeather) {
                window.animatedWeather.setZoom(1.85, window.animatedWeather.width * 0.48, window.animatedWeather.height * 0.45);
                window.animatedWeather.panX -= 80;
                window.animatedWeather.panY += 30;
                const city = window.animatedWeather.weatherData?.cities?.find(c => c.name === "Chicago");
                if (city) {
                    window.animatedWeather.selectedCity = city;
                    window.animatedWeather.updatePopover(city);
                    window.animatedWeather.cityPopover.style.display = 'block';
                }
            }
        }, 1500);
    }
});
