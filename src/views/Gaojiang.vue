<template>
  <div class="gj-page">
    <!-- 首屏：卖点 -->
    <section class="hero">
      <div class="hero-main">
        <div class="hero-meta">
          <span class="pill">{{ PRODUCT.edition }}</span>
          <span class="pill ghost">人机协作写作</span>
          <span class="status" :class="{ ready: purchaseReady }">
            <i></i>{{ purchaseReady ? '购买通道已开放 · 本地授权' : '购买通道准备中' }}
          </span>
        </div>

        <h1 class="hero-title">{{ PRODUCT.name }}</h1>
        <p class="hero-sub">AI 小说创作工作台</p>
        <p class="hero-lead">
          给网文作者的一间工作台：先把设定写成一本圣经，再一章一章地写、审、改。
          AI 负责体力活，故事往哪走由你决定。
        </p>

        <ul class="hero-points">
          <li>设定圣经</li>
          <li>章节审查</li>
          <li>单章改写</li>
          <li>断点续跑</li>
          <li>合规 AI 标识导出</li>
        </ul>

        <div class="hero-actions">
          <a class="btn primary" href="#pricing">选套餐购买</a>
          <a class="btn" href="#license">已有授权？</a>
          <a
            v-if="isAssetReady(DOWNLOAD_LINKS.windows)"
            class="btn"
            :href="DOWNLOAD_LINKS.windows"
            target="_blank"
            rel="noopener noreferrer"
          >下载 Windows 版</a>
          <button v-else class="btn" disabled>下载包 · 准备中</button>
        </div>

        <p class="hero-note">
          不卖「一键生成整本」 · 自带 DeepSeek API Key，调用费用由你的账号直接结算
        </p>
      </div>

      <!-- 工作台示意：仅用排版还原界面结构，不是产品截图 -->
      <aside class="hero-panel">
        <div class="panel-head">
          <span class="panel-dot" aria-hidden="true"></span>
          <span class="panel-title">稿匠 · 工作台</span>
          <span class="panel-badge">本地</span>
        </div>
        <div class="panel-row">
          <span class="panel-label">设定圣经</span>
          <span class="panel-value">12 条设定 · 3 条待检查</span>
        </div>
        <div class="panel-row">
          <span class="panel-label">本章审查</span>
          <span class="panel-value">2 处人设偏移 · 1 处伏笔未回收</span>
        </div>
        <div class="panel-row">
          <span class="panel-label">改写建议</span>
          <span class="panel-value">第 3 场：对话密度偏高</span>
        </div>
        <div class="panel-row">
          <span class="panel-label">断点</span>
          <span class="panel-value">第 07 章 · 第 3 段</span>
        </div>
        <div class="panel-foot">
          <span>AI 标识 · 已写入导出文件</span>
        </div>
        <p class="panel-note">界面示意，非实际截图；最终 UI 待核实</p>
      </aside>
    </section>

    <!-- 功能分区 -->
    <section id="features" class="block">
      <header class="block-head">
        <span class="kicker">功能</span>
        <h2 class="block-title">一章一章，把书写稳</h2>
        <p class="block-desc">
          不把整本丢给 AI，而是把写作拆成可控制的小步：设定、成稿、审查、改写、续跑。
          每一步都留给你拍板。
        </p>
      </header>

      <div class="feature-grid">
        <article v-for="f in features" :key="f.no" class="feature-card">
          <span class="feature-no">{{ f.no }}</span>
          <h3 class="feature-title">{{ f.title }}</h3>
          <p class="feature-desc">{{ f.desc }}</p>
          <p v-if="f.note" class="feature-note">注：{{ f.note }}</p>
        </article>
      </div>

      <div class="boundary">
        <span class="boundary-label">明确不做</span>
        <span class="boundary-text">一键生成整本 · 自动投稿上架 · 把稿件托管到我们的服务器</span>
      </div>
    </section>

    <!-- 定价与购买流程 -->
    <section id="pricing" class="block">
      <header class="block-head">
        <span class="kicker">定价</span>
        <h2 class="block-title">一次买断，按台授权</h2>
        <p class="block-desc">
          价格不含模型调用费用：稿匠不代收 token 费，你用自己的 DeepSeek Key 直连官方接口，用多少付多少。
          写作收入取决于内容本身，稿匠不承诺任何收益。
        </p>
      </header>

      <!-- 第一步：选套餐（点击卡片选中，金额与后续步骤联动） -->
      <div class="price-grid" role="radiogroup" aria-label="选择套餐">
        <article
          v-for="plan in licensePlans"
          :key="plan.id"
          class="price-card"
          :class="{ featured: plan.featured, selected: selectedId === plan.id }"
          role="radio"
          :aria-checked="selectedId === plan.id"
          tabindex="0"
          @click="selectPlan(plan.id)"
          @keydown.enter.prevent="selectPlan(plan.id)"
          @keydown.space.prevent="selectPlan(plan.id)"
        >
          <div class="card-top">
            <span v-if="plan.badge" class="price-badge">{{ plan.badge }}</span>
            <span class="pick-mark">{{ selectedId === plan.id ? '已选' : '选择' }}</span>
          </div>
          <h3 class="price-name">{{ plan.name }}</h3>
          <p class="price-num">
            <span class="cur">¥</span>{{ plan.price }}<span v-if="plan.originalPrice" class="price-origin">¥{{ plan.originalPrice }}</span>
          </p>
          <p class="price-desc">{{ plan.desc }}</p>
          <ul class="price-list">
            <li v-for="feature in plan.features" :key="feature">{{ feature }}</li>
          </ul>
          <span class="pick-btn">{{ selectedId === plan.id ? '已选择 · 见下方付款' : '选择此套餐' }}</span>
        </article>
      </div>

      <!-- 代跑包：附加服务，同样可选中 -->
      <div
        v-if="addonPlan"
        class="addon"
        :class="{ selected: selectedId === addonPlan.id }"
        role="radio"
        :aria-checked="selectedId === addonPlan.id"
        tabindex="0"
        @click="selectPlan(addonPlan.id)"
        @keydown.enter.prevent="selectPlan(addonPlan.id)"
        @keydown.space.prevent="selectPlan(addonPlan.id)"
      >
        <div class="addon-main">
          <h3 class="addon-title">{{ addonPlan.name }} <span class="addon-price">¥{{ addonPlan.price }}</span></h3>
          <p class="addon-desc">{{ addonPlan.desc }}</p>
        </div>
        <div class="addon-action">
          <span class="pick-btn">{{ selectedId === addonPlan.id ? '已选择 · 见下方付款' : '选择代跑包' }}</span>
        </div>
      </div>

      <div class="byok">
        <span class="byok-label">自带 Key</span>
        <p class="byok-text">
          稿匠不内置模型额度，也不代收调用费。你在软件里填入自己的 DeepSeek API Key，
          费用由 DeepSeek 按量结算，Key 只保存在本机。
        </p>
      </div>

      <!-- 购买流程：选套餐 → 扫码支付 → 提交机器码 -->
      <div id="checkout" class="checkout">
        <div v-if="!purchaseReady" class="checkout-alert" role="status">
          <div class="alert-main">
            <p class="alert-title">购买通道准备中</p>
            <p class="alert-text">
              {{ missingParts.join('与') }}尚未配置，当前无法在线付款。可以先通过下面的方式联系作者登记，
              通道开放后会按顺序通知；请不要向本页以外的任何二维码转账。
            </p>
          </div>
          <div class="contact-box">
            <span class="contact-label">客服联系方式</span>
            <div v-if="contacts.length" class="contact-list">
              <span v-for="item in contacts" :key="item.key" class="contact-item">
                <span class="contact-value">{{ item.label }}：{{ item.value }}</span>
                <button type="button" class="copy-btn" @click="copyText(item.value, item.key)">
                  {{ copiedKey === item.key ? '已复制' : '复制' }}
                </button>
              </span>
            </div>
            <p v-else class="contact-empty">客服联系方式待填写，请稍后再来。</p>
            <p v-if="CONTACT.note" class="contact-note">{{ CONTACT.note }}</p>
          </div>
        </div>

        <div class="checkout-head">
          <span class="kicker">购买</span>
          <h2 class="block-title">三步拿到授权</h2>
          <p class="block-desc">选套餐 → 扫码支付 → 提交机器码。授权与机器码绑定，一台一码。</p>
        </div>

        <div class="checkout-grid">
          <article class="checkout-step">
            <span class="step-index">01</span>
            <h3 class="checkout-title">选套餐</h3>
            <template v-if="selectedPlan">
              <p class="choice-name">{{ selectedPlan.name }}</p>
              <p class="choice-price"><span>¥</span>{{ selectedPlan.price }}</p>
              <ul class="choice-list">
                <li v-for="feature in selectedPlan.features" :key="feature">{{ feature }}</li>
              </ul>
            </template>
            <p v-else class="step-text">套餐暂未配置，请稍后再来。</p>
            <a class="inline-link" href="#pricing">重新选择</a>
          </article>

          <article class="checkout-step">
            <span class="step-index">02</span>
            <h3 class="checkout-title">扫码支付</h3>
            <template v-if="qrReady && !qrFailed && selectedPlan">
              <div class="qr-box">
                <img :src="PAYMENT.qrImage" :alt="PAYMENT.qrAlt" @error="qrFailed = true" />
              </div>
              <p class="pay-amount">应付 <b>¥{{ selectedPlan.price }}</b></p>
              <p class="pay-note">{{ PAYMENT.note }}</p>
            </template>
            <div v-else class="step-pending">
              <p class="pending-title">二维码准备中</p>
              <p class="pending-text">支付二维码尚未配置或图片未能加载，暂不能付款。请勿向非本页展示的二维码转账。</p>
            </div>
          </article>

          <article class="checkout-step">
            <span class="step-index">03</span>
            <h3 class="checkout-title">提交机器码领授权</h3>
            <p class="step-text">
              付款后打开稿匠，在「授权 / 激活」页复制本机机器码，再到表单里提交机器码与付款凭证。
              核验通过后，授权串通过你留下的联系方式发放。
            </p>
            <a
              v-if="formReady"
              class="buy primary"
              :href="FORM_LINKS.license"
              target="_blank"
              rel="noopener noreferrer"
            >提交机器码</a>
            <button v-else class="buy" disabled>提交机器码 · 通道准备中</button>
            <p class="step-hint">
              <a v-if="selectedPlan" class="inline-link" href="#license">机器码在哪看？</a>
              <span v-else>表单未配置时按钮不可用。</span>
            </p>
          </article>
        </div>

        <p class="checkout-note">
          授权与机器码绑定，换机、重装系统或更换硬件后可能需要重新授权，具体迁移政策待核实。
        </p>
      </div>
    </section>

    <!-- 已有授权：机器码与授权串激活说明 -->
    <section id="license" class="block">
      <header class="block-head">
        <span class="kicker">已有授权</span>
        <h2 class="block-title">已有授权？两步激活</h2>
        <p class="block-desc">
          授权串与机器码一一对应。先找到本机机器码，再把收到的授权串粘贴回软件里保存。
        </p>
      </header>

      <div class="license-grid">
        <article class="license-card">
          <span class="license-step">01</span>
          <h3 class="license-title">找到本机机器码</h3>
          <ol class="license-list">
            <li>打开稿匠，进入「授权 / 激活」页（入口名称以软件实际界面为准，待核实）。</li>
            <li>页面会显示本机机器码，点复制后保存好；换机或重装后机器码可能变化。</li>
            <li>提交机器码时只填本机当前值，不要填别人的或旧机器的。</li>
          </ol>
        </article>

        <article class="license-card">
          <span class="license-step">02</span>
          <h3 class="license-title">粘贴授权串激活</h3>
          <ol class="license-list">
            <li>把收到的授权串整段复制，注意不要漏字符、不要手动换行。</li>
            <li>回到软件的同一页面粘贴授权串，保存后重启软件生效（按钮文案以软件为准，待核实）。</li>
            <li>若提示无效，先核对机器码是否与下单时一致，再带截图联系客服。</li>
          </ol>
        </article>
      </div>

      <div class="license-help">
        <p class="license-help-text">
          还没收到授权串？先确认表单已提交成功，并留意下单时留下的邮箱或微信；需要人工核对时，可通过下面的方式联系。
        </p>
        <div v-if="contacts.length" class="contact-list">
          <span v-for="item in contacts" :key="item.key" class="contact-item">
            <span class="contact-value">{{ item.label }}：{{ item.value }}</span>
            <button type="button" class="copy-btn" @click="copyText(item.value, item.key)">
              {{ copiedKey === item.key ? '已复制' : '复制' }}
            </button>
          </span>
        </div>
        <p v-else class="contact-empty">客服联系方式待填写，请稍后再来。</p>
      </div>
    </section>

    <!-- 系统要求与一键启动 -->
    <section id="start" class="block">
      <header class="block-head">
        <span class="kicker">安装</span>
        <h2 class="block-title">系统要求与一键启动</h2>
        <p class="block-desc">
          下载通道与购买通道独立配置：已配置时可直接下载，未配置时按钮显示「准备中」并禁用。
          正式发布后以随包文档为准。
        </p>
      </header>

      <div class="start-grid">
        <div class="start-card">
          <h3 class="start-title">系统要求</h3>
          <dl class="req-list">
            <div class="req-row">
              <dt>操作系统</dt>
              <dd>Windows 10 / 11 64 位<span class="verify">macOS / Linux 待核实</span></dd>
            </div>
            <div class="req-row">
              <dt>硬件</dt>
              <dd>4 核 CPU · 8 GB 内存 · 500 MB 可用空间<span class="verify">待核实</span></dd>
            </div>
            <div class="req-row">
              <dt>运行环境</dt>
              <dd>无需安装 Node.js 或数据库<span class="verify">待核实</span></dd>
            </div>
            <div class="req-row">
              <dt>网络</dt>
              <dd>调用 DeepSeek 接口时需要联网</dd>
            </div>
            <div class="req-row">
              <dt>账号</dt>
              <dd>自备 DeepSeek API Key</dd>
            </div>
          </dl>
        </div>

        <div class="start-card">
          <h3 class="start-title">一键启动</h3>
          <ol class="step-list">
            <li>
              <span class="step-no">1</span>
              <div>
                <p class="step-name">下载并解压安装包</p>
                <p v-if="isAssetReady(DOWNLOAD_LINKS.windows)" class="step-hint">
                  <a class="inline-link" :href="DOWNLOAD_LINKS.windows" target="_blank" rel="noopener noreferrer">下载 Windows 安装包</a>
                  <span class="verify">文件名待核实</span>
                </p>
                <p v-else class="step-hint">下载地址准备中<span class="verify">文件名待核实</span></p>
              </div>
            </li>
            <li>
              <span class="step-no">2</span>
              <div>
                <p class="step-name">双击启动脚本</p>
                <p v-if="isAssetReady(DOWNLOAD_LINKS.quickstart)" class="step-hint">
                  <a class="inline-link" :href="DOWNLOAD_LINKS.quickstart" target="_blank" rel="noopener noreferrer">查看启动说明</a>
                </p>
                <p v-else class="step-hint">启动说明准备中，具体入口待核实</p>
              </div>
            </li>
            <li>
              <span class="step-no">3</span>
              <div>
                <p class="step-name">填入 DeepSeek Key，选择作品目录</p>
                <p class="step-hint">Key 仅存本机，可随时更换</p>
              </div>
            </li>
            <li>
              <span class="step-no">4</span>
              <div>
                <p class="step-name">建立设定圣经，开始第一章</p>
                <p class="step-hint">可从已有稿件导入设定<span class="verify">待核实</span></p>
              </div>
            </li>
          </ol>
          <p class="start-note">以上为占位说明，正式启动方式与界面以发布版本为准。</p>
        </div>
      </div>
    </section>

    <!-- 合规说明 -->
    <section id="compliance" class="block">
      <header class="block-head">
        <span class="kicker">合规</span>
        <h2 class="block-title">AI 标识：显式写清楚，隐式留凭证</h2>
        <p class="block-desc">
          参照《人工智能生成合成内容标识办法》对生成合成内容的标识要求设计导出流程，
          具体字段与平台规则以官方口径为准。
        </p>
      </header>

      <div class="compliance-grid">
        <article class="compliance-card">
          <h3 class="compliance-title">显式标识</h3>
          <p class="compliance-text">
            导出稿件在标题区与正文首尾写入「本文包含 AI 辅助生成内容」标注，
            文案模板与位置可调整，默认开启。
          </p>
        </article>
        <article class="compliance-card">
          <h3 class="compliance-title">隐式标识</h3>
          <p class="compliance-text">
            导出文件元数据记录生成方、模型与生成时间等字段，供平台核验；
            字段命名与平台对接规范待核实。
          </p>
        </article>
      </div>

      <div class="compliance-note">
        <p>AI 输出需要你人工复核后再使用，内容的版权与责任由你承担。</p>
        <p>本页为产品说明，不构成法律意见；合规口径以监管文件与发布平台规则为准。</p>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="block">
      <header class="block-head">
        <span class="kicker">FAQ</span>
        <h2 class="block-title">常见问题</h2>
      </header>

      <div class="faq-list">
        <details v-for="(item, i) in faqs" :key="i" class="faq-item">
          <summary class="faq-q">
            <span>{{ item.q }}</span>
            <span class="faq-mark" aria-hidden="true"></span>
          </summary>
          <p class="faq-a">{{ item.a }}</p>
        </details>
      </div>
    </section>

    <!-- 底部购买入口 -->
    <section class="final">
      <h2 class="final-title">先把第一章写顺</h2>
      <p class="final-desc">
        <template v-if="purchaseReady">
          选好套餐、扫码付款、提交机器码，就能拿到本机授权。也可以先看看它能做什么。
        </template>
        <template v-else>
          购买通道准备中，可以先看看它能做什么，或通过客服登记首发提醒。
        </template>
      </p>
      <div class="final-actions">
        <a class="btn primary" :href="purchaseReady ? '#checkout' : '#pricing'">
          {{ purchaseReady ? '开始购买' : '查看定价' }}
        </a>
        <a class="btn" href="#license">已有授权？</a>
        <a v-if="CONTACT.email" class="btn" :href="`mailto:${CONTACT.email}`">邮件咨询</a>
      </div>
      <p class="final-note">产品状态：{{ purchaseReady ? '购买通道已开放' : '开发中 · 购买通道准备中' }}</p>
    </section>
  </div>
