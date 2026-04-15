// 结果页逻辑
Page({
  data: {
    plan: null,
    loading: true,
    currentTab: 'overview'
  },

  onLoad() {
    const plan = wx.getStorageSync('currentPlan')
    if (plan) {
      const mapData = this.processMapData(plan)
      this.setData({
        plan: plan,
        loading: false,
        currentTab: 'overview',
        mapMarkers: mapData.markers,
        mapCenter: mapData.center
 })
      console.log('攻略数据:', plan)
    } else {
      console.error('结果页数据为空')
      this.setData({ plan: null, loading: false })
      wx.showToast({ title: '数据加载失败', icon: 'none' })
    }
  },

  // Tab 切换
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ currentTab: tab })
    console.log('切换到:', tab)
  },

  // 处理地图数据
  processMapData(plan) {
    const markers = []
    let centerLng = 116.397470
    let centerLat = 39.908823
    if (plan.itinerary && plan.itinerary.length > 0) {
      plan.itinerary.forEach(dayItem => {
        if (dayItem.activities) {
          dayItem.activities.forEach(activity => {
            if (activity.type === '景点' && activity.latitude && activity.longitude) {
              markers.push({
                id: markers.length + 1,
                latitude: activity.latitude,
                longitude: activity.longitude,
                title: activity.name,
                width: 32,
                height: 32,
                callout: {
                  content: activity.name,
                  color: '#333',
                  fontSize: 12,
                  borderRadius: 8,
                  bgColor: '#ffffff',
                  padding: 8,
                  display: 'ALWAYS'
                }
              })
            }
          })
        }
      })
    }
    if (markers.length > 0) {
      const lngSum = markers.reduce((sum, m) => sum + m.longitude, 0)
      const latSum = markers.reduce((sum, m) => sum + m.latitude, 0)
      centerLng = lngSum / markers.length
      centerLat = latSum / markers.length
    }
    return {
      markers,
      center: {
        longitude: centerLng,
        latitude: centerLat
      }
    }
  },

  // 点击地图标记
  onMarkerTap(e) {
    const markerId = e.detail.markerId
    const marker = this.data.mapMarkers.find(m => m.id === markerId)
    if (marker) {
      wx.showModal({
        title: marker.title,
        content: `经度: ${marker.longitude.toFixed(6)}\n纬度: {marker.latitude.toFixed(6)}`,
        showCancel: false
      })
    }
  },

  // 地图区域变化
  onRegionChange(e) {
    console.log('地图区域变化:', e.type)
  },

  // 复制攻略
  copyPlan() {
    if (!this.data.plan) return
    const plan = this.data.plan
    let text = `【${plan.plan.destination} ${plan.plan.days}日游攻略】\n\n`
    if (plan.weather && plan.weather.current) {
      text += `🌤️ 天气预报\n`
      text += `当前: ${plan.weather.current.temp}℃ ${plan.weather.current.desc}\n`
      text += `湿度: ${plan.weather.current.humidity}% 风速: ${plan.weather.current.wind}km/h\n\n`
    }
    if (plan.itinerary && plan.itinerary.length > 0) {
      text += `📅 详细行程\n`
      plan.itinerary.forEach(dayItem => {
        text += `\n第${dayItem.day}天:\n`
        dayItem.activities.forEach(act => {
          text += `  ${act.time} [${act.type}] ${act.name}\n`
          if (act.address) text += `    📍 ${act.address}\n`
        })
      })
    }
    wx.setClipboardData({
      data: text,
      success: () => {
        wx.showToast({ title: '已复制', icon: 'success' })
      }
    })
  },

  // 保存攻略
  savePlan() {
    if (!this.data.plan) return
    const attractions = this.extractAttractions()
    const savedPlans = wx.getStorageSync('savedPlans') || []
    const planToSave = {
      ...this.data.plan,
      plan: {
        ...this.data.plan.plan,
        attractions: attractions
      },
      savedAt: new Date().toISOString(),
      id: Date.now()
    }
    const existingIndex = savedPlans.findIndex(p =>
      p.plan.destination === planToSave.plan.destination &&
      p.plan.days === planToSave.plan.days
    )
    if (existingIndex >= 0) {
      savedPlans[existingIndex] = planToSave
      wx.setStorageSync('savedPlans', savedPlans)
      this.updateTodo(planToSave)
      wx.showModal({
        title: '保存成功',
        content: '是否跳转至待办?',
        confirmText: '是',
        cancelText: '否',
        success: (res) => {
          if (res.confirm) {
            getApp().globalData.expandPlanId = `plan_${planToSave.plan.destination}_${planToSave.plan.days}_${planToSave.savedAt}`
            wx.navigateTo({ url: '/pages/todo/todo' })
          } else {
            wx.showToast({ title: '攻略已更新', icon: 'success' })
          }
        }
      })
    } else {
      savedPlans.unshift(planToSave)
      wx.setStorageSync('savedPlans', savedPlans)
      this.generateTodo(planToSave)
      wx.showModal({
        title: '保存成功',
        content: '是否跳转至待办?',
        confirmText: '是',
        cancelText: '否',
        success: (res) => {
          if (res.confirm) {
            getApp().globalData.expandPlanId = `plan_${planToSave.plan.destination}_${planToSave.plan.days}_${planToSave.savedAt}`
            wx.navigateTo({ url: '/pages/todo/todo' })
          } else {
            wx.showToast({ title: '保存成功', icon: 'success' })
          }
        }
      })
    }
    wx.setStorageSync('savedPlans', savedPlans)
  },

  // 提取景点名称列表
  extractAttractions() {
    const attractions = []
    if (this.data.plan && this.data.plan.itinerary) {
      for (const day of this.data.plan.itinerary) {
        for (const activity of day.activities || []) {
          if (activity.type === '景点' && activity.name) {
            attractions.push(activity.name)
          }
        }
      }
    }
    return attractions.slice(0, 5).join(' → ')
  },

  // 自动生成待办
  generateTodo(plan) {
    const planTodos = wx.getStorageSync('planTodos') || {}
    const planId = `plan_${plan.plan.destination}_${plan.plan.days}_${Date.now()}`
    const days = []
    if (plan.itinerary && plan.itinerary.length > 0) {
      plan.itinerary.forEach((dayItem, index) => {
        const items = []
        if (dayItem.activities && dayItem.activities.length > 0) {
          dayItem.activities.forEach((activity, actIndex) => {
            items.push({
              id: `act_${index}_${actIndex}`,
              time: activity.time,
              title: activity.name,
              type: activity.type,
              completed: false
            })
          })
        }
        if (items.length > 0) {
          days.push({
            day: dayItem.day || index + 1,
            items
          })
        }
      })
    }
    planTodos[planId] = {
      title: `${plan.plan.destination} ${plan.plan.days}日游`,
      days,
      createdAt: new Date().toISOString()
    }
    wx.setStorageSync('planTodos', planTodos)
  },

  // 更新待办
  updateTodo(plan) {
    const planTodos = wx.getStorageSync('planTodos') || {}
    for (const planId in planTodos) {
      const todo = planTodos[planId]
      if (todo.title.includes(plan.plan.destination)) {
        todo.title = `${plan.plan.destination} ${plan.plan.days}日游`
        break
      }
    }
    wx.setStorageSync('planTodos', planTodos)
  },

  // 分享攻略(生成卡片)
  sharePlan() {
    if (!this.data.plan) return
    wx.showLoading({ title: '生成中' })
    setTimeout(() => {
      this.generateShareCard()
    }, 300)
  },

  // 生成分享卡片
  generateShareCard() {
    const plan = this.data.plan
    if (!plan) {
      wx.showToast({ title: '数据为空', icon: 'none' })
      return
    }
    
    wx.showLoading({ title: '生成中...', mask: true })
    
    // 直接绘制分享卡片（不获取小程序码，太慢）
    setTimeout(() => {
      this.drawShareCard(plan, null)
    }, 100)
  },

  // 绘制分享卡片
  drawShareCard(plan, qrcodeUrl) {
    const ctx = wx.createCanvasContext({
      canvasId: 'shareCanvas',
      success: (canvas) => {
        const width = 375
        const height = 600
        
        // 背景
        ctx.setFillStyle('#F8D02D')
        ctx.fillRect(0, 0, width, height)
        
        // 标题区域（白色圆角矩形）
        ctx.setFillStyle('#FFFFFF')
        this.roundRect(ctx, 20, 40, 335, 100, 12)
        ctx.setFont('bold', 28)
        ctx.setTextAlign('center')
        ctx.fillText(`${plan.plan.destination} ${plan.plan.days}日游`, 187, 95)
        
        // 行程信息
        ctx.setFont('normal', 16)
        ctx.setFillStyle('#333333')
        ctx.setTextAlign('left')
        ctx.fillText(`📍 ${plan.plan.departure} → ${plan.plan.destination}`, 30, 180)
        ctx.fillText(`📅 ${plan.overview.dateRange}`, 30, 210)
        ctx.fillText(`💰 人均 ¥${plan.totalBudget}`, 30, 240)
        
        // 天气
        if (plan.weather && plan.weather.current) {
          ctx.fillText(`🌤️ ${plan.weather.current.temp}℃ ${plan.weather.current.desc}`, 30, 270)
        }
        
        // 必去景点
        ctx.setFont('bold', 16)
        ctx.fillText('必去景点:', 30, 300)
        ctx.setFont('normal', 14)
        if (plan.overview.mustVisitSpots) {
          plan.overview.mustVisitSpots.slice(0, 3).forEach((spot, i) => {
            ctx.fillText(`  • ${spot.name}`, 30, 325 + i * 25)
          })
        }
        
        // 小程序码
        if (qrcodeUrl) {
          ctx.drawImage(qrcodeUrl, 120, 400, 135, 135)
        } else {
          // 占位小程序码
          ctx.setFillStyle('#FFFFFF')
          this.roundRect(ctx, 120, 400, 135, 135, 8)
          ctx.setFont('normal', 12)
          ctx.setFillStyle('#666666')
          ctx.setTextAlign('center')
          ctx.fillText('扫码体验', 187, 460)
          ctx.fillText('小程序', 187, 480)
        }
        
        // 底部提示
        ctx.setFillStyle('#666666')
        ctx.fillRect(0, 550, width, 50)
        ctx.setFont('normal', 12)
        ctx.setTextAlign('center')
        ctx.fillText('AI智能旅行攻略', 187, 575)
        
        ctx.draw()
        
        // 保存图片
        wx.canvasToTempFilePath({
          canvasId: 'shareCanvas',
          success: (res) => {
            wx.saveImageToPhotosAlbum({
              filePath: res.tempFilePath,
              success: () => {
                wx.hideLoading()
                wx.showModal({
                  title: '分享卡片已生成',
                  content: '图片已保存到相册，可以发朋友圈或发给好友!',
                  showCancel: false,
                  confirmText: '知道了'
                })
              },
              fail: (err) => {
                wx.hideLoading()
                console.error('保存失败:', err)
                wx.showToast({ title: '保存失败', icon: 'none' })
              }
            })
          },
          fail: (err) => {
            wx.hideLoading()
            console.error('生成失败:', err)
            wx.showToast({ title: '生成失败', icon: 'none' })
          }
        })
      }
    })
  },

  // 绘制圆角矩形
  roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath()
    ctx.arc(x + radius, y + radius, radius, Math.PI, 1.5 * Math.PI, true)
    ctx.lineTo(x + width - radius, y)
    ctx.arc(x + width - radius, y + radius, radius, 1.5 * Math.PI, 2 * Math.PI, true)
    ctx.lineTo(x + width, y + height - radius)
    ctx.arc(x + width - radius, y + height - radius, radius, 2.5 * Math.PI, 3 * Math.PI, true)
    ctx.lineTo(x + radius, y + height)
    ctx.arc(x + radius, y + height - radius, radius, 3.5 * Math.PI, 4 * Math.PI, true)
    ctx.closePath()
    ctx.fill()
  }
})