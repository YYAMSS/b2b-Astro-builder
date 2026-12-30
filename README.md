# b2b-Astro-builder

面向**外贸贸易商 / 供应链整合商 / 多站站群与小语种团队**的零 CMS 外贸 B2B 独立站 Skill。

默认架构：**Astro 5 + Tailwind CSS v4 + Cloudflare Workers Static Assets + D1 + Resend + Turnstile + 可选 R2 共享媒体 + 图纸附件上传 + 可选 Tidio + GDPR Cookie Consent Mode v2**。

## 目录结构

```text
b2b-Astro-builder/
├── SKILL.md                         # 主工作流与不可破坏的架构边界
├── references/                      # 按阶段按需读取的 5 份专项规范
│   ├── 01-planning-seo-geo.md       # 贸易商定位、搜索词+AI意图映射、GEO高引用页、多站/小语种策略
│   ├── 02-facts-and-media.md        # facts.json 账本、贸易商实拍/生图规范、local vs R2、brief/记忆
│   ├── 03-design-genome.md          # 18 轴防站群撞脸基因、Tailwind v4 语义 Token、UI-Ready 字数预算
│   ├── 04-inquiry-and-compliance.md # D1先入库、图纸附件、Resend、/thank-you/去重、Tidio、Consent v2
│   └── 05-launch-and-ops.md         # 按需分轮上线引导、质量闸门、check-live 探针、SKU 生命周期运维
├── scripts/                         # 零依赖自动化门禁脚本
│   ├── generate-design-genome.mjs   # 18 轴防撞脸设计基因生成器（支持 design-history 跨站避撞）
│   ├── check-facts.mjs              # 事实账本校验、导出 company.json、构建产物数字泄漏扫描
│   ├── validate-static-site.mjs     # 静态 HTML/SEO/基础页/卫生/贸易商诚实度/Tidio/Consent v2 校验
│   └── check-live.mjs               # 部署后只读探针（HTTPS 301、浏览器导航头、404、/api/inquiry 状态）
├── templates/                       # 契约、账本、上线进度与客户 CSV 收集表
└── starter/                         # 干净、可直接运行的 Astro + Tailwind v4 + CF Worker 工程起点
```

## 快速验证 `starter/`

```bash
cd starter
npm install
npm run quality
```

## 快速开始使用（对 AI Agent 发起建站）

```text
使用 b2b-Astro-builder 帮我建一个外贸独立站（贸易商模式）。
- 品类 / 主营产品：[填写]
- 目标国家与语言：[填写，默认英文]
- 品牌名 / 域名（可待定）：[填写]
- 已有资料 / 产品表 / 参考站：[附文件或链接]

先生成 18 轴防撞脸设计基因，复制 starter 起步，先出首页/分类/详情 3 个样板页并自动启动本地预览给我看；
确认样式后再替换真实资料，等需要上线时再分轮引导接通 Cloudflare、D1、Resend、R2 或 Tidio。
```
# b2b-Astro-builder
