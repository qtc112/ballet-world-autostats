// Ballet World Auto-Stats - 主入口文件
import StatsManager from './src/stats-manager.js';
import EventDetector from './src/event-detector.js';
import PromptGenerator from './src/prompt-generator.js';
import StatusDisplay from './src/status-display.js';

class BalletWorldPlugin {
    constructor() {
        this.name = "Ballet World Auto-Stats";
        this.version = "1.0.0";
        this.isInitialized = false;
        this.components = {};
        this.config = {
            enableAutoDetection: true,
            showStatusBar: true,
            autoUpdateAI: true,
            notifyChanges: true,
            autoSaveInterval: 30000,
            diceMode: 'random'
        };
    }
    
    async onLoad() {
        console.log(`[${this.name}] 插件加载中... v${this.version}`);
        
        try {
            await this.loadConfig();
            await this.initializeComponents();
            await this.setupUI();
            await this.bindEvents();
            
            this.isInitialized = true;
            console.log(`[${this.name}] 插件初始化完成!`);
            this.showWelcomeMessage();
            
        } catch (error) {
            console.error(`[${this.name}] 初始化失败:`, error);
            this.showError(error.message);
        }
    }
    
    async loadConfig() {
        const savedConfig = localStorage.getItem('ballet_world_config');
        if (savedConfig) {
            this.config = { ...this.config, ...JSON.parse(savedConfig) };
        }
        
        try {
            const response = await fetch('./plugins/ballet-world-autostats/config/default-config.json');
            const defaultConfig = await response.json();
            this.config = { ...defaultConfig, ...this.config };
        } catch (e) {
            console.warn('[BalletWorld] 使用内置默认配置');
        }
    }
    
    async initializeComponents() {
        this.components.stats = new StatsManager();
        await this.components.stats.initialize();
        
        if (this.config.enableAutoDetection) {
            this.components.detector = new EventDetector(this.components.stats);
            await this.components.detector.initialize();
        }
        
        if (this.config.autoUpdateAI) {
            this.components.prompt = new PromptGenerator(this.components.stats);
            await this.components.prompt.initialize();
        }
        
        if (this.config.showStatusBar) {
            this.components.display = new StatusDisplay(this.components.stats);
            await this.components.display.initialize();
        }
        
        if (this.config.autoSaveInterval > 0) {
            setInterval(() => this.saveAllData(), this.config.autoSaveInterval);
        }
    }
    
    async setupUI() {
        this.createControlPanel();
        this.addToolbarButtons();
        this.injectStyles();
    }
    
