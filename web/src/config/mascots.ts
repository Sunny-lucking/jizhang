export type MascotId = 'coin' | 'pig' | 'book' | 'cat' | 'ticket' | 'calc' | 'dino' | 'cloud' | 'none';
export type MascotArtId = Exclude<MascotId, 'none'>;
export type MascotState =
  | 'idle'
  | 'happy'
  | 'sad'
  | 'poke'
  | 'walk'
  | 'sleep'
  | 'upgrade'
  | 'flip'
  | 'wave'
  | 'eat'
  | 'star'
  | 'dance'
  | 'peek';

export interface MascotAction {
  id: MascotState;
  label: string;
  hint: string;
  ms: number;
}

/** 13 个动作（与概念预览一致），ms 适当延长以看清完整动作与台词 */
export const MASCOT_ACTIONS: MascotAction[] = [
  { id: 'idle', label: '待机', hint: '呼吸 + 眨眼', ms: 0 },
  { id: 'happy', label: '开心', hint: '记账成功', ms: 4200 },
  { id: 'sad', label: '难过', hint: '超预算', ms: 4800 },
  { id: 'poke', label: '被戳', hint: '点击互动', ms: 1200 },
  { id: 'walk', label: '蹦跶巡游', hint: '左右小跳步', ms: 3800 },
  { id: 'sleep', label: '打瞌睡', hint: '闲置 20s', ms: 5400 },
  { id: 'upgrade', label: '达成升级', hint: '皇冠 + 彩带', ms: 4600 },
  { id: 'flip', label: '金币翻转', hint: '3D 翻一圈', ms: 3800 },
  { id: 'wave', label: '挥手', hint: '打招呼', ms: 3200 },
  { id: 'eat', label: '吃金币', hint: '接住金币', ms: 4600 },
  { id: 'star', label: '星星眼', hint: '夸夸', ms: 3800 },
  { id: 'dance', label: '摇摆跳舞', hint: '♪♫', ms: 4600 },
  { id: 'peek', label: '探头张望', hint: '下拉刷新', ms: 4800 },
];

/** 新增动作的通用台词（happy/sad/poke 仍用角色专属） */
export const ACTION_LINES: Partial<Record<MascotState, string[]>> = {
  walk: ['溜达一圈，看看今天记了几笔～', '巡游中！别偷偷超支哦～'],
  sleep: ['呼…记账也要劳逸结合…', 'Zzz…等我睡醒再记～'],
  upgrade: ['叮！达成小目标，给你加冕～', '哇！升级啦，继续加油！'],
  flip: ['看我翻个跟头～', '金币转一圈，好运来一圈！'],
  wave: ['嗨～今天也一起记账吧！', '招招手，欢迎回来～'],
  eat: ['啊呜！这枚金币我收下啦～', '嚼嚼嚼，攒钱真开心！'],
  star: ['哇，你也太棒了吧！✨', '每一笔都记得这么认真，夸夸！'],
  dance: ['记完账，跳支庆祝舞～', '♪ 哒哒哒，今天也是理财小能手 ♫'],
  peek: ['咦？有新的动态冒出来啦～', '探头看看，刷新了没？'],
};

export interface MascotInfo {
  id: MascotArtId;
  name: string;
  role: string;
  desc: string;
  colors: string[];
  hello: string;
  happy: string;
  sad: string;
  lines: string[];
}

