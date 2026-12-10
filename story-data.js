(() => {
  'use strict';

  window.FrogStory = {
    start: 'start',
    achievements: {
      submitted: {
        title: '任务落幕', description: '正常提交作业', mark: '交', theme: 'moss',
        condition: '走到任意一个小组作业结局，完成本次作业。',
      },
      tradeoff: {
        title: '取舍大师', description: '懂得放弃', mark: '舍', theme: 'amber',
        condition: '在策划时删掉分支、在沟通后精简开发范围，或及时收手并交出易拉宝。',
      },
      daring: {
        title: '勇往直前', description: '两横一竖就是干', mark: '勇', theme: 'rose',
        condition: '坚持保留策划分支，或接下追加功能的请求，并走到该路线的结局。',
      },
      teamwork: {
        title: '团队协作', description: '团结就是力量', mark: '合', theme: 'moss',
        condition: '和组员共拟大纲、请组员修程序、互相道歉后重新商量功能，或一起赶制易拉宝。',
      },
      follower: {
        title: '随波搭子', description: '像一颗海草海草', mark: '随', theme: 'blue',
        condition: '选择潜水和策划，先把大纲留在手里，再把是否删减分支交给组内投票。',
      },
      aiEinstein: {
        title: 'AI因斯坦', description: '人工0%，智能100%', mark: '智', theme: 'blue',
        condition: '继续加用 AI 调试程序，或用 AI 制作易拉宝，并走到该路线的结局。',
      },
      nightOwl: {
        title: '熬夜战神', description: '日常罢了', mark: '夜', theme: 'plum',
        condition: '做易拉宝做到凌晨三点以后，或熬夜重排 AI 生成的汉字。',
      },
      aiBlunder: {
        title: '人工智障', description: '我用最直白、最不绕弯子，最……', mark: '障', theme: 'plum', hidden: true,
        condition: '触发 AI 无法修好程序、排错汉字或捏造参考文献的分支结局。',
      },
      sunkCost: {
        title: '沉没成本', description: '梭哈是一种智慧', mark: '沉', theme: 'amber', hidden: true,
        condition: '尝试追加功能，却触发预算耗尽、功能没做出来的结局。',
      },
      exitGrace: {
        title: '功成身退', description: '功成不必在我，功成必定有我', mark: '退', theme: 'rose', hidden: true,
        condition: '凌晨三点后选择继续熬夜，触发奶蛙留下最后一版易拉宝的隐藏结局。',
      },
      missedScan: {
        title: '我没扫码', description: '我没扫码', mark: '签', theme: 'blue',
        condition: '本局剧情中至少落水一次并走到故事结局，或因累计落水八次而结束本局。',
      },
      perfectAbsence: {
        title: '“全勤”奖', description: '绝不扫码？', mark: '勤', theme: 'rose',
        condition: '在同一局剧情中累计落水八次。',
      },
    },
    ddlDetour: {
      chance: 0.10,
      title: '赶专业课 DDL',
      text: '你刚从水里爬上来，手机就弹出一条提醒。专业课作业还有十分钟截止，小组群也在等你确认最后一步。这两边，你打算怎么安排？',
      choices: [
        {
          label: '先交专业课作业',
          response: '你在群里说明要晚几分钟回来，把专业课作业检查了一遍，赶在倒计时结束前交了。小组群回了一个「收到」。你回到刚才那片荷叶。',
        },
        {
          label: '请组员分担最后一步',
          response: '你把小组作业的进度和待确认事项发到群里。组员接过了手，你趁这几分钟提交专业课作业。等群里发来确认，你回到刚才那片荷叶。',
        },
      ],
    },
    nodes: {
      start: {
        title: '小组群突然亮了',
        text: '你是奶蛙，奶蛙大学的大一新生。「大学生思想文化素养」课布置了一份小组作业，离 DDL 只剩一周。选题、分工和怎么用 AI，全得由你们自己拿主意。原本寂静的小组群刷起了屏，你准备怎么参与？',
        choices: [
          { id: 'speak', label: '积极发言', to: 'vote', stance: 'active', scene: '你跟着群里的消息说了几句，大家总算拢出了几个方向。' },
          { id: 'listen', label: '先潜水看看', to: 'vote', stance: 'quiet', scene: '你先读完了群里的消息，把自己的想法留在了输入框。' },
        ],
      },
      vote: {
        title: '轮到你投票了',
        text: '小组讨论出了几个方向。把你的一票投给哪个？',
        choices: [
          { id: 'web-vote', label: '网页小游戏', to: 'roles', scene: '你的提议拿到了最多票。小组决定做一个网页小游戏。' },
          { id: 'board-vote', label: '桌游', to: 'roles', scene: '你支持桌游，不过网页小游戏票数最高。小组按投票结果定了题。' },
          { id: 'survey-vote', label: '调查', to: 'roles', scene: '你投了调查一票。计票结束，小组决定做网页小游戏。' },
        ],
      },
      roles: {
        title: '认领小组分工',
        text: '选题定了，接下来要列剧情大纲、做出可玩的程序，还要设计展示用的易拉宝。你想负责哪一块？',
        choices: [
          { id: 'planner-role', label: '策划', to: 'planning' },
          { id: 'coding-role', label: '程序制作', to: 'coding' },
          { id: 'poster-role', label: '易拉宝', to: 'poster' },
        ],
      },
      planning: {
        title: '你写好了一份大纲',
        text: '你刚想出一套自己很喜欢的剧情大纲。策划组也在等大家交点子，你决定怎么办？',
        choices: [
          { id: 'lead-outline', label: '让策划组采用我的方案', to: 'planningLead', when: 'active' },
          { id: 'listen-to-team', label: '也听听其他人怎么说', to: 'planningListen', when: 'active' },
          { id: 'share-outline', label: '提出来问问大家怎么看', to: 'planningShare', when: 'quiet' },
          { id: 'hold-outline', label: '没把握，还是憋着吧', to: 'planningHold', when: 'quiet' },
        ],
      },
      planningLead: {
        title: '保留哪些分支',
        text: '策划组照你的大纲推进。大家抓紧写文案，时间还是不够。你想到删几个分支能省下不少时间，要删吗？',
        choices: [
          { id: 'lead-cut', label: '就这么干，删几个分支', to: 'roughSignature' },
          { id: 'lead-keep', label: '还是算了，保留所有分支', to: 'unexpectedFavorite' },
        ],
      },
      planningListen: {
        title: '谁的点子留下来',
        text: '大纲里已经有了组员的想法。可留给文案的时间太紧，你想删掉几个分支，其中还有你构思了很久的一段。要删吗？',
        choices: [
          { id: 'listen-cut', label: '就这么干，删几个分支', to: 'sharedOutline' },
          { id: 'listen-keep', label: '还是算了，保留所有分支', to: 'keepGoing' },
        ],
      },
      planningShare: {
        title: '说出口以后',
        text: '你发了大纲，还随口提了一个梗。有人接了话。文案时间有点紧，组员提议删去几个分支，你赞同吗？',
        choices: [
          { id: 'share-cut', label: '就这么干，删几个分支', to: 'insideJoke' },
          { id: 'share-keep', label: '还是算了，保留所有分支', to: 'twoLines' },
        ],
      },
      planningHold: {
        title: '要不要表达意见',
        text: '你始终没发出那条消息。眼看文案来不及了，组员提议删分支，还发起了投票。你打算怎么回应？',
        choices: [
          {
            id: 'no-opinion', label: '无所谓吧，听大家的', to: 'carriedAlong',
            variants: [{ to: 'spectator', chance: 0.5 }],
          },
        ],
      },
      coding: {
        title: 'Token 超预算了',
        text: '策划组的设计太复杂，你用 AI 写程序，实际消耗的 token 远超预算。这笔账要怎么办？',
        choices: [
          { id: 'own-budget', label: '先用自己的钱垫着', to: 'codingAlone', when: 'quiet' },
          { id: 'negotiate', label: '跟文案组协商', to: 'codingTogether' },
          { id: 'blame', label: '指责文案组没考虑他人', to: 'codingConflict', when: 'active' },
        ],
      },
      codingAlone: {
        title: '同一个 Bug',
        text: '你先垫了钱。分到的功能却怎么调都出错。离 DDL 越来越近，你还要一个人折腾吗？',
        choices: [
          {
            id: 'more-tokens', label: '再多烧一些 token', to: 'familiarModel',
            variants: [{ to: 'lastFix', chance: 0.10 }],
          },
          { id: 'ask-team', label: '请小组成员帮忙', to: 'askForHelp' },
        ],
      },
      codingTogether: {
        title: '还要加功能吗',
        text: '文案组的同学出了自己的一部分 token 钱，接着问你能不能再实现几个原先想要的功能。你怎么答复？',
        choices: [
          { id: 'decline-features', label: '做不到的事情就是做不到', to: 'smallBuild' },
          {
            id: 'try-features', label: '……我们试试……', to: 'surpriseFeatures',
            variants: [{ to: 'spentBudget', chance: 0.10 }],
          },
        ],
      },
      codingConflict: {
        title: '对方道歉了',
        text: '文案组承认没有考虑功能实现的成本，跟你道了歉。你看着群里停住的对话，决定怎么回应？',
        choices: [
          { id: 'order-rewrite', label: '你们应该这么写', to: 'oneVoice' },
          { id: 'mutual-apology', label: '也为自己的无理道歉', to: 'newAgreement' },
        ],
      },
      poster: {
        title: '易拉宝只剩一天',
        text: '文案组和程序制作组花了比预期长得多的时间。素材终于集齐，离 DDL 只剩 24 小时。今晚怎么做？',
        choices: [
          { id: 'stay-up', label: '熬夜，自己做完', to: 'posterOne' },
          { id: 'stop-early', label: '还是算了，换个办法', to: 'posterHelp' },
        ],
      },
      posterOne: {
        title: '01:10:57',
        text: '已经凌晨一点多，易拉宝还有内容没排完。要继续熬吗？',
        choices: [
          { id: 'stay-at-one', label: '继续熬夜', to: 'posterThree' },
          { id: 'stop-at-one', label: '还是算了，换个办法', to: 'posterHelp' },
        ],
      },
      posterThree: {
        title: '03:19:23',
        text: '屏幕上的两个图标还没对齐，你已经盯了半个小时。要不要继续改下去？',
        choices: [
          {
            id: 'stay-at-three', label: '继续熬夜', to: 'sunrisePoster',
            variants: [{ to: 'ripPoster', chance: 0.05 }],
          },
          { id: 'stop-at-three', label: '还是算了，保存当前版本', to: 'scanCode' },
        ],
      },
      posterHelp: {
        title: '真没时间了',
        text: '你得尽快把易拉宝做出来。可以请文案组和程序制作组搭把手，也能用 AI 帮忙排版。你选哪个？',
        choices: [
          { id: 'call-team', label: '拉文案组和程序制作组来帮忙', to: 'threeStyles' },
          {
            id: 'use-ai', label: '用 AI', to: 'threeAm',
            variants: [
              { to: 'garbledText', chance: 0.10 },
              { to: 'phantomSource', chance: 0.05 },
            ],
          },
        ],
      },
    },
    endings: {
      roughSignature: {
        title: '到处都是你的痕迹',
        text: '项目按时交了。小游戏有些粗糙，能认出你的笔迹，成绩也只算勉强。你对组员的成果有点失望，自己倒也没花多少时间。至少这周顺利糊弄过去了。',
        collectible: '签名草稿', mark: '稿', theme: 'amber',
        achievements: ['submitted', 'tradeoff'],
      },
      unexpectedFavorite: {
        title: '最受欢迎的支线',
        text: '保留全部分支花了很久，不过小游戏拿了不错的成绩。你很庆幸当初坚持全留，直到发现玩家最喜欢的结局，是组员自己修改大纲写出来的。要是一开始就多听几句呢？',
        collectible: '改写的支线', mark: '岔', theme: 'plum',
        achievements: ['submitted', 'daring'],
      },
      sharedOutline: {
        title: '大家一起写的大纲',
        text: '小游戏顺利完工，成绩也不错。你忍痛删掉了构思已久的一段剧情，最后玩到成品时，却发现各人留下的点子接在一起，比你最初想的更有意思。',
        collectible: '共写便签', mark: '笺', theme: 'moss',
        achievements: ['submitted', 'tradeoff', 'teamwork'],
      },
      keepGoing: {
        title: '要不继续做下去吧',
        text: '为赶在 DDL 前做完大家的奇思妙想，你们都付出了不少代价，最后却拿到了意外的好成绩。原以为再也不会有交集。几天后，群里突然弹出一句：“要不咱们把这个游戏真的做下去吧？”',
        collectible: '新消息', mark: '聊', theme: 'rose',
        achievements: ['submitted', 'teamwork', 'daring'],
      },
      insideJoke: {
        title: '只有你们懂的梗',
        text: '小游戏有点仓促，却有不少新意。你把结局全翻了一遍，竟然找到了自己随口提的烂梗，后面还接着别人续的好几句。你又想起了把消息发出去的那个晚上。',
        collectible: '接梗纸条', mark: '梗', theme: 'rose',
        achievements: ['submitted', 'tradeoff'],
      },
      twoLines: {
        title: '聊天记录里的两行字',
        text: '小游戏拿了相当不错的成绩。室友摆弄着游戏，问这么有意思的剧情是谁想的。你划过好几个凌晨两三点的消息，终于找到了自己当初发的那两行字。',
        collectible: '两行聊天记录', mark: '字', theme: 'blue',
        achievements: ['submitted', 'daring'],
      },
      spectator: {
        title: '一直在群里看着',
        text: '投票结果出来了，多数人同意删分支。最后交上去的是个平平无奇的短小游戏。你想过，说出自己的想法会不会有变化。群聊已经安静下来了，你把输入框里的字删了。',
        collectible: '未发出的消息', mark: '默', theme: 'blue',
        achievements: ['submitted', 'follower', 'tradeoff'],
      },
      carriedAlong: {
        title: '跟着安排走',
        text: '投票结果出来了，多数人决定保留分支。小游戏拿到中等偏上的成绩，你却没什么实感，只记得自己被推着忙了一阵。照着安排做就能交差，出风头的事还是让给别人吧。',
        collectible: '任务清单', mark: '单', theme: 'moss',
        achievements: ['submitted', 'follower'],
      },
      familiarModel: {
        title: '哪个模型最好用',
        text: '功能齐全，作业成绩也不错。几天后，室友碰上同一个 bug，你自信地凑了过去。明明前两天才修过，你怎么就只记得哪个模型比较好用呢？',
        collectible: '模型备忘', mark: '模', theme: 'blue',
        achievements: ['submitted', 'aiEinstein'],
      },
      lastFix: {
        title: '最后一次修改',
        text: '一直到 DDL 前，那个 bug 还在。好在影响不大，作业拿了中规中矩的成绩。你翻回几十页聊天记录，发现 AI 早在第三页就保证过：“这是最后一次修改了。”',
        collectible: '第三页的保证', mark: '错', theme: 'plum', hidden: true,
        achievements: ['submitted', 'aiEinstein', 'aiBlunder'],
      },
      askForHelp: {
        title: '十几分钟就修好了',
        text: '小游戏拿到不错的成绩。那个烧了你几十块钱的 bug，被组员看了十几分钟就解决了。你有点懊恼，怎么在群里问一句，比掏自己的钱还难呢？',
        collectible: '组员的修复记录', mark: '助', theme: 'moss',
        achievements: ['submitted', 'teamwork'],
      },
      smallBuild: {
        title: '能按时交付的版本',
        text: '你们交了一个略显单薄、完成度还不错的小游戏。做不到的功能都删掉了，文案组的同学看起来还有一点遗憾。',
        collectible: '功能取舍表', mark: '减', theme: 'amber',
        achievements: ['submitted'],
      },
      surpriseFeatures: {
        title: '居然真的做出来了',
        text: '出乎意料，那几个看似异想天开的功能真的跑起来了，小游戏收到了不少好评。你想起自己差一点就回绝了文案组的请求。',
        collectible: '通过的功能测试', mark: '成', theme: 'moss',
        achievements: ['submitted', 'daring'],
      },
      spentBudget: {
        title: '预算用完的那天',
        text: '钱花完了，功能还是没做出来。小组匆匆交上原来的版本，成绩平平。你尴尬地把经过讲给文案组。对方只说：“试过了就好。”',
        collectible: '最后一笔账单', mark: '账', theme: 'amber', hidden: true,
        achievements: ['submitted', 'daring', 'sunkCost'],
      },
      oneVoice: {
        title: '群里只剩你的声音',
        text: '在你的指导下，文案组交上了方便实现的文案，作业也顺利完成。你挺满意自己发挥的作用。只是后来每逢需要讨论的事，群里似乎总是只有你在说话。',
        collectible: '单人发言记录', mark: '声', theme: 'plum',
        achievements: ['submitted'],
      },
      newAgreement: {
        title: '终于坐下来商量',
        text: '互相道歉后，你们坐下来聊清楚了哪些功能值得保留。成品和初版差得很远，成绩却不错。展示时，文案组向老师解释某个功能实现起来有多麻烦。那句话你听着分外耳熟。',
        collectible: '改过的需求表', mark: '议', theme: 'moss',
        achievements: ['submitted', 'tradeoff', 'teamwork'],
      },
      sunrisePoster: {
        title: '没看见立起来的易拉宝',
        text: '天快亮的时候，你终于排出了满意的易拉宝，作业成绩也相当不错。展示那天你困得睁不开眼，至今不知道自己精心做的易拉宝立起来是什么样子。',
        collectible: '晨光里的版面', mark: '晨', theme: 'amber',
        achievements: ['submitted', 'nightOwl'],
      },
      ripPoster: {
        title: '奶蛙，R.I.P.',
        text: '奶蛙熬倒在了最后一版易拉宝前。组员们用你留下的版面完成展示，还拿了优异的成绩。值得一提的是，这次小组作业占课程总评的 18%。',
        collectible: '最后一版易拉宝', mark: '碑', theme: 'plum', hidden: true,
        achievements: ['submitted', 'nightOwl', 'exitGrace'],
      },
      scanCode: {
        title: '扫完码就玩起来了',
        text: '易拉宝有些潦草，好在游戏够出彩，成绩也令人满意。展示时大多数同学扫完二维码就低头玩。想起昨夜你为了对齐两个图标纠结了半小时，忽然有点想笑。',
        collectible: '被扫开的二维码', mark: '码', theme: 'blue',
        achievements: ['submitted', 'nightOwl', 'tradeoff'],
      },
      threeStyles: {
        title: '三种风格拼在一起',
        text: '大家一起赶在 DDL 前交了一张风格略显混乱的易拉宝，成绩还不错。收拾东西时，文案组同学嘀咕：“早知道排版这么麻烦，当初就少写点了。”巧了，你这几天也这么想。',
        collectible: '拼贴海报', mark: '拼', theme: 'rose',
        achievements: ['submitted', 'teamwork'],
      },
      threeAm: {
        title: '省下来的一个晚上',
        text: '不到一小时，AI 帮你排出了一张比预想还精美的易拉宝，作业也拿到了不错的成绩。你心满意足地打开手机。等再抬头看时间，已经是凌晨三点。',
        collectible: '凌晨的手机', mark: '屏', theme: 'blue',
        achievements: ['submitted', 'aiEinstein'],
      },
      garbledText: {
        title: '图好看，字得重排',
        text: 'AI 很懂你的审美，只是没弄对版面上的汉字。几经折腾，你只好亲手把文字一句句换掉。作业成绩中规中矩，你到底还是熬了个大夜。',
        collectible: '手工校对栏', mark: '校', theme: 'amber', hidden: true,
        achievements: ['submitted', 'nightOwl', 'aiEinstein', 'aiBlunder'],
      },
      phantomSource: {
        title: '找不到的参考文献',
        text: 'AI 的版面很精美，还附了几篇参考文献。展示时有同学想找原文，你们一起查了十几分钟，最后是 AI 先承认文章是它编的。至于这次成绩，就没那么精美了。',
        collectible: '不存在的引用', mark: '引', theme: 'plum', hidden: true,
        achievements: ['submitted', 'aiEinstein', 'aiBlunder'],
      },
    },
  };
})();