    createControlPanel() {
        const panel = document.createElement('div');
        panel.id = 'ballet-world-control-panel';
        panel.className = 'ballet-plugin-panel';
        panel.style.cssText = `
            position: fixed; bottom: 10px; right: 10px;
            background: rgba(40,40,40,0.95); border: 1px solid #555;
            border-radius: 8px; padding: 15px; width: 280px;
            z-index: 9999; box-shadow: 0 4px 20px rgba(0,0,0,0.3);
            color: #fff; font-family: 'Segoe UI', sans-serif;
            font-size: 13px; max-height: 80vh; overflow-y: auto;
        `;
        
        panel.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; border-bottom: 1px solid #666; padding-bottom: 10px;">
                <h3 style="margin: 0; color: #ff6b9d;">🎭 芭蕾舞世界</h3>
                <button id="ballet-close-panel" style="background: none; border: none; color: #999; cursor: pointer; font-size: 16px;">×</button>
            </div>
            <div style="margin-bottom: 15px;">
                <h4 style="margin: 0 0 10px 0; color: #a3d9ff;">📊 当前数值</h4>
                <div id="ballet-quick-stats"></div>
            </div>
            <div style="margin-bottom: 15px;">
                <h4 style="margin: 0 0 10px 0; color: #a3d9ff;">⚙️ 快速调整</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                    <button class="ballet-btn ballet-btn-loyalty" data-action="loyalty-minus">忠诚-1d6</button>
                    <button class="ballet-btn ballet-btn-lust" data-action="lust-plus">性欲+1d6</button>
                    <button class="ballet-btn ballet-btn-corruption" data-action="corruption-plus">堕落+2d6</button>
                    <button class="ballet-btn ballet-btn-submission" data-action="submission-plus">屈服+3d6</button>
                </div>
            </div>
            <div style="margin-bottom: 15px;">
                <h4 style="margin: 0 0 10px 0; color: #a3d9ff;">🔧 设置</h4>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    <label><input type="checkbox" id="ballet-toggle-detection" ${this.config.enableAutoDetection?'checked':''}> 自动检测事件</label>
                    <label><input type="checkbox" id="ballet-toggle-statusbar" ${this.config.showStatusBar?'checked':''}> 显示状态栏</label>
                    <label><input type="checkbox" id="ballet-toggle-notify" ${this.config.notifyChanges?'checked':''}> 数值变化通知</label>
                </div>
            </div>
            <div>
                <h4 style="margin: 0 0 10px 0; color: #a3d9ff;">🔄 数据管理</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                    <button class="ballet-btn ballet-btn-secondary" data-action="save-data">保存数据</button>
                    <button class="ballet-btn ballet-btn-secondary" data-action="load-data">加载数据</button>
                    <button class="ballet-btn ballet-btn-warning" data-action="reset-stats">重置数值</button>
                    <button class="ballet-btn ballet-btn-warning" data-action="export-data">导出数据</button>
                </div>
            </div>
            <div style="margin-top: 15px; padding-top: 10px; border-top: 1px solid #666; text-align: center; font-size: 11px; color: #888;">
                <div>芭蕾舞世界自动化系统 v${this.version}</div>
                <div id="ballet-last-update">最后更新: --</div>
            </div>
        `;
        
        document.body.appendChild(panel);
        this.bindPanelEvents(panel);
        this.updateQuickStats();
        this.controlPanel = panel;
    }
    
    updateQuickStats() {
        if (!this.components.stats) return;
        const quickStats = document.getElementById('ballet-quick-stats');
        if (!quickStats) return;
        
        const stats = this.components.stats.getStats();
        let html = '';
        
        for (const [statName, stat] of Object.entries(stats)) {
            const percentage = (stat.value / stat.max) * 100;
            const stageInfo = this.components.stats.getStageInfo(statName, stat.stage);
            
            html += `
                <div style="margin-bottom: 8px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                        <span style="font-size: 12px;">${this.components.stats.getStatEmoji(statName)} ${this.components.stats.getStatName(statName)}</span>
                        <span style="font-size: 12px;">${stat.value}/${stat.max} (阶段${stat.stage})</span>
                    </div>
                    <div style="background: #333; height: 6px; border-radius: 3px; overflow: hidden;">
                        <div style="background: ${this.getStatColor(statName, percentage)}; width: ${percentage}%; height: 100%;"></div>
                    </div>
                    <div style="font-size: 10px; color: #aaa; margin-top: 2px;">${stageInfo.description}</div>
                </div>
            `;
        }
        
        quickStats.innerHTML = html;
        
        const lastUpdate = document.getElementById('ballet-last-update');
        if (lastUpdate) {
            lastUpdate.textContent = `最后更新: ${new Date().toLocaleTimeString()}`;
        }
    }
    
    getStatColor(statName, percentage) {
        const colors = {
            loyalty: ['#ff4444', '#ff9966', '#4CAF50'],
            lust: ['#4CAF50', '#FFC107', '#ff4444'],
            corruption: ['#4CAF50', '#FFC107', '#ff4444'],
            submission: ['#4CAF50', '#FFC107', '#ff4444']
        };
        const colorSet = colors[statName] || ['#4CAF50', '#FFC107', '#ff4444'];
        if (percentage > 66) return colorSet[2];
        if (percentage > 33) return colorSet[1];
        return colorSet[0];
    }
    
    bindPanelEvents(panel) {
        panel.querySelector('#ballet-close-panel').addEventListener('click', () => {
            panel.style.display = 'none';
        });
        
        panel.querySelectorAll('[data-action]').forEach(button => {
            button.addEventListener('click', (e) => {
                this.handleQuickAction(e.target.dataset.action);
            });
        });
        
        panel.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.handleSettingChange(e.target.id, e.target.checked);
            });
        });
    }
    
    handleQuickAction(action) {
        if (!this.components.stats) return;
        const diceResults = [];
        
        switch (action) {
            case 'loyalty-minus':
                const loyaltyDice = this.components.stats.rollDice(1);
                this.components.stats.updateStat('loyalty', -loyaltyDice);
                diceResults.push(`忠诚 -1d6 = ${loyaltyDice}`);
                break;
            case 'lust-plus':
                const lustDice = this.components.stats.rollDice(1);
                this.components.stats.updateStat('lust', lustDice);
                diceResults.push(`性欲 +1d6 = ${lustDice}`);
                break;
            case 'corruption-plus':
                const corruptionDice = this.components.stats.rollDice(2);
                this.components.stats.updateStat('corruption', corruptionDice);
                diceResults.push(`堕落 +2d6 = ${corruptionDice}`);
                break;
            case 'submission-plus':
                const submissionDice = this.components.stats.rollDice(3);
                this.components.stats.updateStat('submission', submissionDice);
                diceResults.push(`屈服 +3d6 = ${submissionDice}`);
                break;
            case 'save-data':
                this.saveAllData();
                this.showNotification('数据保存成功!', 'success');
                break;
            case 'load-data':
                this.loadAllData();
                this.showNotification('数据加载成功!', 'success');
                break;
            case 'reset-stats':
                if (confirm('确定要重置所有数值吗？此操作不可撤销。')) {
                    this.components.stats.resetAll();
                    this.showNotification('数值已重置!', 'warning');
                }
                break;
            case 'export-data':
                this.exportData();
                break;
        }
        
        if (diceResults.length > 0) {
            this.showNotification(`🎲 ${diceResults.join(', ')}`, 'info');
        }
        
        this.updateQuickStats();
    }
    
    handleSettingChange(settingId, value) {
        const settingsMap = {
            'ballet-toggle-detection': 'enableAutoDetection',
            'ballet-toggle-statusbar': 'showStatusBar',
            'ballet-toggle-notify': 'notifyChanges'
        };
        
        const configKey = settingsMap[settingId];
        if (configKey && this.config[configKey] !== undefined) {
            this.config[configKey] = value;
            this.saveConfig();
            this.applySettingChange(configKey, value);
        }
    }
    
    applySettingChange(setting, value) {
        switch (setting) {
            case 'enableAutoDetection':
                if (value && !this.components.detector) {
                    this.components.detector = new EventDetector(this.components.stats);
                    this.components.detector.initialize();
                } else if (!value && this.components.detector) {
                    this.components.detector.disable();
                }
                break;
            case 'showStatusBar':
                if (value && !this.components.display) {
                    this.components.display = new StatusDisplay(this.components.stats);
                    this.components.display.initialize();
                } else if (!value && this.components.display) {
                    this.components.display.hide();
                }
                break;
            case 'notifyChanges':
                this.components.stats?.setNotifyEnabled(value);
                break;
        }
    }
    
    addToolbarButtons() {
        setTimeout(() => {
            const toolbar = document.querySelector('.toolbar') || document.querySelector('#toolbar');
            if (toolbar) {
                const pluginBtn = document.createElement('button');
                pluginBtn.id = 'ballet-world-toggle-btn';
                pluginBtn.className = 'toolbar-button';
                pluginBtn.innerHTML = '🎭';
                pluginBtn.title = '芭蕾舞世界控制面板';
                pluginBtn.style.cssText = `
                    font-size: 18px; padding: 5px 10px; cursor: pointer;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    border: none; border-radius: 4px; color: white; margin: 0 5px;
                `;
                pluginBtn.addEventListener('click', () => {
                    if (this.controlPanel) {
                        this.controlPanel.style.display = 
                            this.controlPanel.style.display === 'none' ? 'block' : 'none';
                    }
                });
                toolbar.appendChild(pluginBtn);
            }
        }, 2000);
    }
    
    injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .ballet-plugin-panel { animation: slideInUp 0.3s ease-out; }
            @keyframes slideInUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
            .ballet-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: 500; transition: all 0.2s; color: white; }
            .ballet-btn:hover { transform: translateY(-1px); box-shadow: 0 3px 8px rgba(0,0,0,0.2); }
            .ballet-btn:active { transform: translateY(0); }
            .ballet-btn-loyalty { background: linear-gradient(to right, #ff6b6b, #ff8e8e); }
            .ballet-btn-lust { background: linear-gradient(to right, #4ecdc4, #44a08d); }
            .ballet-btn-corruption { background: linear-gradient(to right, #ffa726, #ff9800); }
            .ballet-btn-submission { background: linear-gradient(to right, #ab47bc, #8e24aa); }
            .ballet-btn-secondary { background: linear-gradient(to right, #78909c, #546e7a); }
            .ballet-btn-warning { background: linear-gradient(to right, #ef5350, #e53935); }
            .ballet-notification { position: fixed; top: 20px; right: 20px; padding: 12px 20px; border-radius: 6px; color: white; z-index: 10000; animation: slideInRight 0.3s ease-out, fadeOut 0.3s ease-out 2.7s; max-width: 300px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
            .ballet-notification.success { background: linear-gradient(to right, #4CAF50, #2E7D32); border-left: 4px solid #1B5E20; }
            .ballet-notification.info { background: linear-gradient(to right, #2196F3, #0D47A1); border-left: 4px solid #01579B; }
            .ballet-notification.warning { background: linear-gradient(to right, #FF9800, #EF6C00); border-left: 4px solid #E65100; }
            .ballet-notification.error { background: linear-gradient(to right, #F44336, #C62828); border-left: 4px solid #B71C1C; }
            @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
            @keyframes fadeOut { from { opacity: 1; } to { opacity: 0; } }
            .ballet-stat-change { animation: pulse 0.5s ease-in-out; }
            @keyframes pulse { 0% { transform: scale(1); } 50% { transform: scale(1.05); } 100% { transform: scale(1); } }
        `;
        document.head.appendChild(style);
    }
    
