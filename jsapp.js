// jsapp.js
import { ui } from './jsui.js';
import { gps } from './jsgps.js';
import { speech } from './jsspeech.js';
import { economy } from './jseconomy.js';

window.ui = ui; window.gps = gps; window.speech = speech; window.economy = economy;

const app = {
    brands: ["Renault Trucks", "Mercedes-Benz", "Volvo Trucks", "Scania", "DAF", "MAN", "Iveco", "Ford Trucks"],
    vehicleTypes: ["Voitures", "Camions", "Tracteurs", "Motos"],
    
    playerXP: parseInt(localStorage.getItem('playerXP')) || 0,
    playerPrestige: parseInt(localStorage.getItem('playerPrestige')) || 0,
    gegeCoins: parseFloat(localStorage.getItem('gegeCoins')) || 0,
    comboCount: 0, comboMultiplier: 1, comboTimer: null, lastItemCounted: null,
    
    truckCounters: {}, vehicleCounters: {},
    truckHistory: [], carHistory: [],
    truckSeconds: parseInt(localStorage.getItem('truckChronoSec')) || 0,
    carSeconds: parseInt(localStorage.getItem('carChronoSec')) || 0,
    isTruckRunning: localStorage.getItem('truckChronoRun') === 'true',
    isCarRunning: localStorage.getItem('carChronoRun') === 'true',
    truckInterval: null, carInterval: null,
    liveTruckDistance: parseFloat(localStorage.getItem('liveTruckDist')) || 0,
    liveCarDistance: parseFloat(localStorage.getItem('liveCarDist')) || 0,
    wakeLock: null, 

    init() {
        try { this.truckCounters = JSON.parse(localStorage.getItem('truckCounters')) || {}; } catch(e) { this.truckCounters = {}; }
        try { this.vehicleCounters = JSON.parse(localStorage.getItem('vehicleCounters')) || {}; } catch(e) { this.vehicleCounters = {}; }
        try { this.truckHistory = JSON.parse(localStorage.getItem('truckHistory')) || []; } catch(e) { this.truckHistory = []; }
        try { this.carHistory = JSON.parse(localStorage.getItem('carHistory')) || []; } catch(e) { this.carHistory = []; }
        
        if(Object.keys(this.truckCounters).length === 0) this.brands.forEach(b => this.truckCounters[b] = { fr: 0, etr: 0 });
        if(Object.keys(this.vehicleCounters).length === 0) this.vehicleTypes.forEach(v => this.vehicleCounters[v] = 0);

        this.updateGegeCoinsDisplay();
        this.updateProfilHeader();
        
        if (this.isTruckRunning) { this.isTruckRunning = false; this.toggleTruckChrono(); } else this.updateTruckChronoDisp();
        if (this.isCarRunning) { this.isCarRunning = false; this.toggleCarChrono(); } else this.updateCarChronoDisp();
        
        this.displayGoals(); 
        this.renderTrucks();
        this.renderCars();
        this.renderKmStats();

        this.requestWakeLock();
        document.addEventListener('visibilitychange', async () => {
            if (this.wakeLock !== null && document.visibilityState === 'visible') this.requestWakeLock();
        });
    },

    async requestWakeLock() {
        try {
            if ('wakeLock' in navigator) {
                this.wakeLock = await navigator.wakeLock.request('screen');
                let wls = document.getElementById('wake-lock-status');
                if(wls) wls.innerText = "☀️ Écran OK";
            }
        } catch (e) {
            console.warn("Wake Lock refusé", e);
        }
    },

    getWeekNumber(d) {
        d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay()||7));
        let yearStart = new Date(Date.UTC(d.getUTCFullYear(),0,1));
        return d.getUTCFullYear() + "-W" + Math.ceil((((d - yearStart) / 86400000) + 1)/7);
    },

    initGoals() {
        let today = new Date().toLocaleDateString('fr-FR');
        let thisWeek = this.getWeekNumber(new Date());
        let goals; try { goals = JSON.parse(localStorage.getItem('gegeGoals')); } catch(e) { goals = null; }

        if (!goals || !goals.daily || typeof goals.daily.truck === 'undefined') goals = { dailyDate: "", weeklyDate: "", daily: {}, weekly: {} };

        if (goals.dailyDate !== today) {
            goals.dailyDate = today;
            goals.daily = {
                truck: { brand: this.brands[Math.floor(Math.random() * this.brands.length)], target: Math.floor(Math.random() * 100) + 50, current: 0, achieved: false },
                car: { type: this.vehicleTypes.filter(v=>v!=="Camions")[Math.floor(Math.random() * 3)], target: Math.floor(Math.random() * 200) + 100, current: 0, achieved: false }
            };
        }

        if (goals.weeklyDate !== thisWeek) {
            goals.weeklyDate = thisWeek;
            goals.weekly = {
                truck: { brand: this.brands[Math.floor(Math.random() * this.brands.length)], target: Math.floor(Math.random() * 800) + 400, current: 0, achieved: false },
                car: { type: this.vehicleTypes.filter(v=>v!=="Camions")[Math.floor(Math.random() * 3)], target: Math.floor(Math.random() * 1500) + 800, current: 0, achieved: false }
            };
        }
        localStorage.setItem('gegeGoals', JSON.stringify(goals));
        return goals;
    },

    displayGoals() {
        let g = this.initGoals();
        let tDaily = document.getElementById('truck-daily-goal-text');
        if (tDaily) tDaily.innerHTML = g.daily.truck.achieved ? `<s>${g.daily.truck.target} ${g.daily.truck.brand}</s> ✅ (+200🪙)` : `${g.daily.truck.target} ${g.daily.truck.brand} (${g.daily.truck.current}/${g.daily.truck.target})`;
        
        let tWeekly = document.getElementById('truck-weekly-goal-text');
        if (tWeekly) tWeekly.innerHTML = g.weekly.truck.achieved ? `<s>${g.weekly.truck.target} ${g.weekly.truck.brand}</s> ✅ (+1500🪙)` : `${g.weekly.truck.target} ${g.weekly.truck.brand} (${g.weekly.truck.current}/${g.weekly.truck.target})`;
        
        let cDaily = document.getElementById('car-daily-goal-text');
        if (cDaily) cDaily.innerHTML = g.daily.car.achieved ? `<s>${g.daily.car.target} ${g.daily.car.type}</s> ✅ (+200🪙)` : `${g.daily.car.target} ${g.daily.car.type} (${g.daily.car.current}/${g.daily.car.target})`;
        
        let cWeekly = document.getElementById('car-weekly-goal-text');
        if (cWeekly) cWeekly.innerHTML = g.weekly.car.achieved ? `<s>${g.weekly.car.target} ${g.weekly.car.type}</s> ✅ (+1500🪙)` : `${g.weekly.car.target} ${g.weekly.car.type} (${g.weekly.car.current}/${g.weekly.car.target})`;
    },

    progressGoals(itemType, category) {
        let g = this.initGoals(); let updated = false;
        if (category === 'truck') {
            if (!g.daily.truck.achieved && g.daily.truck.brand === itemType) { g.daily.truck.current++; if (g.daily.truck.current >= g.daily.truck.target) { g.daily.truck.achieved = true; this.updateGegeCoins(200); this.addXP(300); if(window.ui) window.ui.showToast("🎉 Mission Extrême Camion accomplie !"); } updated = true; }
            if (!g.weekly.truck.achieved && g.weekly.truck.brand === itemType) { g.weekly.truck.current++; if (g.weekly.truck.current >= g.weekly.truck.target) { g.weekly.truck.achieved = true; this.updateGegeCoins(1500); this.addXP(1000); if(window.ui) window.ui.showToast("🏆 Défi Densité Camion accompli !"); } updated = true; }
        } else {
            if (!g.daily.car.achieved && g.daily.car.type === itemType) { g.daily.car.current++; if (g.daily.car.current >= g.daily.car.target) { g.daily.car.achieved = true; this.updateGegeCoins(200); this.addXP(300); if(window.ui) window.ui.showToast("🎉 Mission Extrême Véhicule accomplie !"); } updated = true; }
            if (!g.weekly.car.achieved && g.weekly.car.type === itemType) { g.weekly.car.current++; if (g.weekly.car.current >= g.weekly.car.target) { g.weekly.car.achieved = true; this.updateGegeCoins(1500); this.addXP(1000); if(window.ui) window.ui.showToast("🏆 Défi Densité Véhicule accompli !"); } updated = true; }
        }
        if (updated) { localStorage.setItem('gegeGoals', JSON.stringify(g)); this.displayGoals(); }
    },

    updateGegeCoinsDisplay() { let d = document.getElementById('gege-coins-display'); if(d) d.innerText = Math.floor(this.gegeCoins); },
    updateGegeCoins(amount) {
        if (amount > 0) amount = amount * this.getPrestigeMultiplier() * window.gps.weatherMultiplier;
        this.gegeCoins += amount; if(this.gegeCoins < 0) this.gegeCoins = 0;
        localStorage.setItem('gegeCoins', this.gegeCoins); this.updateGegeCoinsDisplay();
        if(window.ui && window.ui.activeTab === 'store') window.economy.renderStoreUI();
    },

    getPrestigeMultiplier() { return 1 + (this.playerPrestige * 0.1); },
    getPlayerLevel(xp) { return Math.floor(Math.sqrt(xp / 100)) + 1; },

    updateProfilHeader() {
        let level = this.getPlayerLevel(this.playerXP);
        let badge = document.getElementById('player-level-badge');
        let stars = "⭐".repeat(Math.min(this.playerPrestige, 5)); 
        let btnPrestige = document.getElementById('btn-prestige');
        
        let xpLevelActuel = Math.pow(level - 1, 2) * 100;
        let xpNiveauSuivant = Math.pow(level, 2) * 100;
        let xpProgress = this.playerXP - xpLevelActuel;
        let xpRequis = xpNiveauSuivant - xpLevelActuel;
        
        if(badge) badge.innerHTML = `Lvl ${level} <span style="color:#f1c40f;">${stars}</span>`;
        
        let pLevel = document.getElementById('profil-level');
        if(pLevel) pLevel.innerText = `Niveau ${level}`;
        
        let pXpText = document.getElementById('profil-xp-text');
        if(pXpText) pXpText.innerText = `${Math.floor(xpProgress)} / ${xpRequis} XP`;
        
        let pXpBar = document.getElementById('profil-xp-bar');
        if(pXpBar) { pXpBar.value = xpProgress; pXpBar.max = xpRequis; }

        let pTitle = document.getElementById('player-title');
        let titles = ["Apprenti Gégé", "L'Œil de Lynx", "Le Routier Sympa", "As du Volant", "Gégé Suprême"];
        let currentTitleIndex = Math.min(titles.length - 1, Math.floor((level - 1) / 5));
        if(pTitle) pTitle.innerText = titles[currentTitleIndex];

        if(level >= 50 && btnPrestige) {
            btnPrestige.style.display = 'block';
        } else if (btnPrestige) {
            btnPrestige.style.display = 'none';
        }
    },

    addXP(amount) {
        let oldLevel = this.getPlayerLevel(this.playerXP);
        this.playerXP += (amount * this.comboMultiplier * window.gps.weatherMultiplier);
        localStorage.setItem('playerXP', this.playerXP);
        let newLevel = this.getPlayerLevel(this.playerXP);
        if (newLevel > oldLevel && window.ui) { window.ui.triggerHapticFeedback('success'); window.ui.showToast(`🎉 NIVEAU SUPÉRIEUR : Niveau ${newLevel} !`); }
        this.updateProfilHeader();
        if(window.ui && window.ui.activeTab === 'profil') this.renderProfilUI();
    },

    triggerPrestige() {
        let level = this.getPlayerLevel(this.playerXP);
        if (level >= 50 && confirm("⚠️ Passer Prestige ? Tu vas retomber Niveau 1, mais tu gagneras +10% de pièces !")) {
            this.playerPrestige++; localStorage.setItem('playerPrestige', this.playerPrestige);
            this.playerXP = 0; localStorage.setItem('playerXP', this.playerXP);
            if(window.ui) { window.ui.showToast("🌟 PRESTIGE ATTEINT !"); window.ui.triggerHapticFeedback('success'); }
            this.updateProfilHeader();
            if(window.ui && window.ui.activeTab === 'profil') this.renderProfilUI();
        }
    },

    handleCombo(itemType) {
        if (this.lastItemCounted === itemType) { this.comboCount++; } else { this.comboCount = 1; this.lastItemCounted = itemType; }
        clearTimeout(this.comboTimer); let comboDiv = document.getElementById('combo-container');
        if (this.comboCount >= 3) {
            this.comboMultiplier = Math.min(5, Math.floor(this.comboCount / 3) + 1);
            let cm = document.getElementById('combo-multiplier'); if(cm) cm.innerText = this.comboMultiplier;
            if(comboDiv) comboDiv.style.display = 'block';
            if(window.ui) window.ui.triggerHapticFeedback('success'); 
        } else { this.comboMultiplier = 1; if(comboDiv) comboDiv.style.display = 'none'; }
        this.comboTimer = setTimeout(() => { this.comboCount = 0; this.comboMultiplier = 1; if(comboDiv) comboDiv.style.display = 'none'; this.lastItemCounted = null; }, 5000); 
    },

    formatTime(totalSec) {
        let h = Math.floor(totalSec / 3600).toString().padStart(2, '0');
        let m = Math.floor((totalSec % 3600) / 60).toString().padStart(2, '0');
        let s = (totalSec % 60).toString().padStart(2, '0');
        return `${h}:${m}:${s}`;
    },

    updateTruckChronoDisp() { 
        let elTime = document.getElementById('truck-chrono'), elDist = document.getElementById('truck-dist');
        if(elTime) elTime.innerText = `⏱️ ${this.formatTime(this.truckSeconds)}`; 
        if(elDist) elDist.innerText = `📍 ${this.liveTruckDistance.toFixed(2)} km`; 
    },
    updateCarChronoDisp() { 
        let cc = document.getElementById('car-chrono'), cd = document.getElementById('car-dist');
        if(cc) cc.innerText = `⏱️ ${this.formatTime(this.carSeconds)}`; 
        if(cd) cd.innerText = `📍 ${this.liveCarDistance.toFixed(2)} km`; 
    },

    toggleTruckChrono() {
        this.isTruckRunning = !this.isTruckRunning; localStorage.setItem('truckChronoRun', this.isTruckRunning);
        const btn = document.getElementById('btn-truck-chrono'); if(!btn) return;
        if (this.isTruckRunning) { 
            btn.innerText = "⏸️ Pause"; btn.classList.add('running'); 
            this.truckInterval = setInterval(() => { this.truckSeconds++; localStorage.setItem('truckChronoSec', this.truckSeconds); this.updateTruckChronoDisp(); }, 1000); 
        } else { btn.innerText = "▶️ Start"; btn.classList.remove('running'); clearInterval(this.truckInterval); }
        if (document.getElementById('minimal-mode-ui').style.display !== 'none') this.renderMinimalGrid();
    },

    toggleCarChrono() {
        this.isCarRunning = !this.isCarRunning; localStorage.setItem('carChronoRun', this.isCarRunning);
        const btn = document.getElementById('btn-car-chrono'); if(!btn) return;
        if (this.isCarRunning) { 
            btn.innerText = "⏸️ Pause"; btn.classList.add('running'); 
            this.carInterval = setInterval(() => { this.carSeconds++; localStorage.setItem('carChronoSec', this.carSeconds); this.updateCarChronoDisp(); }, 1000); 
        } else { btn.innerText = "▶️ Start"; btn.classList.remove('running'); clearInterval(this.carInterval); }
        if (document.getElementById('minimal-mode-ui').style.display !== 'none') this.renderMinimalGrid();
    },

    updateTruck(e, brand, type, amount) {
        if (!this.isTruckRunning) { alert("Lance le chrono Camions d'abord ! ⏱️"); return; }
        if (!this.truckCounters[brand]) this.truckCounters[brand] = { fr: 0, etr: 0 };
        
        if (this.truckCounters[brand][type] + amount >= 0) {
            if (amount > 0) {
                this.truckCounters[brand][type] += amount;
                this.handleCombo(brand);
                this.progressGoals(brand, 'truck');
                window.economy.processEconomy(brand, 1); this.addXP(10); 
                window.economy.checkDividends(this.liveTruckDistance + this.liveCarDistance); 
                
                let histItem = { brand: brand, type: type, lat: window.gps.currentPos.lat, lon: window.gps.currentPos.lon, chronoTime: this.formatTime(this.truckSeconds), timestamp: new Date().getTime() };
                this.truckHistory.push(histItem);
                
                if(window.ui && e) { window.ui.triggerHapticFeedback('truck'); window.ui.showClickParticle(e, `+1 (x${this.comboMultiplier})`); }
                localStorage.setItem('truckCounters', JSON.stringify(this.truckCounters)); localStorage.setItem('truckHistory', JSON.stringify(this.truckHistory));
                this.renderTrucks(); this.renderKmStats();
            } else if (amount < 0) {
                for (let i = this.truckHistory.length - 1; i >= 0; i--) {
                    if (this.truckHistory[i].brand === brand && this.truckHistory[i].type === type) {
                        this.deleteTruckHistoryItem(i);
                        return;
                    }
                }
            }
        }
    },

    updateVehicle(e, type, amount) {
        if (!this.isCarRunning) { alert("Lance le chrono Véhicules d'abord ! ⏱️"); return; }
        if (typeof this.vehicleCounters[type] === 'undefined') this.vehicleCounters[type] = 0;
        
        if (this.vehicleCounters[type] + amount >= 0) {
            if (amount > 0) {
                this.vehicleCounters[type] += amount; 
                this.handleCombo(type); 
                this.progressGoals(type, 'car'); 
                window.economy.processEconomy(type, 1); this.addXP(10);
                window.economy.checkDividends(this.liveTruckDistance + this.liveCarDistance); 

                let histItem = { type: type, lat: window.gps.currentPos.lat, lon: window.gps.currentPos.lon, chronoTime: this.formatTime(this.carSeconds), timestamp: new Date().getTime() };
                this.carHistory.push(histItem);
                
                let hapticType = type === 'Motos' ? 'moto' : (type === 'Tracteurs' ? 'tractor' : 'car');
                if(window.ui && e) { window.ui.triggerHapticFeedback(hapticType); window.ui.showClickParticle(e, `+1 (x${this.comboMultiplier})`, '#e74c3c'); }
                localStorage.setItem('vehicleCounters', JSON.stringify(this.vehicleCounters)); localStorage.setItem('carHistory', JSON.stringify(this.carHistory));
                this.renderCars(); this.renderKmStats();
            } else if (amount < 0) {
                for (let i = this.carHistory.length - 1; i >= 0; i--) {
                    if (this.carHistory[i].type === type) {
                        this.deleteCarHistoryItem(i);
                        return;
                    }
                }
            }
        }
    },

    deleteTruckHistoryItem(index) {
        let item = this.truckHistory[index];
        if (this.truckCounters[item.brand] && this.truckCounters[item.brand][item.type] > 0) this.truckCounters[item.brand][item.type]--;
        this.truckHistory.splice(index, 1);
        localStorage.setItem('truckCounters', JSON.stringify(this.truckCounters)); localStorage.setItem('truckHistory', JSON.stringify(this.truckHistory));
        window.economy.processEconomy(item.brand, -1);
        if(window.ui) { window.ui.triggerHapticFeedback('error'); window.ui.showToast("❌ Camion supprimé"); }
        this.renderTrucks(); this.renderKmStats();
        if (document.getElementById('truck-stats-view').style.display !== 'none') this.renderAdvancedStats('trucks');
    },

    deleteCarHistoryItem(index) {
        let item = this.carHistory[index];
        if (this.vehicleCounters[item.type] > 0) this.vehicleCounters[item.type]--;
        this.carHistory.splice(index, 1);
        localStorage.setItem('vehicleCounters', JSON.stringify(this.vehicleCounters)); localStorage.setItem('carHistory', JSON.stringify(this.carHistory));
        window.economy.processEconomy(item.type, -1);
        if(window.ui) { window.ui.triggerHapticFeedback('error'); window.ui.showToast("❌ Véhicule supprimé"); }
        this.renderCars(); this.renderKmStats();
        if (document.getElementById('car-stats-view').style.display !== 'none') this.renderAdvancedStats('cars');
    },

    undoLast() {
        if(window.ui && window.ui.activeTab === 'trucks' && this.truckHistory.length > 0) { 
            this.deleteTruckHistoryItem(this.truckHistory.length - 1);
        } else if(window.ui && window.ui.activeTab === 'cars' && this.carHistory.length > 0) { 
            this.deleteCarHistoryItem(this.carHistory.length - 1);
        } else if(window.ui) { window.ui.showToast("Rien à annuler !"); }
    },

    resetTrucksData() {
        this.brands.forEach(b => { this.truckCounters[b] = { fr: 0, etr: 0 }; }); this.truckHistory = []; this.truckSeconds = 0; this.liveTruckDistance = 0;
        localStorage.setItem('truckCounters', JSON.stringify(this.truckCounters)); localStorage.setItem('truckHistory', JSON.stringify([])); localStorage.setItem('truckChronoSec', 0); localStorage.setItem('liveTruckDist', 0);
        this.updateTruckChronoDisp(); this.renderTrucks(); this.renderKmStats();
    },
    stopTruckSession() {
        if (this.isTruckRunning) this.toggleTruckChrono(); 
        if (this.truckSeconds === 0 && this.truckHistory.length === 0) { this.resetTrucksData(); return; }
        if (confirm("⏹️ Trajet terminé ! Veux-tu enregistrer cette session ?")) { this.saveSession('trucks'); } 
        else if (confirm("⚠️ La session sera effacée. Confirmer ?")) this.resetTrucksData();
    },

    resetCarsData() {
        this.vehicleTypes.forEach(v => this.vehicleCounters[v] = 0); this.carHistory = []; this.carSeconds = 0; this.liveCarDistance = 0;
        localStorage.setItem('vehicleCounters', JSON.stringify(this.vehicleCounters)); localStorage.setItem('carHistory', JSON.stringify([])); localStorage.setItem('carChronoSec', 0); localStorage.setItem('liveCarDist', 0);
        this.updateCarChronoDisp(); this.renderCars(); this.renderKmStats();
    },
    stopCarSession() {
        if (this.isCarRunning) this.toggleCarChrono(); 
        if (this.carSeconds === 0 && this.carHistory.length === 0) { this.resetCarsData(); return; }
        if (confirm("⏹️ Trajet terminé ! Veux-tu enregistrer cette session ?")) { this.saveSession('cars'); } 
        else if (confirm("⚠️ La session sera effacée. Confirmer ?")) this.resetCarsData();
    },

    saveSession(type) {
        let dateStr = new Date().toLocaleString('fr-FR');
        if (type === 'trucks') {
            let sessions = []; try { sessions = JSON.parse(localStorage.getItem('truckSessions')) || []; } catch(e){}
            sessions.push({ date: dateStr, duration: this.formatTime(this.truckSeconds), distance: this.liveTruckDistance.toFixed(2), history: this.truckHistory });
            localStorage.setItem('truckSessions', JSON.stringify(sessions)); this.resetTrucksData(); if(window.ui) window.ui.showToast("💾 Session sauvegardée !");
        } else if (type === 'cars') {
            let sessions = []; try { sessions = JSON.parse(localStorage.getItem('carSessions')) || []; } catch(e){}
            sessions.push({ date: dateStr, duration: this.formatTime(this.carSeconds), distance: this.liveCarDistance.toFixed(2), history: this.carHistory });
            localStorage.setItem('carSessions', JSON.stringify(sessions)); this.resetCarsData(); if(window.ui) window.ui.showToast("💾 Session sauvegardée !");
        }
    },

    resetTrucks() { if (confirm("⚠️ Tout effacer ? Irréversible !")) { localStorage.removeItem('truckSessions'); this.resetTrucksData(); } },
    resetCars() { if (confirm("⚠️ Tout effacer ? Irréversible !")) { localStorage.removeItem('carSessions'); this.resetCarsData(); } },

    shareScore(type) {
        let title = type === 'trucks' ? 'Rapport Camions 🚛' : 'Rapport Véhicules 🚗';
        let dist = type === 'trucks' ? this.liveTruckDistance : this.liveCarDistance;
        let chrono = type === 'trucks' ? this.formatTime(this.truckSeconds) : this.formatTime(this.carSeconds);
        let items = type === 'trucks' ? this.truckHistory.length : this.carHistory.length;
        let text = `🔥 Je viens de rouler ${dist.toFixed(2)} km avec "Compteurs Gégé" !\n\n⏱️ Temps: ${chrono}\n👀 Observés: ${items} ${type === 'trucks' ? 'camions' : 'véhicules'}\n🎖️ Mon Niveau: ${this.getPlayerLevel(this.playerXP)}\n\nPeux-tu battre mon score sur la route ? 🛣️💨`;
        if (navigator.share) { navigator.share({ title: title, text: text }).catch(console.error); } 
        else { navigator.clipboard.writeText(text); if(window.ui) window.ui.showToast("📋 Score copié dans le presse-papier !"); }
    },

    downloadCSV(csvContent, filename) {
        const blob = new Blob(["\ufeff", csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a"); const url = URL.createObjectURL(blob);
        link.setAttribute("href", url); link.setAttribute("download", filename); link.style.visibility = 'hidden';
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
    },
    exportAllTrucksCSV() {
        let sessions = []; try { sessions = JSON.parse(localStorage.getItem('truckSessions')) || []; } catch(e){}
        if (sessions.length === 0) { if(window.ui) window.ui.showToast("Aucune session à exporter !"); return; }
        let csv = "Session_Date;Session_Duree;Session_Distance_km;Marque;Origine;Lat;Lon\n";
        sessions.forEach(s => { if(s.history) s.history.forEach((h) => { csv += `${s.date||''};${s.duration||''};${s.distance||0};${h.brand||''};${h.type === 'fr' ? 'FR' : 'ETR'};${h.lat||''};${h.lon||''}\n`; }); });
        this.downloadCSV(csv, "Toutes_Sessions_Camions.csv");
    },
    exportAllCarsCSV() {
        let sessions = []; try { sessions = JSON.parse(localStorage.getItem('carSessions')) || []; } catch(e){}
        if (sessions.length === 0) { if(window.ui) window.ui.showToast("Aucune session à exporter !"); return; }
        let csv = "Session_Date;Session_Duree;Session_Distance_km;Type_Vehicule;Lat;Lon\n";
        sessions.forEach(s => { if(s.history) s.history.forEach((h) => { csv += `${s.date||''};${s.duration||''};${s.distance||0};${h.type||''};${h.lat||''};${h.lon||''}\n`; }); });
        this.downloadCSV(csv, "Toutes_Sessions_Vehicules.csv");
    },
    exportSaveFile() {
        const data = JSON.stringify(localStorage); const blob = new Blob([data], { type: "application/json" });
        const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `Gege_Sauvegarde_${new Date().toISOString().slice(0,10)}.gege`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a); if(window.ui) window.ui.showToast("💾 Sauvegarde exportée avec succès !");
    },
    importSaveFile(event) {
        const file = event.target.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const data = JSON.parse(e.target.result);
                if (confirm("⚠️ Attention : L'importation va écraser ta progression actuelle. Continuer ?")) {
                    localStorage.clear(); for (let key in data) { localStorage.setItem(key, data[key]); }
                    alert("✅ Sauvegarde restaurée ! Redémarrage..."); location.reload();
                }
            } catch (err) { alert("❌ Fichier invalide ou corrompu !"); }
        }; reader.readAsText(file);
    },

    renderTrucks() {
        const container = document.getElementById('truck-container'); if(!container) return;
        container.innerHTML = '';
        let grandTotal = 0, totalFr = 0, totalEtr = 0, maxScore = 0, leader = "Aucune";

        this.brands.forEach(brand => {
            let fr = this.truckCounters[brand] ? this.truckCounters[brand].fr : 0; 
            let etr = this.truckCounters[brand] ? this.truckCounters[brand].etr : 0;
            let tot = fr + etr;
            grandTotal += tot; totalFr += fr; totalEtr += etr;
            if (tot > maxScore) { maxScore = tot; leader = brand; }
            
            container.innerHTML += `<div class="brand-card"><div class="brand-name">${brand}</div><div class="counter-section"><span class="flag">🇫🇷</span><button class="btn-corr" onclick="window.app.updateTruck(event, '${brand}', 'fr', -1)">-</button><span class="score">${fr}</span><button class="btn-add btn-add-fr" onclick="window.app.updateTruck(event, '${brand}', 'fr', 1)">+</button></div><div class="counter-section"><span class="flag">🌍</span><button class="btn-corr" onclick="window.app.updateTruck(event, '${brand}', 'etr', -1)">-</button><span class="score">${etr}</span><button class="btn-add btn-add-etr" onclick="window.app.updateTruck(event, '${brand}', 'etr', 1)">+</button></div></div>`;
        });

        let gtEl = document.getElementById('grand-total'); if(gtEl) gtEl.innerText = grandTotal; 
        let lnEl = document.getElementById('leader-name'); if(lnEl) lnEl.innerText = maxScore > 0 ? `${leader} (${maxScore})` : "Aucune";
        
        let pctFr = grandTotal === 0 ? 50 : Math.round((totalFr / grandTotal) * 100);
        let barFr = document.getElementById('bar-fr'); if(barFr) { barFr.style.width = pctFr + '%'; barFr.innerText = grandTotal > 0 ? `🇫🇷 ${pctFr}%` : ''; }
        let barEtr = document.getElementById('bar-etr'); if(barEtr) { barEtr.style.width = (100 - pctFr) + '%'; barEtr.innerText = grandTotal > 0 ? `🌍 ${100 - pctFr}%` : ''; }
    },

    renderCars() {
        const container = document.getElementById('car-container'); if(!container) return;
        container.innerHTML = ''; 
        let grandTotal = 0; 
        this.vehicleTypes.forEach(v => grandTotal += (this.vehicleCounters[v] || 0)); 
        let cgt = document.getElementById('car-grand-total'); if(cgt) cgt.innerText = grandTotal;

        this.vehicleTypes.forEach(v => {
            let pct = grandTotal === 0 ? 25 : Math.round(((this.vehicleCounters[v]||0) / grandTotal) * 100); 
            let bar = document.getElementById(`bar-${v.toLowerCase()}`);
            if (bar) { bar.style.width = pct + '%'; bar.innerText = (grandTotal > 0 && this.vehicleCounters[v] > 0) ? `${pct}%` : ''; }
        });

        const icons = { Voitures: "🚗", Camions: "🚛", Tracteurs: "🚜", Motos: "🏍️" };
        this.vehicleTypes.forEach(v => {
            let score = this.vehicleCounters[v] || 0;
            container.innerHTML += `<div class="vehicle-card"><div class="vehicle-name">${icons[v]} ${v}</div><div class="vehicle-controls"><button class="btn-corr" onclick="window.app.updateVehicle(event, '${v}', -1)">-</button><span class="vehicle-score">${score}</span><button class="btn-add btn-add-fr" onclick="window.app.updateVehicle(event, '${v}', 1)">+</button></div></div>`;
        });
    },

    renderKmStats() {
        let tContainer = document.getElementById('truck-km-list');
        if (tContainer) {
            if (this.liveTruckDistance > 0) {
                let html = `<div class="km-stat-card" style="border-color: #f39c12;"><span class="km-stat-title">Global</span><span class="km-stat-value">${(this.truckHistory.length / this.liveTruckDistance).toFixed(1)} /km</span></div>`;
                
                this.brands.forEach(brand => {
                    let count = this.truckCounters[brand] ? (this.truckCounters[brand].fr + this.truckCounters[brand].etr) : 0;
                    if (count > 0) {
                        html += `<div class="km-stat-card"><span class="km-stat-title">${brand}</span><span class="km-stat-value">${(count / this.liveTruckDistance).toFixed(1)} /km</span></div>`;
                    }
                });
                tContainer.innerHTML = html;
            } else {
                tContainer.innerHTML = '<span style="color:#7f8c8d; font-size: 0.9em; grid-column: 1 / -1;">Roule un peu pour voir les stats détaillées... 🚚💨</span>';
            }
        }

        let cContainer = document.getElementById('car-km-list');
        if (cContainer) {
            if (this.liveCarDistance > 0) {
                let html = `<div class="km-stat-card" style="border-color: #f39c12;"><span class="km-stat-title">Global</span><span class="km-stat-value">${(this.carHistory.length / this.liveCarDistance).toFixed(1)} /km</span></div>`;
                
                this.vehicleTypes.forEach(v => {
                    let count = this.vehicleCounters[v] || 0;
                    if (count > 0) {
                        html += `<div class="km-stat-card"><span class="km-stat-title">${v}</span><span class="km-stat-value">${(count / this.liveCarDistance).toFixed(1)} /km</span></div>`;
                    }
                });
                cContainer.innerHTML = html;
            } else {
                 cContainer.innerHTML = '<span style="color:#7f8c8d; font-size: 0.9em; grid-column: 1 / -1;">Roule un peu pour voir les stats détaillées... 🚗💨</span>';
            }
        }
    },

    // 🌟 NOUVEAU : Fonction pour générer la vue Conduite Minimale
    renderMinimalGrid() {
        const grid = document.getElementById('minimal-grid');
        if (!grid) return;
        grid.innerHTML = '';
        
        if (this.isTruckRunning) {
            this.brands.forEach(brand => {
                grid.innerHTML += `
                    <button class="minimal-btn" onclick="window.app.updateTruck(event, '${brand}', 'fr', 1)" style="background-color: #2980b9;">
                        ${brand} 🇫🇷
                    </button>
                    <button class="minimal-btn" onclick="window.app.updateTruck(event, '${brand}', 'etr', 1)" style="background-color: #e67e22;">
                        ${brand} 🌍
                    </button>
                `;
            });
        } else if (this.isCarRunning) {
            const icons = { Voitures: "🚗", Camions: "🚛", Tracteurs: "🚜", Motos: "🏍️" };
            this.vehicleTypes.forEach(v => {
                grid.innerHTML += `
                    <button class="minimal-btn" onclick="window.app.updateVehicle(event, '${v}', 1)" style="font-size: 3em;">
                        ${icons[v]}<br><span style="font-size: 0.3em; color: white;">${v}</span>
                    </button>
                `;
            });
        } else {
            grid.innerHTML = '<div style="color:white; font-size: 1.5em; text-align:center; grid-column: span 2; padding: 50px;">Lance le Chrono Camion ou Véhicule d\'abord ! ⏱️</div>';
        }
    },

    // 🌟 NOUVEAU : Fonction pour construire l'onglet Profil avec succès et stats !
    renderProfilUI() {
        let titlesContainer = document.getElementById('titles-container');
        let hofList = document.getElementById('hall-of-fame-list');
        let achContainer = document.getElementById('achievements-container');
        
        // 1. Les titres débloqués en fonction du niveau
        if(titlesContainer) {
            let titles = ["Apprenti Gégé", "L'Œil de Lynx", "Le Routier Sympa", "As du Volant", "Gégé Suprême", "Le Compteur Fou"];
            let unlockedTitles = titles.slice(0, Math.min(titles.length, Math.floor((this.getPlayerLevel(this.playerXP) - 1) / 5) + 1));
            titlesContainer.innerHTML = unlockedTitles.map(t => `<span style="background: #34495e; color: white; padding: 6px 12px; border-radius: 15px; font-size: 0.9em; box-shadow: 0 1px 2px var(--shadow);">${t} 🏆</span>`).join('');
        }

        // 2. Le Hall Of Fame (Records Max)
        if(hofList) {
            let maxTrucks = 0, maxCars = 0, maxDist = Math.max(this.liveTruckDistance, this.liveCarDistance);
            let tSessions = JSON.parse(localStorage.getItem('truckSessions')) || [];
            let cSessions = JSON.parse(localStorage.getItem('carSessions')) || [];
            
            tSessions.forEach(s => { if(s.history && s.history.length > maxTrucks) maxTrucks = s.history.length; if(s.distance > maxDist) maxDist = parseFloat(s.distance); });
            cSessions.forEach(s => { if(s.history && s.history.length > maxCars) maxCars = s.history.length; if(s.distance > maxDist) maxDist = parseFloat(s.distance); });

            hofList.innerHTML = `
                <li style="border-bottom: 1px solid var(--border-color); padding: 5px 0;">🚛 Camions max en 1 session : <strong style="color: #27ae60;">${maxTrucks}</strong></li>
                <li style="border-bottom: 1px solid var(--border-color); padding: 5px 0;">🚗 Véhicules max en 1 session : <strong style="color: #27ae60;">${maxCars}</strong></li>
                <li style="padding: 5px 0;">🛣️ Plus longue distance : <strong style="color: #2980b9;">${maxDist.toFixed(2)} km</strong></li>
            `;
        }

        // 3. Les Succès
        if(achContainer) {
            let lvl = this.getPlayerLevel(this.playerXP);
            let achievements = [
                { name: "Premier Sang 🩸", desc: "Compter 1 véhicule ou camion", unlocked: this.carHistory.length > 0 || this.truckHistory.length > 0 },
                { name: "Plein aux As 💰", desc: "Avoir 1000 Gégé Coins", unlocked: this.gegeCoins >= 1000 },
                { name: "Marathonien 🏃", desc: "Faire une session de 10km", unlocked: this.liveTruckDistance >= 10 || this.liveCarDistance >= 10 },
                { name: "Vétéran 🎖️", desc: "Atteindre le niveau 10", unlocked: lvl >= 10 },
                { name: "L'Acheteur Compulsif 🛒", desc: "Acheter un objet", unlocked: window.economy.inventory.themes.length > 1 || window.economy.inventory.neon.length > 1 }
            ];
            
            achContainer.innerHTML = achievements.map(a => `
                <div class="store-item" style="opacity: ${a.unlocked ? 1 : 0.6}; border-left: 4px solid ${a.unlocked ? '#27ae60' : 'var(--border-color)'};">
                    <div class="store-item-info">
                        <span class="store-item-title">${a.unlocked ? '✅' : '🔒'} ${a.name}</span>
                        <span class="store-item-desc">${a.desc}</span>
                    </div>
                </div>
            `).join('');
        }
    },

    // 🌟 MIS A JOUR : Fonction pour les Stats Avancées avec calcul du temps !
    renderAdvancedStats(type) {
        let historyContainer = document.getElementById(type === 'trucks' ? 'truck-history-container' : 'car-history-container');
        let sessionsContainer = document.getElementById(type === 'trucks' ? 'truck-sessions-container' : 'car-sessions-container');
        let avgTimeContainer = document.getElementById(type === 'trucks' ? 'truck-avg-time-container' : 'car-avg-time-container');
        let hourlyStatsContainer = document.getElementById(type === 'trucks' ? 'truck-hourly-stats' : 'car-hourly-stats');

        if (!historyContainer || !sessionsContainer) return;

        let currentHistory = type === 'trucks' ? this.truckHistory : this.carHistory;
        
        // --- Calcul de l'Apparition Moyenne ---
        let totalSecs = type === 'trucks' ? this.truckSeconds : this.carSeconds;
        if (currentHistory.length > 0 && totalSecs > 0) {
            let avgSec = totalSecs / currentHistory.length;
            if(avgTimeContainer) avgTimeContainer.innerHTML = `<div class="stat-box" style="grid-column: 1 / -1; background: #e8f8f5; border-color: #1abc9c;"><span>⏱️ ${avgSec.toFixed(1)} secondes</span> en moyenne entre chaque observation !</div>`;
        } else {
            if(avgTimeContainer) avgTimeContainer.innerHTML = `<div class="stat-box" style="grid-column: 1 / -1; font-size: 0.9em; color: #7f8c8d;">Données insuffisantes... Roule un peu !</div>`;
        }

        // --- Calcul de la répartition Horaire ---
        let hourlyCounts = {};
        currentHistory.forEach(item => {
            if(item.timestamp) {
                let hour = new Date(item.timestamp).getHours();
                hourlyCounts[hour] = (hourlyCounts[hour] || 0) + 1;
            }
        });
        
        if (Object.keys(hourlyCounts).length > 0 && hourlyStatsContainer) {
            let hourlyHtml = '<div style="display: flex; flex-wrap: wrap; gap: 10px;">';
            for (let i = 0; i < 24; i++) {
                if (hourlyCounts[i]) {
                    hourlyHtml += `<div style="background: var(--card-bg); border: 1px solid var(--border-color); padding: 5px 10px; border-radius: 6px; box-shadow: 0 1px 2px var(--shadow);">
                        <strong style="color: #e67e22;">${i}h - ${i+1}h</strong> : ${hourlyCounts[i]} vu(s)
                    </div>`;
                }
            }
            hourlyHtml += '</div>';
            hourlyStatsContainer.innerHTML = hourlyHtml;
        } else if (hourlyStatsContainer) {
            hourlyStatsContainer.innerHTML = '<span style="color: #7f8c8d;">Aucune donnée temporelle pour cette session.</span>';
        }

        // --- Historique ---
        historyContainer.innerHTML = '';
        if (currentHistory.length === 0) {
            historyContainer.innerHTML = '<div class="history-item">Aucune donnée pour la session en cours. 🛣️</div>';
        } else {
            currentHistory.slice().reverse().forEach((item, index) => {
                let realIndex = currentHistory.length - 1 - index;
                let title = type === 'trucks' ? `${item.brand} (${item.type === 'fr' ? '🇫🇷' : '🌍'})` : item.type;
                historyContainer.innerHTML += `
                    <div class="history-item">
                        <div class="history-item-header">
                            <strong>${title}</strong>
                            <span class="history-meta">⏱️ ${item.chronoTime} | 📍 ${item.lat ? parseFloat(item.lat).toFixed(4) : '?'}</span>
                            <button class="btn-del-history" onclick="window.app.${type === 'trucks' ? 'deleteTruckHistoryItem' : 'deleteCarHistoryItem'}(${realIndex})">🗑️</button>
                        </div>
                    </div>`;
            });
        }

        // --- Sessions Sauvegardées ---
        let sessions = [];
        try { sessions = JSON.parse(localStorage.getItem(type === 'trucks' ? 'truckSessions' : 'carSessions')) || []; } catch(e) {}
        sessionsContainer.innerHTML = '';
        if (sessions.length === 0) {
            sessionsContainer.innerHTML = '<div class="history-item">Aucune session sauvegardée pour le moment. 🚦</div>';
        } else {
            sessions.slice().reverse().forEach((session) => {
                let itemsCount = session.history ? session.history.length : 0;
                sessionsContainer.innerHTML += `
                    <div class="history-item" style="cursor: default; background: var(--card-bg); padding: 10px; border-radius: 6px; margin-bottom: 5px; box-shadow: 0 1px 2px var(--shadow);">
                        <div class="history-item-header">
                            <strong>📅 ${session.date}</strong>
                            <span class="history-meta" style="color: #2980b9; font-weight: bold;">
                                ⏱️ ${session.duration} | 📍 ${session.distance} km | 👁️ ${itemsCount} comptés
                            </span>
                        </div>
                    </div>`;
            });
        }
    }
};

window.app = app;
window.onload = () => { 
    app.init(); 
    if(window.ui) ui.init(); 
    if(window.gps) gps.init(); 
    if(window.speech) speech.init(); 
    if(window.economy) economy.init([...app.brands, ...app.vehicleTypes]); 
};