export const MASCOTS: MascotInfo[] = [
  {
    id: 'coin',
    name: '小金',
    role: '小金币精灵',
    desc: '从 ¥ 金币里蹦出来的圆滚滚，和「已记下」的金币动效一脉相承。',
    colors: ['#ffc93c', '#ff2b4e', '#fff6da'],
    hello: '今天也要好好记账哦～',
    happy: '又记下一笔，真棒！',
    sad: '呜…这个月花超了',
    lines: ['别挠啦，我要记账！', '摸摸头，今天也很有精神～', '每一笔我都替你记着呢！'],
  },
  {
    id: 'pig',
    name: '阿满',
    role: '存钱罐小猪',
    desc: '头顶投币口的粉红小猪，记一笔时小金币会咕咚掉进肚子里。',
    colors: ['#ffb3c1', '#ff8fa8', '#ffc93c'],
    hello: '把零钱交给我存好吧～',
    happy: '叮咚！又存进一枚金币～',
    sad: '呜…这个月要勒紧裤带啦',
    lines: ['哼哼，好舒服～', '再摸我就要打呼噜了！', '存得住，才花得安心～'],
  },
  {
    id: 'book',
    name: '本本',
    role: '账本小怪兽',
    desc: '红色账本拟人化：金色线圈当呆毛、书签当尾巴，就是小账本本尊。',
    colors: ['#ff2b4e', '#ffc93c', '#fff8ea'],
    hello: '翻开新的一页吧～',
    happy: '唰啦！又记好一页～',
    sad: '哎呀，这页写超支了…',
    lines: ['别撕我，我还没记完呢！', '每一页都好好收着哦～', '书签别拽掉啦！'],
  },
  {
    id: 'cat',
    name: '元宝',
    role: '招财猫',
    desc: '奶白招财猫，红项圈金铃铛，抱着 ¥ 金币替你招财进宝。',
    colors: ['#fffaf0', '#ff2b4e', '#ffc93c'],
    hello: '喵～今天也来招招财！',
    happy: '叮当！财气又来啦～',
    sad: '喵呜…钱袋有点扁了',
    lines: ['喵～摸头要收费的！', '招财爪只给认真记账的人～', '再挠就咬你口袋咯！'],
  },
  {
    id: 'ticket',
    name: '票票',
    role: '小票卷',
    desc: '顶部卷轴、锯齿边、明细小字，每记一笔就「吐」出一张盖好章的小票。',
    colors: ['#fffef9', '#e2caa8', '#ff2b4e'],
    hello: '叮～消费明细已打印！',
    happy: '又一张小票，记下啦～',
    sad: '哎呀，这张有点超支…',
    lines: ['别扯啦，会撕破的！', '我可记着每一笔哦～', '再摸就多打一行小字！'],
  },
  {
    id: 'calc',
    name: '阿算',
    role: '计算器小精灵',
    desc: '薄荷绿计算器，LCD 屏就是表情，记账成功会滚出「+¥ 记下」。',
    colors: ['#8be0c3', '#28574d', '#fff9ec'],
    hello: '要算算今天花了多少吗？',
    happy: '滴！+1 笔，算得清清楚楚～',
    sad: '滴…余额告急，算不过来啦',
    lines: ['别按我，会按错数的！', '四舍五入一下就好嘛～', '再戳就要报税咯！'],
  },
  {
    id: 'dino',
    name: '兜兜',
    role: '零钱包小恐龙',
    desc: '肚皮是金色拉链零钱包，记一笔时金币从空中掉进钱包、尾巴快摇。',
    colors: ['#9bdc78', '#fff6df', '#ffc93c'],
    hello: '把零钱交给我兜着吧～',
    happy: '咕咚！金币收好啦～',
    sad: '肚肚撑得要拉不开啦…',
    lines: ['别挠肚皮，拉链会开！', '我的口袋可能装了～', '再戳要摇尾巴咯！'],
  },
  {
    id: 'cloud',
    name: '绵绵',
    role: '云朵储蓄罐',
    desc: '软绵绵的云朵，记一笔就撒金币雨，超预算则变成乌云下小雨。',
    colors: ['#ffffff', '#a9d2f2', '#ffc93c'],
    hello: '今天的心情是晴转小金币～',
    happy: '哗啦～下了一场金币雨！',
    sad: '呜…变成乌云了，要下雨啦',
    lines: ['软乎乎的吧～', '再戳我就飘走咯！', '晴天记一笔，心情也晴～'],
  },
];

export const MASCOT_STORAGE_KEY = 'jz_mascot_id';
export const GAZE_STORAGE_KEY = 'jz_mascot_gaze';

export function loadMascotId(): MascotId {
  try {
    const saved = localStorage.getItem(MASCOT_STORAGE_KEY);
    if (saved === 'none' || MASCOTS.some((m) => m.id === saved)) return saved as MascotId;
  } catch {
    /* ignore */
  }
  return 'coin';
}

export function saveMascotId(id: MascotId): void {
  try {
    localStorage.setItem(MASCOT_STORAGE_KEY, id);
  } catch {
    /* ignore */
  }
}

export function loadGazeEnabled(): boolean {
  try {
    return localStorage.getItem(GAZE_STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

export function saveGazeEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(GAZE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    /* ignore */
  }
}
