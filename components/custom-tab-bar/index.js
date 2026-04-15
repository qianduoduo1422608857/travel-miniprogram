// 自定义底部导航栏组件
Component({
  properties: {
    active: {
      type: Number,
      value: 0
    }
  },

  methods: {
    // 切换 Tab
    switchTab(e) {
      const path = e.currentTarget.dataset.path
      wx.switchTab({
        url: path
      })
    },

    // 创建攻略
    createPlan() {
      wx.navigateTo({
        url: '/pages/create/create'
      })
    }
  }
})