</template>

<script setup>
import { computed, onUnmounted, ref } from 'vue'
import {
  CONTACT,
  DOWNLOAD_LINKS,
  FORM_LINKS,
  PAYMENT,
  PRODUCT,
  isAssetReady,
  isImageReady,
  isLinkReady,
  isPurchaseReady,
  visiblePlans
} from '../lib/product'

// 套餐全部来自 src/lib/product.js：页面卡片、下单金额、JSON-LD 三处同源。
const plans = visiblePlans()
const licensePlans = plans.filter((plan) => plan.kind === 'license')
const addonPlan = plans.find((plan) => plan.kind === 'addon') || null

const defaultPlan = plans.find((plan) => plan.default) || plans[0] || null
const selectedId = ref(defaultPlan ? defaultPlan.id : '')
const selectedPlan = computed(() => plans.find((plan) => plan.id === selectedId.value) || defaultPlan)

// 支付二维码 / 表单任一未配置，购买通道就不算开放：页面显示兜底联系方式，按钮禁用。
const purchaseReady = isPurchaseReady()
const qrReady = isImageReady(PAYMENT.qrImage)
const formReady = isLinkReady(FORM_LINKS.license)
const qrFailed = ref(false)

// 未配置项的名称，用于把兜底提示写准确（可能只缺二维码或只缺表单）。
const missingParts = computed(() => {
  const parts = []
  if (!qrReady) parts.push('支付二维码')
  if (!formReady) parts.push('领授权表单')
  return parts
})

