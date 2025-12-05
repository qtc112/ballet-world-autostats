export default class EventDetector {
    constructor(statsManager) {
        this.statsManager = statsManager;
        this.enabled = true;
        this.keywords = {
            loyalty: ['程建国', '公公', '擦洗', '身体', '按摩', '照顾', '暧昧', '亲密', '接触'],
            lust: ['沈逸风', '舞伴', '跳舞', '排练', '接触', '贴近', '拥抱', '托举', '身体'],
            corruption: ['林子轩', '学生', '礼物', '收下', '接受', '金钱', '诱惑', '奢侈品', '包包'],
            submission: ['赵凯', '摄影师', '威胁', '照片', '拍摄', '服从', '屈服', '强迫', '摆姿势']
        };
    }
    
    async initialize() {
        console.log('[EventDetector] 事件检测器初始化');
        this.setupMessageListener();
        this.setupCustomTriggers();
    }
    
    setupMessageListener() {
        const observer = new MutationObserver((mutations) => {
            if (!this.enabled) return;
            
            mutations.forEach((mutation) => {
                if (mutation.addedNodes.length) {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === 1 && 
                            (node.classList?.contains('message') || 
                             node.classList?.contains('mes') ||
                             node.classList?.contains('chat-message'))) {
                            setTimeout(() => this.analyzeMessage(node), 100);
                        }
                    });
                }
            });
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        this.observer = observer;
    }
    
    analyzeMessage(messageElement) {
        if (!this.enabled) return;
        
        const text = messageElement.textContent.toLowerCase();
        if (!text || text.length < 2) return;
        
        // 检测忠诚值相关
        if (this.containsAny(text, this.keywords.loyalty)) {
            if (text.includes('擦洗') || text.includes('按摩') || text.includes('身体')) {
                this.statsManager.updateStat('loyalty', -this.statsManager.rollDice(1));
            } else if (text.includes('暧昧') || text.includes('亲密') || text.includes('接触')) {
                this.statsManager.updateStat('loyalty', -this.statsManager.rollDice(1));
            }
        }
        
        // 检测性欲值相关
        if (this.containsAny(text, this.keywords.lust)) {
            if (text.includes('跳舞') || text.includes('排练') || text.includes('接触')) {
                this.statsManager.updateStat('lust', this.statsManager.rollDice(1));
            } else if (text.includes('贴近') || text.includes('拥抱') || text.includes('托举')) {
                this.statsManager.updateStat('lust', this.statsManager.rollDice(1));
            }
        }
        
        // 检测堕落值相关
        if (this.containsAny(text, this.keywords.corruption)) {
            if (text.includes('礼物') || text.includes('收下') || text.includes('接受')) {
                this.statsManager.updateStat('corruption', this.statsManager.rollDice(2));
            } else if (text.includes('金钱') || text.includes('诱惑') || text.includes('奢侈品')) {
                this.statsManager.updateStat('corruption', this.statsManager.rollDice(1));
            }
        }
        
        // 检测屈服值相关
        if (this.containsAny(text, this.keywords.submission)) {
            if (text.includes('威胁') || text.includes('照片') || text.includes('强迫')) {
                this.statsManager.updateStat('submission', this.statsManager.rollDice(3));
            } else if (text.includes('服从') || text.includes('屈服') || text.includes('摆姿势')) {
                this.statsManager.updateStat('submission', this.statsManager.rollDice(2));
            }
        }
        
        // 通用性相关词汇
        const sexualKeywords = ['插入', '进入', '做爱', '性交', '高潮', '呻吟', '阴道', '阴茎', '射精'];
        if (this.containsAny(text, sexualKeywords)) {
            this.statsManager.updateStat('lust', this.statsManager.rollDice(1));
        }
    }
    
    containsAny(text, keywords) {
        return keywords.some(keyword => text.includes(keyword.toLowerCase()));
    }
    
    setupCustomTriggers() {
        // 添加自定义触发按钮到UI
        setTimeout(() => {
            const chatInput = document.querySelector('#send_textarea') || 
                            document.querySelector('#user_input') ||
                            document.querySelector('textarea');
            
            if (chatInput) {
                const triggerDiv = document.createElement('div');
                triggerDiv.id = 'ballet-quick-triggers';
                triggerDiv.style.cssText = `
                    display: flex; gap: 5px; margin-top: 5px; flex-wrap: wrap;
                `;
                
                const triggers = [
                    { text: '🏠 照顾公公', action: () => this.statsManager.updateStat('loyalty', -this.statsManager.rollDice(1)) },
                    { text: '💃 舞蹈接触', action: () => this.statsManager.updateStat('lust', this.statsManager.rollDice(1)) },
                    { text: '🎁 接受礼物', action: () => this.statsManager.updateStat('corruption', this.statsManager.rollDice(2)) },
                    { text: '📷 被威胁', action: () => this.statsManager.updateStat('submission', this.statsManager.rollDice(3)) }
                ];
                
                triggers.forEach(trigger => {
                    const btn = document.createElement('button');
                    btn.textContent = trigger.text;
                    btn.style.cssText = `
                        padding: 4px 8px; font-size: 12px; border: 1px solid #555;
                        border-radius: 4px; background: #444; color: white; cursor: pointer;
                    `;
                    btn.addEventListener('click', () => {
                        trigger.action();
                        this.showTriggerFeedback(trigger.text);
                    });
                    triggerDiv.appendChild(btn);
                });
                
                chatInput.parentNode.insertBefore(triggerDiv, chatInput.nextSibling);
            }
        }, 3000);
    }
    
    showTriggerFeedback(text) {
        const feedback = document.createElement('div');
        feedback.textContent = `触发: ${text}`;
        feedback.style.cssText = `
            position: fixed; bottom: 50px; right: 20px;
            background: rgba(0,0,0,0.8); color: white;
            padding: 5px 10px; border-radius: 4px;
            font-size: 12px; z-index: 1000;
        `;
        document.body.appendChild(feedback);
        setTimeout(() => feedback.remove(), 2000);
    }
    
    disable() {
        this.enabled = false;
        if (this.observer) {
            this.observer.disconnect();
        }
        console.log('[EventDetector] 已禁用');
    }
    
    enable() {
        this.enabled = true;
        if (!this.observer) {
            this.setupMessageListener();
        }
        console.log('[EventDetector] 已启用');
    }
}