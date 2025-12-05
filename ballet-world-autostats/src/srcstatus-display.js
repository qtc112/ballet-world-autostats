export default class StatusDisplay {
    constructor(statsManager) {
        this.statsManager = statsManager;
        this.container = null;
        this.isVisible = true;
        this.updateInterval = null;
    }
    
    async initialize() {
        console.log('[StatusDisplay] 状态显示初始化');
        this.createStatusBar();
        this.setupAutoUpdate();
        this.setupDragAndDrop();
    }
    
    createStatusBar() {
        this.container = document.createElement('div');
        this.container.id = 'ballet-status-bar';
        this.container.className = 'ballet-status-container';
        
        this.container.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(30, 30, 30, 0.95);
            backdrop-filter: blur(10px);
            border: 1px solid #444;
            border-radius: 10px;
            padding: 15px;
            width: 280px;
            z-index: 9998;
            box-shadow: 0 5px 25px rgba(0,0,0,0.3);
            color: #fff;
            font-family: 'Segoe UI', sans-serif;
            font-size: 12px;
            transition: all 0.3s ease;
            user-select: none;
        `;
        
        this.updateContent();
        
        // 添加标题栏
        const titleBar = document.createElement('div');
        titleBar.style.cssText = `
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px solid #555;
        `;
        
        titleBar.innerHTML = `
            <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 18px;">🎭</span>
                <span style="font-weight: bold; color: #ff6b9d;">苏沐曦状态</span>
            </div>
            <div style="display: flex; gap: 5px;">
                <button id="ballet-minimize" style="background: none; border: none; color: #999; cursor: pointer; font-size: 14px;">−</button>
                <button id="ballet-close-display" style="background: none; border: none; color: #999; cursor: pointer; font-size: 16px;">×</button>
            </div>
        `;
        
        this.container.insertBefore(titleBar, this.container.firstChild);
        
        // 添加控制按钮
        const controls = document.createElement('div');
        controls.style.cssText = `
            display: flex;
            justify-content: space-between;
            margin-top: 15px;
            padding-top: 10px;
            border-top: 1px solid #555;
            font-size: 10px;
        `;
        
        controls.innerHTML = `
            <span style="color: #888;">自动更新中...</span>
            <button id="ballet-refresh" style="background: #444; border: none; color: white; padding: 2px 8px; border-radius: 3px; cursor: pointer; font-size: 10px;">刷新</button>
        `;
        
        this.container.appendChild(controls);
        
        document.body.appendChild(this.container);
        this.bindEvents();
    }
    
    updateContent() {
        if (!this.container || !this.isVisible) return;
        
        const stats = this.statsManager.getStats();
        let content = '';
        
        for (const [statName, stat] of Object.entries(stats)) {
            const percentage = (stat.value / stat.max) * 100;
            const stageInfo = this.statsManager.getStageInfo(statName, stat.stage);
            
            content += `
                <div class="stat-item" data-stat="${statName}" style="margin-bottom: 15px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="font-size: 16px;">${this.statsManager.getStatEmoji(statName)}</span>
                            <span>${this.statsManager.getStatName(statName)}</span>
                        </div>
                        <div style="font-size: 11px; background: #444; padding: 2px 6px; border-radius: 10px;">
                            阶段 ${stat.stage}
                        </div>
                    </div>
                    
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div style="flex: 1; background: #333; height: 8px; border-radius: 4px; overflow: hidden;">
                            <div class="stat-bar" style="height: 100%; width: ${percentage}%; background: ${this.getBarColor(percentage)}; border-radius: 4px; transition: width 0.5s ease, background 0.5s ease;"></div>
                        </div>
                        <div style="font-size: 11px; min-width: 40px; text-align: right;">
                            ${stat.value}/${stat.max}
                        </div>
                    </div>
                    
                    <div style="font-size: 10px; color: #aaa; margin-top: 3px; line-height: 1.3;">
                        ${stageInfo.description}
                    </div>
                </div>
            `;
        }
        
        // 更新内容区域
        const contentDiv = this.container.querySelector('#ballet-stats-content') || 
                          (() => {
                              const div = document.createElement('div');
                              div.id = 'ballet-stats-content';
                              this.container.insertBefore(div, this.container.querySelector('div:last-child'));
                              return div;
                          })();
        
        contentDiv.innerHTML = content;
        
        // 添加变化动画
        this.container.querySelectorAll('.stat-item').forEach(item => {
            item.classList.remove('stat-change');
            void item.offsetWidth; // 触发重排
            item.classList.add('stat-change');
        });
    }
    
    getBarColor(percentage) {
        if (percentage >= 70) return 'linear-gradient(to right, #4CAF50, #2E7D32)';
        if (percentage >= 40) return 'linear-gradient(to right, #FFC107, #FF9800)';
        return 'linear-gradient(to right, #F44336, #D32F2F)';
    }
    
    setupAutoUpdate() {
        // 监听数值变化
        window.addEventListener('balletStatChange', () => {
            this.updateContent();
        });
        
        window.addEventListener('balletStageChange', () => {
            this.updateContent();
        });
        
        // 定期更新
        this.updateInterval = setInterval(() => {
            this.updateContent();
        }, 5000);
    }
    
    setupDragAndDrop() {
        let isDragging = false;
        let offsetX, offsetY;
        
        const titleBar = this.container.querySelector('div:first-child');
        
        titleBar.style.cursor = 'move';
        
        titleBar.addEventListener('mousedown', (e) => {
            if (e.target.tagName === 'BUTTON') return;
            
            isDragging = true;
            offsetX = e.clientX - this.container.offsetLeft;
            offsetY = e.clientY - this.container.offsetTop;
            
            this.container.style.cursor = 'grabbing';
            this.container.style.opacity = '0.8';
            
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });
        
        const onMouseMove = (e) => {
            if (!isDragging) return;
            
            this.container.style.left = (e.clientX - offsetX) + 'px';
            this.container.style.top = (e.clientY - offsetY) + 'px';
            this.container.style.right = 'auto';
        };
        
        const onMouseUp = () => {
            isDragging = false;
            this.container.style.cursor = '';
            this.container.style.opacity = '1';
            
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            
            // 保存位置
            this.savePosition();
        };
    }
    
    savePosition() {
        const position = {
            left: this.container.style.left,
            top: this.container.style.top,
            right: this.container.style.right
        };
        localStorage.setItem('ballet_status_position', JSON.stringify(position));
    }
    
    loadPosition() {
        const saved = localStorage.getItem('ballet_status_position');
        if (saved) {
            const position = JSON.parse(saved);
            Object.assign(this.container.style, position);
        }
    }
    
    bindEvents() {
        // 最小化按钮
        this.container.querySelector('#ballet-minimize').addEventListener('click', () => {
            this.toggleMinimize();
        });
        
        // 关闭按钮
        this.container.querySelector('#ballet-close-display').addEventListener('click', () => {
            this.hide();
        });
        
        // 刷新按钮
        this.container.querySelector('#ballet-refresh').addEventListener('click', () => {
            this.updateContent();
        });
        
        // 点击统计项显示详情
        this.container.addEventListener('click', (e) => {
            const statItem = e.target.closest('.stat-item');
            if (statItem) {
                const statName = statItem.dataset.stat;
                this.showStatDetails(statName);
            }
        });
    }
    
    toggleMinimize() {
        const content = this.container.querySelector('#ballet-stats-content');
        const controls = this.container.querySelector('div:last-child');
        
        if (content.style.display !== 'none') {
            content.style.display = 'none';
            controls.style.display = 'none';
            this.container.style.width = '180px';
            this.container.querySelector('#ballet-minimize').textContent = '+';
        } else {
            content.style.display = 'block';
            controls.style.display = 'flex';
            this.container.style.width = '280px';
            this.container.querySelector('#ballet-minimize').textContent = '−';
        }
    }
    
    showStatDetails(statName) {
        const stat = this.statsManager.getStats()[statName];
        const stageInfo = this.statsManager.getStageInfo(statName, stat.stage);
        
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(40, 40, 40, 0.98);
            border: 2px solid #666;
            border-radius: 10px;
            padding: 20px;
            width: 300px;
            z-index: 10001;
            color: white;
            box-shadow: 0 10px 40px rgba(0,0,0,0.5);
        `;
        
        modal.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h3 style="margin: 0; color: #ff6b9d;">
                    ${this.statsManager.getStatEmoji(statName)} ${this.statsManager.getStatName(statName)}
                </h3>
                <button onclick="this.parentNode.parentNode.remove()" style="background: none; border: none; color: #999; cursor: pointer; font-size: 20px;">×</button>
            </div>
            
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="font-size: 36px; font-weight: bold; margin-bottom: 5px;">${stat.value}/${stat.max}</div>
                <div style="font-size: 14px; color: #aaa;">第${stat.stage}阶段</div>
            </div>
            
            <div style="background: #333; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
                <div style="font-size: 13px; margin-bottom: 10px; color: #ff6b9d;">阶段特征</div>
                <div style="font-size: 12px; color: #ccc;">${stageInfo.description}</div>
            </div>
            
            <div style="font-size: 11px; color: #888; text-align: center;">
                点击外部关闭
            </div>
        `;
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
        
        document.body.appendChild(modal);
    }
    
    hide() {
        this.isVisible = false;
        this.container.style.display = 'none';
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
        }
    }
    
    show() {
        this.isVisible = true;
        this.container.style.display = 'block';
        this.setupAutoUpdate();
        this.updateContent();
    }
}