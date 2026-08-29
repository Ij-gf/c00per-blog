<template>
  <div class="admin-page">
    <!-- 登录界面 -->
    <div v-if="!isAuthenticated" class="login-section">
      <div class="login-card">
        <div class="login-header">
          <h2>管理员登录</h2>
          <p>只有作者才能管理这个站点</p>
        </div>
        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label>邮箱</label>
            <input v-model="email" type="email" required placeholder="your@email.com" />
          </div>
          <div class="form-group">
            <label>密码</label>
            <input v-model="password" type="password" required placeholder="••••••••" />
          </div>
          <button type="submit" class="btn-primary" :disabled="loading">
            <span v-if="loading" class="btn-spinner"></span>
            <span v-else>登录</span>
          </button>
          <p v-if="error" class="error-msg">{{ error }}</p>
        </form>
      </div>
    </div>

    <!-- 控制台 -->
    <div v-else class="console">
      <header class="console-head">
        <div>
          <h2 class="console-title">控制台</h2>
          <p class="console-sub">数据、写作、友链与管理</p>
        </div>
        <button class="btn-ghost" @click="handleLogout">退出登录</button>
      </header>

      <!-- 数据看板 -->
      <section class="dash">
        <div class="dash-grid">
          <div class="dash-card">
            <span class="dash-label">篇数</span>
            <span class="dash-num">{{ postCount }}</span>
          </div>
          <div class="dash-card">
            <span class="dash-label">友链数量</span>
            <span class="dash-num">{{ friendCount }}</span>
          </div>
          <div class="dash-card">
            <span class="dash-label">总访问次数</span>
            <span class="dash-num">{{ visitTotal }}</span>
          </div>
          <div class="dash-card">
            <span class="dash-label">独立访客（IP）</span>
            <span class="dash-num">{{ totalUnique }}</span>
          </div>
          <div class="dash-card">
            <span class="dash-label">今日访问</span>
            <span class="dash-num">{{ todayVisit }}</span>
          </div>
          <div class="dash-card">
            <span class="dash-label">今日独立访客</span>
            <span class="dash-num">{{ todayUnique }}</span>
          </div>
        </div>
      </section>

      <!-- 访客数据 -->
      <section class="panel">
        <div class="panel-head">
          <h3 class="panel-title">访客数据</h3>
          <span class="panel-sub">共 {{ visitTotal }} 次访问 · 按 IP 归组 · {{ visits.length }} 条当前显示</span>
        </div>

        <div v-if="visitsLoading" class="loading-row">
          <span class="loading-dot"></span>
          <span class="loading-dot"></span>
          <span class="loading-dot"></span>
        </div>

        <div v-else-if="visits.length === 0" class="empty-row">暂无访客数据</div>

        <div v-else class="visit-groups">
          <div class="vg" v-for="(g, gi) in groupedVisits" :key="gi">
            <!-- 组头：IP -->
            <div class="vg-head">
              <span class="vg-ip">{{ g.ip }}</span>
              <span class="vg-count">{{ g.count }} 次</span>
              <span class="vg-range">{{ shortDate(g.first) }} → {{ shortDate(g.last) }}</span>
              <span class="vg-tags">
                <span v-for="c in g.clients" :key="c" class="client-tag" :class="clientClass(c)">{{ clientLabel(c) }}</span>
              </span>
            </div>

            <!-- 该 IP 下的每次访问 -->
            <div class="vg-visits">
              <div class="vv" v-for="v in g.list" :key="v.id">
                <div class="vv-head" @click="toggleVisit(v.id)" role="button">
                  <span class="vv-item vv-arrow">{{ expanded[v.id] ? '▾' : '▸' }}</span>
                  <span class="vv-item vv-time">{{ formatVisitTime(v.visited_at) }}</span>
                  <span class="vv-item vv-page">{{ v.path || '—' }}</span>
                  <span class="vv-item vv-br">{{ [v.browser, v.os].filter(Boolean).join(' · ') || '—' }}</span>
                  <span class="vv-item vv-ma">{{ [v.device_type, v.screen].filter(Boolean).join(' · ') || '—' }}</span>
                </div>

                <div v-if="expanded[v.id]" class="vv-detail">
                  <div class="kgrid">
                    <div class="kv" v-for="row in visitDetail(v)" :key="row[0]">
                      <span class="k">{{ row[0] }}</span>
                      <span class="v">{{ row[1] }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="visitTotalPages > 1" class="visits-pager">
            <button class="pager-btn" :disabled="visitPage === 1" @click="loadVisits(visitPage - 1)">上一页</button>
            <span class="pager-info">{{ visitPage }} / {{ visitTotalPages }}</span>
            <button class="pager-btn" :disabled="visitPage === visitTotalPages" @click="loadVisits(visitPage + 1)">下一页</button>
          </div>
        </div>
      </section>

      <!-- 写作 -->
      <section class="panel">
        <div class="panel-head">
          <h3 class="panel-title">{{ editingId ? '编辑内容' : '写点什么' }}</h3>
          <button v-if="editingId" class="btn-ghost small" @click="cancelEdit">取消编辑</button>
        </div>

        <form @submit.prevent="handlePublish" class="publish-form">
          <div class="form-group">
            <label>内容 <span class="optional">（支持 Markdown 语法）</span></label>
            <textarea
              ref="mdEditorRef"
              v-model="mdText"
              class="md-editor"
              rows="10"
              spellcheck="false"
              placeholder="# 标题&#10;&#10;**加粗** / *斜体* / `代码` / [链接](https://example.com)&#10;- 列表项&#10;&gt; 引用&#10;&#10;图片用 [img] 占位，上传后自动插入"
            ></textarea>
            <span class="char-count">{{ charCount }} 字</span>
          </div>

          <div class="form-group">
            <label>图片 <span class="optional">（可选，上传后自动压缩存储，顺序与正文 [img] 对应）</span></label>
            <div v-if="mdImages.length" class="md-images">
              <div v-for="(img, i) in mdImages" :key="i" class="md-image">
                <img :src="img.base64" alt="图片" />
                <div class="md-actions">
                  <button type="button" class="md-btn" @click="insertMarkerAtCursor">插入</button>
                  <button type="button" class="md-btn del" @click="removeImage(i)">移除</button>
                </div>
              </div>
            </div>
            <div class="upload-area" @dragover.prevent @drop.prevent="handleDrop">
              <input
                ref="fileInput"
                type="file"
                accept="image/*"
                multiple
                style="display: none"
                @change="handleImageSelect"
              />
              <button type="button" class="btn-upload" @click="$refs.fileInput.click()">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                <span>点击或拖拽添加图片</span>
                <span class="upload-hint">支持大图，上传后自动压缩存储</span>
              </button>
            </div>
          </div>

          <button type="submit" class="btn-primary" :disabled="publishing">
            <span v-if="publishing" class="btn-spinner"></span>
            <span v-else>{{ editingId ? '保存修改' : '发布' }}</span>
          </button>

          <Transition name="toast">
            <div v-if="publishError" class="toast error">{{ publishError }}</div>
          </Transition>
          <Transition name="toast">
            <div v-if="publishSuccess" class="toast success">{{ editingId ? '修改已保存' : '发布成功' }}</div>
          </Transition>
        </form>
      </section>

      <!-- 已发布管理 -->
      <section class="panel">
        <div class="panel-head">
          <h3 class="panel-title">已发布（{{ listPosts.length }} 条）</h3>
        </div>

        <div v-if="listLoading" class="loading-row">
          <span class="loading-dot"></span>
          <span class="loading-dot"></span>
          <span class="loading-dot"></span>
        </div>

        <div v-else-if="listPosts.length === 0" class="empty-row">还没有发布过内容</div>

        <div v-else class="mini-list">
          <div
            v-for="post in listPosts"
            :key="post.id"
            class="manage-item"
            :class="{ editing: editingId === post.id }"
          >
            <div class="manage-main">
              <p class="manage-preview">{{ previewText(post) }}</p>
              <span class="manage-meta">{{ formatListDate(post.created_at) }}</span>
            </div>
            <div class="manage-actions">
              <button class="btn-mini edit" :disabled="editingId === post.id" @click="handleEdit(post)">编辑</button>
              <button class="btn-mini del" @click="handleDelete(post)">删除</button>
            </div>
          </div>
        </div>
      </section>

      <!-- 友链管理 -->
      <section class="panel">
        <div class="panel-head">
          <h3 class="panel-title">友链管理</h3>
          <span class="panel-sub">{{ manageFriends.length }} 条</span>
        </div>

        <form @submit.prevent="handleAddFriend" class="friend-form">
          <div class="fr-row">
            <div class="form-group fr-name">
              <label>站点名称</label>
              <input v-model="frForm.name" type="text" required placeholder="名称" />
            </div>
            <div class="form-group fr-url">
              <label>网站地址</label>
              <input v-model="frForm.url" type="url" required placeholder="https://" />
            </div>
          </div>
          <div class="form-group">
            <label>头像 URL <span class="optional">（可留空，用首字代替）</span></label>
            <input v-model="frForm.avatar" type="url" placeholder="https://…/avatar.png" />
          </div>
          <div class="form-group">
            <label>一句话介绍</label>
            <input v-model="frForm.description" type="text" placeholder="聊聊这个站点" />
          </div>
          <div class="fr-actions">
            <label class="fr-toggle">
              <input v-model="frForm.active" type="checkbox" />
              <span>发布时显示</span>
            </label>
            <button type="submit" class="btn-primary btn-inline" :disabled="friendSaving">添加友链</button>
          </div>
        </form>

        <div v-if="manageLoading" class="loading-row">
          <span class="loading-dot"></span>
          <span class="loading-dot"></span>
          <span class="loading-dot"></span>
        </div>

        <div v-else-if="manageFriends.length === 0" class="empty-row">还没有友链</div>

        <div v-else class="mini-list">
          <div v-for="f in manageFriends" :key="f.id" class="manage-item" :class="{ off: !f.active }">
            <div class="fr-avatar">
              <img v-if="f.avatar" :src="f.avatar" :alt="f.name" />
              <span v-else>{{ f.name.charAt(0) }}</span>
            </div>
            <div class="manage-main">
              <p class="manage-preview">{{ f.name }}</p>
              <span class="manage-meta">{{ f.url }}{{ f.description ? ' · ' + f.description : '' }}</span>
            </div>
            <div class="manage-actions">
              <button class="btn-mini edit" @click="toggleFriend(f)" :title="f.active ? '隐藏' : '显示'">
                {{ f.active ? '已显示' : '已隐藏' }}
              </button>
              <button class="btn-mini del" @click="deleteFriend(f)">删除</button>
            </div>
          </div>
        </div>
      </section>

      <!-- 公告管理（Marquee 横向流动文字） -->
      <section class="panel">
        <div class="panel-head">
          <h3 class="panel-title">公告管理</h3>
          <span class="panel-sub">首页顶部横向流动文字 · {{ manageAnnouncements.length }} 条</span>
        </div>

        <form @submit.prevent="handleAddAnnouncement" class="announce-form">
          <div class="form-group">
            <label>文字内容</label>
            <input v-model="anForm.content" type="text" required placeholder="输入一段公告文字…" />
          </div>
          <div class="form-group">
            <label>排序权重 <span class="optional">（数字越大越靠前）</span></label>
            <input v-model.number="anForm.sort_order" type="number" placeholder="0" />
          </div>
          <div class="fr-actions">
            <label class="fr-toggle">
              <input v-model="anForm.active" type="checkbox" />
              <span>发布时显示</span>
            </label>
            <button type="submit" class="btn-primary btn-inline" :disabled="announceSaving">添加公告</button>
          </div>
        </form>

        <div v-if="announceLoading" class="loading-row">
          <span class="loading-dot"></span>
          <span class="loading-dot"></span>
          <span class="loading-dot"></span>
        </div>

        <div v-else-if="manageAnnouncements.length === 0" class="empty-row">还没有公告</div>

        <div v-else class="mini-list">
          <div v-for="a in manageAnnouncements" :key="a.id" class="manage-item" :class="{ off: !a.active }">
            <div class="manage-main">
              <p class="manage-preview">{{ a.content }}</p>
              <span class="manage-meta">排序 {{ a.sort_order }} · {{ a.active ? '已显示' : '已隐藏' }}</span>
            </div>
            <div class="manage-actions">
              <button class="btn-mini edit" @click="toggleAnnouncement(a)" :title="a.active ? '隐藏' : '显示'">
                {{ a.active ? '已显示' : '已隐藏' }}
              </button>
              <button class="btn-mini del" @click="deleteAnnouncement(a)">删除</button>
            </div>
          </div>
        </div>
      </section>

      <!-- 关于页管理 -->
      <section class="panel">
        <div class="panel-head">
          <h3 class="panel-title">关于页管理</h3>
          <span class="panel-sub">首页侧边栏「关于」页展示 · ./about</span>
        </div>

        <form @submit.prevent="handleSaveAbout" class="about-form">
          <div class="fr-row">
            <div class="form-group">
              <label>昵称 / 姓名</label>
              <input v-model="abForm.name" type="text" placeholder="c00per" />
            </div>
            <div class="form-group">
              <label>一句话简介 <span class="optional">（可留空）</span></label>
              <input v-model="abForm.tagline" type="text" placeholder="写在名字下方的一句话" />
            </div>
          </div>

          <div class="form-group">
            <label>个人介绍 <span class="optional">（支持 Markdown：**加粗** / - 列表 / [链接](https://…)）</span></label>
            <textarea v-model="abForm.intro" class="field-textarea" rows="5" placeholder="# 小标题&#10;&#10;**加粗** / *斜体* / [链接](https://example.com)&#10;- 列表项&#10;&gt; 引用"></textarea>
          </div>

          <div class="form-group">
            <label>技能 <span class="optional">（每行一个）</span></label>
            <textarea v-model="abForm.skills" class="field-textarea" rows="6" placeholder="Vue.js&#10;Python&#10;SQL&#10;每行一个技能标签"></textarea>
          </div>

          <div class="form-group">
            <label>展示图片 <span class="optional">（正方形头像最佳，大图自动压缩，base64 存储）</span></label>
            <div v-if="abForm.image" class="about-preview">
              <img :src="abForm.image" alt="预览" />
              <button type="button" class="btn-mini del" @click="abForm.image = ''">移除图片</button>
            </div>
            <input ref="aboutFileInput" type="file" accept="image/*" style="display:none" @change="handleAboutImage" />
            <button type="button" class="btn-upload" @click="$refs.aboutFileInput.click()">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              <span>{{ abForm.image ? '重新选择图片' : '选择一张展示图片' }}</span>
            </button>
          </div>

          <button type="submit" class="btn-primary" :disabled="aboutSaving">
            <span v-if="aboutSaving" class="btn-spinner"></span>
            <span v-else>保存关于页</span>
          </button>
          <Transition name="toast">
            <div v-if="aboutSaved" class="toast success">关于页已保存</div>
          </Transition>
          <Transition name="toast">
            <div v-if="aboutError" class="toast error">{{ aboutError }}</div>
          </Transition>
        </form>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { supabase } from '../lib/supabase'
import { markdownToText } from '../lib/rich'

const isAuthenticated = ref(false)
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

// 统计
const postCount = ref(0)
const friendCount = ref(0)
const visitTotal = ref(0)
const totalUnique = ref('—')
const todayVisit = ref(0)
const todayUnique = ref('—')

// 访客核心数据（按访问时间倒序的原始记录）
const visits = ref([])
const visitsLoading = ref(false)
const visitPage = ref(1)
const visitPageSize = 20
const visitTotalPages = ref(1)
// 展开状态：key = 某次访问的 id
const expanded = ref({})

// 写作（Markdown）
const mdEditorRef = ref(null)
const mdText = ref('')
const mdImages = ref([]) // 图片列表，顺序与正文 [img] 占位一一对应
const publishing = ref(false)
const publishError = ref('')
const publishSuccess = ref(false)
const editingId = ref(null)

// 字数统计：不计图片占位与空白
const charCount = computed(() => mdText.value.replace(/\[img\]/g, '').replace(/\s+/g, '').length)

// 管理列表
const listPosts = ref([])
const listLoading = ref(false)

// 友链管理
const manageFriends = ref([])
const manageLoading = ref(false)
const friendSaving = ref(false)
const frForm = ref({ name: '', url: '', avatar: '', description: '', active: true })

// 公告管理
const manageAnnouncements = ref([])
const announceLoading = ref(false)
const announceSaving = ref(false)
const anForm = ref({ content: '', sort_order: 0, active: true })

// 关于页管理
const abForm = ref({ name: '', tagline: '', intro: '', skills: '', image: '' })
const aboutSaving = ref(false)
const aboutSaved = ref(false)
const aboutError = ref('')

const pad = (n) => String(n).padStart(2, '0')

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

/* ===== 统计 ===== */
const loadDashStats = async () => {
  const { count: pCount } = await supabase.from('posts').select('*', { count: 'exact', head: true })
  postCount.value = pCount || 0

  const { count: fCount } = await supabase.from('friends').select('*', { count: 'exact', head: true }).eq('active', true)
  friendCount.value = fCount || 0

  const { count: vCount } = await supabase.from('visits').select('*', { count: 'exact', head: true })
  visitTotal.value = vCount || 0
  visitTotalPages.value = Math.max(1, Math.ceil((vCount || 0) / visitPageSize))

  const todayIso = startOfToday()
  const { count: tvCount } = await supabase.from('visits').select('*', { count: 'exact', head: true }).gte('visited_at', todayIso)
  todayVisit.value = tvCount || 0

  // 独立 IP 通过 RPC 统计
  try {
    const { data: u1 } = await supabase.rpc('count_unique_visitors')
    totalUnique.value = u1 ?? '—'
  } catch { totalUnique.value = '—' }
  try {
    const { data: u2 } = await supabase.rpc('count_unique_visitors', { since: todayIso })
    todayUnique.value = u2 ?? '—'
  } catch { todayUnique.value = '—' }
}

/* ===== 访客记录 ===== */
const formatVisitTime = (dateStr) => {
  const d = new Date(dateStr)
  return `${d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

const refHost = (ref) => {
  if (!ref) return '—'
  try { return new URL(ref).host } catch { return ref.slice(0, 40) }
}

const clientLabel = (c) => {
  const cid = (c || '').toLowerCase()
  if (cid.includes('app')) return 'APP'
  if (cid.includes('web')) return '网页'
  return '—'
}

const clientClass = (c) => {
  const cid = (c || '').toLowerCase()
  if (cid.includes('app')) return 'is-app'
  if (cid.includes('web')) return 'is-web'
  return ''
}

const shortDate = (ts) => {
  if (!ts) return '—'
  try {
    const d = new Date(ts)
    const p = n => (n < 10 ? '0' + n : '' + n)
    return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
  } catch { return '—' }
}

const toggleVisit = (id) => { expanded.value[id] = !expanded.value[id] }

// 按 IP 归组：同一 IP 的全部访问放一起，便于查看
const groupedVisits = computed(() => {
  const map = {}
  const order = []
  for (const v of visits.value) {
    const key = v.ip || '(未知)'
    if (!map[key]) { map[key] = []; order.push(key) }
    map[key].push(v)
  }
  return order.map(key => {
    const list = map[key].slice().sort((a, b) => new Date(b.visited_at) - new Date(a.visited_at))
    const clients = []
    for (const x of list) {
      if (x.client && clients.indexOf(x.client) === -1) clients.push(x.client)
    }
    return {
      ip: key,
      list,
      clients,
      count: list.length,
      first: list[list.length - 1].visited_at,
      last: list[0].visited_at
    }
  })
})

// 单次访问的完整明细（键值对列表）
const visitDetail = (v) => {
  const d = v.extra || {}
  const rows = []
  const push = (k, val, fallback = '—') => {
    if (val !== undefined && val !== null && val !== '') rows.push([k, String(val)])
    else rows.push([k, fallback])
  }
  push('访问时间', formatVisitTime(v.visited_at))
  push('IP 地址', v.ip)
  push('端', clientLabel(v.client))
  push('访问路径', v.path)
  push('浏览器', [v.browser, d.uaFullVersion || d.brands].filter(Boolean).join(' · '))
  push('操作系统', [v.os, d.os].filter(Boolean).join(' · '))
  push('设备类型', v.device_type)
  push('设备机型', [d.brand, d.model || d.deviceModel || d.device_model].filter(Boolean).join(' '))
  if (d.screenSize) push('屏幕规格', d.screenSize)
  if (typeof d.mobile === 'boolean') push('移动端', d.mobile ? '是' : '否')
  push('屏幕分辨率', v.screen)
  push('可视窗口', v.viewport)
  if (v.dpr) push('屏幕缩放', v.dpr + 'x')
  if (d.colorDepth) push('色深', d.colorDepth + ' bit')
  if (d.orientation) push('屏幕方向', d.orientation + (d.orientationAngle !== undefined && d.orientationAngle !== '' ? ' / ' + d.orientationAngle + '°' : ''))
  if (typeof d.touch === 'boolean') push('触屏', d.touch ? '支持' : '不支持')
  if (d.maxTouchPoints) push('最大触点', d.maxTouchPoints)
  push('CPU 核心', v.cores)
  push('内存', (v.memory_gb != null && v.memory_gb !== '') ? v.memory_gb + ' GB' : (d.memory ? d.memory + ' GB' : ''))
  const net = [d.netType, v.connection, d.effectiveType ? d.effectiveType + (d.rtt != null ? ' / RTT ' + d.rtt + 'ms' : '') + (d.downlink != null ? ' / 下行 ' + d.downlink + 'Mbps' : '') : ''].filter(Boolean).join(' · ')
  push('网络', net)
  if (d.saveData) push('省流模式', '开启')
  push('语言', v.language)
  push('时区', v.timezone)
  push('来源页面', v.referrer)
  if (v.online !== null && v.online !== undefined) push('在线状态', v.online ? '在线' : '离线')
  if (d.platform) push('平台体系', [d.platform, d.platformVersion].filter(Boolean).join(' '))
  if (d.arch) push('CPU 架构', d.arch + (d.bitness ? ' (' + d.bitness + 'bit)' : ''))
  if (d.reducedMotion) push('减弱动效', '开启')
  if (d.colorScheme) push('颜色外观', d.colorScheme)
  if (d.forcedColors) push('强制配色', '开启')
  if (d.pointer) push('指针类型', d.pointer)
  if (d.webgl === true) push('WebGL', d.glVersion || '支持')
  if (d.gpu) push('GPU 渲染', d.gpu)
  if (d.notifications) push('通知权限', d.notifications)
  if (d.dnt) push('DNT', d.dnt)
  if (d.plugins != null) push('浏览器插件', d.plugins + ' 个')
  if (d.batteryLevel !== undefined) push('电量', d.batteryLevel + '%' + (d.batteryCharging ? '（充电中）' : ''))
  if (d.storageUsage) push('本地存储', (d.storageUsage / 1048576).toFixed(0) + ' MB' + (d.storageQuota ? ' / 配额 ' + (d.storageQuota / 1048576).toFixed(0) + ' MB' : ''))
  push('原始 UA', v.device)
  return rows
}

const loadVisits = async (page = 1) => {
  visitsLoading.value = true
  visitPage.value = page
  const from = (page - 1) * visitPageSize
  const to = from + visitPageSize - 1
  const { data, count, error: vError } = await supabase
    .from('visits')
    .select('*', { count: 'exact' })
    .order('visited_at', { ascending: false })
    .range(from, to)
  if (!vError) {
    visits.value = data || []
    visitTotal.value = count || 0
    visitTotalPages.value = Math.max(1, Math.ceil((count || 0) / visitPageSize))
    // 默认展开每个 IP 组里最后一次访问，直接可见、方便查看
    const eg = {}
    for (const g of groupedVisits.value) {
      if (g.list.length) eg[g.list[0].id] = true
    }
    expanded.value = eg
  }
  visitsLoading.value = false
}

/* ===== 认证 ===== */
const checkAuth = async () => {
  const { data: { session } } = await supabase.auth.getSession()
  isAuthenticated.value = !!session
  if (session) initConsole()
}

const initConsole = () => {
  loadDashStats()
  loadVisits(1)
  loadList()
  loadFriends()
  loadAnnouncements()
  loadAbout()
}

const handleLogin = async () => {
  loading.value = true
  error.value = ''
  const { error: authError } = await supabase.auth.signInWithPassword({
    email: email.value,
    password: password.value
  })
  if (authError) {
    error.value = authError.message
  } else {
    isAuthenticated.value = true
    initConsole()
  }
  loading.value = false
}

const handleLogout = async () => {
  await supabase.auth.signOut()
  isAuthenticated.value = false
  cancelEdit()
}

/* ===== 写作（Markdown） ===== */
// 在 textarea 光标处插入一段文本
const insertTextAtCursor = (text) => {
  const el = mdEditorRef.value
  if (!el) return
  const start = el.selectionStart
  const end = el.selectionEnd
  const before = mdText.value.slice(0, start)
  const after = mdText.value.slice(end)
  mdText.value = before + text + after
  // 恢复光标到插入内容之后
  nextTick(() => {
    const pos = start + text.length
    el.focus()
    el.setSelectionRange(pos, pos)
  })
}

// 上传/拖拽的图片文件：压缩后加入列表（顺序即图片存储顺序），并在光标处插入 [img] 占位
const addImageFiles = (files) => {
  const list = Array.from(files).filter(f => f && f.type && f.type.startsWith('image/'))
  for (const file of list) {
    const reader = new FileReader()
    reader.onload = async (e) => {
      const compressed = await compressImage(e.target.result)
      mdImages.value.push({ base64: compressed })
      insertTextAtCursor('\n[img]\n')
    }
    reader.readAsDataURL(file)
  }
}

const handleImageSelect = (e) => {
  addImageFiles(Array.from(e.target.files))
  e.target.value = ''
}

const handleDrop = (e) => {
  addImageFiles(Array.from(e.dataTransfer.files))
}

// 在光标处再插入一个 [img] 占位（与某张已上传图片对应）
const insertMarkerAtCursor = () => {
  insertTextAtCursor('\n[img]\n')
}

// 移除第 i 张图片：删掉对应缩略图，并同步删除正文中第 i 个 [img] 占位，保持顺序一致
const removeImage = (i) => {
  mdImages.value.splice(i, 1)
  let count = 0
  mdText.value = mdText.value.replace(/\[img\]/g, (m) => {
    count++
    return count === i + 1 ? '\n' : m
  })
}

// 大图压缩：先等比缩放，再逐级降低质量，_maxBytes 是单个 base64 的目标上限（默认 1MB）
const compressImage = (base64, { maxWidth = 1400, maxBytes = 1 * 1024 * 1024, quality = 0.85 } = {}) => {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      let { width, height } = img

      // 原图本来就小于目标且 base64 不大：直接保留（PNG 透明也能保住）
      if (width <= maxWidth && base64.length <= maxBytes) {
        return resolve(base64)
      }

      const scale = Math.min(1, maxWidth / width)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

      let out = canvas.toDataURL('image/jpeg', quality)
      let q = quality
      while (out.length > maxBytes && q > 0.25) {
        q -= 0.15
        out = canvas.toDataURL('image/jpeg', q)
      }

      // 仍超限且画布较大：缩小画布再压一轮
      if (out.length > maxBytes && canvas.width > 800) {
        const scale2 = Math.min(1, 800 / canvas.width)
        canvas.width = Math.round(canvas.width * scale2)
        canvas.height = Math.round(canvas.height * scale2)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        out = canvas.toDataURL('image/jpeg', quality)
        q = quality
        while (out.length > maxBytes && q > 0.3) {
          q -= 0.1
          out = canvas.toDataURL('image/jpeg', q)
        }
      }

      resolve(out)
    }
    img.onerror = () => resolve(base64)
    img.src = base64
  })
}

const handlePublish = async () => {
  publishing.value = true
  publishError.value = ''
  publishSuccess.value = false

  try {
    const textContent = mdText.value
    const editorImages = mdImages.value.map(x => x.base64)

    // 只要有文字或图片之一即可发布（不强制两者都有）
    const hasText = textContent.replace(/\[img\]/g, '').trim().length > 0
    const hasImage = editorImages.length > 0
    if (!hasText && !hasImage) {
      publishError.value = '内容为空，请输入文字或添加图片'
      publishing.value = false
      return
    }

    // 图片已在上传时压缩，直接按顺序存入 images 数组，与正文 [img] 占位一一对应
    const imagesValue = editorImages.length > 0 ? editorImages : null

    if (editingId.value) {
      const { error: updateError } = await supabase
        .from('posts').update({ content: textContent, images: imagesValue }).eq('id', editingId.value)
      if (updateError) throw updateError
    } else {
      const { error: insertError } = await supabase
        .from('posts').insert({ content: textContent, images: imagesValue, slug: await ensureUniqueSlug() })
      if (insertError) throw insertError
    }

    mdText.value = ''
    mdImages.value = []
    editingId.value = null
    publishSuccess.value = true
    setTimeout(() => { publishSuccess.value = false }, 3000)
    loadList()
    loadDashStats()
  } catch (err) {
    publishError.value = err.message
    setTimeout(() => { publishError.value = '' }, 5000)
  }
  publishing.value = false
}

const cancelEdit = () => {
  mdText.value = ''
  mdImages.value = []
  editingId.value = null
}

/* ===== 详情 URL（5 位数字 slug） ===== */
const genSlug = () => String(Math.floor(10000 + Math.random() * 90000))

// 生成不与现有文章冲突的唯一 5 位数字 slug
const ensureUniqueSlug = async () => {
  const { data } = await supabase.from('posts').select('slug')
  const taken = new Set((data || []).map(p => p.slug).filter(Boolean))
  let slug = genSlug()
  while (taken.has(slug)) slug = genSlug()
  return slug
}

/* ===== 文章管理 ===== */
const loadList = async () => {
  listLoading.value = true
  let { data, error: listError } = await supabase
    .from('posts').select('id, slug, content, created_at').order('created_at', { ascending: false }).limit(1000)
  if (!listError && data) {
    // 自动为缺失 slug 的历史文章补齐唯一 5 位数字 URL（打开后台即生效）
    const missing = data.filter(p => !p.slug)
    if (missing.length) {
      const { data: all } = await supabase.from('posts').select('slug')
      const taken = new Set((all || []).map(x => x.slug).filter(Boolean))
      for (const p of missing) {
        let slug = genSlug()
        while (taken.has(slug)) slug = genSlug()
        taken.add(slug)
        await supabase.from('posts').update({ slug }).eq('id', p.id)
      }
      const again = await supabase.from('posts').select('id, slug, content, created_at').order('created_at', { ascending: false }).limit(1000)
      if (!again.error) data = again.data || []
    }
  }
  listPosts.value = data || []
  listLoading.value = false
}

const previewText = (post) => {
  const text = markdownToText(String(post.content || '').replace(/\[img\]/g, ' '))
  return text.length > 50 ? text.slice(0, 50) + '…' : (text || '（仅图片）')
}

const formatListDate = (dateStr) => {
  const d = new Date(dateStr)
  return `${d.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const handleEdit = async (post) => {
  const { data: full, error: fetchError } = await supabase.from('posts').select('*').eq('id', post.id).single()
  if (fetchError || !full) {
    publishError.value = '加载失败，请重试'
    setTimeout(() => { publishError.value = '' }, 5000)
    return
  }
  fillEditor(full)
  editingId.value = full.id
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const fillEditor = (post) => {
  mdText.value = post.content || ''
  // 图片原样回填，顺序仍与正文 [img] 对应；新增/移除/重排后保存即可
  mdImages.value = (post.images || []).map(b => ({ base64: b }))
}

const handleDelete = async (post) => {
  if (!confirm('确定删除这条记录吗？此操作无法恢复。')) return
  const { error: deleteError } = await supabase.from('posts').delete().eq('id', post.id)
  if (deleteError) {
    publishError.value = '删除失败：' + deleteError.message
    setTimeout(() => { publishError.value = '' }, 5000)
    return
  }
  if (editingId.value === post.id) cancelEdit()
  loadList()
  loadDashStats()
}

/* ===== 友链管理 ===== */
const loadFriends = async () => {
  manageLoading.value = true
  const { data, error: fError } = await supabase.from('friends').select('*').order('name')
  if (!fError) manageFriends.value = data || []
  manageLoading.value = false
}

const handleAddFriend = async () => {
  friendSaving.value = true
  publishError.value = ''
  const { error } = await supabase.from('friends').insert({
    name: frForm.value.name.trim(),
    url: frForm.value.url.trim(),
    avatar: frForm.value.avatar.trim() || null,
    description: frForm.value.description.trim() || null,
    active: frForm.value.active
  })
  if (error) {
    publishError.value = '添加友链失败：' + error.message
    setTimeout(() => { publishError.value = '' }, 5000)
  } else {
    frForm.value = { name: '', url: '', avatar: '', description: '', active: true }
    publishSuccess.value = true
    setTimeout(() => { publishSuccess.value = false }, 3000)
    loadFriends()
    loadDashStats()
  }
  friendSaving.value = false
}

const toggleFriend = async (f) => {
  const { error } = await supabase.from('friends').update({ active: !f.active }).eq('id', f.id)
  if (!error) loadFriends()
}

const deleteFriend = async (f) => {
  if (!confirm(`确定删除友链「${f.name}」吗？`)) return
  const { error } = await supabase.from('friends').delete().eq('id', f.id)
  if (!error) {
    loadFriends()
    loadDashStats()
  }
}

/* ===== 公告管理 ===== */
const loadAnnouncements = async () => {
  announceLoading.value = true
  const { data, error: aError } = await supabase.from('announcements').select('*').order('sort_order', { ascending: false }).order('created_at', { ascending: false })
  if (!aError) manageAnnouncements.value = data || []
  announceLoading.value = false
}

const handleAddAnnouncement = async () => {
  announceSaving.value = true
  publishError.value = ''
  const { error } = await supabase.from('announcements').insert({
    content: anForm.value.content.trim(),
    sort_order: anForm.value.sort_order || 0,
    active: anForm.value.active
  })
  if (error) {
    publishError.value = '添加公告失败：' + error.message
    setTimeout(() => { publishError.value = '' }, 5000)
  } else {
    anForm.value = { content: '', sort_order: 0, active: true }
    publishSuccess.value = true
    setTimeout(() => { publishSuccess.value = false }, 3000)
    loadAnnouncements()
  }
  announceSaving.value = false
}

const toggleAnnouncement = async (a) => {
  const { error } = await supabase.from('announcements').update({ active: !a.active }).eq('id', a.id)
  if (!error) loadAnnouncements()
}

const deleteAnnouncement = async (a) => {
  if (!confirm(`确定删除公告「${a.content}」吗？`)) return
  const { error } = await supabase.from('announcements').delete().eq('id', a.id)
  if (!error) loadAnnouncements()
}

/* ===== 关于页管理 ===== */
const loadAbout = async () => {
  const { data } = await supabase.from('about').select('key, value')
  const byKey = {}
  for (const row of data || []) byKey[row.key] = row.value || ''
  abForm.value.name = byKey.name || ''
  abForm.value.tagline = byKey.tagline || ''
  abForm.value.intro = byKey.intro || ''
  abForm.value.skills = byKey.skills || ''
  abForm.value.image = byKey.image || ''
}

const handleAboutImage = async (e) => {
  const file = e.target.files && e.target.files[0]
  e.target.value = ''
  if (!file) return
  const reader = new FileReader()
  reader.onload = async (ev) => {
    abForm.value.image = await compressImage(ev.target.result, { maxWidth: 1200, maxBytes: 1.5 * 1024 * 1024, quality: 0.85 })
  }
  reader.readAsDataURL(file)
}

const upsertAboutValue = async (key, value) => {
  const { error } = await supabase
    .from('about')
    .upsert(
      { key, value, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    )
  return error
}

const handleSaveAbout = async () => {
  aboutSaving.value = true
  aboutError.value = ''
  aboutSaved.value = false

  const entries = {
    name: abForm.value.name.trim(),
    tagline: abForm.value.tagline.trim(),
    intro: abForm.value.intro.trim(),
    skills: abForm.value.skills.trim(),
    image: abForm.value.image.trim()
  }

  for (const key of Object.keys(entries)) {
    const err = await upsertAboutValue(key, entries[key])
    if (err) {
      aboutError.value = '保存失败：' + err.message
      break
    }
  }

  aboutSaving.value = false
  if (!aboutError.value) {
    aboutSaved.value = true
    setTimeout(() => { aboutSaved.value = false }, 3000)
  }
}

onMounted(() => { checkAuth() })

onUnmounted(() => {})
</script>

<style scoped>
.admin-page { width: 100%; max-width: none; }

/* ===== 登录 ===== */
.login-section {
  display: flex;
  justify-content: center;
  min-height: 60vh;
  align-items: center;
}

.login-card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 2.5rem;
  width: 100%;
  max-width: 400px;
  box-shadow: var(--shadow);
}

.login-header { text-align: center; margin-bottom: 1.75rem; }
.login-header h2 { font-family: var(--font-serif); font-size: 1.4rem; font-weight: 600; color: var(--ink); }
.login-header p { font-size: 0.825rem; color: var(--ink-3); margin-top: 0.4rem; }

/* ===== 表单通用 ===== */
.form-group { margin-bottom: 1.25rem; position: relative; }
.form-group label { display: block; font-size: 0.825rem; font-weight: 500; color: var(--ink); margin-bottom: 0.5rem; }
.optional { font-weight: 400; color: var(--ink-3); font-size: 0.775rem; }

.form-group input {
  width: 100%;
  padding: 0.8rem 0.95rem;
  font-size: 0.9rem;
  font-family: inherit;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--bg);
  transition: all 0.25s ease;
  color: var(--ink);
}

.form-group input:focus {
  outline: none;
  border-color: var(--accent);
  background: var(--card);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.btn-primary {
  width: 100%;
  padding: 0.8rem;
  background: var(--ink);
  color: #fff;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
  font-weight: 500;
  transition: all 0.25s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.btn-primary:hover:not(:disabled) { background: var(--accent); }
.btn-inline { width: auto; padding: 0.5rem 1.2rem; }

.btn-spinner {
  width: 16px; height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.error-msg {
  margin-top: 1rem;
  color: var(--danger);
  font-size: 0.825rem;
  text-align: center;
  padding: 0.5rem;
  background: rgba(181, 72, 77, 0.06);
  border-radius: var(--radius-sm);
}

.btn-ghost {
  padding: 0.5rem 1rem;
  font-size: 0.825rem;
  color: var(--ink-2);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--card);
  transition: all 0.25s ease;
}
.btn-ghost:hover { border-color: var(--danger); color: var(--danger); }
.btn-ghost.small { padding: 0.35rem 0.8rem; font-size: 0.775rem; }

/* ===== 控制台 ===== */
.console { display: flex; flex-direction: column; gap: 1.5rem; }
.console-head { display: flex; align-items: flex-start; justify-content: space-between; }
.console-title { font-family: var(--font-serif); font-size: 1.75rem; font-weight: 600; color: var(--ink); }
.console-sub { font-size: 0.825rem; color: var(--ink-3); margin-top: 0.3rem; }

/* ===== 数据看板 ===== */
.dash-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.9rem; }
.dash-card { background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); padding: 1.1rem 1.25rem; box-shadow: var(--shadow); }
.dash-label { display: block; font-size: 0.725rem; color: var(--ink-3); letter-spacing: 0.03em; margin-bottom: 0.6rem; }
.dash-num { font-family: var(--font-serif); font-size: 1.9rem; font-weight: 600; color: var(--ink); font-variant-numeric: tabular-nums; line-height: 1; }

/* ===== 面板 ===== */
.panel { background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); padding: 1.5rem 1.75rem; box-shadow: var(--shadow); }
.panel-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 1.25rem; gap: 0.75rem; }
.panel-title { font-family: var(--font-serif); font-size: 1.05rem; font-weight: 600; color: var(--ink); }
.panel-sub { font-size: 0.725rem; color: var(--ink-3); }

.loading-row { display: flex; justify-content: center; gap: 0.5rem; padding: 2rem 0; }
.loading-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); animation: bounce 1.4s ease-in-out infinite; }
.loading-dot:nth-child(2) { animation-delay: 0.2s; }
.loading-dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce { 0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; } 40% { transform: scale(1); opacity: 1; } }