const contacts = computed(() => {
  const items = []
  if (CONTACT.email) items.push({ key: 'email', label: '邮箱', value: CONTACT.email })
  if (CONTACT.wechat) items.push({ key: 'wechat', label: '微信', value: CONTACT.wechat })
  return items
})

const copiedKey = ref('')
let copyTimer = null

// 复制联系方式：优先剪贴板 API，失败时退回 textarea + execCommand。
const copyText = async (text, key) => {
  let copied = false
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      copied = true
    }
  } catch {
    copied = false
  }
  if (!copied) {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    copied = document.execCommand('copy')
    document.body.removeChild(area)
  }
  if (!copied) return
  copiedKey.value = key
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    copiedKey.value = ''
  }, 2000)
}

const selectPlan = (id) => {
  selectedId.value = id
  // 移动端套餐卡与付款步骤相隔较远，选中后滚到付款区；桌面端保持原位。
  if (window.matchMedia('(max-width: 860px)').matches) {
    document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

onUnmounted(() => {
  if (copyTimer) clearTimeout(copyTimer)
})

const features = [
  {
    no: '01',
    title: '设定圣经',
    desc: '人物、势力、地理、时间线与伏笔集中成册，写作时随手引用，少一点「第三章的剑第五章变成刀」。',
    note: '冲突检查规则待核实'
  },
  {
    no: '02',
    title: '章节审查',
    desc: '逐章检查人设一致性、逻辑断裂、节奏与伏笔回收，问题定位到段落，而不是丢一句「建议优化」。',
    note: '审查项清单待核实'
  },
  {
    no: '03',
    title: '单章改写',
    desc: '选中一段或整章，按「更克制」「更有画面」「压缩对话」等方向重写，保留你的句式习惯与叙事口吻。'
  },
  {
    no: '04',
    title: '断点续跑',
    desc: '任务中途停下、断网或关掉电脑，都能从上次的断点继续，不重复消耗模型调用。'
  },
  {
    no: '05',
    title: '合规 AI 标识导出',
    desc: '导出稿件自动带显式标注与隐式元数据标识，投稿、上架前少一道返工。',
    note: '导出格式与字段待核实'
  },
  {
    no: '06',
    title: '本地优先',
    desc: '稿件与 Key 都留在本机；除了调用你自己配置的 DeepSeek 接口，不经过我们的服务器。'
  }
]

const faqs = computed(() => [
  {
    q: '会自动生成整本小说吗？',
    a: '不会。稿匠只做单章级的改写、审查与续跑，故事走向、人物决定和最终定稿都由你完成，产品不提供「一键生成整本」。'
  },
  {
    q: '为什么必须自带 DeepSeek Key？',
    a: '模型调用由你自己的 DeepSeek 账号付费，价格里不含 token 成本；好处是用量与账单透明，Key 只保存在本机。'
  },
  {
    q: '「断点续跑」具体指什么？',
    a: '长任务可以随时中断（关软件、断网、关机），下次从已完成的段落继续，不会从头再跑一遍。'
  },
  {
    q: '代跑包是什么？',
    a: '由作者远程协助安装配置，并用你的 Key 代跑指定章节的服务包，¥50。单包额度、交付周期与售后范围待核实。'
  },
  {
    q: '支持哪些系统？',
    a: '目前按 Windows 10 / 11 64 位准备；macOS 与 Linux 是否支持待核实，正式支持列表会在开放购买前写清。'
  },
  {
    q: '一台授权能装几台设备？',
    a: '个人版 1 台，工作室版 3 台。换机、重装与授权迁移的具体流程待核实。'
  },
  {
    q: '买断之后还会收费吗？',
    a: '买断包含当前大版本的使用权；后续大版本是否另收费、小版本更新期限，均待核实，采购前会在本页写明。'
  },
  {
    q: '现在能买吗？',
    a: purchaseReady
      ? '可以。选好套餐后扫本页展示的二维码付款，再提交机器码表单，核验通过后发放授权串。付款前请确认二维码来自本页，不要扫描他人转发的收款码。'
      : `还不能。页面显示「购买通道准备中」表示支付二维码或领授权表单尚未配置，付款与提交按钮不可用${CONTACT.email ? `；可以先来信 ${CONTACT.email} 登记` : ''}，通道开放后按顺序通知。`
  },
  {
    q: '已有授权串怎么激活？',
    a: '打开稿匠的「授权 / 激活」页，复制本机机器码；收到授权串后回到同一页面粘贴并保存，重启软件生效。入口位置与按钮文案以软件实际界面为准（待核实）。'
  }
])
</script>

<style scoped>
.gj-page {
  max-width: 900px;
}

/* ---------- 首屏 ---------- */
.hero {
  display: grid;
  grid-template-columns: 1.35fr 0.85fr;
  gap: 2.25rem;
  align-items: start;
}

.hero-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.pill {
  font-size: 0.68rem;
  letter-spacing: 0.04em;
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid rgba(176, 111, 63, 0.18);
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
}

.pill.ghost {
  color: var(--ink-2);
  background: transparent;
  border-color: var(--line-strong);
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.68rem;
  color: var(--ink-3);
  letter-spacing: 0.02em;
}

.status i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ink-3);
}

