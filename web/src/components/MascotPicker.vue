<script setup lang="ts">
import { MASCOT_ACTIONS, MASCOTS } from '@/config/mascots';
import MascotCharacter from '@/components/MascotCharacter.vue';
import { useMascotStore } from '@/stores/mascot';

const masc = useMascotStore();

function close() {
  masc.pickerOpen = false;
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="masc.pickerOpen" class="overlay" @click.self="close">
        <section class="sheet picker-sheet" role="dialog" aria-modal="true" aria-label="选择记账小伙伴">
          <div class="handle"></div>
          <div class="sheet-head">
            <span style="width: 32px"></span>
            <div class="sheet-title">选一个记账小伙伴</div>
            <button type="button" class="sheet-close" aria-label="关闭" @click="close">✕</button>
          </div>
          <div class="sheet-body">
            <p class="picker-sub">它会出现在首页陪你：记一笔、超预算、下拉刷新、闲置时都有不同反应，点一下还能互动。</p>
            <div class="picker-grid">
              <button
                v-for="m in MASCOTS"
                :key="m.id"
                type="button"
                class="pick-card"
                :class="{ on: masc.selectedId === m.id }"
                @click="masc.select(m.id)"
              >
                <span v-if="masc.selectedId === m.id" class="pick-check" aria-hidden="true">✓</span>
                <span class="pick-art"><MascotCharacter :kind="m.id" still /></span>
                <span class="pick-name">{{ m.name }}</span>
                <span class="pick-role">{{ m.role }}</span>
              </button>
              <button
                type="button"
                class="pick-card pick-none"
                :class="{ on: masc.selectedId === 'none' }"
                @click="masc.select('none')"
              >
                <span v-if="masc.selectedId === 'none'" class="pick-check" aria-hidden="true">✓</span>
                <span class="none-ico" aria-hidden="true">🙈</span>
                <span class="pick-name">不显示</span>
                <span class="pick-role">首页保持清爽</span>
              </button>
            </div>

            <div class="picker-controls">
              <div class="ctrl-head">
                <span class="ctrl-title">动作预览</span>
                <label class="gaze-toggle">
                  <input type="checkbox" :checked="masc.gazeEnabled" @change="masc.toggleGaze()" />
                  <span>视线跟随</span>
                </label>
              </div>
              <div class="preview-row">
                <div v-if="masc.current" class="preview-stage">
                  <MascotCharacter :kind="masc.current.id" :state="masc.state" />
                </div>
                <div v-else class="preview-stage preview-empty">选一个小伙伴来预览动作</div>
                <div class="act-grid">
                  <button
                    v-for="a in MASCOT_ACTIONS"
                    :key="a.id"
                    type="button"
                    class="act-btn"
                    :class="{ on: masc.state === a.id }"
                    :disabled="!masc.current"
                    @click="masc.preview(a.id)"
                  >
                    <span>{{ a.label }}</span>
                    <small>{{ a.hint }}</small>
                  </button>
                </div>
              </div>
            </div>
            <p class="picker-tip">选择与视线跟随开关保存在这台设备上，随时可以在「我的」里更换。</p>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.picker-sheet { width: min(620px, 100%); }
.picker-sub { font-size: 12.5px; line-height: 1.6; color: #8d7a63; margin: 2px 2px 14px; }
.picker-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
@media (min-width: 620px) { .picker-grid { grid-template-columns: repeat(3, 1fr); } }
.pick-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 6px 12px;
  border-radius: 18px;
  border: 1.5px solid #f0e1cd;
  background: linear-gradient(160deg, #fffdf9, #fff5e8);
  cursor: pointer;
  font-family: inherit;
  transition: transform .15s ease, border-color .15s ease, box-shadow .15s ease;
  -webkit-tap-highlight-color: transparent;
}
.pick-card:hover { transform: translateY(-2px); box-shadow: 0 8px 18px rgba(180, 130, 70, .12); }
.pick-card:active { transform: translateY(1px) scale(.98); }
.pick-card.on {
  border-color: #ff2b4e;
  background: linear-gradient(160deg, #fff7f8, #fff0f1);
  box-shadow: 0 0 0 3px rgba(255, 43, 78, .1);
}
.pick-check {
  position: absolute;
  right: 8px;
  top: 8px;
  width: 19px;
  height: 19px;
  border-radius: 50%;
  background: #ff2b4e;
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  display: grid;
  place-items: center;
}
.pick-art { width: 76px; height: 76px; display: grid; place-items: center; pointer-events: none; }
.pick-art :deep(.mascot-art) { width: 76px; }
.pick-name { margin-top: 4px; font-size: 13.5px; font-weight: 800; color: #3d2c1a; }
.pick-role { margin-top: 2px; font-size: 10.5px; color: #a08a72; }
.pick-none { justify-content: center; }
.none-ico { font-size: 32px; line-height: 76px; }

.picker-controls {
  margin-top: 14px;
  padding: 12px;
  border-radius: 18px;
  background: #fffaf2;
  border: 1px solid #f2e4cf;
}
.ctrl-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.ctrl-title { font-size: 13px; font-weight: 800; color: #6b4d2b; }
.gaze-toggle {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12px; font-weight: 700; color: #8d6b45; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.gaze-toggle input { width: 15px; height: 15px; accent-color: #ff2b4e; cursor: pointer; }
.preview-row { display: flex; gap: 12px; align-items: stretch; }
.preview-stage {
  width: 108px;
  flex: none;
  min-height: 108px;
  border-radius: 14px;
  background: linear-gradient(155deg, #fff6e6, #ffebd6);
  border: 1px solid #f5dfc2;
  display: grid;
  place-items: center;
}
.preview-stage :deep(.mascot-art) { width: 96px; }
.preview-empty { font-size: 11px; text-align: center; padding: 8px; color: #a88e73; line-height: 1.5; }
.act-grid { flex: 1; display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; align-content: start; }
.act-btn {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 40px; padding: 4px 3px;
  font-family: inherit;
  border-radius: 10px; border: 1px solid #eddcc2;
  background: #fff; color: #6b5236; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: transform .12s ease, border-color .12s ease, background .12s ease;
}
.act-btn:hover:not(:disabled) { border-color: #f2b96b; background: #fff9ef; }
.act-btn:active:not(:disabled) { transform: scale(.96); }
.act-btn.on { border-color: #ff2b4e; background: #fff0f2; color: #d51f43; }
.act-btn:disabled { opacity: .45; cursor: not-allowed; }
.act-btn span { font-size: 11.5px; font-weight: 800; line-height: 1.2; }
.act-btn small { font-size: 9.5px; color: #a99378; line-height: 1.3; margin-top: 2px; }
.act-btn.on small { color: #d96b80; }
@media (max-width: 460px) {
  .preview-row { flex-direction: column; }
  .preview-stage { width: 100%; min-height: 96px; }
  .act-grid { grid-template-columns: repeat(4, 1fr); }
}
.picker-tip { margin-top: 14px; text-align: center; font-size: 11.5px; color: #a4907a; }
</style>
