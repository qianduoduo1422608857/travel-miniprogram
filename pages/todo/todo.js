// 待办页面逻辑
Page({
  data: {
    todoPlans: [],        // 所有攻略的待办
    totalStats: {
      total: 0,
      completed: 0,
      percent: 0
    }
  },

  onLoad() {
    this.loadTodoPlans()
  },

  onShow() {
    this.loadTodoPlans()
    
    // 检查是否需要展开某个攻略
    const app = getApp()
    if (app.globalData && app.globalData.expandPlanId) {
      const planId = app.globalData.expandPlanId
      // 延迟一点确保数据加载完成
      setTimeout(() => {
        this.expandPlanById(planId)
        // 清除全局数据
        app.globalData.expandPlanId = null
      }, 100)
    }
  },

  // 加载所有待办
  loadTodoPlans() {
    const todos = wx.getStorageSync('planTodos') || {}
    const todoPlans = []
    let totalAll = 0
    let completedAll = 0

    // 遍历所有攻略的待办
    for (const planId in todos) {
      const plan = todos[planId]
      let total = 0
      let completed = 0
      const days = []

      // 统计每天的待办
      plan.days.forEach(day => {
        const items = day.items || []
        const dayCompleted = items.filter(item => item.completed).length
        
        days.push({
          day: day.day,
          total: items.length,
          completed: dayCompleted,
          items: items
        })
        
        total += items.length
        completed += dayCompleted
      })

      const percent = total > 0 ? Math.round((completed / total) * 100) : 0

      todoPlans.push({
        planId,
        title: plan.title,
        days,
        total,
        completed,
        percent,
        expanded: false
      })

      totalAll += total
      completedAll += completed
    }

    // 计算总进度
    const totalPercent = totalAll > 0 ? Math.round((completedAll / totalAll) * 100) : 0

    this.setData({
      todoPlans,
      totalStats: {
        total: totalAll,
        completed: completedAll,
        percent: totalPercent
      }
    })
  },

  // 展开/折叠攻略
  togglePlan(e) {
    const planId = e.currentTarget.dataset.planId
    const todoPlans = this.data.todoPlans.map(plan => {
      if (plan.planId === planId) {
        return { ...plan, expanded: !plan.expanded }
      }
      return plan
    })
    this.setData({ todoPlans })
  },

  // 切换待办状态
  toggleTodo(e) {
    const { planId, todoId } = e.currentTarget.dataset
    
    // 保存当前展开状态
    const expandedStates = {}
    this.data.todoPlans.forEach(plan => {
      expandedStates[plan.planId] = plan.expanded
    })
    
    // 更新本地存储
    const todos = wx.getStorageSync('planTodos') || {}
    const plan = todos[planId]
    
    if (plan) {
      plan.days.forEach(day => {
        const item = day.items.find(item => item.id === todoId)
        if (item) {
          item.completed = !item.completed
        }
      })
      
      wx.setStorageSync('planTodos', todos)
      
      // 重新加载并恢复展开状态
      this.loadTodoPlans()
      
      // 恢复展开状态
      const todoPlans = this.data.todoPlans.map(plan => ({
        ...plan,
        expanded: expandedStates[plan.planId] || false
      }))
      this.setData({ todoPlans })
    }
  },

  // 根据 planId 展开指定攻略
  expandPlanById(planId) {
    console.log('>>> expandPlanById 被调用, planId:', planId)
    console.log('>>> 当前 todoPlans 数量:', this.data.todoPlans.length)
    
    const index = this.data.todoPlans.findIndex(p => p.planId === planId)
    console.log('>>> 查找索引:', index)
    
    if (index >= 0) {
      console.log('>>> 找到了，准备展开')
      const todoPlans = this.data.todoPlans.map((plan, i) => {
        if (plan.planId === planId) {
          console.log('>>> 匹配成功, plan.planId:', plan.planId)
          return { ...plan, expanded: true }
        }
        return plan
      })
      this.setData({ todoPlans })
      console.log('>>> 展开完成')
      
      // 滚动到顶部显示新攻略
      wx.pageScrollTo({
        top: 0,
        duration: 300
      })
    } else {
      console.log('>>> 未找到攻略, planId:', planId)
      console.log('>>> todoPlans 中的所有 planId:', this.data.todoPlans.map(p => p.planId))
    }
  }
})