.status.ready i {
  background: var(--green);
}

.hero-title {
  font-family: var(--font-serif);
  font-size: 3rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--ink);
  margin-top: 1.4rem;
  line-height: 1.15;
}

.hero-sub {
  font-family: var(--font-serif);
  font-size: 1.15rem;
  color: var(--ink-2);
  letter-spacing: 0.06em;
  margin-top: 0.35rem;
}

.hero-lead {
  margin-top: 1.15rem;
  font-size: 0.92rem;
  line-height: 1.9;
  color: var(--ink-2);
}

.hero-points {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-top: 1.25rem;
  list-style: none;
}

.hero-points li {
  font-size: 0.76rem;
  color: var(--ink-2);
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  padding: 0.28rem 0.7rem;
  background: var(--card);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 1.6rem;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.62rem 1.4rem;
  font-size: 0.84rem;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  background: var(--card);
  color: var(--ink);
  transition: all 0.25s ease;
}

.btn:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
  transform: translateY(-1px);
}

.btn.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.btn.primary:hover:not(:disabled) {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
  color: #fff;
}

.hero-note {
  margin-top: 0.9rem;
  font-size: 0.74rem;
  color: var(--ink-3);
  line-height: 1.7;
}

/* 工作台示意面板 */
.hero-panel {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: var(--shadow);
  padding: 1rem 1.1rem 0.9rem;
}

