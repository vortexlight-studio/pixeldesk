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
  { id: "ui-system", name: "UI 规范与组件" },
  { id: "ai-glossary", name: "AI 名词解释" }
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

export const AI_GLOSSARY = [
  {
    id: "term-aigc",
    term: "AIGC",
    zh: "人工智能生成内容",
    group: "视觉与生成基础",
    desc: "AI Generated Content 的缩写，指由生成式模型自动产出图像、文字、音视频、3D 资产与界面稿的创作方式。",
    tip: "设计实战：快速出情绪板、电商场景图、概念海报与多方案延展。"
  },
  {
    id: "term-prompt",
    term: "Prompt",
    zh: "提示词 / 提示工程",
    group: "视觉与生成基础",
    desc: "输入给 AI 模型的自然语言或结构化描述指令，用于精准控制主体、构图、光线、材质、镜头与画面风格。",
    tip: "设计实战：按「主体 + 环境 + 构图视角 + 灯光材质 + 画质参数」组织更稳。"
  },
  {
    id: "term-negative-prompt",
    term: "Negative Prompt",
    zh: "反向提示词",
    group: "视觉与生成基础",
    desc: "明确告诉图像生成模型需要回避的元素或缺陷，例如多余手指、模糊、水印、过饱和或畸变文字。",
    tip: "设计实战：在商业修图与人物生图中加入 watermark, blurry, deformed 可显著降低废片率。"
  },
  {
    id: "term-diffusion",
    term: "Diffusion",
    zh: "扩散模型",
    group: "视觉与生成基础",
    desc: "当前主流 AI 绘画（Midjourney、Flux、Stable Diffusion）的核心架构，通过从纯噪声逐步迭代去噪还原清晰图像。",
    tip: "设计实战：步数（Steps）决定去噪精细度，通常 20–35 步即可兼顾速度与质感。"
  },
  {
    id: "term-checkpoint",
    term: "Checkpoint",
    zh: "大模型 / 底模",
    group: "模型与控制",
    desc: "经过大规模图文数据训练的完整基础权重文件，决定了出图的写实、二次元、3D 渲染或建筑插画基础画风。",
    tip: "设计实战：选对写实摄影或电商棚拍底模，往往比堆叠几十个画质提示词更有效。"
  },
  {
    id: "term-lora",
    term: "LoRA",
    zh: "轻量风格微调模型",
    group: "模型与控制",
    desc: "Low-Rank Adaptation，仅需几十兆体积即可挂载在底模上，用来锁定特定品牌 IP、材质风格、字体质感或产品外观。",
    tip: "设计实战：品牌视觉延展时，将 LoRA 权重控制在 0.6–0.85 可兼顾风格还原与构图自由度。"
  },
  {
    id: "term-controlnet",
    term: "ControlNet",
    zh: "结构与姿态控制网",
    group: "模型与控制",
    desc: "通过输入线稿（Canny）、深度图（Depth）、人体骨架（OpenPose）等条件图，强制 AI 严格遵守指定版式与透视结构。",
    tip: "设计实战：做产品换背景、建筑渲染或 Logo 光影重塑时，用 Depth/Canny 可精准保形。"
  },
  {
    id: "term-cfg",
    term: "CFG Scale",
    zh: "提示词引导系数",
    group: "模型与控制",
    desc: "控制生成画面严格遵循提示词的程度。数值越低模型自由发挥越多，过高则容易导致色彩过曝与边缘锐化过度。",
    tip: "设计实战：SDXL/Flux 常用 3.5–7.5 区间，画面发灰可微调上浮，色彩发焦则调低。"
  },
  {
    id: "term-seed",
    term: "Seed",
    zh: "随机种子",
    group: "模型与控制",
    desc: "决定初始随机噪声矩阵的编号。锁定同一个 Seed 与参数，微调提示词即可在保持构图基本不变的前提下局部迭代。",
    tip: "设计实战：客户认可当前构图但想改材质颜色时，固定 Seed 是最可控的微调手段。"
  },
  {
    id: "term-inpainting",
    term: "Inpainting / Outpainting",
    zh: "局部重绘与智能扩图",
    group: "图像编辑工作流",
    desc: "Inpainting 通过涂抹蒙版替换画面局部瑕疵或物件；Outpainting 则按原图光影透视向外延展画布尺寸。",
    tip: "设计实战：竖版主图改横版 Banner、消除路人或替换商品局部细节的必备工作流。"
  },
  {
    id: "term-upscale",
    term: "Upscale / Super-Res",
    zh: "超分辨率高清放大",
    group: "图像编辑工作流",
    desc: "通过边缘锐化重采样或神经网络纹理重建，将低分辨率小图无损放大 2×/4× 至印刷或 4K 展示级别。",
    tip: "设计实战：日常快速清图可直接用本页顶部的「高清放大」，极度模糊老图可配合 Upscayl/Bigjpg。"
  },
  {
    id: "term-comfyui",
    term: "ComfyUI",
    zh: "节点式 AI 生图工作流",
    group: "图像编辑工作流",
    desc: "将模型加载、提示词、ControlNet、重绘与放大拆解为可连线复用的节点图，适合团队沉淀可重复的商业出图管线。",
    tip: "设计实战：电商批量换背景、统一色调批量精修最适合搭建一套标准 ComfyUI 节点流程。"
  },
  {
    id: "term-ipadapter",
    term: "IP-Adapter",
    zh: "垫图风格与主体迁移",
    group: "图像编辑工作流",
    desc: "无需训练 LoRA，直接以一张参考图作为视觉提示，把参考图的配色氛围、构图质感或人物特征迁移到新画面中。",
    tip: "设计实战：拿到客户给的参考风格图，用 IP-Adapter Style Transfer 能最快对齐视觉方向。"
  },
  {
    id: "term-llm",
    term: "LLM",
    zh: "大语言模型",
    group: "大模型与智能体",
    desc: "Large Language Model，基于海量语料预训练的通用文本与代码理解模型（如 Gemini、Claude、GPT、DeepSeek）。",
    tip: "设计实战：辅助拆解设计 Brief、撰写品牌 Slogan、批量润色提示词或生成前端原型代码。"
  },
  {
    id: "term-multimodal",
    term: "Multimodal",
    zh: "多模态大模型",
    group: "大模型与智能体",
    desc: "能够同时理解并生成文本、图像、音频、视频甚至 UI 截图的统一模型，实现看图评审、草图转网页等跨媒介任务。",
    tip: "设计实战：直接把界面截图发给多模态模型做视觉走查、无障碍对比度诊断或反推风格提示词。"
  },
  {
    id: "term-token",
    term: "Token",
    zh: "词元（计费与上下文单位）",
    group: "大模型与智能体",
    desc: "大模型切分并处理信息的最小单位。通常 1 个英文单词约占 1–1.3 Token，1 个常用汉字约占 1–2 Token。",
    tip: "设计实战：了解上下文窗口（Context Window）上限，避免长对话或大文档超出记忆范围。"
  },
  {
    id: "term-rag",
    term: "RAG",
    zh: "检索增强生成",
    group: "大模型与智能体",
    desc: "Retrieval-Augmented Generation，让模型在回答前先检索外部私有知识库（如品牌规范手册、产品文档），显著降低胡编乱造。",
    tip: "设计实战：企业设计团队常把 VI 规范与组件文档做成 RAG 知识库，让 AI 严格按规范出方案。"
  },
  {
    id: "term-agent",
    term: "AI Agent",
    zh: "自主智能体",
    group: "大模型与智能体",
    desc: "不仅能对话，还能自主拆解目标、调用浏览器/终端/设计软件等外部工具并验证结果的闭环执行系统。",
    tip: "设计实战：从需求分析、代码搭建、多视口截图验收再到部署上线，可交由 Agent 端到端协作完成。"
  },
  {
    id: "term-hallucination",
    term: "Hallucination",
    zh: "模型幻觉",
    group: "大模型与智能体",
    desc: "AI 在缺乏事实时仍以自信语气生成虚构数据、错误引用，或在图像中产生违背物理逻辑的结构与乱码文字。",
    tip: "设计实战：涉及商业数据、版权授权说明或海报正文排版时，务必人工核验关键事实与字形。"
  },
  {
    id: "term-vibe-coding",
    term: "Vibe Coding",
    zh: "自然语言驱动开发",
    group: "大模型与智能体",
    desc: "设计师与产品经理直接用自然语言和视觉参考指挥 AI 编写并迭代真实可运行的网页、工具与交互原型的工作方式。",
    tip: "设计实战：像当前 PixelDesk 这样，把日常痛点工具直接做成一个托管在 GitHub Pages 的专属网站。"
  }
];
