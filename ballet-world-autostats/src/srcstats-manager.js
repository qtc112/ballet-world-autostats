export default class StatsManager {
    constructor() {
        this.stats = {
            loyalty: { value: 100, max: 100, min: 0, stage: 1 },
            lust: { value: 0, max: 100, min: 0, stage: 1 },
            corruption: { value: 0, max: 100, min: 0, stage: 1 },
            submission: { value: 0, max: 100, min: 0, stage: 1 }
        };
        
        this.stageConfig = this.loadStageConfig();
        this.history = [];
        this.notifyEnabled = true;
    }
    
    async initialize() {
        await this.loadFromStorage();
        console.log('[StatsManager] 初始化完成');
    }
    
    updateStat(statName, change) {
        if (!this.stats[statName]) return null;
        
        const oldValue = this.stats[statName].value;
        const oldStage = this.stats[statName].stage;
        
        let newValue = oldValue + change;
        newValue = Math.max(this.stats[statName].min, Math.min(this.stats[statName].max, newValue));
        
        this.stats[statName].value = newValue;
        this.checkAndUpdateStage(statName);
        this.recordChange(statName, oldValue, newValue, change, oldStage);
        this.triggerChangeEvent(statName, oldValue, newValue, change);
        
        return { oldValue, newValue, change };
    }
    
    checkAndUpdateStage(statName) {
        const stat = this.stats[statName];
        const config = this.stageConfig[statName];
        if (!config) return;
        
        for (const [stageStr, range] of Object.entries(config)) {
            const stage = parseInt(stageStr);
            if (stat.value >= range.min && stat.value <= range.max) {
                if (stat.stage !== stage) {
                    const oldStage = stat.stage;
                    stat.stage = stage;
                    this.triggerStageChangeEvent(statName, oldStage, stage, range);
                }
                break;
            }
        }
    }
    
    triggerChangeEvent(statName, oldValue, newValue, change) {
        const event = new CustomEvent('balletStatChange', {
            detail: { stat: statName, oldValue, newValue, change, timestamp: Date.now() }
        });
        window.dispatchEvent(event);
    }
    
    triggerStageChangeEvent(statName, oldStage, newStage, stageInfo) {
        const event = new CustomEvent('balletStageChange', {
            detail: {
                stat: statName,
                oldStage,
                newStage,
                description: stageInfo.description,
                timestamp: Date.now()
            }
        });
        window.dispatchEvent(event);
    }
    
    rollDice(diceCount, faceCount = 6) {
        let total = 0;
        for (let i = 0; i < diceCount; i++) {
            total += Math.floor(Math.random() * faceCount) + 1;
        }
        return total;
    }
    
    recordChange(statName, oldValue, newValue, change, oldStage) {
        this.history.push({
            timestamp: Date.now(),
            stat: statName,
            oldValue,
            newValue,
            change,
            oldStage,
            newStage: this.stats[statName].stage
        });
        
        if (this.history.length > 100) {
            this.history.shift();
        }
    }
    
    getStats() {
        return { ...this.stats };
    }
    
    getStatName(statName) {
        const names = {
            loyalty: '忠诚值',
            lust: '性欲值', 
            corruption: '堕落值',
            submission: '屈服值'
        };
        return names[statName] || statName;
    }
    
    getStatEmoji(statName) {
        const emojis = {
            loyalty: '💖',
            lust: '🔥',
            corruption: '😈',
            submission: '🙏'
        };
        return emojis[statName] || '📊';
    }
    
    getStageInfo(statName, stage) {
        return this.stageConfig[statName]?.[stage] || { description: '未知阶段' };
    }
    
    loadStageConfig() {
        return {
            loyalty: {
                1: { min: 70, max: 100, description: "极力拒绝暧昧，保持正常公媳关系" },
                2: { min: 40, max: 69, description: "不再抗拒但愧疚，极力掩饰行为" },
                3: { min: 0, max: 39, description: "沉迷关系，程浩成为隐奸情趣" }
            },
            lust: {
                1: { min: 0, max: 33, description: "明确拒绝沈逸风的好意" },
                2: { min: 34, max: 66, description: "产生动摇，回避单独相处" },
                3: { min: 67, max: 100, description: "接受爱意，成为生活情趣" }
            },
            corruption: {
                1: { min: 0, max: 33, description: "明确拒绝金钱诱惑，保持老师身份" },
                2: { min: 34, max: 66, description: "对礼物半推半就，容忍越界行为" },
                3: { min: 67, max: 100, description: "关系模糊不清，老师称呼成为情趣" }
            },
            submission: {
                1: { min: 0, max: 33, description: "提防赵凯，避开独处，坚定拒绝" },
                2: { min: 34, max: 66, description: "为维护家庭掩饰关系，试图独自解决" },
                3: { min: 67, max: 100, description: "意识到无能为力，变得软弱服从" }
            }
        };
    }
    
    async loadFromStorage() {
        try {
            const saved = localStorage.getItem('ballet_stats');
            if (saved) {
                const data = JSON.parse(saved);
                Object.assign(this.stats, data.stats || {});
                this.history = data.history || [];
                
                Object.keys(this.stats).forEach(stat => {
                    this.checkAndUpdateStage(stat);
                });
                
                console.log('[StatsManager] 从存储加载数据');
            }
        } catch (error) {
            console.warn('[StatsManager] 加载存储数据失败:', error);
        }
    }
    
    saveAll() {
        const data = {
            stats: this.stats,
            history: this.history,
            savedAt: Date.now()
        };
        
        localStorage.setItem('ballet_stats', JSON.stringify(data));
        console.log('[StatsManager] 数据已保存');
    }
    
    resetAll() {
        this.stats = {
            loyalty: { value: 100, max: 100, min: 0, stage: 1 },
            lust: { value: 0, max: 100, min: 0, stage: 1 },
            corruption: { value: 0, max: 100, min: 0, stage: 1 },
            submission: { value: 0, max: 100, min: 0, stage: 1 }
        };
        
        this.history = [];
        
        Object.keys(this.stats).forEach(stat => {
            this.triggerChangeEvent(stat, 0, this.stats[stat].value, 0);
            this.checkAndUpdateStage(stat);
        });
        
        this.saveAll();
    }
    
    setNotifyEnabled(enabled) {
        this.notifyEnabled = enabled;
    }
}