.panel-head {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding-bottom: 0.7rem;
  border-bottom: 1px solid var(--line);
}

.panel-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accent);
}

.panel-title {
  font-size: 0.78rem;
  color: var(--ink);
  font-weight: 500;
  letter-spacing: 0.02em;
}

.panel-badge {
  margin-left: auto;
  font-size: 0.62rem;
  color: var(--ink-3);
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  padding: 0.08rem 0.45rem;
}

.panel-row {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.65rem 0;
  border-bottom: 1px dashed var(--line);
}

.panel-label {
  font-size: 0.68rem;
  color: var(--ink-3);
  letter-spacing: 0.03em;
}

.panel-value {
  font-size: 0.78rem;
  color: var(--ink-2);
  line-height: 1.6;
}

.panel-foot {
  padding-top: 0.65rem;
  font-size: 0.68rem;
  color: var(--green);
}

.panel-note {
  margin-top: 0.6rem;
  padding-top: 0.6rem;
  border-top: 1px solid var(--line);
  font-size: 0.64rem;
  color: var(--ink-3);
}

/* ---------- 通用区块 ---------- */
.block {
  margin-top: 3.5rem;
  padding-top: 2.5rem;
  border-top: 1px solid var(--line);
  scroll-margin-top: 2rem;
}

.block-head {
  margin-bottom: 1.6rem;
}

