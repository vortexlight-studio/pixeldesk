/**
 * PixelDesk · Curated Design Directory Dataset
 * Preserves classic high-frequency Chinese & global design utilities, free stock libraries
 * (Unsplash, Pexels, Pixabay, SplitShire, etc.), AI tools, inspiration, color, font & UI specs.
 */

export const DIRECTORY_CATEGORIES = [
  { id: "all", name: "全部资源" },
  { id: "quick-tools", name: "图像与轻工具" },
  { id: "stock-photos", name: "高清无版权图库" },
  { id: "ai-creative", name: "AI 视觉与生成" },
  { id: "inspiration", name: "灵感与视觉参考" },
  { id: "color-system", name: "配色与渐变" },
  { id: "font-icon", name: "字体与图标素材" },
  { id: "ui-system", name: "UI 规范与组件" }
];

export const CURATED_SITES = [
  // 1. 图像与轻工具
  {
    id: "squoosh",
    category: "quick-tools",
    name: "Squoosh",
    url: "https://squoosh.app/",
    desc: "Google 出品的浏览器端极致图像压缩与 WebP/AVIF 编码对比工具。",
    tags: ["免费", "开源"]
  },
  {
    id: "photopea",
    category: "quick-tools",
    name: "Photopea",
    url: "https://www.photopea.com/",
    desc: "网页端完整兼容 PSD / AI / XD / Sketch 图层的在线专业修图工具。",
    tags: ["免费", "免安装"]
  },
  {
    id: "bigjpg",
    category: "quick-tools",
    name: "Bigjpg",
    url: "https://bigjpg.com/",
    desc: "基于深度卷积神经网络的动漫插画与照片无损降噪高清放大工具。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "tinypng",
    category: "quick-tools",
    name: "TinyPNG",
    url: "https://tinypng.com/",
    desc: "经典智能有损量化 PNG / WebP / JPEG 批量压缩工具，保持透明通道干净。",
    tags: ["免费", "国内直连"]
  },
  {
    id: "removebg",
    category: "quick-tools",
    name: "remove.bg",
    url: "https://www.remove.bg/zh",
    desc: "5 秒全自动识别人像、电商商品与发丝边缘的一键智能抠图网站。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "qingtools",
    category: "quick-tools",
    name: "轻工具导航",
    url: "https://qinggongju.com/",
    desc: "开箱即用的轻量级在线小工具集合，涵盖图片处理、文档转换与编码辅助。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "convertio",
    category: "quick-tools",
    name: "Convertio",
    url: "https://convertio.co/zh/",
    desc: "支持 PSD、EPS、AI、SVG、HEIC、字体等 300+ 种格式的云端互转工具。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "vectorpea",
    category: "quick-tools",
    name: "SVGOMG",
    url: "https://jakearchibald.github.io/svgomg/",
    desc: "SVGO 可视化前端界面，精细清理冗余锚点与元数据，大幅缩减 SVG 体积。",
    tags: ["免费", "开源"]
  },

  // 2. 高清无版权图库 (保留原站 Unsplash / Pexels / Pixabay / SplitShire 等)
  {
    id: "unsplash",
    category: "stock-photos",
    name: "Unsplash",
    url: "https://unsplash.com/",
    desc: "全球审美标杆级高分辨率摄影社区，建筑、生活方式与氛围大图首选。",
    tags: ["免费", "可商用"]
  },
  {
    id: "pexels",
    category: "stock-photos",
    name: "Pexels",
    url: "https://www.pexels.com/zh-cn/",
    desc: "支持中文搜索的高品质免费商用摄影图库与 4K 短视频空镜素材库。",
    tags: ["国内直连", "免费", "可商用"]
  },
  {
    id: "pixabay",
    category: "stock-photos",
    name: "Pixabay",
    url: "https://pixabay.com/zh/",
    desc: "超百万张免费无版权照片、矢量插画、PNG 免抠元素与音效资源站。",
    tags: ["国内直连", "免费", "可商用"]
  },
  {
    id: "splitshire",
    category: "stock-photos",
    name: "SplitShire",
    url: "https://www.splitshire.com/",
    desc: "独立摄影师 Daniel Nanescu 维护的无水印商业级质感人像与静物摄影库。",
    tags: ["免费", "可商用"]
  },
  {
    id: "kaboompics",
    category: "stock-photos",
    name: "Kaboompics",
    url: "https://kaboompics.com/",
    desc: "主打室内家居、品牌样机氛围与莫兰迪色调摄影，每张图自带专属色卡。",
    tags: ["免费", "可商用"]
  },
  {
    id: "foodiesfeed",
    category: "stock-photos",
    name: "Foodiesfeed",
    url: "https://www.foodiesfeed.com/",
    desc: "专注餐饮、烘焙、咖啡与生鲜食材的超高清晰度俯拍无版权美食图库。",
    tags: ["免费", "可商用"]
  },
  {
    id: "hippopx",
    category: "stock-photos",
    name: "Hippopx",
    url: "https://www.hippopx.com/zh",
    desc: "基于 CC0 协议的中文免登录高清商业摄影图库，支持按分辨率一键裁切下载。",
    tags: ["国内直连", "免费"]
  },

  // 3. AI 视觉与生成
  {
    id: "jimeng",
    category: "ai-creative",
    name: "即梦 AI",
    url: "https://jimeng.jianying.com/",
    desc: "支持中文海报直出、精准文字排版、智能画布扩图与图生视频的视觉创作平台。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "liblib",
    category: "ai-creative",
    name: "LiblibAI 哩布哩布",
    url: "https://www.liblib.art/",
    desc: "国内活跃的图像模型社区与在线 ComfyUI / WebUI 生图渲染工作流平台。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "upscayl",
    category: "ai-creative",
    name: "Upscayl",
    url: "https://upscayl.org/",
    desc: "开源跨平台 Real-ESRGAN 图像超分辨率客户端，支持本地显卡批量放大模糊老图。",
    tags: ["免费", "开源"]
  },
  {
    id: "krea",
    category: "ai-creative",
    name: "Krea AI",
    url: "https://www.krea.ai/",
    desc: "实时画布涂鸦生成与高细节纹理重绘增强工具，适合概念草图快速深化。",
    tags: ["免费"]
  },
  {
    id: "recraft",
    category: "ai-creative",
    name: "Recraft",
    url: "https://www.recraft.ai/",
    desc: "专为品牌设计师打造的可编辑 SVG 矢量插画、3D 图标集与统一风格生成工具。",
    tags: ["免费"]
  },
  {
    id: "clipdrop",
    category: "ai-creative",
    name: "Clipdrop",
    url: "https://clipdrop.co/",
    desc: "集合实时重打光 Relight、污点消除、无损扩图与背景替换的图像工具套件。",
    tags: ["免费"]
  },

  // 4. 灵感与视觉参考
  {
    id: "huaban",
    category: "inspiration",
    name: "花瓣网",
    url: "https://huaban.com/",
    desc: "国内设计师日常采集电商视觉、海报版式、包装插画与情绪板的灵感画板库。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "behance",
    category: "inspiration",
    name: "Behance",
    url: "https://www.behance.net/",
    desc: "Adobe 旗下全球顶级品牌全案 VI、三维动态视觉与包装工业设计作品集社区。",
    tags: ["免费"]
  },
  {
    id: "dribbble",
    category: "inspiration",
    name: "Dribbble",
    url: "https://dribbble.com/",
    desc: "聚焦数字产品界面、图标微动效、品牌 Logo 与插画风格的视觉风向社区。",
    tags: ["免费"]
  },
  {
    id: "pinterest",
    category: "inspiration",
    name: "Pinterest",
    url: "https://www.pinterest.com/",
    desc: "以以图搜图推荐算法著称的全球平面排版、摄影布光与空间陈列灵感引擎。",
    tags: ["免费"]
  },
  {
    id: "godly",
    category: "inspiration",
    name: "Godly",
    url: "https://godly.website/",
    desc: "每日严选全球最具交互创意与排版美学的独立官网及动态网页设计展廊。",
    tags: ["免费"]
  },
  {
    id: "mobbin",
    category: "inspiration",
    name: "Mobbin",
    url: "https://mobbin.com/",
    desc: "收录数千款真实上线 iOS / Android / Web 应用完整用户流程截图的产品交互库。",
    tags: ["免费"]
  },
  {
    id: "zcool",
    category: "inspiration",
    name: "站酷 ZCOOL",
    url: "https://www.zcool.com.cn/",
    desc: "国内综合性设计师互动社区，覆盖本土商业品牌升级、字体设计与赛事案例。",
    tags: ["国内直连", "免费"]
  },

  // 5. 配色与渐变
  {
    id: "coolors",
    category: "color-system",
    name: "Coolors",
    url: "https://coolors.co/",
    desc: "按空格键极速生成协调五色色板，内置色盲模拟与 WCAG 无障碍对比度校验。",
    tags: ["免费"]
  },
  {
    id: "zhongguose",
    category: "color-system",
    name: "中国色",
    url: "http://zhongguose.com/",
    desc: "典雅直观的东方传统色彩色谱手册，提供精准 CMYK 与 HEX / RGB 数值一键复制。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "nipponcolors",
    category: "color-system",
    name: "NIPPON COLORS",
    url: "https://nipponcolors.com/",
    desc: "250 种日本传统和色交互图鉴，适合茶饮、文化出版与极简品牌寻找低饱和雅致色彩。",
    tags: ["免费"]
  },
  {
    id: "adobecolor",
    category: "color-system",
    name: "Adobe Color",
    url: "https://color.adobe.com/zh/",
    desc: "专业色轮色彩调和计算器，支持从上传图片中提取主题色板与明度对比检测。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "webgradients",
    category: "color-system",
    name: "WebGradients",
    url: "https://webgradients.com/",
    desc: "180 款清爽自然的线性渐变背景集合，支持一键复制 CSS 代码及下载高清 PNG。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "realtimecolors",
    category: "color-system",
    name: "Realtime Colors",
    url: "https://www.realtimecolors.com/",
    desc: "在真实网页排版模型上实时预览主色、辅色、背景色与字体搭配的最终视觉效果。",
    tags: ["免费"]
  },

  // 6. 字体与图标素材
  {
    id: "iconfont",
    category: "font-icon",
    name: "Iconfont 阿里图标库",
    url: "https://www.iconfont.cn/",
    desc: "国内超大规模矢量图标与多色插画库，支持在线改色、合并项目与 SVG 批量下载。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "lucide",
    category: "font-icon",
    name: "Lucide Icons",
    url: "https://lucide.dev/",
    desc: "笔画粗细与圆角高度统一的开源线性图标系统，支持实时调节线宽并直接复制 SVG。",
    tags: ["国内直连", "免费", "开源"]
  },
  {
    id: "remixicon",
    category: "font-icon",
    name: "Remix Icon",
    url: "https://remixicon.com/",
    desc: "面向设计师与前端开发者的开源中性风图标库，每个图标均配齐线性与面性双形态。",
    tags: ["国内直连", "免费", "开源"]
  },
  {
    id: "maoken",
    category: "font-icon",
    name: "猫啃网",
    url: "https://www.maoken.com/",
    desc: "持续整理最新免费可商用中文字体清单与授权说明，避免商业项目字体侵权风险。",
    tags: ["国内直连", "免费", "可商用"]
  },
  {
    id: "zishe",
    category: "font-icon",
    name: "字由 Hellofont",
    url: "https://www.hellofont.cn/",
    desc: "无需手动安装字体文件即可在 PS / AI / Figma 中一键点击应用数千款精选字型。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "googlefonts",
    category: "font-icon",
    name: "Google Fonts",
    url: "https://fonts.google.com/",
    desc: "全球标准开源西文与多语种可变字体库（含思源黑体 / 宋体），全部基于 OFL 免费商用。",
    tags: ["免费", "可商用", "开源"]
  },
  {
    id: "phosphor",
    category: "font-icon",
    name: "Phosphor Icons",
    url: "https://phosphoricons.com/",
    desc: "拥有 Thin 到 Fill 六种字重变化的灵活图标家族，兼顾工具后台与品牌展示场景。",
    tags: ["免费", "开源"]
  },

  // 7. UI 规范与组件
  {
    id: "figma",
    category: "ui-system",
    name: "Figma Community",
    url: "https://www.figma.com/community",
    desc: "海量开源设计系统、设备样机 Mockup、线框图组件与效率插件官方资源广场。",
    tags: ["免费"]
  },
  {
    id: "apple-hig",
    category: "ui-system",
    name: "Apple Design Resources",
    url: "https://developer.apple.com/design/resources/",
    desc: "苹果官方 iOS / macOS / visionOS 人机界面指南与原厂 Figma / Sketch 组件模板。",
    tags: ["国内直连", "免费"]
  },
  {
    id: "ant-design",
    category: "ui-system",
    name: "Ant Design 设计语言",
    url: "https://ant-design.antgroup.com/docs/spec/introduce-cn",
    desc: "企业级中后台产品交互规范、色彩算法、数据可视化与表单排版完整参考体系。",
    tags: ["国内直连", "免费", "开源"]
  },
  {
    id: "tdesign",
    category: "ui-system",
    name: "TDesign 腾讯设计体系",
    url: "https://tdesign.tencent.com/",
    desc: "覆盖桌面端、移动端与小程序的一致性设计 Token 价值观与开源 Figma 组件资产。",
    tags: ["国内直连", "免费", "开源"]
  },
  {
    id: "component-gallery",
    category: "ui-system",
    name: "The Component Gallery",
    url: "https://component.gallery/",
    desc: "横向对比全球 90+ 知名设计系统中每一个基础 UI 组件的命名、状态与交互解剖库。",
    tags: ["免费"]
  },
  {
    id: "mockupworld",
    category: "ui-system",
    name: "Mockup World",
    url: "https://www.mockupworld.co/",
    desc: "分类整理包装盒、画册书籍、名片物料与数码屏幕高分辨率智能对象 PSD 样机。",
    tags: ["免费"]
  },
  {
    id: "lsgraphics",
    category: "ui-system",
    name: "LS.Graphics Freebies",
    url: "https://www.ls.graphics/free-mockups",
    desc: "极简高质感硬件设备样机、纸张肌理与三维品牌展示免费分层源文件精选。",
    tags: ["免费"]
  }
];
