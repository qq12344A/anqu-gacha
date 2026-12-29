/**
 * 暗区摸金王 · 抽卡模拟器配置
 * ------------------------------------------------------------
 * 标题、货币、抽卡成本和全部藏品卡都在这里。
 * 藏品按文件夹分类保留：大金 / 中金 / 小金 / 机密 / 活动大金 / 理想国 / 钥匙。
 * 当前分类抽取概率（按每轮抽干后的累计价值集中在 2500 万附近调优）：
 *   大金 15.35% + 活动大金 15.35% = 合计 30.7%
 *   中金 51.5% / 小金 15.29% / 钥匙 1.5% / 理想国 1% / 机密 0.01%
 * 高级版使用以上概率与 6400 初始星钻；
 * 超级版使用 12800 初始星钻，钥匙改为 1%，少掉的 0.5% 加到大金（大金 15.85%）。
 * 主客房翻牌模式：高级版 2 张理想国 + 1 张随机大金；
 * 超级版 3 张理想国 + 1 张机密 + 1 张随机大金。翻牌不消耗星钻。
 * 特殊规则：
 *   连续两次十连不会都包含钥匙；
 *   任意连续 2000 抽最多出现 1 张机密，也可以 0 张。
 * 所有卡牌的价格都保存在 value 字段中（钥匙类卡牌图片上没有价格，保留 note）。
 */