.kicker {
  display: inline-block;
  font-size: 0.66rem;
  letter-spacing: 0.16em;
  color: var(--accent);
  margin-bottom: 0.5rem;
}

.block-title {
  font-family: var(--font-serif);
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: 0.02em;
}

.block-desc {
  margin-top: 0.6rem;
  font-size: 0.84rem;
  color: var(--ink-2);
  line-height: 1.85;
  max-width: 660px;
}

/* ---------- 功能 ---------- */
.feature-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.85rem;
}

.feature-card {
  position: relative;
  padding: 1.15rem 1.2rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: var(--shadow);
  transition: all 0.25s ease;
}

.feature-card:hover {
  border-color: var(--line-strong);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(33, 31, 28, 0.06);
}

.feature-no {
  font-family: var(--font-serif);
  font-size: 0.72rem;
  color: var(--accent);
  letter-spacing: 0.08em;
}

.feature-title {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--ink);
  margin-top: 0.3rem;
}

.feature-desc {
  margin-top: 0.45rem;
  font-size: 0.8rem;
  color: var(--ink-2);
  line-height: 1.8;
}

.feature-note {
  margin-top: 0.5rem;
  font-size: 0.68rem;
  color: var(--ink-3);
}

.boundary {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.6rem;
  margin-top: 0.9rem;
  padding: 0.85rem 1.1rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-soft);
}

.boundary-label {
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--accent);
  letter-spacing: 0.04em;
}

.boundary-text {
  font-size: 0.78rem;
  color: var(--ink-2);
}

/* ---------- 定价 ---------- */
.price-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.85rem;
  align-items: stretch;
}

.price-card {
  display: flex;
  flex-direction: column;
  padding: 1.2rem 1.1rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: var(--shadow);
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.price-card:hover {
  border-color: var(--line-strong);
}

.price-card.selected {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent), 0 2px 14px rgba(176, 111, 63, 0.12);
}

.card-top {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 1.4rem;
  margin-bottom: 0.55rem;
}

.pick-mark {
  margin-left: auto;
  flex-shrink: 0;
  font-size: 0.64rem;
  color: var(--ink-3);
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  padding: 0.1rem 0.45rem;
  transition: all 0.2s ease;
}

.price-card.selected .pick-mark {
  color: #fff;
  background: var(--accent);
  border-color: var(--accent);
}

.price-card.featured {
  border-color: var(--accent);
  box-shadow: 0 2px 14px rgba(176, 111, 63, 0.12);
}

.price-badge {
  align-self: flex-start;
  font-size: 0.64rem;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: #fff;
  background: var(--accent);
  border-radius: 999px;
  padding: 0.16rem 0.55rem;
}

.price-name {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink);
}

.price-num {
  font-family: var(--font-serif);
  font-size: 2rem;
  font-weight: 600;
  color: var(--ink);
  line-height: 1.2;
  margin-top: 0.45rem;
  font-variant-numeric: tabular-nums;
}

.price-num .cur {
  font-size: 1rem;
  margin-right: 0.1rem;
}

.price-origin {
  font-size: 0.8rem;
  font-family: var(--font-sans);
  font-weight: 400;
  color: var(--ink-3);
  text-decoration: line-through;
  margin-left: 0.45rem;
}

.price-desc {
  margin-top: 0.4rem;
  font-size: 0.72rem;
  color: var(--ink-3);
  line-height: 1.7;
  min-height: 2.4em;
}

.price-list {
  list-style: none;
  margin-top: 0.75rem;
  padding-top: 0.7rem;
  border-top: 1px dashed var(--line);
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  flex: 1;
}

.price-list li {
  position: relative;
  padding-left: 0.9rem;
  font-size: 0.76rem;
  color: var(--ink-2);
  line-height: 1.6;
}

.price-list li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.55em;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--accent);
}

.pick-btn {
  display: block;
  margin-top: 1rem;
  padding: 0.5rem 0.8rem;
  text-align: center;
  font-size: 0.78rem;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-soft);
  color: var(--ink-2);
  transition: all 0.2s ease;
}

.price-card:hover .pick-btn {
  border-color: var(--accent);
  color: var(--accent);
}

.price-card.selected .pick-btn,
.price-card.selected:hover .pick-btn {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.buy {
  display: block;
  width: 100%;
  margin-top: 1rem;
  padding: 0.55rem 0.8rem;
  text-align: center;
  font-size: 0.8rem;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-soft);
  color: var(--ink-2);
  transition: all 0.25s ease;
}

.buy:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}

.buy.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.buy.primary:hover:not(:disabled) {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
  color: #fff;
}

/* 代跑包 */
.addon {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  margin-top: 0.85rem;
  padding: 1rem 1.2rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.addon:hover {
  border-color: var(--line-strong);
}

.addon.selected {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}

.addon-main {
  flex: 1;
  min-width: 220px;
}

.addon-title {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink);
}

.addon-price {
  font-family: var(--font-serif);
  color: var(--accent);
  margin-left: 0.3rem;
}

.addon-desc {
  margin-top: 0.35rem;
  font-size: 0.76rem;
  color: var(--ink-2);
  line-height: 1.75;
}

.addon-action {
  width: 170px;
  flex-shrink: 0;
}

.addon-action .pick-btn {
  margin-top: 0;
}

.addon.selected .pick-btn {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

/* 自带 Key 提示 */
.byok {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.6rem;
  margin-top: 0.85rem;
  padding: 0.85rem 1.1rem;
  border-left: 3px solid var(--accent);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  background: var(--bg-soft);
}

.byok-label {
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--accent);
  letter-spacing: 0.04em;
  flex-shrink: 0;
}

.byok-text {
  flex: 1;
  min-width: 240px;
  font-size: 0.76rem;
  color: var(--ink-2);
  line-height: 1.75;
}

