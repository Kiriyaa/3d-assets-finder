// All interface text. Both languages must have the same keys (checked by the tests).
export const STR = {
  zh: {
    tagline: '一句话，找到合适又便宜的 3D 素材', search: '搜索', searching: '搜索中…', placeholder: '描述你想要的 3D 素材', qLabel: '素材描述', langLabel: '语言', modelLabel: 'AI 模型', haikuNote: '便宜 · 每次约 $0.07', opusNote: '更准 · 每次约 $0.5',
    try: '试试', ex1: '破旧的赛博朋克自动贩卖机', ex2: 'UE 用的中式古建凉亭', ex3: 'Blender 低多边形森林树木',
    filters: '筛选与排序', software: '适用软件', any: '不限', fitLabel: '适配程度', fitAny: '包括格式未知的', fitUsable: '能直接打开或导入', fitNative: '只看能直接打开的',
    market: '售卖平台', all: '全选', none: '全不选', sitesEmpty: '搜索后显示', quality: '质量', min: '最低', price: '价格', free: '只看免费', max: '最高 ¥', keepUnknown: '保留价格未知的',
    weights: '排序侧重', match: '匹配度', fitW: '软件适配', cheap: '便宜', hideIrr: '隐藏明显不相关的',
    addTitle: '加入淘宝等网站的结果', step1: '打开网站，用你自己的账号登录：', step2: '在结果页按 Ctrl+A，再按 Ctrl+C', step3: '点下面的框，按 Ctrl+V。粘贴的内容会发给 Claude 识别。', firstSearch: '先搜索一次', pasteHere: '在这里粘贴',
    emptyTitle: '想找什么素材？', emptyText: '会同时搜索中英文素材网站，再按软件、质量和价格排序。', noResults: '没有找到素材，换个说法试试。', noVisible: '没有符合筛选条件的素材，放宽筛选试试。',
    count: '显示 {a} / 共 {b} 个', keywords: '关键词', understanding: '正在理解需求…',
    native: '直接打开', import: '可导入', unknown: '未知', unsupported: '不支持',
    pFree: '免费', pSub: '需订阅', pUnknown: '价格看原页', pAbout: '约 ¥{v}', pForeign: '外币', qNone: '网站没给质量数据', noImage: '没有图片',
    rating: '评分 {v}（{n} 条）', likes: '点赞 {v}', downloads: '下载 {v}', texture: '贴图 {v}px', faces: '面数 {v}', verified: '网站审核或精选',
    matchPending: '匹配度计算中…', matchUnknown: '匹配度未知', scoreLabel: '综合分',
    stRunning: '搜索中', stError: '失败', stSkip: '跳过', understand: '理解需求', webEn: '英文网站', webZh: '中文网站', rankOf: '{s} 匹配度', searchName: '搜索',
    pasteFirst: '请先搜索一次。', pasteNoLinks: '没有找到商品链接。请复制整个网页，不要只复制文字。', pasting: '识别中…', pasted: '已加入 {n} 个', pasteFail: '失败：{e}',
    ai_auth: 'Claude 密钥无效', ai_rate: 'Claude 请求太频繁，请稍后再试', ai_conn: '连不上 Claude', ai_incomplete: 'AI 没有完成：{d}', timeout: '网站响应太慢', http: '网站返回错误 {d}',
    blocked: '{d} 拒绝被搜索', all_blocked: '所有网站都拒绝被搜索', search_failed: '搜索失败：{d}', taobao_paste: '请用粘贴功能', too_large: '内容太大', bad_request: '请求有误', local_only: '只能在本机访问', empty: '请输入描述', no_links: '没有链接', other: '{d}',
  },
  en: {
    tagline: 'Describe it once. Find 3D assets that fit your tools and budget.', search: 'Search', searching: 'Searching…', placeholder: 'Describe the 3D asset you want', qLabel: 'Asset description', langLabel: 'Language', modelLabel: 'AI model', haikuNote: 'cheaper · about $0.07 a search', opusNote: 'more accurate · about $0.50 a search',
    try: 'Try', ex1: 'worn cyberpunk vending machine', ex2: 'Chinese pavilion for Unreal', ex3: 'low poly forest trees for Blender',
    filters: 'Filters and sorting', software: 'Software', any: 'Any', fitLabel: 'Compatibility', fitAny: 'Include unknown formats', fitUsable: 'Native or importable', fitNative: 'Native only',
    market: 'Marketplace', all: 'Select all', none: 'Clear', sitesEmpty: 'Shown after a search', quality: 'Quality', min: 'Minimum', price: 'Price', free: 'Free only', max: 'Max ¥', keepUnknown: 'Keep unknown prices',
    weights: 'Ranking weights', match: 'Match', fitW: 'Software fit', cheap: 'Low price', hideIrr: 'Hide clearly irrelevant',
    addTitle: 'Add results from Taobao and other sites', step1: 'Open a site and sign in with your own account:', step2: 'On the results page, press Ctrl+A, then Ctrl+C', step3: 'Click the box below and press Ctrl+V. What you paste is sent to Claude to read.', firstSearch: 'search first', pasteHere: 'Paste here',
    emptyTitle: 'What are you looking for?', emptyText: 'Searches English and Chinese asset sites together, then ranks by software, quality and price.', noResults: 'No assets found. Try describing it differently.', noVisible: 'Nothing matches these filters. Try loosening them.',
    count: 'Showing {a} of {b}', keywords: 'Keywords', understanding: 'Understanding your request…',
    native: 'native', import: 'import', unknown: 'unknown', unsupported: 'no',
    pFree: 'Free', pSub: 'Subscription', pUnknown: 'See site for price', pAbout: 'about ¥{v}', pForeign: 'other currency', qNone: 'No quality data from site', noImage: 'No image',
    rating: 'rated {v} ({n})', likes: '{v} likes', downloads: '{v} downloads', texture: '{v}px textures', faces: '{v} faces', verified: 'verified or featured',
    matchPending: 'Rating match…', matchUnknown: 'Match unknown', scoreLabel: 'Overall score',
    stRunning: 'searching', stError: 'failed', stSkip: 'skipped', understand: 'Request', webEn: 'English sites', webZh: 'Chinese sites', rankOf: '{s} match', searchName: 'Search',
    pasteFirst: 'Run a search first.', pasteNoLinks: 'No product links found. Copy the whole page, not just text.', pasting: 'Reading…', pasted: 'Added {n}', pasteFail: 'Failed: {e}',
    ai_auth: 'Claude key is invalid', ai_rate: 'Too many Claude requests, try again later', ai_conn: 'Cannot reach Claude', ai_incomplete: 'AI did not finish: {d}', timeout: 'site too slow', http: 'site returned error {d}',
    blocked: '{d} refuses to be searched', all_blocked: 'all sites refuse to be searched', search_failed: 'search failed: {d}', taobao_paste: 'use paste instead', too_large: 'Content too large', bad_request: 'Bad request', local_only: 'Local access only', empty: 'Enter a description', no_links: 'No links found', other: '{d}',
  },
};
const SITE_ZH = { Taobao: '淘宝', Tmall: '天猫', Goofish: '闲鱼', CGModel: 'CG模型网', Znzmo: '知末', Om: '欧模网', '3D66': '3D溜溜网', CGSoso: 'CG搜搜', Aigei: '爱给网' };

export const detectLang = (saved, nav) => saved === 'zh' || saved === 'en' ? saved : /^zh/i.test(nav ?? '') ? 'zh' : 'en';
export const translate = (lang, key, vars = {}) => (STR[lang][key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
export const siteLabel = (lang, s) => lang === 'zh' && SITE_ZH[s] || s;