    showNotification(message, type = 'info') {
        if (!this.config.notifyChanges && type !== 'error') return;
        const oldNotifs = document.querySelectorAll('.ballet-notification');
        oldNotifs.forEach(notif => {
            if (notif.style.animationName === 'fadeOut' || notif.style.opacity === '0') {
                notif.remove();
            }
        });
        
        const notification = document.createElement('div');
        notification.className = `ballet-notification ${type}`;
        notification.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <span style="font-size: 18px;">${this.getNotificationIcon(type)}</span>
                <span style="flex: 1;">${message}</span>
            </div>
        `;
        
        document.body.appendChild(notification);
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'fadeOut 0.3s ease-out';
                setTimeout(() => { notification.remove(); }, 300);
            }
        }, 3000);
    }
    
    getNotificationIcon(type) {
        const icons = { success: '✅', info: 'ℹ️', warning: '⚠️', error: '❌' };
        return icons[type] || 'ℹ️';
    }
    
    showWelcomeMessage() {
        this.showNotification(
            `芭蕾舞世界自动化系统已加载! v${this.version}<br>点击工具栏🎭图标打开控制面板`,
            'info'
        );
        
        setTimeout(() => {
            if (this.config.autoUpdateAI) {
                this.components.prompt?.injectOpeningMessage();
            }
        }, 1000);
    }
    
    showError(message) {
        this.showNotification(`错误: ${message}`, 'error');
    }
    
    async bindEvents() {
        window.addEventListener('balletStatChange', (e) => {
            this.updateQuickStats();
            if (e.detail && this.config.notifyChanges) {
                const statName = this.components.stats.getStatName(e.detail.stat);
                const change = e.detail.change > 0 ? `+${e.detail.change}` : e.detail.change;
                this.showNotification(`${statName} ${change} → ${e.detail.newValue}`, 'info');
            }
        });
        
        window.addEventListener('balletStageChange', (e) => {
            this.showNotification(
                `🎭 ${this.components.stats.getStatName(e.detail.stat)}进入第${e.detail.stage}阶段<br>${e.detail.description}`,
                'warning'
            );
            this.updateQuickStats();
        });
        
        window.addEventListener('beforeunload', () => {
            this.saveAllData();
        });
    }
    
    saveAllData() {
        this.saveConfig();
        if (this.components.stats) {
            this.components.stats.saveAll();
        }
        this.autoBackup();
    }
    
    loadAllData() {
        if (this.components.stats) {
            this.components.stats.loadAll();
            this.updateQuickStats();
        }
    }
    
    saveConfig() {
        localStorage.setItem('ballet_world_config', JSON.stringify(this.config));
    }
    
    autoBackup() {
        const backup = {
            timestamp: new Date().toISOString(),
            version: this.version,
            stats: this.components.stats?.getStats() || {},
            config: this.config
        };
        
        const backups = JSON.parse(localStorage.getItem('ballet_world_backups') || '[]');
        backups.unshift(backup);
        if (backups.length > 5) backups.pop();
        localStorage.setItem('ballet_world_backups', JSON.stringify(backups));
    }
    
    exportData() {
        const data = {
            exportDate: new Date().toISOString(),
            plugin: this.name,
            version: this.version,
            stats: this.components.stats?.getStats() || {},
            config: this.config
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ballet-world-data-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showNotification('数据导出成功!', 'success');
    }
}

// 导出插件
export default BalletWorldPlugin;