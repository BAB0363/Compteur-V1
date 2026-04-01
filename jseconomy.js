// jseconomy.js
export const economy = {
    stockPortfolio: {},
    stockPrices: {},
    allItems: [],
    lastDividendDist: 0,
    storeData: {
        themes: [
            { id: 'default', name: 'Standard (Heure)', desc: 'S\'adapte au soleil.', basePrice: 0 },
            { id: 'synthwave', name: 'Synthwave 80s 🌴', desc: 'Néon et bitume.', basePrice: 500 },
            { id: 'matrix', name: 'Matrix Hack 💻', desc: 'Prends la pilule rouge.', basePrice: 500 },
            { id: 'gold', name: 'Thème Or 🏆', desc: 'Pour les rois.', basePrice: 1000 }
        ],
        neon: [
            { id: 'green', name: 'Néon Vert Toxique 🟢', desc: 'Couleur de base.', basePrice: 0 },
            { id: 'pink', name: 'Néon Rose Synth 🎀', desc: 'Très rétro.', basePrice: 300 },
            { id: 'blue', name: 'Néon Bleu Élec 🔵', desc: 'Vitesse pure.', basePrice: 300 }
        ],
        audio: [
            { id: 'default', name: 'Bips Standard', desc: 'Efficace.', basePrice: 0 },
            { id: 'truck', name: 'Klaxon Routier 📯', desc: 'Gros son lourd.', basePrice: 200 },
            { id: 'v8', name: 'Moteur V8 🏎️', desc: 'Vrombissement.', basePrice: 200 }
        ],
        trophies: [
            { id: 'boss_cap', name: 'Casquette du Patron 🧢', desc: 'La classe.', basePrice: 5000, anim: 'anim-pulse' },
            { id: 'gold_wheel', name: 'Volant en Or 🧭', desc: 'Pour frimer.', basePrice: 10000, anim: 'anim-spin' }
        ]
    },
    inventory: { themes: ['default'], neon: ['green'], audio: ['default'], trophies: [] },

    init(items) {
        this.allItems = items;
        try { this.stockPortfolio = JSON.parse(localStorage.getItem('stockPortfolio')) || {}; } catch(e) {}
        try { this.stockPrices = JSON.parse(localStorage.getItem('stockPrices')) || {}; } catch(e) {}
        try { let inv = JSON.parse(localStorage.getItem('inventory')); if(inv) this.inventory = { ...this.inventory, ...inv }; } catch(e) {}
        this.lastDividendDist = parseFloat(localStorage.getItem('lastDividendDist')) || 0;

        this.allItems.forEach(item => {
            if(!this.stockPrices[item]) this.stockPrices[item] = 10.0;
            if(!this.stockPortfolio[item] || this.stockPortfolio[item].totalCost === undefined) {
                this.stockPortfolio[item] = { amount: 0, totalCost: 0 };
            }
        });
    },

    // NOUVEAUTÉ : Dividendes de roulage (Feature 16)
    checkDividends(totalDistance) {
        if (totalDistance - this.lastDividendDist >= 10) {
            let totalOwned = 0;
            for (let item in this.stockPortfolio) totalOwned += this.stockPortfolio[item].amount || 0;
            
            if (totalOwned > 0) {
                let dividendes = totalOwned * 2; // 2 pièces par action possédée
                if (window.app) window.app.updateGegeCoins(dividendes);
                if (window.ui) window.ui.showToast(`💸 Dividendes Routiers ! +${dividendes} 🪙 grâce à tes actions !`);
            }
            this.lastDividendDist = totalDistance;
            localStorage.setItem('lastDividendDist', this.lastDividendDist);
        }
    },

    processEconomy(itemCounted, amount) {
        let multi = window.app ? window.app.comboMultiplier : 1;
        if(amount > 0) { if(window.app) window.app.updateGegeCoins(1 * multi); } 
        else { if(window.app) window.app.updateGegeCoins(-1); }
        
        this.allItems.forEach(item => {
            let diff = 0;
            if (amount > 0 && Math.random() < 0.01 && item === itemCounted) {
                diff = - (this.stockPrices[item] * 0.5); 
                if(window.ui) window.ui.showToast(`📉 CRASH BOURSIER sur ${item} !`);
            } else if (amount > 0 && Math.random() < 0.01 && item !== itemCounted) {
                diff = this.stockPrices[item] * 0.5; 
                if(window.ui) window.ui.showToast(`📈 BULLE SPÉCULATIVE sur ${item} !`);
            } else {
                diff = (item === itemCounted) ? (amount > 0 ? -0.50 : 0.50) : (amount > 0 ? 0.05 : -0.05);
            }
            this.stockPrices[item] = Math.max(1.0, this.stockPrices[item] + diff);
        });
        localStorage.setItem('stockPrices', JSON.stringify(this.stockPrices));
        if(window.ui && window.ui.activeTab === 'finance') this.renderFinanceUI();
    },

    renderFinanceUI() {
        const container = document.getElementById('stock-market-container');
        if(!container || !window.app) return;
        container.innerHTML = '';
        let sortedItems = [...this.allItems].sort((a,b) => this.stockPrices[b] - this.stockPrices[a]);

        sortedItems.forEach(item => {
            let price = this.stockPrices[item].toFixed(2); 
            let owned = this.stockPortfolio[item].amount || 0;
            let totalCost = this.stockPortfolio[item].totalCost || 0;
            let pru = owned > 0 ? (totalCost / owned).toFixed(2) : "0.00";
            let canBuy = window.app.gegeCoins >= this.stockPrices[item];
            
            container.innerHTML += `
                <div class="stock-item">
                    <div class="stock-info">
                        <span class="stock-name">${item}</span>
                        <span class="stock-price ${price > 10 ? 'up' : 'down'}">${price > 10 ? '📈' : '📉'} ${price} 🪙</span>
                        <span class="stock-owned">Possédés : ${owned} ${owned > 0 ? `(PRU: ${pru})` : ''}</span>
                    </div>
                    <div class="stock-actions">
                        <button class="btn-sell" ${owned > 0 ? '' : 'disabled'} onclick="window.economy.tradeStock('${item}', 'sell')">Vendre</button>
                        <button class="btn-buy" ${canBuy ? '' : 'disabled'} onclick="window.economy.tradeStock('${item}', 'buy')">Acheter</button>
                    </div>
                </div>`;
        });
    },

    tradeStock(item, action) {
        let price = this.stockPrices[item];
        if(action === 'buy' && window.app.gegeCoins >= price) {
            window.app.updateGegeCoins(-price); 
            this.stockPortfolio[item].amount++;
            this.stockPortfolio[item].totalCost += price;
            if(window.ui) { window.ui.triggerHapticFeedback('success'); window.ui.showToast(`Achat : 1 action ${item}`); }
        } else if(action === 'sell' && this.stockPortfolio[item].amount > 0) {
            window.app.updateGegeCoins(price); 
            let pru = this.stockPortfolio[item].totalCost / this.stockPortfolio[item].amount;
            this.stockPortfolio[item].amount--; 
            this.stockPortfolio[item].totalCost -= pru; 
            if (this.stockPortfolio[item].amount === 0) this.stockPortfolio[item].totalCost = 0;
            if(window.ui) { window.ui.triggerHapticFeedback('success'); window.ui.showToast(`Vente : 1 action ${item}`); }
        }
        localStorage.setItem('stockPortfolio', JSON.stringify(this.stockPortfolio)); this.renderFinanceUI();
    },

    resetFinance() {
        if (confirm("⚠️ Es-tu sûr de vouloir déclarer faillite ? Tes pièces et actions seront remis à zéro !")) {
            window.app.gegeCoins = 0; localStorage.setItem('gegeCoins', 0);
            this.allItems.forEach(item => { this.stockPrices[item] = 10.0; this.stockPortfolio[item] = { amount: 0, totalCost: 0 }; });
            localStorage.setItem('stockPortfolio', JSON.stringify(this.stockPortfolio)); 
            localStorage.setItem('stockPrices', JSON.stringify(this.stockPrices));
            if(window.app) window.app.updateGegeCoinsDisplay(); 
            this.renderFinanceUI(); 
            if(window.ui) window.ui.showToast("💥 Faillite déclarée. On repart à zéro !");
        }
    },

    renderStoreUI() {
        let inflation = window.app.gegeCoins > 10000 ? 1.5 : 1;
        const renderItems = (items, type, containerId, activeStorageKey) => {
            const container = document.getElementById(containerId);
            if(!container) return;
            container.innerHTML = '';
            let activeItem = localStorage.getItem(activeStorageKey) || (type === 'neon' ? 'green' : 'default');

            items.forEach(item => {
                let isOwned = this.inventory[type] && this.inventory[type].includes(item.id);
                let isActive = activeItem === item.id;
                let currentPrice = Math.floor(item.basePrice * inflation);
                let btnHtml = '';

                if (isActive) btnHtml = `<button class="store-btn btn-equipped" disabled>Équipé ✔️</button>`;
                else if (isOwned && type !== 'trophies') btnHtml = `<button class="store-btn btn-equip" onclick="window.economy.equipStoreItem('${type}', '${item.id}')">Équiper</button>`;
                else if (isOwned && type === 'trophies') btnHtml = `<button class="store-btn btn-equipped" disabled>Possédé 💎</button>`;
                else {
                    let canBuy = window.app.gegeCoins >= currentPrice;
                    btnHtml = `<button class="store-btn btn-buy-store" ${canBuy ? '' : 'disabled'} onclick="window.economy.buyStoreItem('${type}', '${item.id}', ${currentPrice})">Acheter (${currentPrice} 🪙)</button>`;
                }

                container.innerHTML += `
                    <div class="store-item">
                        <div class="store-item-info">
                            <span class="store-item-title ${type === 'trophies' && isOwned ? item.anim : ''}">${item.name}</span>
                            <span class="store-item-desc">${item.desc}</span>
                        </div>
                        ${btnHtml}
                    </div>`;
            });
        };

        renderItems(this.storeData.themes, 'themes', 'store-themes-container', 'activeTheme');
        renderItems(this.storeData.neon, 'neon', 'store-neon-container', 'activeNeon');
        renderItems(this.storeData.audio, 'audio', 'store-audio-container', 'activeAudio');
        renderItems(this.storeData.trophies, 'trophies', 'store-trophies-container', null);
    },

    buyStoreItem(type, itemId, pricePaid) {
        if (window.app.gegeCoins >= pricePaid) {
            window.app.updateGegeCoins(-pricePaid);
            if(!this.inventory[type]) this.inventory[type] = [];
            this.inventory[type].push(itemId);
            localStorage.setItem('inventory', JSON.stringify(this.inventory));
            if(window.ui) { window.ui.triggerHapticFeedback('success'); window.ui.showToast(`🎉 Achat réussi !`); }
            this.renderStoreUI();
        }
    },

    equipStoreItem(type, itemId) {
        if (type === 'themes') { localStorage.setItem('activeTheme', itemId); if(window.ui) window.ui.applyTheme(); } 
        else if (type === 'neon') { localStorage.setItem('activeNeon', itemId); if(window.ui) window.ui.applyNeon(); }
        else if (type === 'audio') { localStorage.setItem('activeAudio', itemId); }
        if(window.ui) window.ui.showToast(`✅ Équipé avec succès !`);
        this.renderStoreUI();
    }
};
