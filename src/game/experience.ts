import type { RoleId, SceneId } from './data'

export interface SceneDetail {
  image: string
  time: string
  atmosphere: string
  observation: string
  observationPoint: { x: number; y: number; label: string }
}

export const sceneDetails: Record<SceneId, SceneDetail> = {
  print: {
    image: './images/print-room.webp', time: '00:10', atmosphere: '油墨没有散，门内的空气像凝固了一样。',
    observation: '风撞着窗框，走廊里有一串脚步由远及近，又慢慢消失。油印机的木件偶尔轻响，像这个夜晚迟迟没有说出口的话。',
    observationPoint: { x: 82, y: 19, label: '聆听 · 窗外与走廊' },
  },
  clinic: {
    image: './images/clinic.webp', time: '00:35', atmosphere: '药水味很淡，纱布还留着被攥紧过的褶皱。',
    observation: '走廊的脚步停在门外，又继续走远。纱布被轻轻展开，瓷杯碰出细小的声响。你想到，救人的人也有自己的牵挂。',
    observationPoint: { x: 84, y: 22, label: '聆听 · 走廊与诊室' },
  },
  classroom: {
    image: './images/classroom.webp', time: '01:00', atmosphere: '课桌保持着白天上课的样子，文章却把人分成了两派。',
    observation: '风从窗缝钻进来，纸页在课桌上翻动。远处有几个人放轻脚步走过，教室里的沉默因此显得更响。',
    observationPoint: { x: 23, y: 22, label: '聆听 · 窗台与课桌' },
  },
  office: {
    image: './images/office.webp', time: '01:40', atmosphere: '账页、私章与外衣，都把线索指向同一扇门。',
    observation: '摆钟一下一下走着，木门忽然轻响。你没有立刻抬头，只听着那声音沉下去，像有人把一句话重新咽了回去。',
    observationPoint: { x: 88, y: 24, label: '聆听 · 摆钟与木门' },
  },
  gate: {
    image: './images/gatehouse.webp', time: '03:00', atmosphere: '门里外只隔一层木板，长街却已经像在另一个世界。',
    observation: '风从门缝里挤进来，长街上有人结伴走过，远处传来车铃。门闩轻轻震动。你第一次认真想：天亮以后，谁还会在旧街角等你。',
    observationPoint: { x: 82, y: 44, label: '聆听 · 长街与校门' },
  },
  library: {
    image: './images/library.webp', time: '03:40', atmosphere: '旧书的纸张发脆，翻开时像一声很轻的叹息。',
    observation: '书页被慢慢翻过，旧木书架发出轻响，远处的钟声已经接近清晨。有些藏了许多年的话，直到此刻才被听见。',
    observationPoint: { x: 87, y: 25, label: '聆听 · 书页与清晨' },
  },
}

export const npcLocations: Record<RoleId, SceneId> = {
  chen: 'classroom', zhou: 'classroom', gu: 'print', lu: 'classroom', lin: 'clinic', shen: 'classroom',
}

export interface Hotspot { x: number; y: number; label: string }
export const hotspots: Record<string, Hotspot> = {
  A01: { x: 92, y: 61, label: '检查地面与伤者' },
  A02: { x: 89, y: 87, label: '查看翻倒的油灯' },
  A03: { x: 84, y: 53, label: '检查油印机接口' },
  A04: { x: 14, y: 48, label: '查看门闩凹槽' },
  A05: { x: 13, y: 67, label: '检查递纸窗下沿' },
  A06: { x: 80, y: 76, label: '查看药包与纱布' },
  A07: { x: 35, y: 86, label: '检查课桌暗格' },
  A08: { x: 58, y: 66, label: '读匿名文章底稿' },
  B01: { x: 64, y: 79, label: '查看部分名单抄件' },
  B02: { x: 45, y: 75, label: '查看门房收到的纸页' },
  B03: { x: 48, y: 68, label: '核对纸张收件记录' },
  B04: { x: 15, y: 39, label: '检查旧外衣袖口' },
  B05: { x: 88, y: 72, label: '检查棉线轴断口' },
  B06: { x: 27, y: 79, label: '翻看废纸柜草稿' },
  B07: { x: 85, y: 40, label: '查看教师随行登记' },
  B08: { x: 56, y: 81, label: '收拢六块油印蜡纸' },
  C01: { x: 73, y: 59, label: '打开吸墨纸柜' },
  C02: { x: 52, y: 72, label: '检查国文课本封皮' },
  C03: { x: 66, y: 85, label: '抽出六页真名单' },
  C04: { x: 82, y: 79, label: '读未写完的信' },
  C05: { x: 14, y: 49, label: '查找旧信夹抄录' },
  C06: { x: 91, y: 77, label: '翻开私人记事册' },
  C07: { x: 34, y: 83, label: '打开收件回执袋' },
  C08: { x: 25, y: 54, label: '比对门闩痕迹' },
}