/* ---------- 购买流程 ---------- */
.inline-link {
  display: inline-block;
  font-size: 0.74rem;
  color: var(--accent);
  border-bottom: 1px dashed rgba(176, 111, 63, 0.4);
  line-height: 1.6;
}

.inline-link:hover {
  color: var(--accent-hover);
}

.checkout {
  margin-top: 1.6rem;
  padding: 1.4rem 1.3rem;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: var(--shadow);
  scroll-margin-top: 2rem;
}

.checkout-alert {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.5rem;
  padding: 0.9rem 1rem;
  border: 1px dashed var(--line-strong);
  border-left: 3px solid var(--accent);
  border-radius: var(--radius-sm);
  background: var(--bg-soft);
}

.alert-main {
  flex: 1;
  min-width: 240px;
}

.alert-title {
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--accent);
}

.alert-text {
  margin-top: 0.3rem;
  font-size: 0.76rem;
  color: var(--ink-2);
  line-height: 1.75;
}

.contact-box {
  flex: 0 1 300px;
  min-width: 220px;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.contact-label {
  font-size: 0.68rem;
  color: var(--ink-3);
  letter-spacing: 0.04em;
}

.contact-list {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.contact-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.contact-value {
  font-size: 0.76rem;
  color: var(--ink-2);
  overflow-wrap: anywhere;
  user-select: all;
}

.copy-btn {
  font-size: 0.68rem;
  padding: 0.15rem 0.5rem;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: var(--card);
  color: var(--ink-2);
  transition: all 0.2s ease;
}

.copy-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.contact-note {
  font-size: 0.7rem;
  color: var(--ink-3);
  line-height: 1.6;
}

.contact-empty {
  font-size: 0.74rem;
  color: var(--ink-3);
}

.checkout-head {
  margin-bottom: 1.2rem;
}

.checkout-head .block-desc {
  max-width: 560px;
}

.checkout-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1.15fr;
  gap: 0.85rem;
  align-items: stretch;
}

.checkout-step {
  display: flex;
  flex-direction: column;
  padding: 1.1rem 1rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--bg-soft);
}

.step-index {
  font-family: var(--font-serif);
  font-size: 0.72rem;
  color: var(--accent);
  letter-spacing: 0.08em;
}

.checkout-title {
  margin-top: 0.3rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink);
}

.choice-name {
  margin-top: 0.7rem;
  font-size: 0.8rem;
  color: var(--ink);
}

.choice-price {
  margin-top: 0.2rem;
  font-family: var(--font-serif);
  font-size: 1.8rem;
  font-weight: 600;
  color: var(--ink);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.choice-price span {
  font-size: 0.95rem;
  margin-right: 0.1rem;
}

.choice-list {
  list-style: none;
  margin-top: 0.6rem;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.choice-list li {
  position: relative;
  padding-left: 0.85rem;
  font-size: 0.74rem;
  color: var(--ink-2);
  line-height: 1.6;
}

.choice-list li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.55em;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--accent);
}

.checkout-step .inline-link {
  margin-top: auto;
  padding-top: 0.8rem;
}

.qr-box {
  width: 100%;
  max-width: 190px;
  margin: 0.8rem auto 0;
  padding: 0.5rem;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: #fff;
}

.qr-box img {
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: contain;
}

.pay-amount {
  margin-top: 0.6rem;
  text-align: center;
  font-size: 0.76rem;
  color: var(--ink-2);
}

.pay-amount b {
  font-family: var(--font-serif);
  font-size: 1.15rem;
  color: var(--accent);
  margin-left: 0.15rem;
}

.pay-note {
  margin-top: 0.45rem;
  font-size: 0.7rem;
  color: var(--ink-3);
  line-height: 1.7;
}

.step-pending {
  margin-top: 0.8rem;
  padding: 0.8rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-sm);
  background: var(--card);
}

.pending-title {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--ink-2);
}

.pending-text {
  margin-top: 0.3rem;
  font-size: 0.72rem;
  color: var(--ink-3);
  line-height: 1.7;
}

.step-text {
  margin-top: 0.6rem;
  font-size: 0.76rem;
  color: var(--ink-2);
  line-height: 1.8;
}

.checkout-step .buy {
  margin-top: 0.9rem;
}

.checkout-step .step-hint {
  margin-top: 0.6rem;
}

.checkout-step .step-hint .inline-link {
  margin-top: 0;
}

.checkout-note {
  margin-top: 0.9rem;
  font-size: 0.7rem;
  color: var(--ink-3);
  line-height: 1.7;
}

/* ---------- 已有授权 ---------- */
.license-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.85rem;
}

.license-card {
  padding: 1.15rem 1.2rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: var(--shadow);
}

.license-step {
  font-family: var(--font-serif);
  font-size: 0.72rem;
  color: var(--accent);
  letter-spacing: 0.08em;
}

.license-title {
  margin-top: 0.3rem;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--ink);
}

.license-list {
  margin-top: 0.7rem;
  padding-left: 1.15rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.license-list li {
  font-size: 0.78rem;
  color: var(--ink-2);
  line-height: 1.8;
}

.license-list li::marker {
  color: var(--accent);
}

.license-help {
  margin-top: 0.85rem;
  padding: 0.9rem 1.1rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-soft);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.license-help-text {
  font-size: 0.76rem;
  color: var(--ink-2);
  line-height: 1.8;
}

/* ---------- 安装 ---------- */
.start-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.85rem;
  align-items: start;
}

.start-card {
  padding: 1.2rem 1.2rem 1.1rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: var(--shadow);
}