.empty-row { text-align: center; color: var(--ink-3); font-size: 0.85rem; padding: 1.75rem 0; }

/* ===== 访客数据（按 IP 归组） ===== */
.client-tag { display: inline-block; padding: 0.1rem 0.5rem; border-radius: 999px; font-size: 0.68rem; font-weight: 500; border: 1px solid var(--line); }
.client-tag.is-web { color: var(--accent); border-color: rgba(176,111,63,.35); background: var(--accent-soft); }
.client-tag.is-app { color: #2f81f7; border-color: rgba(47,129,247,.35); background: rgba(47,129,247,.08); }

.visit-groups { display: flex; flex-direction: column; gap: 1rem; }

.vg {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--bg);
}

.vg-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.7rem;
  padding: 0.75rem 1rem;
  background: var(--card);
  border-bottom: 1px solid var(--line);
}

.vg-ip {
  font-family: 'SF Mono', 'Consolas', monospace;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink);
}

.vg-count {
  font-size: 0.72rem;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 0.1rem 0.55rem;
  border-radius: 999px;
}

.vg-range {
  font-size: 0.72rem;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
}

.vg-tags { display: inline-flex; gap: 0.35rem; margin-left: auto; }

.vg-visits { display: flex; flex-direction: column; }

.vv { border-bottom: 1px solid var(--line); }
.vv:last-child { border-bottom: none; }