window.GACHA_CONFIG = {
  storageKey: "anqu-gacha-v2",

  // 修改星钻余额与重置时的操作密码（浏览器端门槛，用于防止误操作）。
  // 打开主客房使用单独的进入密码。
  security: {
    actionPassword: "20050115",
    roomPassword: "050115"
  },

  // 双版本：高级版沿用旧存档（anqu-gacha-v2），超级版使用独立的存档。
  // 版本切换密码为 200501；两版的星钻、记录和图鉴完全独立。
  editions: {
    defaultId: "advanced",
    switchPassword: "200501",
    activeStorageKey: "anqu-gacha-v2-active-edition",
    list: [
      {
        id: "advanced",
        name: "高级版",
        initial: 6400,
        storageKey: "anqu-gacha-v2",
        flipRoom: {
          lixiangguo: 2,
          dajin: 1
        }
      },
      {
        id: "super",
        name: "超级版",
        initial: 12800,
        storageKey: "anqu-gacha-v2-super",
        // 钥匙 1.5% -> 1%，少掉的 0.5% 加到大金。
        weightOverrides: {
          dajin: 15.85,
          yaoshi: 1
        },
        flipRoom: {
          lixiangguo: 3,
          jimi: 1,
          dajin: 1
        }
      }
    ]
  },

  site: {
    brand: "ZF电竞",
    brandSub: "GACHA SIMULATOR",
    title: "暗区摸金王",
    eyebrow: "ZF电竞 · GACHA",
    tagline: "在万千星芒之间，与命中注定的一张相遇。",
    footerNote: "数据仅保存在当前浏览器"
  },

  currency: {
    name: "星钻",
    symbol: "✦",
    initial: 6400
  },

  draw: {
    singleCost: 160,
    multi: {
      count: 10,
      cost: 1600,
      label: "十连开锁"
    },

    // 每抽到 1 张钥匙，额外赠送的星钻（当前等于一次十连的成本）。
    keyBonus: 1600,

    // 特殊规则：jimiMaxOneIn = 任意连续 N 抽最多 1 张机密（0 表示关闭）。
    // tenPullKeyNoRepeat = 连续两次十连不会都包含钥匙。
    rules: {
      tenPullKeyNoRepeat: true,
      jimiMaxOneIn: 2000
    }
  },

  categories: [
    { id: "dajin", name: "大金", color: "#e2c290", valuePrefix: "约", weight: 15.35 },
    { id: "zhongjin", name: "中金", color: "#d6cbbd", valuePrefix: "", weight: 51.5 },
    { id: "xiaojin", name: "小金", color: "#c79a78", valuePrefix: "", weight: 15.29 },
    { id: "jimi", name: "机密", color: "#b36b7d", valuePrefix: "约", weight: 0.01 },
    { id: "huodongdajin", name: "活动大金", color: "#ce8c72", valuePrefix: "约", weight: 15.35 },
    { id: "lixiangguo", name: "理想国", color: "#c9a7ad", valuePrefix: "约", weight: 1 },
    { id: "yaoshi", name: "钥匙", color: "#a9a19a", valuePrefix: "", weight: 1.5 }
  ],

  cards: [
    // 大金
    { id: "dajin-0937b00d5ff02a7552b683ae1b6bbe6f", name: "鎏金羽宫", value: 1600000, category: "dajin", image: "assets/cards/dajin/0937b00d5ff02a7552b683ae1b6bbe6f.png" },
    { id: "dajin-18fca5bd426bc35abe99f95b34e23ec7", name: "花瓶", value: 1350000, category: "dajin", image: "assets/cards/dajin/18fca5bd426bc35abe99f95b34e23ec7.png" },
    { id: "dajin-2df96880667d9fb406659e3fc2771893", name: "量子2000", value: 1350000, category: "dajin", image: "assets/cards/dajin/2df96880667d9fb406659e3fc2771893.png" },
    { id: "dajin-327eb67000fc07262041cac2570ec81b", name: "热成像模块", value: 1300000, category: "dajin", image: "assets/cards/dajin/327eb67000fc07262041cac2570ec81b.png" },
    { id: "dajin-33db8189d3d836f845ace8a13967565f", name: "《黎明》", value: 1600000, category: "dajin", image: "assets/cards/dajin/33db8189d3d836f845ace8a13967565f.png" },
    { id: "dajin-3c37225ae9bed6ccbd227f421386dbb4", name: "三轴陀螺仪", value: 1350000, category: "dajin", image: "assets/cards/dajin/3c37225ae9bed6ccbd227f421386dbb4.png" },
    { id: "dajin-43f4ce23dce74008d468ee67b5498a38", name: "异化盘蛇", value: 1400000, category: "dajin", image: "assets/cards/dajin/43f4ce23dce74008d468ee67b5498a38.png" },
    { id: "dajin-458e14b3dd1e76dc5263695a8664e241", name: "双颈鲁特琴", value: 1500000, category: "dajin", image: "assets/cards/dajin/458e14b3dd1e76dc5263695a8664e241.png" },
    { id: "dajin-4d84dc9e7aab6738aacda1feedd2d225", name: "盛宴雕塑", value: 1550000, category: "dajin", image: "assets/cards/dajin/4d84dc9e7aab6738aacda1feedd2d225.png" },
    { id: "dajin-503dffbce7e7695badb69eba5e546a4f", name: "光电模型", value: 1350000, category: "dajin", image: "assets/cards/dajin/503dffbce7e7695badb69eba5e546a4f.png" },
    { id: "dajin-626e0a1af2139880822e04807c50603b", name: "北境星辰", value: 1500000, category: "dajin", image: "assets/cards/dajin/626e0a1af2139880822e04807c50603b.png" },
    { id: "dajin-63fbd6c837d08d43ea5e62dbd672bb4d", name: "消逝的黎明", value: 1600000, category: "dajin", image: "assets/cards/dajin/63fbd6c837d08d43ea5e62dbd672bb4d.png" },
    { id: "dajin-64bfc1205f9e3ffca2f1ed2903296630", name: "胶囊电视", value: 1600000, category: "dajin", image: "assets/cards/dajin/64bfc1205f9e3ffca2f1ed2903296630.png" },
    { id: "dajin-77de3aa9aa9d43170f0626b0ce5bec2f", name: "黄金面具", value: 1600000, category: "dajin", image: "assets/cards/dajin/77de3aa9aa9d43170f0626b0ce5bec2f.png" },
    { id: "dajin-8c00d37ae3cd9bdea50a76d13f4ce1ad", name: "琥珀天心", value: 1350000, category: "dajin", image: "assets/cards/dajin/8c00d37ae3cd9bdea50a76d13f4ce1ad.png" },
    { id: "dajin-9728095753d0ab8aca94bc9901bc0040", name: "法厄同之钟", value: 1500000, category: "dajin", image: "assets/cards/dajin/9728095753d0ab8aca94bc9901bc0040.png" },
    { id: "dajin-9759bca5f789c0c2a9c1a59f7664cf3e", name: "盘蛇金像", value: 1400000, category: "dajin", image: "assets/cards/dajin/9759bca5f789c0c2a9c1a59f7664cf3e.png" },
    { id: "dajin-983e18498392c2994d0c8598c8b0e382", name: "卡莫纳之星", value: 1350000, category: "dajin", image: "assets/cards/dajin/983e18498392c2994d0c8598c8b0e382.png" },
    { id: "dajin-9e2af1f8fc22738a7401214f02fe060a", name: "天命泥板", value: 1350000, category: "dajin", image: "assets/cards/dajin/9e2af1f8fc22738a7401214f02fe060a.png" },
    { id: "dajin-a1cccd72fd6cc36a41b2507a0c56f76d", name: "原型机模块", value: 1500000, category: "dajin", image: "assets/cards/dajin/a1cccd72fd6cc36a41b2507a0c56f76d.png" },
    { id: "dajin-ab3989cfb2023df3a8b44e05d5c48ff4", name: "异化时钟", value: 1400000, category: "dajin", image: "assets/cards/dajin/ab3989cfb2023df3a8b44e05d5c48ff4.png" },
    { id: "dajin-b2fded255dd20759349addb3a40354ee", name: "翠玉横笛", value: 1500000, category: "dajin", image: "assets/cards/dajin/b2fded255dd20759349addb3a40354ee.png" },
    { id: "dajin-b78c1eb8d616e95c86cbbb8258491fed", name: "真实矩阵", value: 1500000, category: "dajin", image: "assets/cards/dajin/b78c1eb8d616e95c86cbbb8258491fed.png" },
    { id: "dajin-bca68119f9d43d68392332d1a49c919c", name: "阵列镜片", value: 1500000, category: "dajin", image: "assets/cards/dajin/bca68119f9d43d68392332d1a49c919c.png" },
    { id: "dajin-bd76a979d1399e945d200c5ed0fb804e", name: "文明之声", value: 1350000, category: "dajin", image: "assets/cards/dajin/bd76a979d1399e945d200c5ed0fb804e.png" },
    { id: "dajin-cd8f015e8339838dc02db7fea224a996", name: "金狮雕像", value: 1500000, category: "dajin", image: "assets/cards/dajin/cd8f015e8339838dc02db7fea224a996.png" },
    { id: "dajin-cd93d47d18a304a8a453f9b5521e25a9", name: "脑电装置", value: 1500000, category: "dajin", image: "assets/cards/dajin/cd93d47d18a304a8a453f9b5521e25a9.png" },
    { id: "dajin-d2f025a01c743156bcedb0a62e732fa1", name: "古董茶壶", value: 1400000, category: "dajin", image: "assets/cards/dajin/d2f025a01c743156bcedb0a62e732fa1.png" },
    { id: "dajin-d75e7fcacb20e4da3bb7e73e224d7841", name: "目标定位模块", value: 1450000, category: "dajin", image: "assets/cards/dajin/d75e7fcacb20e4da3bb7e73e224d7841.png" },
    { id: "dajin-dfe0491bbca0491f14f7d6ac5a159e4e", name: "孔雀羽扇", value: 1350000, category: "dajin", image: "assets/cards/dajin/dfe0491bbca0491f14f7d6ac5a159e4e.png" },
    { id: "dajin-e1727333b6f1cef18976c2813136edba", name: "宝石项链", value: 1450000, category: "dajin", image: "assets/cards/dajin/e1727333b6f1cef18976c2813136edba.png" },
    { id: "dajin-e1ae96fb8d38f8723416fc5161a01de0", name: "MRID电脑", value: 1500000, category: "dajin", image: "assets/cards/dajin/e1ae96fb8d38f8723416fc5161a01de0.png" },
    { id: "dajin-f87aa108d6f2edad5c3bdde04ae3b5a3", name: "机械手臂", value: 1350000, category: "dajin", image: "assets/cards/dajin/f87aa108d6f2edad5c3bdde04ae3b5a3.png" },
    { id: "dajin-ff73b73427abdf22a82c7224d7a22828", name: "航天导航仪", value: 1550000, category: "dajin", image: "assets/cards/dajin/ff73b73427abdf22a82c7224d7a22828.png" },

    // 中金
    { id: "zhongjin-11ae03cbe1f9e68c36aed3f12b338e51", name: "高频线圈", value: 731490, category: "zhongjin", image: "assets/cards/zhongjin/11ae03cbe1f9e68c36aed3f12b338e51.png" },
    { id: "zhongjin-13a36d6ad0b4baf19b33abd8bae2eb88", name: "笔记本电脑", value: 315250, category: "zhongjin", image: "assets/cards/zhongjin/13a36d6ad0b4baf19b33abd8bae2eb88.png" },
    { id: "zhongjin-1e36c4dbfc0d66a306ce0b71f2bc5b10", name: "人工心脏", value: 364030, category: "zhongjin", image: "assets/cards/zhongjin/1e36c4dbfc0d66a306ce0b71f2bc5b10.png" },
    { id: "zhongjin-205bf665db6ca0710479899cb0b769a3", name: "专用电池组", value: 262880, category: "zhongjin", image: "assets/cards/zhongjin/205bf665db6ca0710479899cb0b769a3.png" },
    { id: "zhongjin-31aec6cc759b272feb44925d04242d32", name: "金块", value: 270850, category: "zhongjin", image: "assets/cards/zhongjin/31aec6cc759b272feb44925d04242d32.png" },
    { id: "zhongjin-34fee3728e17d820b0e796b23ae343a1", name: "老牌打字机", value: 301950, category: "zhongjin", image: "assets/cards/zhongjin/34fee3728e17d820b0e796b23ae343a1.png" },
    { id: "zhongjin-3828cce204d3bb58100496e99ca8bde4", name: "未来滑板", value: 260800, category: "zhongjin", image: "assets/cards/zhongjin/3828cce204d3bb58100496e99ca8bde4.png" },
    { id: "zhongjin-471d53480de2d0a5530012b1d93fcf2b", name: "宫廷银器", value: 293050, category: "zhongjin", image: "assets/cards/zhongjin/471d53480de2d0a5530012b1d93fcf2b.png" },
    { id: "zhongjin-497a33b9f7321abdbb43e49460cc40d0", name: "水平仪", value: 223800, category: "zhongjin", image: "assets/cards/zhongjin/497a33b9f7321abdbb43e49460cc40d0.png" },
    { id: "zhongjin-533d37c5ef344c2946950b9fdfd5e9e3", name: "粗糙的钻石原矿", value: 498400, category: "zhongjin", image: "assets/cards/zhongjin/533d37c5ef344c2946950b9fdfd5e9e3.png" },
    { id: "zhongjin-541754ae2fe5bebf161e85a5a031b539", name: "高能燃料", value: 288286, category: "zhongjin", image: "assets/cards/zhongjin/541754ae2fe5bebf161e85a5a031b539.png" },
    { id: "zhongjin-5a6242e97d2113afa4659fadc3b9d128", name: "大口径火炮发射药包", value: 243884, category: "zhongjin", image: "assets/cards/zhongjin/5a6242e97d2113afa4659fadc3b9d128.png" },
    { id: "zhongjin-5a93b9cec5e9f51f76a2478208e32aad", name: "红外线理疗灯", value: 232864, category: "zhongjin", image: "assets/cards/zhongjin/5a93b9cec5e9f51f76a2478208e32aad.png" },
    { id: "zhongjin-5bed1902f8749ec8062c672f2fb7cc44", name: "唱片机", value: 297500, category: "zhongjin", image: "assets/cards/zhongjin/5bed1902f8749ec8062c672f2fb7cc44.png" },
    { id: "zhongjin-641181fc74f8ff53a13e53ac20822443", name: "信息素试剂盒", value: 259320, category: "zhongjin", image: "assets/cards/zhongjin/641181fc74f8ff53a13e53ac20822443.png" },
    { id: "zhongjin-6b2bd7296627c66147daefca225dd6de", name: "金质钢笔", value: 458400, category: "zhongjin", image: "assets/cards/zhongjin/6b2bd7296627c66147daefca225dd6de.png" },
    { id: "zhongjin-702fd11906ee535da1d2b6c81f7a3d7f", name: "金魔方", value: 266400, category: "zhongjin", image: "assets/cards/zhongjin/702fd11906ee535da1d2b6c81f7a3d7f.png" },
    { id: "zhongjin-705375e58bf2e8cb433a865062b3d935", name: "钯金线材", value: 227360, category: "zhongjin", image: "assets/cards/zhongjin/705375e58bf2e8cb433a865062b3d935.png" },
    { id: "zhongjin-7bfef86df4bf5c9925061ebbfe8b2c23", name: "变异体形象手绘画", value: 243320, category: "zhongjin", image: "assets/cards/zhongjin/7bfef86df4bf5c9925061ebbfe8b2c23.png" },
    { id: "zhongjin-7d9dfb73cfbfd93583d7a4270c05b878", name: "隔音棉", value: 163775, category: "zhongjin", image: "assets/cards/zhongjin/7d9dfb73cfbfd93583d7a4270c05b878.png" },
    { id: "zhongjin-7f9a80db48bcd98dbd1dd086e65ec8ec", name: "\"航天实验室\"玩具箱", value: 255200, category: "zhongjin", image: "assets/cards/zhongjin/7f9a80db48bcd98dbd1dd086e65ec8ec.png" },
    { id: "zhongjin-809b8bff31a3b233e626d2b64b4a5b46", name: "变异体心脏样本", value: 257520, category: "zhongjin", image: "assets/cards/zhongjin/809b8bff31a3b233e626d2b64b4a5b46.png" },
    { id: "zhongjin-8414dbd81686f9076f4a176bdfcf71ba", name: "空降兵徽章", value: 163100, category: "zhongjin", image: "assets/cards/zhongjin/8414dbd81686f9076f4a176bdfcf71ba.png" },
    { id: "zhongjin-848ef6366e82ab0b638f003fae93cb5c", name: "激光指示器模块", value: 245120, category: "zhongjin", image: "assets/cards/zhongjin/848ef6366e82ab0b638f003fae93cb5c.png" },
    { id: "zhongjin-93f04155b98a1147ede85f0446344958", name: "摄影机", value: 235208, category: "zhongjin", image: "assets/cards/zhongjin/93f04155b98a1147ede85f0446344958.png" },
    { id: "zhongjin-a54fd3833e832b5d02e3e1cfc8439996", name: "拱形波纹钢板", value: 231686, category: "zhongjin", image: "assets/cards/zhongjin/a54fd3833e832b5d02e3e1cfc8439996.png" },
    { id: "zhongjin-a560da9ac3d0264a03edecb6126ea4ef", name: "玉质手串", value: 456650, category: "zhongjin", image: "assets/cards/zhongjin/a560da9ac3d0264a03edecb6126ea4ef.png" },
    { id: "zhongjin-b2912feda0d1908847d2a60745d11032", name: "指虎", value: 156228, category: "zhongjin", image: "assets/cards/zhongjin/b2912feda0d1908847d2a60745d11032.png" },
    { id: "zhongjin-b4126a4accee6feb851b8e2361751831", name: "历战的徽章", value: 257166, category: "zhongjin", image: "assets/cards/zhongjin/b4126a4accee6feb851b8e2361751831.png" },
    { id: "zhongjin-c1df2923a6bc5220a46c8aff8f2e997c", name: "金杯", value: 275300, category: "zhongjin", image: "assets/cards/zhongjin/c1df2923a6bc5220a46c8aff8f2e997c.png" },
    { id: "zhongjin-c32444574757518a421b652d0c982ab9", name: "K7-L密码机", value: 234588, category: "zhongjin", image: "assets/cards/zhongjin/c32444574757518a421b652d0c982ab9.png" },
    { id: "zhongjin-c6d9d27bae706a66346d62564a8e1704", name: "高密度电池正极模块", value: 224140, category: "zhongjin", image: "assets/cards/zhongjin/c6d9d27bae706a66346d62564a8e1704.png" },
    { id: "zhongjin-cb682e29b47405aea1ed96893890bd99", name: "谢尔盖一号卫星模型", value: 505790, category: "zhongjin", image: "assets/cards/zhongjin/cb682e29b47405aea1ed96893890bd99.png" },
    { id: "zhongjin-cd287927b295ec334f278d754c1ebc3a", name: "冈格尼尔蓝图残页", value: 232408, category: "zhongjin", image: "assets/cards/zhongjin/cd287927b295ec334f278d754c1ebc3a.png" },
    { id: "zhongjin-d0b667051b1d64bfc7a6ee1f0b9be3f0", name: "液压扩张器", value: 259320, category: "zhongjin", image: "assets/cards/zhongjin/d0b667051b1d64bfc7a6ee1f0b9be3f0.png" },
    { id: "zhongjin-db35615b2a52a2ef8fa93766af4021fb", name: "UPS电源", value: 255760, category: "zhongjin", image: "assets/cards/zhongjin/db35615b2a52a2ef8fa93766af4021fb.png" },
    { id: "zhongjin-dc745956e29850564d11095bf7dc5b5f", name: "自动体外去颤器", value: 236652, category: "zhongjin", image: "assets/cards/zhongjin/dc745956e29850564d11095bf7dc5b5f.png" },
    { id: "zhongjin-dd4b96fcac679775886834d4c16ed70e", name: "向量处理器", value: 251784, category: "zhongjin", image: "assets/cards/zhongjin/dd4b96fcac679775886834d4c16ed70e.png" },
    { id: "zhongjin-e7a342a38900041e8dd22d7340ee1826", name: "作战指南针", value: 178500, category: "zhongjin", image: "assets/cards/zhongjin/e7a342a38900041e8dd22d7340ee1826.png" },

    // 小金
    { id: "xiaojin-0e5169804a1f9b3189d5e059383f0a95", name: "燃料桶", value: 100760, category: "xiaojin", image: "assets/cards/xiaojin/0e5169804a1f9b3189d5e059383f0a95.png" },
    { id: "xiaojin-13462224a3c43a6426c83a4f0df13b30", name: "血糖仪套装", value: 67488, category: "xiaojin", image: "assets/cards/xiaojin/13462224a3c43a6426c83a4f0df13b30.png" },
    { id: "xiaojin-187e7d6b6c479316df8428c9aae1ad8c", name: "金色手机", value: 67960, category: "xiaojin", image: "assets/cards/xiaojin/187e7d6b6c479316df8428c9aae1ad8c.png" },
    { id: "xiaojin-22cf7564aae8430a1d2fc9d88e436aea", name: "阻断剂注射枪", value: 42160, category: "xiaojin", image: "assets/cards/xiaojin/22cf7564aae8430a1d2fc9d88e436aea.png" },
    { id: "xiaojin-3dd39f7b4d6d38ff9c8ed0c7983154ed", name: "金手表", value: 80950, category: "xiaojin", image: "assets/cards/xiaojin/3dd39f7b4d6d38ff9c8ed0c7983154ed.png" },
    { id: "xiaojin-3ff46c9b7fa60aa7c1eec2f5be53032c", name: "托兰德工卡", value: 42760, category: "xiaojin", image: "assets/cards/xiaojin/3ff46c9b7fa60aa7c1eec2f5be53032c.png" },
    { id: "xiaojin-44c6c50ed5123baf470c2ae40129eacd", name: "镁条打火石", value: 41520, category: "xiaojin", image: "assets/cards/xiaojin/44c6c50ed5123baf470c2ae40129eacd.png" },
    { id: "xiaojin-490b317621c834e1ee622102b6c40b2f", name: "T-147单兵通讯装置", value: 68058, category: "xiaojin", image: "assets/cards/xiaojin/490b317621c834e1ee622102b6c40b2f.png" },
    { id: "xiaojin-4c08f8a16fae8bc0abd8c44f83885959", name: "胰岛素泵", value: 63960, category: "xiaojin", image: "assets/cards/xiaojin/4c08f8a16fae8bc0abd8c44f83885959.png" },
    { id: "xiaojin-4eab817f4fc39e6f49e7cb2dded44b78", name: "火焰喷灯", value: 72480, category: "xiaojin", image: "assets/cards/xiaojin/4eab817f4fc39e6f49e7cb2dded44b78.png" },
    { id: "xiaojin-52a72104958cbd5e44f30777aaa00573", name: "干花书签", value: 40920, category: "xiaojin", image: "assets/cards/xiaojin/52a72104958cbd5e44f30777aaa00573.png" },
    { id: "xiaojin-54f436c02774af826f5a00c8c9037743", name: "汽车蓄电池", value: 118634, category: "xiaojin", image: "assets/cards/xiaojin/54f436c02774af826f5a00c8c9037743.png" },
    { id: "xiaojin-5fa12e94810168e6e7102718f099221f", name: "监听音响", value: 81760, category: "xiaojin", image: "assets/cards/xiaojin/5fa12e94810168e6e7102718f099221f.png" },
    { id: "xiaojin-6529062549eda19f3a2bd0fd63465901", name: "胸针", value: 83950, category: "xiaojin", image: "assets/cards/xiaojin/6529062549eda19f3a2bd0fd63465901.png" },
    { id: "xiaojin-6682ea2e5a4f3615d6e882347b82fc67", name: "非线性节点探测器", value: 69198, category: "xiaojin", image: "assets/cards/xiaojin/6682ea2e5a4f3615d6e882347b82fc67.png" },
    { id: "xiaojin-6fc6d5da6827366d7c3517e4b8b2d8b0", name: "镍镉电池组", value: 40280, category: "xiaojin", image: "assets/cards/xiaojin/6fc6d5da6827366d7c3517e4b8b2d8b0.png" },
    { id: "xiaojin-7490cdc1e01e4391cc599e600c6b16ff", name: "奢华茶具", value: 117880, category: "xiaojin", image: "assets/cards/xiaojin/7490cdc1e01e4391cc599e600c6b16ff.png" },
    { id: "xiaojin-769c996aa8e98d84390e027387d5b07c", name: "天线", value: 124740, category: "xiaojin", image: "assets/cards/xiaojin/769c996aa8e98d84390e027387d5b07c.png" },
    { id: "xiaojin-77ce1192ae3627015b8fa4b5732f6b8e", name: "电影胶片", value: 81560, category: "xiaojin", image: "assets/cards/xiaojin/77ce1192ae3627015b8fa4b5732f6b8e.png" },
    { id: "xiaojin-7fc71512dcc351206b15dd165d350624", name: "养护如新的军刀", value: 23760, category: "xiaojin", image: "assets/cards/xiaojin/7fc71512dcc351206b15dd165d350624.png" },
    { id: "xiaojin-828bd91ef8c22050b858a209b65a9833", name: "装饰手杖", value: 90950, category: "xiaojin", image: "assets/cards/xiaojin/828bd91ef8c22050b858a209b65a9833.png" },
    { id: "xiaojin-8fba16fd85d8014ac518dc0257f1341f", name: "金手镯", value: 81950, category: "xiaojin", image: "assets/cards/xiaojin/8fba16fd85d8014ac518dc0257f1341f.png" },
    { id: "xiaojin-940d6103759f8e10b7da68ea2f162cfe", name: "手工制金币", value: 96432, category: "xiaojin", image: "assets/cards/xiaojin/940d6103759f8e10b7da68ea2f162cfe.png" },
    { id: "xiaojin-94580a2c86e171713031ad61b7065a7c", name: "手持盐度计", value: 39680, category: "xiaojin", image: "assets/cards/xiaojin/94580a2c86e171713031ad61b7065a7c.png" },
    { id: "xiaojin-b6fcc269d02d5838e2b353cddd7619ae", name: "维修手册", value: 71160, category: "xiaojin", image: "assets/cards/xiaojin/b6fcc269d02d5838e2b353cddd7619ae.png" },
    { id: "xiaojin-c41313ddca85b72cbf5f0af8e0b9cd8a", name: "钻戒", value: 82950, category: "xiaojin", image: "assets/cards/xiaojin/c41313ddca85b72cbf5f0af8e0b9cd8a.png" },
    { id: "xiaojin-c45bf327c3d7569e3380a84bc788d97d", name: "液压扳手", value: 69560, category: "xiaojin", image: "assets/cards/xiaojin/c45bf327c3d7569e3380a84bc788d97d.png" },
    { id: "xiaojin-c9d06398defa7d1adb8facff70f3e214", name: "集邮册", value: 92950, category: "xiaojin", image: "assets/cards/xiaojin/c9d06398defa7d1adb8facff70f3e214.png" },
    { id: "xiaojin-cd2ec0d704256ac934dce9d91c2a1749", name: "弗雷德的婚戒", value: 37289, category: "xiaojin", image: "assets/cards/xiaojin/cd2ec0d704256ac934dce9d91c2a1749.png" },
    { id: "xiaojin-cf47a28bd0f89d4e18396cfb7547eac7", name: "军用电台", value: 96554, category: "xiaojin", image: "assets/cards/xiaojin/cf47a28bd0f89d4e18396cfb7547eac7.png" },
    { id: "xiaojin-d91843d8224c5171351cf08e2cfdc27d", name: "崭新的登山扣", value: 47880, category: "xiaojin", image: "assets/cards/xiaojin/d91843d8224c5171351cf08e2cfdc27d.png" },
    { id: "xiaojin-db3372395d3155ede4928876c281bfa5", name: "畸变组织块", value: 43400, category: "xiaojin", image: "assets/cards/xiaojin/db3372395d3155ede4928876c281bfa5.png" },
    { id: "xiaojin-dd7e5308e6d8c35683e8953081510b91", name: "金豹雕像", value: 87950, category: "xiaojin", image: "assets/cards/xiaojin/dd7e5308e6d8c35683e8953081510b91.png" },
    { id: "xiaojin-dfaf3aeeb0ec1cbaa94f331f82935f7e", name: "便携太阳能充电器", value: 39040, category: "xiaojin", image: "assets/cards/xiaojin/dfaf3aeeb0ec1cbaa94f331f82935f7e.png" },
    { id: "xiaojin-ee923cc915129b3d8c59077d9053731c", name: "游戏机", value: 71960, category: "xiaojin", image: "assets/cards/xiaojin/ee923cc915129b3d8c59077d9053731c.png" },
    { id: "xiaojin-f895a41ab73ac14b8a6d9e93017c41ae", name: "钛合金板", value: 119333, category: "xiaojin", image: "assets/cards/xiaojin/f895a41ab73ac14b8a6d9e93017c41ae.png" },
    { id: "xiaojin-fd849c855c8d65b2aba7040ba798e74a", name: "维塞尔日记", value: 73062, category: "xiaojin", image: "assets/cards/xiaojin/fd849c855c8d65b2aba7040ba798e74a.png" },

    // 机密
    { id: "jimi-e6c673825d8239ee900091687d14070b", name: "机密文件", value: 16100000, category: "jimi", image: "assets/cards/jimi/e6c673825d8239ee900091687d14070b.png" },

    // 活动大金
    { id: "huodongdajin-0539d7e9e2b11f6fc2fc8f5b45b7d647", name: "黄金纪念宝箱", value: 350000, category: "huodongdajin", image: "assets/cards/huodongdajin/0539d7e9e2b11f6fc2fc8f5b45b7d647.png" },
    { id: "huodongdajin-10dcdb669b64c64b487a55125ac8475a", name: "黄金战盔", value: 800000, category: "huodongdajin", image: "assets/cards/huodongdajin/10dcdb669b64c64b487a55125ac8475a.png" },
    { id: "huodongdajin-1d4c2bf1f55233e9a1666519fdf49f8a", name: "海鸭水泡枪", value: 400000, category: "huodongdajin", image: "assets/cards/huodongdajin/1d4c2bf1f55233e9a1666519fdf49f8a.png" },
    { id: "huodongdajin-1f7bf0e042e78d1dbe19bd1192910e76", name: "曜金宝骏", value: 750000, category: "huodongdajin", image: "assets/cards/huodongdajin/1f7bf0e042e78d1dbe19bd1192910e76.png" },
    { id: "huodongdajin-25df670f545b7e835852aabd8701b6fe", name: "可露凯模型", value: 900000, category: "huodongdajin", image: "assets/cards/huodongdajin/25df670f545b7e835852aabd8701b6fe.png" },
    { id: "huodongdajin-32cc840f0d9b7f72f05d8a18157e4088", name: "石中剑跑车模型", value: 750000, category: "huodongdajin", image: "assets/cards/huodongdajin/32cc840f0d9b7f72f05d8a18157e4088.png" },
    { id: "huodongdajin-52eccb39572e59a276a8a269f571386a", name: "KM903·武备", value: 800000, category: "huodongdajin", image: "assets/cards/huodongdajin/52eccb39572e59a276a8a269f571386a.png" },
    { id: "huodongdajin-5dad709b5bae0970d2dcf19f3b0dca85", name: "奇异节庆南瓜", value: 850000, category: "huodongdajin", image: "assets/cards/huodongdajin/5dad709b5bae0970d2dcf19f3b0dca85.png" },
    { id: "huodongdajin-9d66d4fb45b634ee7d81c90da6c80b80", name: "骏骊逐浪图", value: 850000, category: "huodongdajin", image: "assets/cards/huodongdajin/9d66d4fb45b634ee7d81c90da6c80b80.png" },
    { id: "huodongdajin-a74723d79b91a30938ab51fedfa9c2b0", name: "月壤样本", value: 750000, category: "huodongdajin", image: "assets/cards/huodongdajin/a74723d79b91a30938ab51fedfa9c2b0.png" },
    { id: "huodongdajin-b2a36c1c9a3ea0bf255c116d6b59cdd5", name: "决胜奖杯", value: 950000, category: "huodongdajin", image: "assets/cards/huodongdajin/b2a36c1c9a3ea0bf255c116d6b59cdd5.png" },
    { id: "huodongdajin-c5ad7764e4441483c07809099191214f", name: "典藏棋具", value: 750000, category: "huodongdajin", image: "assets/cards/huodongdajin/c5ad7764e4441483c07809099191214f.png" },
    { id: "huodongdajin-ca6fad9abf0e7a299a689ab7c6aa8c17", name: "金蛋集合", value: 750000, category: "huodongdajin", image: "assets/cards/huodongdajin/ca6fad9abf0e7a299a689ab7c6aa8c17.png" },
    { id: "huodongdajin-d22dace74b40312b6e67624b8a9ccf12", name: "荣光宝冠", value: 1000000, category: "huodongdajin", image: "assets/cards/huodongdajin/d22dace74b40312b6e67624b8a9ccf12.png" },
    { id: "huodongdajin-d4462f488ac36a5f7c048bdbd9cbdd22", name: "黄金纪念票", value: 650000, category: "huodongdajin", image: "assets/cards/huodongdajin/d4462f488ac36a5f7c048bdbd9cbdd22.png" },
    { id: "huodongdajin-fd073dcf1e11ee2fdae456b7435e7366", name: "暗区大鹅", value: 800000, category: "huodongdajin", image: "assets/cards/huodongdajin/fd073dcf1e11ee2fdae456b7435e7366.png" },

    // 理想国
    { id: "lixiangguo-6e3ef42b16b322971aca74487de4110f", name: "“厄律西翁”", value: 4500000, category: "lixiangguo", image: "assets/cards/lixiangguo/6e3ef42b16b322971aca74487de4110f.png" },
    { id: "lixiangguo-e3277f80c3299c16705366f5cd0be7b8", name: "“理想国”", value: 4500000, category: "lixiangguo", image: "assets/cards/lixiangguo/e3277f80c3299c16705366f5cd0be7b8.png" },

    // 钥匙
    { id: "yaoshi-01059bb7ec355b45380df1e0d13649d3", name: "控制区权限卡", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/01059bb7ec355b45380df1e0d13649d3.png" },
    { id: "yaoshi-1261cbb621a528a3c3d2ac93f41bca5e", name: "海滨别墅主卧钥匙", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/1261cbb621a528a3c3d2ac93f41bca5e.png" },
    { id: "yaoshi-13b640777ab752962d1730cdc07649ed", name: "海滨别墅储藏间钥匙", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/13b640777ab752962d1730cdc07649ed.png" },
    { id: "yaoshi-1a19d927443aa94eda808e3dcd7c005d", name: "后期制作室钥匙", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/1a19d927443aa94eda808e3dcd7c005d.png" },
    { id: "yaoshi-1cda382a615f5b6447770d35b12ecb0a", name: "房车营地木屋餐厅钥匙", note: "45/45", category: "yaoshi", image: "assets/cards/yaoshi/1cda382a615f5b6447770d35b12ecb0a.png" },
    { id: "yaoshi-2d9cee4529b4807d537d71c038155038", name: "庭院地下室钥匙", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/2d9cee4529b4807d537d71c038155038.png" },
    { id: "yaoshi-376a7774ddc40ea0ebb0248b95957743", name: "作战指挥室入口门禁卡", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/376a7774ddc40ea0ebb0248b95957743.png" },
    { id: "yaoshi-3fc30501a9000521bb36742c7e5f6781", name: "底片室钥匙", note: "45/45", category: "yaoshi", image: "assets/cards/yaoshi/3fc30501a9000521bb36742c7e5f6781.png" },
    { id: "yaoshi-492f8f3e5be91748296b2051afb9d9fe", name: "医务室钥匙", note: "45/45", category: "yaoshi", image: "assets/cards/yaoshi/492f8f3e5be91748296b2051afb9d9fe.png" },
    { id: "yaoshi-4992bac963b8b341779e2e98589f86c8", name: "汽车旅馆主客房钥匙", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/4992bac963b8b341779e2e98589f86c8.png" },
    { id: "yaoshi-4f5715c01f181e5a5093b2238a1e43a2", name: "员工宿舍钥匙", note: "45/45", category: "yaoshi", image: "assets/cards/yaoshi/4f5715c01f181e5a5093b2238a1e43a2.png" },
    { id: "yaoshi-541a1abc5954d8d1fe4ee05e6d74543c", name: "作战指挥室出口门禁卡", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/541a1abc5954d8d1fe4ee05e6d74543c.png" },
    { id: "yaoshi-588f008184b295099bee78f73b0613ea", name: "二层台长办公室门禁卡", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/588f008184b295099bee78f73b0613ea.png" },
    { id: "yaoshi-76693dfd0fcf173fbbbd601a27ed4dbe", name: "二层综合办公室钥匙", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/76693dfd0fcf173fbbbd601a27ed4dbe.png" },
    { id: "yaoshi-7811c5fda512d38fb07ec8bff7a3d4e1", name: "枪械储藏室门禁卡", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/7811c5fda512d38fb07ec8bff7a3d4e1.png" },
    { id: "yaoshi-7b9c1a2b871ff179f904560d32d09d9a", name: "二层休息室钥匙", note: "45/45", category: "yaoshi", image: "assets/cards/yaoshi/7b9c1a2b871ff179f904560d32d09d9a.png" },
    { id: "yaoshi-7f751132ce1eefa9a3bd51f6c8d89c4a", name: "主管休息室钥匙", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/7f751132ce1eefa9a3bd51f6c8d89c4a.png" },
    { id: "yaoshi-80b6db335d5b8aeaef90cc1130750155", name: "剪辑室钥匙", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/80b6db335d5b8aeaef90cc1130750155.png" },
    { id: "yaoshi-938d1a6ca809a4d16d7d9a5f4a80c99c", name: "主卧室钥匙", note: "45/45", category: "yaoshi", image: "assets/cards/yaoshi/938d1a6ca809a4d16d7d9a5f4a80c99c.png" },
    { id: "yaoshi-afba829dc1dec0dc8298e1520b4b2bde", name: "高级会客区门禁卡", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/afba829dc1dec0dc8298e1520b4b2bde.png" },
    { id: "yaoshi-b4473cf7abc8d10692b87e4c71fb83b0", name: "私人休息室钥匙", note: "45/45", category: "yaoshi", image: "assets/cards/yaoshi/b4473cf7abc8d10692b87e4c71fb83b0.png" },
    { id: "yaoshi-b84e105150cd4ed77c1b20ccb78251e0", name: "工厂文件室钥匙", note: "45/45", category: "yaoshi", image: "assets/cards/yaoshi/b84e105150cd4ed77c1b20ccb78251e0.png" },
    { id: "yaoshi-bee79a7cc84f81be90d0a60e1bf2ecab", name: "工厂更衣室钥匙", note: "45/45", category: "yaoshi", image: "assets/cards/yaoshi/bee79a7cc84f81be90d0a60e1bf2ecab.png" },
    { id: "yaoshi-c3d9d930bd25b1e782810fb6c0ee77a3", name: "AOC机密档案室门禁卡", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/c3d9d930bd25b1e782810fb6c0ee77a3.png" },
    { id: "yaoshi-c5724917891c7dd0fcfbe56222b05e17", name: "谷物办公室钥匙", note: "45/45", category: "yaoshi", image: "assets/cards/yaoshi/c5724917891c7dd0fcfbe56222b05e17.png" },
    { id: "yaoshi-e33985137583e7e7351a3f31a022e149", name: "企划室钥匙", note: "30/30", category: "yaoshi", image: "assets/cards/yaoshi/e33985137583e7e7351a3f31a022e149.png" },
    { id: "yaoshi-f3ec931526b9c65162106cf9f9f5934b", name: "汽车旅馆201钥匙", note: "45/45", category: "yaoshi", image: "assets/cards/yaoshi/f3ec931526b9c65162106cf9f9f5934b.png" },
    { id: "yaoshi-f9e948dbffc8f2855a68dbf5a6e0c935", name: "二号水闸房钥匙", note: "3/3", category: "yaoshi", image: "assets/cards/yaoshi/f9e948dbffc8f2855a68dbf5a6e0c935.png" }
  ]
};
