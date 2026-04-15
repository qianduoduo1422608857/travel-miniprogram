// 历史记录页
Page({
  data: {
    history: [],
    loading: true
  },

  onLoad() {
    this.loadHistory()
  },

  onShow() {
    // 每次显示页面时重新加载数据
    this.loadHistory()
  },

  loadHistory() {
    const history = wx.getStorageSync('savedPlans') || []
    
    // 格式化保存时间
    const formattedHistory = history.map(item => {
      if (item.savedAt) {
        // 将 ISO 格式转换为 年月日 时分
        const date = new Date(item.savedAt)
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        item.savedAt = `${year}-${month}-${day} ${hours}:${minutes}`
      }
      return item
    })
    
    console.log('历史记录:', formattedHistory)
    this.setData({
      history: formattedHistory,
      loading: false
    })
  },

  viewDetail(e) {
    const index = e.currentTarget.dataset.index
    const plan = this.data.history[index]

    // 保存到当前计划并跳转到结果页
    wx.setStorageSync('currentPlan', plan)
    wx.navigateTo({ url: '/pages/result/result' })
  },

  deletePlan(e) {
    const index = e.currentTarget.dataset.index

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条攻略吗？',
      success: (res) => {
        if (res.confirm) {
          const history = this.data.history
          history.splice(index, 1)
          wx.setStorageSync('savedPlans', history)
          this.setData({ history: history })
          wx.showToast({ title: '已删除', icon: 'success' })
        }
      }
    })
  },

  clearAll() {
    if (this.data.history.length === 0) {
      wx.showToast({ title: '暂无历史记录', icon: 'none' })
      return
    }

    wx.showModal({
      title: '清空所有',
      content: '确定要清空所有历史记录吗？此操作不可恢复！',
      success: (res) => {
        if (res.confirm) {
          wx.setStorageSync('savedPlans', [])
          this.setData({ history: [] })
          wx.showToast({ title: '已清空', icon: 'success' })
        }
      }
    })
  }
})