.vv-head {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  padding: 0.6rem 1rem;
  cursor: pointer;
  transition: background 0.2s ease;
  flex-wrap: wrap;
}

.vv-head:hover { background: var(--card); }

.vv-item { font-size: 0.8rem; color: var(--ink-2); }
.vv-arrow { width: 12px; color: var(--ink-3); flex-shrink: 0; }
.vv-time { font-variant-numeric: tabular-nums; color: var(--ink); font-size: 0.78rem; }
.vv-page { color: var(--accent); }
.vv-br { color: var(--ink-3); }
.vv-ma { margin-left: auto; color: var(--ink-3); }

.vv-detail {
  padding: 0.85rem 1rem 1rem;
  border-top: 1px dashed var(--line);
  background: var(--card);
}

.kgrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 0.55rem 1.1rem;
}

.kv { display: flex; gap: 0.5rem; align-items: baseline; line-height: 1.5; }
.kv .k { flex-shrink: 0; font-size: 0.72rem; color: var(--ink-3); letter-spacing: 0.02em; }
.kv .v { font-size: 0.82rem; color: var(--ink); word-break: break-all; }

.visits-pager { display: flex; align-items: center; justify-content: center; gap: 1rem; margin-top: 1rem; }
.pager-btn { padding: 0.4rem 1rem; font-size: 0.8rem; border: 1px solid var(--line); border-radius: var(--radius-sm); background: var(--card); color: var(--ink-2); transition: all 0.25s ease; }
.pager-btn:hover:not(:disabled) { border-color: var(--line-strong); color: var(--ink); }
.pager-info { font-size: 0.775rem; color: var(--ink-3); font-variant-numeric: tabular-nums; }

