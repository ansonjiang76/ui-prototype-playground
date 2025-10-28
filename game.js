// ==================== 遊戲狀態管理 ====================
class PickupShopGame {
    constructor() {
        this.money = 1000;
        this.packages = [];
        this.customers = [];
        this.maxStorage = 10;
        this.level = 1;
        this.reputation = 100;
        this.efficiency = 1.0; // 效率倍數
        this.packageCost = 50;
        this.baseRevenue = 100;
        this.packageIdCounter = 0;
        this.customerIdCounter = 0;
        this.gameStarted = false;

        // 升級費用
        this.upgradeCosts = {
            storage: 500,
            efficiency: 800,
            location: 2000
        };

        // 香港地點名稱
        this.locations = [
            '旺角提貨站',
            '銅鑼灣快遞站',
            '中環商務中心',
            '尖沙咀旗艦店',
            '觀塘物流中心'
        ];

        // 客戶表情
        this.customerEmojis = ['👨', '👩', '👴', '👵', '👦', '👧', '🧑', '👨‍💼', '👩‍💼', '👨‍🎓'];

        // 包裹表情
        this.packageEmojis = ['📦', '📫', '📪', '📬', '🎁', '📮'];

        this.init();
    }

    init() {
        this.updateUI();
        this.renderStorage();
        this.setupEventListeners();
        this.startAutoEvents();
    }

    // ==================== UI更新 ====================
    updateUI() {
        document.getElementById('money').textContent = this.money;
        document.getElementById('packages').textContent = this.packages.length;
        document.getElementById('maxPackages').textContent = this.maxStorage;
        document.getElementById('level').textContent = this.level;
        document.getElementById('reputation').textContent = this.reputation;
        document.getElementById('shopName').textContent = this.locations[Math.min(this.level - 1, this.locations.length - 1)];

        // 更新升級費用
        document.getElementById('storageCost').textContent = this.upgradeCosts.storage;
        document.getElementById('efficiencyCost').textContent = this.upgradeCosts.efficiency;
        document.getElementById('locationCost').textContent = this.upgradeCosts.location;

        // 更新按鈕狀態
        this.updateButtonStates();
    }

    updateButtonStates() {
        const receiveBtn = document.getElementById('receivePackageBtn');
        const callBtn = document.getElementById('callCustomerBtn');

        receiveBtn.disabled = this.money < this.packageCost || this.packages.length >= this.maxStorage;
        callBtn.disabled = this.packages.length === 0 || this.customers.length >= 5;
    }

    renderStorage() {
        const storageGrid = document.getElementById('storage');
        storageGrid.innerHTML = '';

        for (let i = 0; i < this.maxStorage; i++) {
            const slot = document.createElement('div');
            slot.className = 'storage-slot';

            if (this.packages[i]) {
                slot.className += ' filled';
                slot.textContent = this.packages[i].emoji;
                slot.dataset.packageId = this.packages[i].id;
                slot.addEventListener('click', () => this.handlePackageClick(this.packages[i].id));
            }

            storageGrid.appendChild(slot);
        }
    }

    renderCustomers() {
        const queue = document.getElementById('customerQueue');
        queue.innerHTML = '';

        this.customers.forEach(customer => {
            const customerEl = document.createElement('div');
            customerEl.className = 'customer waiting';
            customerEl.textContent = customer.emoji;
            customerEl.dataset.packageId = customer.packageId;
            customerEl.setAttribute('data-package', customer.packageEmoji);
            queue.appendChild(customerEl);
        });
    }

    // ==================== 遊戲邏輯 ====================
    receivePackage() {
        if (this.money < this.packageCost) {
            this.showNotification('💸 資金不足！', 'error');
            return;
        }

        if (this.packages.length >= this.maxStorage) {
            this.showNotification('📦 倉庫已滿！', 'error');
            return;
        }

        this.money -= this.packageCost;
        const pkg = {
            id: this.packageIdCounter++,
            emoji: this.packageEmojis[Math.floor(Math.random() * this.packageEmojis.length)],
            arrivedAt: Date.now()
        };

        this.packages.push(pkg);
        this.playSound('receive');
        this.showNotification('📥 收到新包裹！', 'success');
        this.updateUI();
        this.renderStorage();
    }