export interface MemoryChoice { label: string; response: string }
export interface RoleMemory { act: number; title: string; text: string; choices: [MemoryChoice, MemoryChoice] }

export const roleMemories: Record<RoleId, RoleMemory[]> = {
  chen: [
    { act: 1, title: '那句“不配教书”', text: '你想起自己摔门离开时，陆静川没有辩解。那时你把他的沉默当成心虚，如今每一种可能都让你难受。', choices: [
      { label: '承认自己骂错了人', response: '你把那句话记在自己的手记里。道歉不能让他回来，但你不想再躲开。' },
      { label: '先把愤怒放在证据之后', response: '你仍不完全原谅他的隐瞒，却决定不再用愤怒代替判断。' },
    ] },
    { act: 2, title: '名册与没有署名的学费', text: '你想起 21:40 自己按安全登记通知，亲手把六页名册交给周鹤年。当时你以为这是保护同学，如今必须重新看清这次交件。周慎之替你交学费的事也终于说了出来，你一直把接受帮助当成亏欠，也把朋友的沉默当成另一种轻视。', choices: [
      { label: '把感激与怀疑分开', response: '你可以感谢他，也可以追问名单。两件事不必互相抵销。' },
      { label: '告诉他以后不要再隐瞒', response: '你没有拒绝这段友情，只是不愿再用猜测维持它。' },
    ] },
    { act: 3, title: '旧街角的人力车', text: '你想起父亲收车后总会多等你一会儿。他不懂你的文章，却懂得在寒风里给你留一个座位。', choices: [
      { label: '天亮后先向父亲报平安', response: '勇敢不该以让爱你的人永远等待为代价。' },
      { label: '把父亲的等待带进长街', response: '你仍准备出发，但不再把受伤当成唯一的证明。' },
    ] },
  ],
  zhou: [
    { act: 1, title: '父亲换下的外衣', text: '你一遍遍告诉自己那只是油墨。可越是替父亲找解释，那片暗色就越清楚地留在记忆里。', choices: [
      { label: '承认自己看见了', response: '说出这句话并不会立刻让你勇敢，却让逃避少了一层。' },
      { label: '先去寻找能够印证的物证', response: '你仍害怕亲口指控父亲，但决定不再阻止别人接近真相。' },
    ] },
    { act: 2, title: '朋友与一笔学费', text: '你帮助陈行简，却一直没有告诉他。你以为不说便能保住他的自尊，没想到沉默也会伤人。', choices: [
      { label: '把资助与名单都坦白', response: '你不再挑选对自己有利的部分。朋友是否原谅，由他自己决定。' },
      { label: '先听完他的愤怒', response: '你没有急着解释好意，第一次允许朋友把话说完。' },
    ] },
    { act: 3, title: '证词末尾的名字', text: '你仍然爱父亲。正因为如此，签名比任何时候都更重。亲情没有消失，只是不能再替罪行让路。', choices: [
      { label: '签下自己的完整姓名', response: '名单是你交的，证词也是你交的。两件事都由你承担。' },
      { label: '把父亲的罪与自己的错分开写', response: '你不替父亲减刑，也不再用他的罪惩罚自己的一生。' },
    ] },
  ],
  gu: [
    { act: 1, title: '第二次回到印刷室', text: '你担心的是油灯，也是好不容易才有的安身之处。害怕让你少说了一段路，而那段路恰好有人经过。', choices: [
      { label: '承认自己回来过', response: '熟悉现场不等于杀人。你决定让事实替你说话。' },
      { label: '先确认目击时间再开口', response: '你仍说得缓慢，但不再删掉最重要的那一眼。' },
    ] },
    { act: 2, title: '东北车站', text: '清和的母亲把你推上车，自己留在站台下。你记住了她的背影，却让清和独自猜了许多年。', choices: [
      { label: '把那段记忆告诉清和', response: '你的记忆与她的记忆终于拼在一起。没有谁被简单遗忘。' },
      { label: '先让她读完母亲的家书', response: '你允许她用自己的节奏接近真相，不逼她立刻释怀。' },
    ] },
    { act: 3, title: '重新装好的摇柄', text: '这台机器印过告同学书，也沾过血。天亮以后，你想让它印一些不那么沉重的东西。', choices: [
      { label: '为流亡学生印识字课本', response: '第一页不印文章，只印每个人故乡的名字。' },
      { label: '把陆静川未讲完的话写下去', response: '你仍想念他，但不再只靠沉默纪念。' },
    ] },
  ],
  lu: [
    { act: 1, title: '没有写完的家书', text: '你怨父亲把母亲留在东北，也怨他从不解释。哥哥一直在那里照顾母亲，可你仍想知道父亲为什么从来不肯把话说清楚。他的死亡没有自动回答这些问题。', choices: [
      { label: '允许自己仍然怨他', response: '理解不是原谅的替代品。你可以知道真相，也可以继续难过。' },
      { label: '先听完别人记得的父母', response: '你愿意补全记忆，却不让任何人替你做结论。' },
    ] },
    { act: 2, title: '被剪断的电话线', text: '你只想阻止父亲再替校方传话。如今你知道伤是当场致命的，却仍无法轻易放下自己的那一剪刀。', choices: [
      { label: '承认剪线，但不包揽杀人的罪', response: '该你的责任你认，不该你的罪也不能全压在你身上。' },
      { label: '把电话线的事告诉林素秋', response: '你不再独自计算自己有罪多少，而让医学记录说明事实。' },
    ] },
    { act: 3, title: '封皮起层的课本', text: '父亲把信写在“等雪停以后”。可雪还没有停，他已经不能再把后面的故事讲完。', choices: [
      { label: '带着课本走向长街', response: '你没有释怀一切，只决定不再让沉默传给下一代人。' },
      { label: '把课本留给后来的学生', response: '第一课不是原谅，而是把记得的事情准确写下来。' },
    ] },
  ],
  lin: [
    { act: 1, title: '22:40 的纱布', text: '你记得陆静川意识清楚，也记得父亲问你学生会不会上街。两个记忆把你夹在中间。', choices: [
      { label: '先把伤情记录写准确', response: '你只能证明亲手看见的事，但准确本身就是一种保护。' },
      { label: '主动交代父亲问过什么', response: '你不替父亲定罪，也不再替他删去问题。' },
    ] },
    { act: 2, title: '抄来的布控安排', text: '你以为透露几个路口就能同时保住朋友和父亲。可保护若总由一个人替别人决定，也会变成伤害。', choices: [
      { label: '把危险告诉需要避开的人', response: '路口和时间该说，学生姓名不该说。你终于分清两者的边界。' },
      { label: '向陈行简承认自己的决定', response: '你不再用“为了你好”要求朋友理解一切。' },
    ] },
    { act: 3, title: '父亲递来的棉衣', text: '天亮时，父亲没有问你去哪里，只把棉衣递过来。你认得他的担心，也认得自己必须走的路。', choices: [
      { label: '接下棉衣，但不跟他回家', response: '认他，不等于听他的。你们终于不再假装彼此一无所知。' },
      { label: '把真实想法完整告诉父亲', response: '你仍然害怕，却不打算等到不害怕时才开口。' },
    ] },
  ],
  shen: [
    { act: 1, title: '匿名文章的校对符号', text: '你写文章时只觉得痛快。清和替你承受目光时，你却连一句“是我写的”都没有说。', choices: [
      { label: '承认文章与删改都出自自己', response: '批评一个人不是错，逃避文字的后果才是你必须承担的部分。' },
      { label: '先向清和道歉', response: '她是否原谅由她决定。你至少不再替她回答。' },
    ] },
    { act: 2, title: '那张约人纸条', text: '你以为自己送去的是重新商谈的机会。你把他带回了印刷室；纸条送达以后，那里究竟发生了什么，你还不知道。', choices: [
      { label: '把送纸条的时间写进报道', response: '你不把自己写成无辜旁观者，也不把无心之失写成蓄意杀人。' },
      { label: '先向众人还原经过', response: '报道可以稍后写，活着的人需要先知道这一夜发生了什么。' },
    ] },
    { act: 3, title: '《天明以前》的最后一个字', text: '这篇报道不该有圣人，也不该有供人发泄的懦夫。最重要的是，不能再让学生姓名替真相付代价。', choices: [
      { label: '写下自己的责任，隐去学生姓名', response: '这一次，你没有把任何人写得更好，包括你自己。' },
      { label: '请清和亲自读一遍再付印', response: '她只指出一个日期写错了。你改正，她把报纸折好收了起来。' },
    ] },
  ],
}