@media (max-width: 860px) {
  .kgrid { grid-template-columns: 1fr; }
  .vv-ma { margin-left: 0; }
  .vg-tags { margin-left: 0; }
}

/* ===== 写作（Markdown） ===== */
.md-editor {
  width: 100%;
  min-height: 180px;
  max-height: 460px;
  padding: 0.9rem 1rem;
  font-size: 0.925rem;
  font-family: 'SF Mono', 'Consolas', 'Menlo', monospace, inherit;
  line-height: 1.7;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--bg);
  color: var(--ink);
  resize: vertical;
  transition: all 0.25s ease;
}
.md-editor:focus { border-color: var(--accent); background: var(--card); box-shadow: 0 0 0 3px var(--accent-soft); outline: none; }
.char-count { position: absolute; right: 0.5rem; bottom: 0.6rem; font-size: 0.7rem; color: var(--ink-3); pointer-events: none; }
.upload-area { margin-top: 0.25rem; }

/* 已上传图片列表（编辑器下方缩略图） */
.md-images {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 0.6rem;
  margin-bottom: 0.6rem;
}
.md-image {
  position: relative;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--bg-soft);
  aspect-ratio: 1;
}
.md-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.md-actions {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  display: flex;
  gap: 0.35rem;
  padding: 0.35rem;
  background: rgba(25, 23, 21, 0.55);
  opacity: 0;
  transition: opacity 0.2s ease;
}
.md-image:hover .md-actions { opacity: 1; }
.md-btn {
  flex: 1;
  padding: 0.25rem 0;
  font-size: 0.7rem;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  cursor: pointer;
  transition: background 0.2s ease;
}
.md-btn:hover { background: rgba(255, 255, 255, 0.3); }
.md-btn.del:hover { background: rgba(181, 72, 77, 0.7); }
.btn-upload {
  width: 100%;
  padding: 1.5rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-sm);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  color: var(--ink-2);
  background: var(--bg);
  font-size: 0.85rem;
  transition: all 0.25s ease;
}
.btn-upload:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }
.upload-hint { font-size: 0.7rem; color: var(--ink-3); }
.publish-form .btn-primary { margin-top: 0.5rem; }