    callCustomer() {
        if (this.packages.length === 0) {
            this.showNotification('📭 沒有包裹可取！', 'error');
            return;
        }

        if (this.customers.length >= 5) {
            this.showNotification('👥 客戶太多了！', 'error');
            return;
        }

        // 隨機選擇一個包裹
        const randomPkg = this.packages[Math.floor(Math.random() * this.packages.length)];

        const customer = {
            id: this.customerIdCounter++,
            packageId: randomPkg.id,
            packageEmoji: randomPkg.emoji,
            emoji: this.customerEmojis[Math.floor(Math.random() * this.customerEmojis.length)],
            arrivedAt: Date.now()
        };

        this.customers.push(customer);
        this.playSound('notify');
        this.showNotification('📢 客戶已通知！', 'info');
        this.renderCustomers();
        this.updateUI();

        // 客戶耐心有限，5秒後如果沒取貨會離開
        setTimeout(() => this.customerLeaves(customer.id), 5000 / this.efficiency);
    }

    handlePackageClick(packageId) {
        // 檢查是否有對應的客戶
        const customerIndex = this.customers.findIndex(c => c.packageId === packageId);

        if (customerIndex === -1) {
            this.showNotification('⚠️ 還沒有客戶來取這個包裹！', 'error');
            return;
        }

        const customer = this.customers[customerIndex];
        const packageIndex = this.packages.findIndex(p => p.id === packageId);

        if (packageIndex === -1) return;

        // 計算收益（基於聲譽和速度）
        const timeBonus = Math.max(0, 1000 - (Date.now() - customer.arrivedAt)) / 1000;
        const reputationBonus = this.reputation / 100;
        const revenue = Math.floor(this.baseRevenue * reputationBonus * (1 + timeBonus));

        this.money += revenue;
        this.reputation = Math.min(200, this.reputation + 2);

        // 移除包裹和客戶
        this.packages.splice(packageIndex, 1);
        this.customers.splice(customerIndex, 1);

        // 動畫效果
        this.animatePackageClaim(packageId);
        this.animateCustomerHappy(customer.id);

        this.playSound('success');
        this.showNotification(`💰 +HK$${revenue}`, 'success');

        setTimeout(() => {
            this.updateUI();
            this.renderStorage();
            this.renderCustomers();
            this.checkLevelUp();
        }, 300);
    }

    customerLeaves(customerId) {
        const index = this.customers.findIndex(c => c.id === customerId);
        if (index !== -1) {
            this.customers.splice(index, 1);
            this.reputation = Math.max(0, this.reputation - 5);
            this.showNotification('😢 客戶等不及走了...', 'error');
            this.renderCustomers();
            this.updateUI();
        }
    }

    checkLevelUp() {
        const newLevel = Math.floor(this.money / 1000) + 1;
        if (newLevel > this.level) {
            this.level = newLevel;
            this.showNotification(`🎉 升級到 Lv.${this.level}！`, 'success');
            this.updateUI();
        }
    }

    // ==================== 升級功能 ====================
    upgradeStorage() {
        if (this.money < this.upgradeCosts.storage) {
            this.showNotification('💸 資金不足！', 'error');
            return;
        }

        this.money -= this.upgradeCosts.storage;
        this.maxStorage += 5;
        this.upgradeCosts.storage = Math.floor(this.upgradeCosts.storage * 1.5);

        this.showNotification('📦 倉庫擴充成功！', 'success');
        this.playSound('upgrade');
        this.updateUI();
        this.renderStorage();
        this.closeUpgradeMenu();
    }

    upgradeEfficiency() {
        if (this.money < this.upgradeCosts.efficiency) {
            this.showNotification('💸 資金不足！', 'error');
            return;
        }

        this.money -= this.upgradeCosts.efficiency;
        this.efficiency += 0.2;
        this.upgradeCosts.efficiency = Math.floor(this.upgradeCosts.efficiency * 1.5);

        this.showNotification('⚡ 效率提升成功！', 'success');
        this.playSound('upgrade');
        this.updateUI();
        this.closeUpgradeMenu();
    }

