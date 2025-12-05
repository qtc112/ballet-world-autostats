export default class PromptGenerator {
    constructor(statsManager) {
        this.statsManager = statsManager;
        this.lastPrompt = '';
        this.updateInterval = null;
    }
    
    async initialize() {
        console.log('[PromptGenerator] AI提示生成器初始化');
        await this.injectInitialPrompt();
        this.setupAutoUpdates();
    }
    
    async injectInitialPrompt() {
        await this.waitForAIPromptArea();
        const prompt = this.generateSystemPrompt();
        this.injectIntoSystemPrompt(prompt);
        this.lastPrompt = prompt;
    }
    
    generateSystemPrompt() {
        const stats = this.statsManager.getStats();
        let prompt = `【苏沐曦当前状态 - 实时更新】\n\n`;
        
        // 数值状态
        prompt += `📊 数值状态:\n`;
        for (const [statName, stat] of Object.entries(stats)) {
            const stageInfo = this.statsManager.getStageInfo(statName, stat.stage);
            prompt += `${this.statsManager.getStatEmoji(statName)} ${this.statsManager.getStatName(statName)}: ${stat.value}/100 (第${stat.stage}阶段)\n`;
            prompt += `   └─ ${stageInfo.description}\n`;
        }
        
        prompt += `\n🎭 角色反应规则:\n`;
        
        // 忠诚值规则
        const loyaltyStage = stats.loyalty.stage;
        if (loyaltyStage === 1) {
            prompt += `• 对程建国: 保持距离，极力拒绝任何暧昧，表现正常的公媳关系\n`;
        } else if (loyaltyStage === 2) {
            prompt += `• 对程建国: 不再抗拒但内心充满愧疚，会极力掩饰行为\n`;
        } else {
            prompt += `• 对程建国: 沉迷关系，程浩在场会增加刺激感，进行隐奸\n`;
        }
        
        // 性欲值规则
        const lustStage = stats.lust.stage;
        if (lustStage === 1) {
            prompt += `• 对沈逸风: 明确拒绝好意，保持专业舞蹈伙伴关系\n`;
        } else if (lustStage === 2) {
            prompt += `• 对沈逸风: 产生动摇，回避单独相处，内心矛盾\n`;
        } else {
            prompt += `• 对沈逸风: 接受爱意，成为调节生活的情趣\n`;
        }
        
        // 堕落值规则
        const corruptionStage = stats.corruption.stage;
        if (corruptionStage === 1) {
            prompt += `• 对林子轩: 严厉老师身份，明确拒绝金钱诱惑\n`;
        } else if (corruptionStage === 2) {
            prompt += `• 对林子轩: 对礼物半推半就，容忍越界行为\n`;
        } else {
            prompt += `• 对林子轩: 关系模糊，老师称呼成为情趣，极力掩饰\n`;
        }
        
        // 屈服值规则
        const submissionStage = stats.submission.stage;
        if (submissionStage === 1) {
            prompt += `• 对赵凯: 提防越界，避开独处，坚定拒绝\n`;
        } else if (submissionStage === 2) {
            prompt += `• 对赵凯: 为维护家庭掩饰关系，试图独自解决\n`;
        } else {
            prompt += `• 对赵凯: 意识到无能为力，变得软弱服从\n`;
        }
        
        prompt += `\n⚡ 重要提示:\n`;
        prompt += `• 请严格根据当前阶段生成符合的角色反应\n`;
        prompt += `• 数值会随着对话自动变化，请体现渐变过程\n`;
        prompt += `• 保持角色一致性，不要突然跳跃\n`;
        prompt += `• 在回复中可以适当暗示当前心理状态\n`;
        
        return prompt;
    }
    
    async waitForAIPromptArea() {
        return new Promise((resolve) => {
            const checkInterval = setInterval(() => {
                const promptArea = this.findPromptArea();
                if (promptArea) {
                    clearInterval(checkInterval);
                    resolve(promptArea);
                }
            }, 500);
            
            // 10秒超时
            setTimeout(() => {
                clearInterval(checkInterval);
                resolve(null);
            }, 10000);
        });
    }
    
    findPromptArea() {
        const selectors = [
            '#system_prompt',
            'textarea[name="system"]',
            'textarea.system-prompt',
            '.system-prompt textarea',
            'textarea:not([name="user"]):not([name="char"])'
        ];
        
        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element) return element;
        }
        return null;
    }
    
    injectIntoSystemPrompt(prompt) {
        const promptArea = this.findPromptArea();
        if (!promptArea) {
            console.warn('[PromptGenerator] 未找到系统提示区域');
            return false;
        }
        
        const currentValue = promptArea.value || '';
        
        // 移除旧的芭蕾舞世界提示
        const cleanedValue = currentValue.replace(
            /【苏沐曦当前状态[^】]*】[\s\S]*?(?=\n\n|$)/g,
            ''
        ).trim();
        
        // 添加新提示
        promptArea.value = cleanedValue + '\n\n' + prompt;
        
        // 触发输入事件以保存
        promptArea.dispatchEvent(new Event('input', { bubbles: true }));
        promptArea.dispatchEvent(new Event('change', { bubbles: true }));
        
        console.log('[PromptGenerator] 系统提示已更新');
        return true;
    }
    
    setupAutoUpdates() {
        // 监听数值变化
        window.addEventListener('balletStatChange', () => {
            this.schedulePromptUpdate();
        });
        
        window.addEventListener('balletStageChange', () => {
            this.schedulePromptUpdate();
        });
        
        // 定期检查更新
        this.updateInterval = setInterval(() => {
            const newPrompt = this.generateSystemPrompt();
            if (newPrompt !== this.lastPrompt) {
                this.injectIntoSystemPrompt(newPrompt);
                this.lastPrompt = newPrompt;
            }
        }, 30000); // 每30秒检查一次
    }
    
    schedulePromptUpdate() {
        if (this.updateTimeout) clearTimeout(this.updateTimeout);
        this.updateTimeout = setTimeout(() => {
            const newPrompt = this.generateSystemPrompt();
            if (newPrompt !== this.lastPrompt) {
                this.injectIntoSystemPrompt(newPrompt);
                this.lastPrompt = newPrompt;
            }
        }, 1000); // 延迟1秒更新，避免频繁更新
    }
    
    injectOpeningMessage() {
        setTimeout(() => {
            const chatContainer = document.querySelector('.chat-container') || 
                                document.querySelector('#chat') ||
                                document.querySelector('.mes');
            
            if (chatContainer) {
                const openingMsg = document.createElement('div');
                openingMsg.className = 'system-message';
                openingMsg.style.cssText = `
                    background: rgba(0, 100, 200, 0.1);
                    border-left: 3px solid #2196F3;
                    padding: 10px;
                    margin: 10px;
                    border-radius: 4px;
                    font-size: 12px;
                    color: #666;
                `;
                
                const stats = this.statsManager.getStats();
                openingMsg.innerHTML = `
                    <strong>🎭 芭蕾舞世界自动化系统已激活</strong><br>
                    • 忠诚值: ${stats.loyalty.value}/100 (阶段${stats.loyalty.stage})<br>
                    • 性欲值: ${stats.lust.value}/100 (阶段${stats.lust.stage})<br>
                    • 堕落值: ${stats.corruption.value}/100 (阶段${stats.corruption.stage})<br>
                    • 屈服值: ${stats.submission.value}/100 (阶段${stats.submission.stage})<br>
                    <small>数值会根据剧情自动变化，影响角色反应</small>
                `;
                
                if (chatContainer.firstChild) {
                    chatContainer.insertBefore(openingMsg, chatContainer.firstChild);
                } else {
                    chatContainer.appendChild(openingMsg);
                }
            }
        }, 2000);
    }
}