/* ===== Toast ===== */
.toast { margin-top: 1rem; padding: 0.7rem 1rem; border-radius: var(--radius-sm); font-size: 0.85rem; text-align: center; }
.toast.error { background: rgba(181, 72, 77, 0.08); color: var(--danger); border: 1px solid rgba(181, 72, 77, 0.2); }
.toast.success { background: rgba(77, 124, 95, 0.08); color: var(--green); border: 1px solid rgba(77, 124, 95, 0.2); }
.toast-enter-active, .toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(-8px); }

/* ===== 列表（文章/友链通用） ===== */
.mini-list { display: flex; flex-direction: column; max-height: 460px; overflow-y: auto; }
.manage-item { display: flex; align-items: center; gap: 1rem; padding: 0.85rem 0.75rem; border-bottom: 1px solid var(--line); transition: background 0.25s ease; }
.manage-item:last-child { border-bottom: none; }
.manage-item:hover { background: var(--bg); }
.manage-item.editing { background: var(--accent-soft); }
.manage-item.off { opacity: 0.55; }
.manage-main { flex: 1; min-width: 0; }
.manage-preview { font-size: 0.85rem; color: var(--ink); line-height: 1.5; margin-bottom: 0.2rem; word-break: break-all; }
.manage-meta { font-size: 0.7rem; color: var(--ink-3); font-variant-numeric: tabular-nums; word-break: break-all; }
.manage-actions { display: flex; gap: 0.4rem; flex-shrink: 0; }
.btn-mini { padding: 0.35rem 0.75rem; font-size: 0.775rem; border-radius: var(--radius-sm); border: 1px solid var(--line); background: var(--card); color: var(--ink-2); transition: all 0.25s ease; }
.btn-mini.edit:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }
.btn-mini.del:hover { border-color: var(--danger); color: var(--danger); }

