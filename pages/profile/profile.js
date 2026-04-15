// 我的页面逻辑
Page({
  data: {
    historyCount: 0,
    stats: {
      cities: 0,
      days: 0,
      attractions: 0
    },
    todoStats: {
      total: 0,
      completed: 0
    }
  },

  onLoad() {
    this.loadStats()
  },

  onShow() {
    this.loadStats()
  },

  // 加载统计数据
  loadStats() {
    const history = wx.getStorageSync('savedPlans') || []
    const historyCount = history.length
    
    // 统计城市数和天数
    const cities = new Set()
    let totalDays = 0
    let totalAttractions = 0
    
    history.forEach(item => {
      if (item.plan && item.plan.destination) {
        cities.add(item.plan.destination)
      }
      if (item.plan && item.plan.days) {
        totalDays += parseInt(item.plan.days)
      }
      if (item.plan && item.plan.itinerary) {
        item.plan.itinerary.forEach(day => {
          if (day.activities) {
            totalAttractions += day.activities.filter(a => a.type === '景点').length
          }
        })
      }
    })

    // 加载待办统计
    const todos = wx.getStorageSync('planTodos') || {}
    let todoTotal = 0
    let todoCompleted = 0
    
    for (const planId in todos) {
      const plan = todos[planId]
      plan.days.forEach(day => {
        todoTotal += day.items.length
        todoCompleted += day.items.filter(item => item.completed).length
      })
    }

    this.setData({
      historyCount,
      stats: {
        cities: cities.size,
        days: totalDays,
        attractions: totalAttractions
      },
      todoStats: {
        total: todoTotal,
        completed: todoCompleted
      }
    })
  },

  // 查看待办
  viewTodo() {
    wx.navigateTo({
      url: '/pages/todo/todo'
    })
  },

  // 查看历史攻略
  viewHistory() {
    wx.navigateTo({
      url: '/pages/history/history'
    })
  },

  // 清除缓存
  clearCache() {
    wx.showModal({
      title: '确认清除',
      content: '清除后历史攻略将无法恢复，是否继续？',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorageSync()
          wx.showToast({
            title: '清除成功',
            icon: 'success'
          })
          this.loadStats()
        }
      }
    })
  },

  // 关于我们
  aboutUs() {
    wx.showModal({
      title: '关于我们',
      content: '智能旅行攻略 v1.0.0\n\n基于 AI 的智能旅行攻略生成工具\n\n数据来源：小红书、高德地图、12306、天气 API',
      showCancel: false
    })
  }
})
