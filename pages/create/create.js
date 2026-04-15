// 创建攻略页面逻辑
Page({
  data: {
    departure: '',
    destination: '',
    date: '',
    days: 3,
    budget: 'medium',
    tripType: 'round-trip',
    loading: false
  },

  onLoad() {
    // 设置默认日期为今天
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    this.setData({ 
      date: `${year}-${month}-${day}` 
    })
  },

  onDepartureInput(e) {
    this.setData({ departure: e.detail.value })
  },

  onDestinationInput(e) {
    this.setData({ destination: e.detail.value })
  },

  onDateChange(e) {
    this.setData({ date: e.detail.value })
  },

  selectDay(e) {
    const day = parseInt(e.currentTarget.dataset.day)
    this.setData({ days: day })
  },

  selectBudget(e) {
    const budget = e.currentTarget.dataset.budget
    this.setData({ budget })
  },

  selectTripType(e) {
    const type = e.currentTarget.dataset.type
    this.setData({ tripType: type })
  },

  generatePlan() {
    if (!this.data.departure || !this.data.destination || !this.data.date) {
      wx.showToast({
        title: '请填写完整信息',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '生成中',
      mask: true
    })

    this.setData({ loading: true })

    // 直接调用服务器API（HTTP + IP）
    wx.request({
      url: 'http://82.156.17.105:3300/api/travel-plan',
      method: 'POST',
      data: {
        departure: this.data.departure,
        destination: this.data.destination,
        date: this.data.date,
        days: this.data.days,
        budget: this.data.budget,
        tripType: this.data.tripType
      },
      timeout: 180000,
      success: (res) => {
        wx.hideLoading()
        this.setData({ loading: false })
        console.log('API返回数据:', res.data)
        
        // API直接返回数据，没有code包装
        if (res.data && res.data.plan) {
          wx.setStorageSync('currentPlan', res.data)
          wx.navigateTo({ url: '/pages/result/result' })
        } else {
          wx.showToast({ title: res.data.message || '生成失败，请重试', icon: 'none' })
        }
      },
      fail: (err) => {
        wx.hideLoading()
        this.setData({ loading: false })
        console.error('API调用失败:', err)
        wx.showToast({ title: '网络错误: ' + (err.errMsg || '请检查网络'), icon: 'none' })
      }
    })
  }
})