/* ===== 友链表单 ===== */
.friend-form { margin-bottom: 1.25rem; padding: 1rem 1rem 1.25rem; background: var(--bg); border: 1px solid var(--line); border-radius: var(--radius); }
.fr-row { display: grid; grid-template-columns: 1fr 1.4fr; gap: 0.75rem; }
.fr-actions { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; margin-top: 0.25rem; }
.fr-toggle { display: flex; align-items: center; gap: 0.4rem; font-size: 0.8rem; color: var(--ink-2); cursor: pointer; }
.fr-toggle input { width: auto; }
.fr-avatar { width: 40px; height: 40px; border-radius: 50%; overflow: hidden; flex-shrink: 0; background: var(--bg-soft); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; color: var(--accent); font-family: var(--font-serif); font-weight: 600; }
.fr-avatar img { width: 100%; height: 100%; object-fit: cover; }

/* ===== 关于页管理 ===== */
.field-textarea {
  width: 100%;
  padding: 0.8rem 0.95rem;
  font-size: 0.9rem;
  font-family: inherit;
  line-height: 1.7;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--bg);
  color: var(--ink);
  resize: vertical;
  transition: all 0.25s ease;
}

.field-textarea:focus {
  outline: none;
  border-color: var(--accent);
  background: var(--card);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.about-form .btn-upload {
  margin-top: 0.4rem;
}

.about-preview {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.6rem;
  padding: 0.6rem;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
}

.about-preview img {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid var(--line);
  flex-shrink: 0;
}

@media (max-width: 860px) {
  .admin-page { max-width: 100%; }
  .dash-grid { grid-template-columns: 1fr 1fr; }
  .panel { padding: 1.25rem 1rem; }
  .fr-row { grid-template-columns: 1fr; }
  .manage-item { flex-direction: column; align-items: stretch; }
  .manage-actions { justify-content: flex-end; }
}

/* 宽屏控制台：一屏容纳更多 */
@media (min-width: 1000px) {
  .dash-grid { grid-template-columns: repeat(6, 1fr); }
  .mini-list { display: grid; grid-template-columns: repeat(2, 1fr); column-gap: 1.5rem; }
  .manage-item { border-bottom: 1px solid var(--line); }
}
</style>