.start-title {
  font-family: var(--font-serif);
  font-size: 1rem;
  font-weight: 600;
  color: var(--ink);
  padding-bottom: 0.6rem;
  border-bottom: 1px solid var(--line);
}

.req-list {
  margin-top: 0.5rem;
}

.req-row {
  display: flex;
  gap: 0.8rem;
  padding: 0.55rem 0;
  border-bottom: 1px dashed var(--line);
}

.req-row:last-child {
  border-bottom: none;
}

.req-row dt {
  width: 4.5em;
  flex-shrink: 0;
  font-size: 0.74rem;
  color: var(--ink-3);
}

.req-row dd {
  flex: 1;
  font-size: 0.78rem;
  color: var(--ink-2);
  line-height: 1.7;
}

.verify {
  display: inline-block;
  margin-left: 0.4rem;
  font-size: 0.62rem;
  color: var(--ink-3);
  border: 1px dashed var(--line-strong);
  border-radius: 4px;
  padding: 0 0.3rem;
  line-height: 1.5;
  white-space: nowrap;
}

.step-list {
  list-style: none;
  margin-top: 0.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.step-list li {
  display: flex;
  gap: 0.65rem;
  align-items: flex-start;
}

.step-no {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  margin-top: 0.1rem;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 0.68rem;
  font-weight: 600;
}

.step-name {
  font-size: 0.8rem;
  color: var(--ink);
  line-height: 1.6;
}

.step-hint {
  font-size: 0.72rem;
  color: var(--ink-3);
  line-height: 1.6;
  margin-top: 0.1rem;
}

.start-note {
  margin-top: 0.85rem;
  padding-top: 0.7rem;
  border-top: 1px dashed var(--line);
  font-size: 0.7rem;
  color: var(--ink-3);
  line-height: 1.7;
}

/* ---------- 合规 ---------- */
.compliance-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.85rem;
}

.compliance-card {
  padding: 1.15rem 1.2rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
}

.compliance-title {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink);
  padding-left: 0.6rem;
  border-left: 3px solid var(--accent);
}

.compliance-text {
  margin-top: 0.65rem;
  font-size: 0.79rem;
  color: var(--ink-2);
  line-height: 1.85;
}

.compliance-note {
  margin-top: 0.85rem;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  padding: 0.85rem 1.1rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-soft);
  font-size: 0.73rem;
  color: var(--ink-3);
  line-height: 1.7;
}

/* ---------- FAQ ---------- */
.faq-list {
  border-top: 1px solid var(--line);
}

.faq-item {
  border-bottom: 1px solid var(--line);
}

.faq-q {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.95rem 0.15rem;
  font-size: 0.84rem;
  color: var(--ink);
  cursor: pointer;
  list-style: none;
  transition: color 0.2s ease;
}

.faq-q::-webkit-details-marker {
  display: none;
}

.faq-q:hover {
  color: var(--accent);
}

.faq-mark {
  position: relative;
  width: 12px;
  height: 12px;
  flex-shrink: 0;
}

.faq-mark::before,
.faq-mark::after {
  content: '';
  position: absolute;
  background: var(--ink-3);
  transition: transform 0.25s ease, background 0.2s ease;
}

.faq-mark::before {
  left: 0;
  top: 5px;
  width: 12px;
  height: 1px;
}

.faq-mark::after {
  left: 5px;
  top: 0;
  width: 1px;
  height: 12px;
}

.faq-item[open] .faq-mark::after {
  transform: scaleY(0);
}

.faq-item[open] .faq-mark::before {
  background: var(--accent);
}

.faq-a {
  padding: 0 0.15rem 1rem;
  font-size: 0.79rem;
  color: var(--ink-2);
  line-height: 1.9;
}

/* ---------- 底部 CTA ---------- */
.final {
  margin-top: 3.5rem;
  padding: 2.5rem 1.5rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: var(--shadow);
  text-align: center;
}

.final-title {
  font-family: var(--font-serif);
  font-size: 1.4rem;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: 0.02em;
}

.final-desc {
  margin: 0.7rem auto 0;
  max-width: 520px;
  font-size: 0.82rem;
  color: var(--ink-2);
  line-height: 1.85;
}

.final-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.6rem;
  margin-top: 1.4rem;
}

.final-note {
  margin-top: 1rem;
  font-size: 0.7rem;
  color: var(--ink-3);
}

/* ---------- 响应式 ---------- */
@media (max-width: 860px) {
  .hero {
    grid-template-columns: 1fr;
    gap: 1.75rem;
  }

  .hero-title {
    font-size: 2.4rem;
    margin-top: 1.1rem;
  }

  .hero-sub {
    font-size: 1.05rem;
  }

  .feature-grid,
  .price-grid,
  .start-grid,
  .compliance-grid,
  .checkout-grid,
  .license-grid {
    grid-template-columns: 1fr;
  }

  .price-desc {
    min-height: 0;
  }

  .checkout {
    padding: 1.1rem 1rem;
  }

  .checkout-alert {
    flex-direction: column;
  }

  .contact-box {
    flex: 1 1 auto;
    min-width: 0;
  }

  .qr-box {
    max-width: 170px;
  }

  .addon-action {
    width: 100%;
  }

  .block {
    margin-top: 2.75rem;
    padding-top: 2rem;
    /* 移动端顶部有固定菜单按钮，锚点跳转时留出避让空间 */
    scroll-margin-top: 4.5rem;
  }

  .checkout {
    scroll-margin-top: 4.5rem;
  }

  .block-title {
    font-size: 1.3rem;
  }

  .final {
    padding: 2rem 1.1rem;
  }

  .final-actions .btn {
    flex: 1;
    min-width: 140px;
  }
}
</style>