    upgradeLocation() {
        if (this.money < this.upgradeCosts.location) {
            this.showNotification('💸 資金不足！', 'error');
            return;
        }

        this.money -= this.upgradeCosts.location;
        this.baseRevenue += 50;
        this.upgradeCosts.location = Math.floor(this.upgradeCosts.location * 2);

        this.showNotification('🏢 店鋪升級成功！', 'success');
        this.playSound('upgrade');
        this.updateUI();
        this.closeUpgradeMenu();
    }

    // ==================== 自動事件 ====================
    startAutoEvents() {
        // 自動產生包裹需求（模擬快遞到達）
        setInterval(() => {
            if (this.gameStarted && Math.random() < 0.3 && this.packages.length < this.maxStorage) {
                // 有30%機會提示玩家接收包裹
                if (this.money >= this.packageCost) {
                    // 不自動接收，只提示
                }
            }
        }, 5000);

        // 自動檢查遊戲狀態
        setInterval(() => {
            if (this.gameStarted) {
                // 如果錢不夠且沒有包裹，提示遊戲結束風險
                if (this.money < this.packageCost && this.packages.length === 0) {
                    if (this.money < 0) {
                        this.showNotification('💔 破產了！遊戲結束', 'error');
                        this.gameStarted = false;
                    }
                }
            }
        }, 10000);
    }

    // ==================== 動畫效果 ====================
    animatePackageClaim(packageId) {
        const slot = document.querySelector(`[data-package-id="${packageId}"]`);
        if (slot) {
            slot.classList.add('claimed');
        }
    }

    animateCustomerHappy(customerId) {
        const customers = document.querySelectorAll('.customer');
        customers.forEach(customer => {
            if (customer.textContent) {
                customer.classList.remove('waiting');
                customer.classList.add('happy');
            }
        });
    }

    // ==================== 音效（觸覺反饋） ====================
    playSound(type) {
        // 在iOS上使用觸覺反饋
        if (window.navigator && window.navigator.vibrate) {
            switch (type) {
                case 'success':
                    window.navigator.vibrate([50, 30, 50]);
                    break;
                case 'error':
                    window.navigator.vibrate(100);
                    break;
                case 'receive':
                case 'notify':
                    window.navigator.vibrate(30);
                    break;
                case 'upgrade':
                    window.navigator.vibrate([30, 20, 30, 20, 30]);
                    break;
            }
        }
    }

    // ==================== 通知系統 ====================
    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification show ${type}`;

        setTimeout(() => {
            notification.classList.remove('show');
        }, 2000);
    }

    // ==================== 事件監聽 ====================
    setupEventListeners() {
        document.getElementById('receivePackageBtn').addEventListener('click', () => {
            this.receivePackage();
        });

        document.getElementById('callCustomerBtn').addEventListener('click', () => {
            this.callCustomer();
        });

        document.getElementById('upgradeBtn').addEventListener('click', () => {
            this.openUpgradeMenu();
        });

        // 防止雙擊縮放
        let lastTouchEnd = 0;
        document.addEventListener('touchend', (e) => {
            const now = Date.now();
            if (now - lastTouchEnd <= 300) {
                e.preventDefault();
            }
            lastTouchEnd = now;
        }, false);
    }

    openUpgradeMenu() {
        document.getElementById('upgradeMenu').classList.add('show');
    }

    closeUpgradeMenu() {
        document.getElementById('upgradeMenu').classList.remove('show');
    }
}

// ==================== 全局函數 ====================
let game;

function startGame() {
    document.getElementById('tutorial').style.display = 'none';
    game = new PickupShopGame();
    game.gameStarted = true;
}

function closeUpgradeMenu() {
    if (game) {
        game.closeUpgradeMenu();
    }
}

function upgradeStorage() {
    if (game) {
        game.upgradeStorage();
    }
}

function upgradeEfficiency() {
    if (game) {
        game.upgradeEfficiency();
    }
}

function upgradeLocation() {
    if (game) {
        game.upgradeLocation();
    }
}

// ==================== 頁面加載完成 ====================
document.addEventListener('DOMContentLoaded', () => {
    // 顯示教學
    document.getElementById('tutorial').classList.add('show');

    // 阻止iOS上的彈跳效果
    document.body.addEventListener('touchmove', (e) => {
        if (e.target === document.body) {
            e.preventDefault();
        }
    }, { passive: false });
});
