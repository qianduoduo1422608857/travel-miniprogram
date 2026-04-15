// 首页逻辑
Page({
  data: {
    savedPlans: []
  },

  onLoad() {
    this.loadSavedPlans()
  },

  onShow() {
    this.loadSavedPlans()
  },

  // 加载已保存的攻略
  loadSavedPlans() {
    const savedPlans = wx.getStorageSync('savedPlans') || []
    this.setData({ savedPlans })
  },

  // 跳转到创建攻略页面
  goToCreate() {
    wx.switchTab({
      url: '/pages/create/create'
    })
  },

  // 查看历史攻略
  goToHistory() {
    wx.switchTab({
      url: '/pages/history/history'
    })
  },

  // 选择目的地
  selectDestination(e) {
    const city = e.currentTarget.dataset.city
    wx.setStorageSync('selectedDestination', city)
    wx.switchTab({
      url: '/pages/create/create'
    })
  },

  // 查看攻略详情
  viewPlan(e) {
    const plan = e.currentTarget.dataset.plan
    wx.setStorageSync('currentPlan', plan)
    wx.navigateTo({
      url: '/pages/result/result'
    })
  }
})
