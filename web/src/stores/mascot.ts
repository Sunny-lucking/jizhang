import { nextTick } from 'vue';
import { defineStore } from 'pinia';
import {
  ACTION_LINES,
  MASCOT_ACTIONS,
  MASCOTS,
  loadGazeEnabled,
  loadMascotId,
  saveGazeEnabled,
  saveMascotId,
  type MascotId,
  type MascotInfo,
  type MascotState,
} from '@/config/mascots';

let stateTimer: number | undefined;
let lineTimer: number | undefined;
let playSeq = 0;
let pokeIndex = 0;
let lineIndex = 0;

function durationOf(state: MascotState, fallback = 1800): number {
  return MASCOT_ACTIONS.find((a) => a.id === state)?.ms || fallback;
}

/** 首页吉祥物的选择、13 态动作机、视线跟随开关与气泡台词；偏好保存在 localStorage */
export const useMascotStore = defineStore('mascot', {
  state: () => ({
    selectedId: loadMascotId() as MascotId,
    state: 'idle' as MascotState,
    line: '',
    lineVisible: false,
    greeted: false,
    pickerOpen: false,
    gazeEnabled: loadGazeEnabled(),
  }),
  getters: {
    current(state): MascotInfo | undefined {
      return MASCOTS.find((m) => m.id === state.selectedId);
    },
  },
  actions: {
    select(id: MascotId) {
      this.selectedId = id;
      saveMascotId(id);
      this.pickerOpen = false;
      this.play('flip');
      const info = this.current;
      if (info) this.say(`我是${info.name}，${info.hello}`, 3600);
    },
    toggleGaze() {
      this.gazeEnabled = !this.gazeEnabled;
      saveGazeEnabled(this.gazeEnabled);
      if (!this.gazeEnabled) {
        document.documentElement.style.removeProperty('--look-x');
        document.documentElement.style.removeProperty('--look-y');
      }
    },
    /** 播放指定动作；先回 idle 并强制回流，保证连续触发同一动作也能重播 */
    async play(next: MascotState, ms = durationOf(next), line?: string, lineMs = 3600) {
      const seq = ++playSeq;
      window.clearTimeout(stateTimer);
      this.state = 'idle';
      if (line) this.say(line, lineMs);
      if (next === 'idle') return;
      await nextTick();
      if (seq !== playSeq) return;
      void document.body.offsetWidth;
      this.state = next;
      stateTimer = window.setTimeout(() => {
        if (seq === playSeq) this.state = 'idle';
      }, ms);
    },
    say(text: string, ms = 3600) {
      this.line = text;
      this.lineVisible = true;
      window.clearTimeout(lineTimer);
      lineTimer = window.setTimeout(() => {
        this.lineVisible = false;
      }, ms);
    },
    react(kind: 'happy' | 'sad' | 'hello' | 'wave' | 'peek' | 'walk' | 'sleep' | 'eat' | 'star' | 'upgrade' | 'dance' | 'flip') {
      const info = this.current;
      if (!info) return;
      if (kind === 'hello') {
        this.say(info.hello, 3600);
        return;
      }
      if (kind === 'happy') {
        void this.play('happy', 4200, info.happy, 4400);
        return;
      }
      if (kind === 'sad') {
        void this.play('sad', 4800, info.sad, 5000);
        return;
      }
      const lines = ACTION_LINES[kind];
      const text = lines ? lines[lineIndex++ % lines.length] : info.hello;
      void this.play(kind, durationOf(kind, 3600), text, 3800);
    },
    /** 选择面板里的动作点播 */
    preview(state: MascotState) {
      const info = this.current;
      if (!info) return;
      if (state === 'idle') {
        void this.play('idle', 0, '休息一下，随时待命～', 1800);
      } else if (state === 'happy') {
        this.react('happy');
      } else if (state === 'sad') {
        this.react('sad');
      } else if (state === 'poke') {
        this.poke();
      } else {
        this.react(state);
      }
    },
    poke() {
      const info = this.current;
      if (!info) return;
      void this.play('poke', 1200, info.lines[pokeIndex++ % info.lines.length], 3000);
    },
    greet() {
      if (this.greeted) return;
      this.greeted = true;
      if (this.current) window.setTimeout(() => this.react('wave'), 900);
    },
    reset() {
      playSeq++;
      window.clearTimeout(stateTimer);
      window.clearTimeout(lineTimer);
      this.state = 'idle';
      this.line = '';
      this.lineVisible = false;
      this.greeted = false;
      this.pickerOpen = false;
    },
  },
});
