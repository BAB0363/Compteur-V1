// js/ui.js
export const ui = {
    activeTab: 'trucks',

    init() {
        this.applyTheme();
        this.applyNeon();
    },

    applyTheme() {
        document.body.className = ''; 
        let activeTheme = localStorage.getItem('activeTheme') || 'default';
        
        if (activeTheme === 'default') {
            let hour = new Date().getHours();
            let isDark = localStorage.getItem('darkMode') === 'true';
            if (isDark || hour >= 21 || hour < 6) document.body.classList.add('dark-mode');
            else if (hour >= 6 && hour < 9) document.body.classList.add('theme-dawn');
            else if (hour >= 18 && hour < 21) document.body.classList.add('theme-dusk');
        } 
        else if(activeTheme === 'gold') document.body.classList.add('theme-gold');
        else if(activeTheme === 'neon') document.body.classList.add('theme-neon');
        else if(activeTheme === 'synthwave') document.body.classList.add('theme-synthwave');
        else if(activeTheme === 'matrix') document.body.classList.add('theme-matrix');
    },

    toggleDarkMode() {
        let currentTheme = localStorage.getItem('activeTheme') || 'default';
        if(currentTheme !== 'default') {
            this.showToast("⚠️ Désactive ton thème Spécial dans la Boutique d'abord !");
            return;
        }
        let isDark = document.body.classList.contains('dark-mode');
        localStorage.setItem('darkMode', !isDark);
        this.applyTheme();
    },

    applyNeon() {
        const plaque = document.getElementById('player-neon-plaque');
        if(!plaque) return;
        plaque.className = 'neon-plaque'; // Reset
        let activeNeon = localStorage.getItem('activeNeon') || 'green';
        plaque.classList.add(`neon-${activeNeon}`);
    },

    showToast(msg) {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = 'toast'; toast.innerText = msg;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    },

    // Nouvelle animation de clic (Feature 2)
    showClickParticle(e, text, color = '#27ae60') {
        if(!e || !e.clientX) return;
        const particle = document.createElement('div');
        particle.className = 'click-particle';
        particle.innerText = text;
        particle.style.color = color;
        particle.style.left = e.clientX + 'px';
        particle.style.top = e.clientY + 'px';
        
        if(document.body.classList.contains('dark-mode') || document.body.classList.contains('theme-neon') || document.body.classList.contains('theme-matrix')) {
            particle.style.textShadow = "1px 1px 2px white, 0 0 10px " + color;
        }

        document.body.appendChild(particle);
        setTimeout(() => particle.remove(), 600);
    },

    // Retour haptique dynamique (Feature 3)
    triggerHapticFeedback(type) {
        if (!navigator.vibrate) return;
        switch(type) {
            case 'truck': navigator.vibrate(80); break; // Grosse vibration sourde
            case 'car': navigator.vibrate(40); break;   // Vibration normale
            case 'moto': navigator.vibrate([20, 30, 20]); break; // Rapide
            case 'tractor': navigator.vibrate([50, 50, 50]); break; // Lourd
            case 'error': navigator.vibrate([100, 50, 100]); break;
            case 'success': navigator.vibrate([30, 50, 30, 50, 30]); break;
            default: navigator.vibrate(30);
        }
    },

    switchTab(tab) {
        this.activeTab = tab;
        ['trucks', 'cars', 'finance', 'store', 'profil'].forEach(t => {
            let sec = document.getElementById(`section-${t}`);
            let btn = document.getElementById(`tab-${t}`);
            if(sec) sec.style.display = tab === t ? 'block' : 'none';
            if(btn) btn.classList.toggle('active', tab === t);
        });

        // Appels aux autres modules si besoin (ils seront définis plus tard)
        if(tab === 'finance' && window.economy) window.economy.renderFinanceUI();
        if(tab === 'store' && window.economy) window.economy.renderStoreUI();
        if(tab === 'profil' && window.app) window.app.renderProfilUI(); 
    },

    toggleMinimalMode() {
        let minimalUI = document.getElementById('minimal-mode-ui');
        if(!minimalUI) return;
        if (minimalUI.style.display === 'none') {
            minimalUI.style.display = 'flex';
            if(window.app) window.app.renderMinimalGrid();
        } else {
            minimalUI.style.display = 'none';
        }
    },

    toggleTruckStats() {
        let s = document.getElementById('truck-stats-view');
        let m = document.getElementById('truck-main-view'); 
        let btn = document.getElementById('btn-truck-stats');
        if(!s || !m || !btn) return;
        if(s.style.display === 'none') { 
            s.style.display = 'block'; m.style.display = 'none'; 
            btn.innerText = "⬅️ Retour Compteurs"; btn.classList.add('active'); 
            if(window.gps) setTimeout(() => { window.gps.initMap('map-trucks', window.app.truckHistory, 'trucks'); }, 100); 
            if(window.app) window.app.renderAdvancedStats('trucks');
        } else { 
            s.style.display = 'none'; m.style.display = 'block'; 
            btn.innerText = "📊 Stats & Carte"; btn.classList.remove('active'); 
        }
    },

    toggleCarStats() {
        let s = document.getElementById('car-stats-view');
        let m = document.getElementById('car-main-view'); 
        let btn = document.getElementById('btn-car-stats'); 
        if(!s || !m || !btn) return;
        if(s.style.display === 'none') { 
            s.style.display = 'block'; m.style.display = 'none'; 
            btn.innerText = "⬅️ Retour Compteurs"; btn.classList.add('active'); 
            if(window.gps) setTimeout(() => { window.gps.initMap('map-cars', window.app.carHistory, 'cars'); }, 100); 
            if(window.app) window.app.renderAdvancedStats('cars');
        } else { 
            s.style.display = 'none'; m.style.display = 'block'; 
            btn.innerText = "📊 Stats & Carte"; btn.classList.remove('active'); 
        }
    }
};
