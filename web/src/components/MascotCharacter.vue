<script setup lang="ts">
import type { MascotArtId, MascotState } from '@/config/mascots';

withDefaults(defineProps<{
  kind: MascotArtId;
  state?: MascotState;
  /** 选择器缩略图用：停止呼吸等循环动画 */
  still?: boolean;
}>(), { state: 'idle', still: false });

const emit = defineEmits<{ poke: [] }>();

const CLASS_OF: Record<MascotArtId, string> = {
  coin: 'm-coin',
  pig: 'c-pig',
  book: 'c-book',
  cat: 'c-cat',
  ticket: 'tt',
  calc: 'ac',
  dino: 'dn',
  cloud: 'cl',
};
</script>

<template>
  <div
    class="mascot-art"
    :class="[CLASS_OF[kind], `is-${state}`, { 'is-still': still }]"
    role="button"
    tabindex="0"
    aria-label="戳一戳小伙伴"
    @click="emit('poke')"
    @keydown.enter.prevent="emit('poke')"
    @keydown.space.prevent="emit('poke')"
  >
      <template v-if="kind === 'coin'">
  <svg viewBox="0 0 200 214" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <defs>
                <radialGradient id="coinGrad" cx="38%" cy="28%" r="78%">
                  <stop offset="0%" stop-color="#ffe680"/>
                  <stop offset="52%" stop-color="#ffc93c"/>
                  <stop offset="100%" stop-color="#f0a123"/>
                </radialGradient>
                <linearGradient id="bellyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#fff6da"/>
                  <stop offset="100%" stop-color="#ffe6ab"/>
                </linearGradient>
              </defs>
  
              <!-- 地面阴影 -->
              <ellipse cx="100" cy="199" rx="46" ry="8" fill="#e7b84b" opacity=".34"/>
  
              <g class="m-jump">
                <g class="m-bob">
  
                  <!-- 小脚 -->
                  <ellipse cx="78" cy="185" rx="13" ry="8" fill="#f0a031" stroke="#b56a0a" stroke-width="4"/>
                  <ellipse cx="122" cy="185" rx="13" ry="8" fill="#f0a031" stroke="#b56a0a" stroke-width="4"/>
  
                  <!-- 小手（后半被身体盖住） -->
                  <ellipse cx="41" cy="127" rx="11" ry="13.5" fill="#ffc93c" stroke="#b56a0a" stroke-width="4"/>
                  <ellipse cx="159" cy="127" rx="11" ry="13.5" fill="#ffc93c" stroke="#b56a0a" stroke-width="4"/>
  
                  <!-- 身体：金币 -->
                  <circle cx="100" cy="118" r="58" fill="url(#coinGrad)" stroke="#b56a0a" stroke-width="5"/>
                  <circle cx="100" cy="118" r="48.5" fill="none" stroke="#ffe387" stroke-width="3" opacity=".9"/>
                  <!-- 额头高光 -->
                  <path d="M61 92 Q71 71 93 65" fill="none" stroke="#fff7dc" stroke-width="6.5" stroke-linecap="round" opacity=".85"/>
  
                  <!-- 腮红 -->
                  <ellipse cx="57" cy="122" rx="9.5" ry="5.6" fill="#ff8f9e" opacity=".62"/>
                  <ellipse cx="143" cy="122" rx="9.5" ry="5.6" fill="#ff8f9e" opacity=".62"/>
  
                  <!-- 正常眼睛 -->
                  <g class="eyes-open">
                    <g class="eye">
                      <ellipse cx="81" cy="104" rx="13.5" ry="15.5" fill="#fffdf5" stroke="#b56a0a" stroke-width="3.5"/>
                      <g class="pupil look-eye">
                        <ellipse cx="82.5" cy="105" rx="6.6" ry="7.6" fill="#4a2c0a"/>
                        <circle cx="85" cy="101.6" r="2.3" fill="#fff"/>
                      </g>
                    </g>
                    <g class="eye">
                      <ellipse cx="119" cy="104" rx="13.5" ry="15.5" fill="#fffdf5" stroke="#b56a0a" stroke-width="3.5"/>
                      <g class="pupil look-eye">
                        <ellipse cx="120.5" cy="105" rx="6.6" ry="7.6" fill="#4a2c0a"/>
                        <circle cx="123" cy="101.6" r="2.3" fill="#fff"/>
                      </g>
                    </g>
                  </g>
  
                  <!-- 开心笑眼 ^ ^ -->
                  <g class="eyes-happy">
                    <path d="M75 107 Q82 97 89 107" fill="none" stroke="#5a3305" stroke-width="4.5" stroke-linecap="round"/>
                    <path d="M111 107 Q118 97 125 107" fill="none" stroke="#5a3305" stroke-width="4.5" stroke-linecap="round"/>
                  </g>
  
                  <!-- 难过 > < 眼 -->
                  <g class="eyes-sad">
                    <path d="M94 98 L78 104 L94 110" fill="none" stroke="#5a3305" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M106 98 L122 104 L106 110" fill="none" stroke="#5a3305" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
                  </g>
  
                  <!-- 嘴巴 -->
                  <path class="mouth-smile" d="M90 126 Q100 135 110 126" fill="none" stroke="#8a4b00" stroke-width="4" stroke-linecap="round"/>
                  <g class="mouth-open">
                    <path d="M88 124 Q100 150 112 124 Z" fill="#ff6b81" stroke="#8a4b00" stroke-width="3.5" stroke-linejoin="round"/>
                    <path d="M94 136 Q100 140 106 136" fill="none" stroke="#ffbdc8" stroke-width="3" stroke-linecap="round"/>
                  </g>
                  <path class="mouth-sad" d="M90 133 Q100 125 110 133" fill="none" stroke="#8a4b00" stroke-width="4" stroke-linecap="round"/>
  
                  <!-- 肚皮 ¥ 徽章 -->
                  <circle cx="100" cy="158" r="10.5" fill="url(#bellyGrad)" stroke="#d98f1c" stroke-width="3"/>
                  <text x="100" y="162.5" text-anchor="middle" font-size="13.5" font-weight="800" fill="#b56a0a" font-family="system-ui, sans-serif">¥</text>
  
                  <!-- 汗滴（难过时） -->
                  <g class="sweat">
                    <path d="M153 60 Q161 74 153 82 Q145 74 153 60 Z" fill="#6ec6ff" opacity=".95"/>
                    <ellipse cx="150.5" cy="73" rx="2" ry="2.6" fill="#fff" opacity=".7"/>
                  </g>
  
                  <!-- 星星（开心时） -->
                  <g class="sparkles">
                    <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(36 66)" fill="#ffc93c"/>
                    <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(167 56) scale(1.15)" fill="#ffb020"/>
                    <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(24 110) scale(.72)" fill="#ffd977"/>
                    <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(176 104) scale(.85)" fill="#ffc93c"/>
                    <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(150 22) scale(.7)" fill="#ff7a8f"/>
                  </g>
  
                  <!-- 爱心（被戳时） -->
                  <g class="hearts">
                    <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(148 62) scale(1.45)" fill="#ff5c7a"/>
                    <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(34 92) scale(1.05)" fill="#ff8fa2"/>
                    <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(170 126) scale(.9)" fill="#ff5c7a"/>
                  </g>
  
                </g>
              </g>
            </svg>
      </template>
      <template v-if="kind === 'pig'">
  <svg class="char-svg" viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <defs>
                <radialGradient id="pgBody" cx="38%" cy="28%" r="80%">
                  <stop offset="0%" stop-color="#ffd0da"/>
                  <stop offset="55%" stop-color="#ffa8bc"/>
                  <stop offset="100%" stop-color="#f5859f"/>
                </radialGradient>
                <radialGradient id="pgCoinGrad" cx="38%" cy="30%" r="75%">
                  <stop offset="0%" stop-color="#ffe680"/>
                  <stop offset="100%" stop-color="#f0a123"/>
                </radialGradient>
              </defs>
  
              <ellipse cx="110" cy="187" rx="58" ry="10" fill="#e59bb0" opacity=".4"/>
  
              <g class="pg-jump">
                <g class="pg-bob">
                  <!-- 尾巴 -->
                  <g class="pg-tail">
                    <path d="M174 126 q22 2 22 -15 q0 -15 -15 -13 q-11 2 -9 12" fill="none" stroke="#c9506c" stroke-width="12" stroke-linecap="round"/>
                    <path d="M174 126 q22 2 22 -15 q0 -15 -15 -13 q-11 2 -9 12" fill="none" stroke="#ff9bb0" stroke-width="6" stroke-linecap="round"/>
                  </g>
                  <!-- 耳朵 -->
                  <g class="pg-ear pg-ear-l">
                    <path d="M63 78 L48 30 Q46 23 54 27 L94 52 Z" fill="#ffb3c1" stroke="#c9506c" stroke-width="5" stroke-linejoin="round"/>
                    <path d="M65 65 L57 40 L82 55 Z" fill="#ff829d"/>
                  </g>
                  <g class="pg-ear pg-ear-r">
                    <path d="M157 78 L172 30 Q174 23 166 27 L126 52 Z" fill="#ffb3c1" stroke="#c9506c" stroke-width="5" stroke-linejoin="round"/>
                    <path d="M155 65 L163 40 L138 55 Z" fill="#ff829d"/>
                  </g>
                  <!-- 脚 -->
                  <rect x="68" y="164" width="36" height="22" rx="11" fill="#f27f9d" stroke="#c9506c" stroke-width="5"/>
                  <rect x="116" y="164" width="36" height="22" rx="11" fill="#f27f9d" stroke="#c9506c" stroke-width="5"/>
                  <!-- 身体 -->
                  <ellipse cx="110" cy="114" rx="70" ry="60" fill="url(#pgBody)" stroke="#c9506c" stroke-width="5"/>
                  <ellipse cx="90" cy="88" rx="24" ry="13" fill="#ffffff" opacity=".32" transform="rotate(-18 90 88)"/>
                  <!-- 投币口 -->
                  <rect x="88" y="55" width="44" height="9" rx="4.5" fill="#8f3b52"/>
                  <rect x="93" y="57" width="34" height="2.2" rx="1.1" fill="#c76b83" opacity=".7"/>
                  <!-- 腮红 -->
                  <ellipse cx="60" cy="124" rx="11" ry="7" fill="#ff5c86" opacity=".48"/>
                  <ellipse cx="160" cy="124" rx="11" ry="7" fill="#ff5c86" opacity=".48"/>
                  <!-- 正常眼 -->
                  <g class="pg-eyes-open">
                    <g class="pg-eye">
                      <ellipse cx="84" cy="100" rx="12.5" ry="14.5" fill="#fffdf7" stroke="#c9506c" stroke-width="3.5"/>
                      <g class="look-eye">
                        <ellipse cx="86" cy="102" rx="6.2" ry="7.6" fill="#3a2430"/>
                        <circle cx="88.2" cy="98.6" r="2.2" fill="#fff"/>
                      </g>
                    </g>
                    <g class="pg-eye">
                      <ellipse cx="136" cy="100" rx="12.5" ry="14.5" fill="#fffdf7" stroke="#c9506c" stroke-width="3.5"/>
                      <g class="look-eye">
                        <ellipse cx="138" cy="102" rx="6.2" ry="7.6" fill="#3a2430"/>
                        <circle cx="140.2" cy="98.6" r="2.2" fill="#fff"/>
                      </g>
                    </g>
                  </g>
                  <!-- 笑眼 -->
                  <g class="pg-eyes-happy">
                    <path d="M72 103 Q82 92 92 103" fill="none" stroke="#6b2a3a" stroke-width="4.8" stroke-linecap="round"/>
                    <path d="M128 103 Q138 92 148 103" fill="none" stroke="#6b2a3a" stroke-width="4.8" stroke-linecap="round"/>
                  </g>
                  <!-- 难过眼 -->
                  <g class="pg-eyes-sad">
                    <path d="M92 96 L78 102 L92 108" fill="none" stroke="#6b2a3a" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M128 96 L142 102 L128 108" fill="none" stroke="#6b2a3a" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
                  </g>
                  <!-- 猪鼻 -->
                  <ellipse cx="110" cy="131" rx="26" ry="18" fill="#ffd3dc" stroke="#c9506c" stroke-width="4.5"/>
                  <ellipse cx="101" cy="131" rx="3.5" ry="6" fill="#b85570"/>
                  <ellipse cx="119" cy="131" rx="3.5" ry="6" fill="#b85570"/>
                  <!-- 嘴巴 -->
                  <path class="pg-mouth-smile" d="M101 155 Q110 162 119 155" fill="none" stroke="#8f3b52" stroke-width="3.6" stroke-linecap="round"/>
                  <g class="pg-mouth-open">
                    <path d="M98 154 Q110 169 122 154 Z" fill="#ff6b81" stroke="#8f3b52" stroke-width="3.5" stroke-linejoin="round"/>
                    <path d="M103 161 Q110 165 117 161" fill="none" stroke="#ffbdc8" stroke-width="2.8" stroke-linecap="round"/>
                  </g>
                  <path class="pg-mouth-sad" d="M101 161 Q110 153 119 161" fill="none" stroke="#8f3b52" stroke-width="3.6" stroke-linecap="round"/>
                  <!-- 小手 -->
                  <ellipse class="pg-arm pg-arm-l" cx="64" cy="148" rx="10" ry="7.5" fill="#f9a6ba" stroke="#c9506c" stroke-width="4"/>
                  <ellipse class="pg-arm pg-arm-r" cx="156" cy="148" rx="10" ry="7.5" fill="#f9a6ba" stroke="#c9506c" stroke-width="4"/>
                </g>
              </g>
  
              <!-- 金币 -->
              <g transform="translate(110 16)">
                <g class="pg-coin">
                  <circle r="12" fill="url(#pgCoinGrad)" stroke="#b57a12" stroke-width="3"/>
                  <text x="0" y="4.2" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12.5" font-weight="800" fill="#b57a12">¥</text>
                </g>
              </g>
  
              <!-- 眼泪 -->
              <g class="pg-tear">
                <path d="M150 112 Q157 124 150 131 Q143 124 150 112 Z" fill="#6ec6ff"/>
              </g>
  
              <!-- 星星 -->
              <g class="pg-sparkles">
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(36 70)" fill="#ffc93c"/>
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(184 48) scale(1.05)" fill="#ffb020"/>
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(26 112) scale(.72)" fill="#ffd977"/>
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(170 92) scale(.82)" fill="#ffc93c"/>
              </g>
  
              <!-- 爱心 -->
              <g class="pg-hearts">
                <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(42 64) scale(1.5)" fill="#ff5c7a"/>
                <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(174 54) scale(1.1)" fill="#ff8fa2"/>
                <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(160 24) scale(.9)" fill="#ff5c7a"/>
              </g>
            </svg>
      </template>
      <template v-if="kind === 'book'">
  <svg class="char-svg" viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <defs>
                <linearGradient id="bkGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#ff6379"/>
                  <stop offset="100%" stop-color="#e11d40"/>
                </linearGradient>
              </defs>
  
              <ellipse cx="110" cy="204" rx="54" ry="9" fill="#c21c3a" opacity=".18"/>
  
              <g class="bk-jump">
                <g class="bk-bob">
                  <!-- 书签尾巴 -->
                  <g class="bk-ribbon">
                    <path d="M136 160 H158 V208 L147 198 L136 208 Z" fill="#ffc93c" stroke="#b57a12" stroke-width="3.5" stroke-linejoin="round"/>
                  </g>
                  <!-- 脚 -->
                  <ellipse cx="86" cy="188" rx="13" ry="8" fill="#c61f3d" stroke="#7a0f24" stroke-width="4"/>
                  <ellipse cx="136" cy="188" rx="13" ry="8" fill="#c61f3d" stroke="#7a0f24" stroke-width="4"/>
                  <!-- 内页 -->
                  <rect x="58" y="56" width="124" height="128" rx="14" fill="#fff6e2" stroke="#d8b78a" stroke-width="4.5"/>
                  <path d="M175 76 h6 M175 92 h6 M175 108 h6" fill="none" stroke="#dcc093" stroke-width="2.6" stroke-linecap="round"/>
                  <!-- 封面 -->
                  <rect x="50" y="48" width="118" height="122" rx="16" fill="url(#bkGrad)" stroke="#9e1630" stroke-width="5"/>
                  <path d="M66 54 V164" fill="none" stroke="#c21c3a" stroke-width="4" stroke-linecap="round"/>
                  <path d="M62 58 Q72 52 88 52" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity=".26"/>
                  <!-- 线圈 -->
                  <g fill="none">
                    <g><ellipse cx="68" cy="48" rx="4.6" ry="9.5" stroke="#8a5a12" stroke-width="6"/><ellipse cx="68" cy="48" rx="4.6" ry="9.5" stroke="#ffd98a" stroke-width="3"/></g>
                    <g><ellipse cx="89" cy="48" rx="4.6" ry="9.5" stroke="#8a5a12" stroke-width="6"/><ellipse cx="89" cy="48" rx="4.6" ry="9.5" stroke="#ffd98a" stroke-width="3"/></g>
                    <g><ellipse cx="110" cy="48" rx="4.6" ry="9.5" stroke="#8a5a12" stroke-width="6"/><ellipse cx="110" cy="48" rx="4.6" ry="9.5" stroke="#ffd98a" stroke-width="3"/></g>
                    <g><ellipse cx="131" cy="48" rx="4.6" ry="9.5" stroke="#8a5a12" stroke-width="6"/><ellipse cx="131" cy="48" rx="4.6" ry="9.5" stroke="#ffd98a" stroke-width="3"/></g>
                    <g><ellipse cx="152" cy="48" rx="4.6" ry="9.5" stroke="#8a5a12" stroke-width="6"/><ellipse cx="152" cy="48" rx="4.6" ry="9.5" stroke="#ffd98a" stroke-width="3"/></g>
                  </g>
                  <!-- 腮红 -->
                  <ellipse cx="64" cy="122" rx="9" ry="5.5" fill="#ff9bb0" opacity=".65"/>
                  <ellipse cx="152" cy="122" rx="9" ry="5.5" fill="#ff9bb0" opacity=".65"/>
                  <!-- 正常眼 -->
                  <g class="bk-eyes-open">
                    <g class="bk-eye">
                      <circle cx="86" cy="104" r="14" fill="#fffdf7" stroke="#9e1630" stroke-width="3.5"/>
                      <g class="look-eye">
                        <ellipse cx="87.5" cy="106" rx="6" ry="7.5" fill="#3a2430"/>
                        <circle cx="90" cy="102.6" r="2.2" fill="#fff"/>
                      </g>
                    </g>
                    <g class="bk-eye">
                      <circle cx="132" cy="104" r="14" fill="#fffdf7" stroke="#9e1630" stroke-width="3.5"/>
                      <g class="look-eye">
                        <ellipse cx="133.5" cy="106" rx="6" ry="7.5" fill="#3a2430"/>
                        <circle cx="136" cy="102.6" r="2.2" fill="#fff"/>
                      </g>
                    </g>
                  </g>
                  <!-- 笑眼 -->
                  <g class="bk-eyes-happy">
                    <path d="M75 107 Q86 96 97 107" fill="none" stroke="#5c1020" stroke-width="4.8" stroke-linecap="round"/>
                    <path d="M121 107 Q132 96 143 107" fill="none" stroke="#5c1020" stroke-width="4.8" stroke-linecap="round"/>
                  </g>
                  <!-- 难过眼 -->
                  <g class="bk-eyes-sad">
                    <path d="M96 100 L82 106 L96 112" fill="none" stroke="#5c1020" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M122 100 L136 106 L122 112" fill="none" stroke="#5c1020" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
                  </g>
                  <!-- 嘴巴 -->
                  <path class="bk-mouth-smile" d="M98 128 Q109 137 120 128" fill="none" stroke="#7a0f24" stroke-width="4" stroke-linecap="round"/>
                  <g class="bk-mouth-open">
                    <path d="M96 126 Q109 148 122 126 Z" fill="#ff6b81" stroke="#7a0f24" stroke-width="3.5" stroke-linejoin="round"/>
                    <path d="M102 137 Q109 142 116 137" fill="none" stroke="#ffbdc8" stroke-width="3" stroke-linecap="round"/>
                  </g>
                  <path class="bk-mouth-sad" d="M98 135 Q109 127 120 135" fill="none" stroke="#7a0f24" stroke-width="4" stroke-linecap="round"/>
                  <!-- 小手 -->
                  <ellipse cx="44" cy="128" rx="9.5" ry="12.5" fill="#ff6379" stroke="#9e1630" stroke-width="4"/>
                  <ellipse cx="174" cy="128" rx="9.5" ry="12.5" fill="#ff6379" stroke="#9e1630" stroke-width="4"/>
                </g>
              </g>
  
              <!-- 眼泪 -->
              <g class="bk-tear">
                <path d="M156 108 Q163 120 156 127 Q149 120 156 108 Z" fill="#6ec6ff"/>
              </g>
  
              <!-- 星星与纸屑 -->
              <g class="bk-sparkles">
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(34 72)" fill="#ffc93c"/>
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(186 52) scale(1.05)" fill="#ffb020"/>
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(28 118) scale(.72)" fill="#ffd977"/>
                <rect x="152" y="22" width="10" height="6" rx="2" fill="#ffd977" transform="rotate(-22 152 22)"/>
                <rect x="58" y="28" width="9" height="5.5" rx="2" fill="#ff9bb0" transform="rotate(18 58 28)"/>
                <rect x="182" y="132" width="9" height="5.5" rx="2" fill="#fff6e2" stroke="#d8b78a" stroke-width="1.5" transform="rotate(30 182 132)"/>
              </g>
  
              <!-- 爱心 -->
              <g class="bk-hearts">
                <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(44 66) scale(1.5)" fill="#ff5c7a"/>
                <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(172 62) scale(1.1)" fill="#ff8fa2"/>
                <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(162 28) scale(.9)" fill="#ff5c7a"/>
              </g>
            </svg>
      </template>
      <template v-if="kind === 'cat'">
  <svg class="char-svg" viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <defs>
                <radialGradient id="ctCoin" cx="38%" cy="30%" r="75%">
                  <stop offset="0%" stop-color="#fff0a8"/>
                  <stop offset="100%" stop-color="#f5b53f"/>
                </radialGradient>
              </defs>
  
              <ellipse cx="110" cy="206" rx="52" ry="9" fill="#c9b18a" opacity=".32"/>
  
              <g class="ct-jump">
                <g class="ct-bob">
                  <!-- 尾巴 -->
                  <g class="ct-tail">
                    <path d="M156 176 q34 -4 30 -36 q-4 -26 -24 -20 q-13 5 -7 17" fill="none" stroke="#b98a5a" stroke-width="17" stroke-linecap="round"/>
                    <path d="M156 176 q34 -4 30 -36 q-4 -26 -24 -20 q-13 5 -7 17" fill="none" stroke="#fffaf0" stroke-width="9" stroke-linecap="round"/>
                  </g>
                  <!-- 身体 -->
                  <ellipse cx="110" cy="160" rx="50" ry="45" fill="#fffaf0" stroke="#b98a5a" stroke-width="5"/>
                  <!-- 脚 -->
                  <ellipse cx="86" cy="194" rx="13" ry="9.5" fill="#fffaf0" stroke="#b98a5a" stroke-width="4.5"/>
                  <ellipse cx="134" cy="194" rx="13" ry="9.5" fill="#fffaf0" stroke="#b98a5a" stroke-width="4.5"/>
                  <path d="M82 190 v5 M90 190 v5 M130 190 v5 M138 190 v5" fill="none" stroke="#d9b18a" stroke-width="2.6" stroke-linecap="round"/>
                  <!-- 肚子上的金币 -->
                  <g class="ct-koban">
                    <ellipse cx="110" cy="173" rx="20" ry="21" fill="url(#ctCoin)" stroke="#b57a12" stroke-width="4"/>
                    <ellipse cx="110" cy="173" rx="13.5" ry="14.5" fill="none" stroke="#ffe9a0" stroke-width="2.5"/>
                    <text x="110" y="179" text-anchor="middle" font-family="system-ui, sans-serif" font-size="17" font-weight="800" fill="#b57a12">¥</text>
                  </g>
                  <!-- 右爪扶金币 -->
                  <path d="M154 148 Q146 158 138 166" fill="none" stroke="#b98a5a" stroke-width="19" stroke-linecap="round"/>
                  <path d="M154 148 Q146 158 138 166" fill="none" stroke="#fffaf0" stroke-width="11" stroke-linecap="round"/>
                  <circle cx="132" cy="170" r="11.5" fill="#fffaf0" stroke="#b98a5a" stroke-width="4.5"/>
                  <!-- 耳朵 -->
                  <g class="ct-ear ct-ear-l">
                    <path d="M62 72 L50 24 Q48 17 56 21 L100 50 Z" fill="#fffaf0" stroke="#b98a5a" stroke-width="5" stroke-linejoin="round"/>
                    <path d="M67 62 L60 36 L88 52 Z" fill="#ffb3c1"/>
                  </g>
                  <g class="ct-ear ct-ear-r">
                    <path d="M158 72 L170 24 Q172 17 164 21 L120 50 Z" fill="#fffaf0" stroke="#b98a5a" stroke-width="5" stroke-linejoin="round"/>
                    <path d="M153 62 L160 36 L132 52 Z" fill="#ffb3c1"/>
                  </g>
                  <!-- 头 -->
                  <ellipse cx="110" cy="98" rx="58" ry="52" fill="#fffaf0" stroke="#b98a5a" stroke-width="5"/>
                  <!-- 胡须 -->
                  <path d="M54 102 L32 97 M54 109 L30 110 M54 116 L34 123" fill="none" stroke="#d9b18a" stroke-width="2.6" stroke-linecap="round"/>
                  <path d="M166 102 L188 97 M166 109 L190 110 M166 116 L186 123" fill="none" stroke="#d9b18a" stroke-width="2.6" stroke-linecap="round"/>
                  <!-- 腮红 -->
                  <ellipse cx="68" cy="114" rx="10" ry="6" fill="#ffb3c1" opacity=".65"/>
                  <ellipse cx="152" cy="114" rx="10" ry="6" fill="#ffb3c1" opacity=".65"/>
                  <!-- 正常眼 -->
                  <g class="ct-eyes-open">
                    <g class="ct-eye">
                      <g class="look-eye">
                        <circle cx="84" cy="98" r="11.5" fill="#3f2c22"/>
                        <circle cx="87.2" cy="94.4" r="3.2" fill="#fff"/>
                        <circle cx="81" cy="101.5" r="1.5" fill="#fff" opacity=".7"/>
                      </g>
                    </g>
                    <g class="ct-eye">
                      <g class="look-eye">
                        <circle cx="136" cy="98" r="11.5" fill="#3f2c22"/>
                        <circle cx="139.2" cy="94.4" r="3.2" fill="#fff"/>
                        <circle cx="133" cy="101.5" r="1.5" fill="#fff" opacity=".7"/>
                      </g>
                    </g>
                  </g>
                  <!-- 笑眼 -->
                  <g class="ct-eyes-happy">
                    <path d="M73 100 Q84 89 95 100" fill="none" stroke="#5a3a2a" stroke-width="4.8" stroke-linecap="round"/>
                    <path d="M125 100 Q136 89 147 100" fill="none" stroke="#5a3a2a" stroke-width="4.8" stroke-linecap="round"/>
                  </g>
                  <!-- 难过眼 -->
                  <g class="ct-eyes-sad">
                    <path d="M94 94 L80 100 L94 106" fill="none" stroke="#5a3a2a" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M126 94 L140 100 L126 106" fill="none" stroke="#5a3a2a" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
                  </g>
                  <!-- 鼻子 -->
                  <path d="M104 110 Q110 106 116 110 Q113 117 110 117 Q107 117 104 110 Z" fill="#ff8fa2" stroke="#b95d6e" stroke-width="2.6" stroke-linejoin="round"/>
                  <!-- 嘴巴 -->
                  <g class="ct-mouth-smile">
                    <path d="M110 117 Q105 125 99 120" fill="none" stroke="#8a5a3a" stroke-width="3.4" stroke-linecap="round"/>
                    <path d="M110 117 Q115 125 121 120" fill="none" stroke="#8a5a3a" stroke-width="3.4" stroke-linecap="round"/>
                  </g>
                  <g class="ct-mouth-open">
                    <path d="M100 121 Q110 137 120 121 Z" fill="#ff8095" stroke="#8a5a3a" stroke-width="3.2" stroke-linejoin="round"/>
                    <path d="M105 128 Q110 132 115 128" fill="none" stroke="#ffc2cc" stroke-width="2.8" stroke-linecap="round"/>
                  </g>
                  <path class="ct-mouth-sad" d="M100 127 Q110 119 120 127" fill="none" stroke="#8a5a3a" stroke-width="3.4" stroke-linecap="round"/>
                  <!-- 项圈和铃铛 -->
                  <path d="M70 140 Q110 158 150 140" fill="none" stroke="#ff2b4e" stroke-width="10" stroke-linecap="round"/>
                  <g class="ct-bell">
                    <circle cx="110" cy="156" r="9.5" fill="#ffc93c" stroke="#b57a12" stroke-width="3.5"/>
                    <path d="M103 155 H117" fill="none" stroke="#b57a12" stroke-width="2.6" stroke-linecap="round"/>
                    <circle cx="110" cy="161" r="2" fill="#b57a12"/>
                  </g>
                  <!-- 招财爪 -->
                  <g class="ct-paw">
                    <path d="M66 148 Q44 134 40 110" fill="none" stroke="#b98a5a" stroke-width="20" stroke-linecap="round"/>
                    <path d="M66 148 Q44 134 40 110" fill="none" stroke="#fffaf0" stroke-width="11" stroke-linecap="round"/>
                    <circle cx="38" cy="102" r="14" fill="#fffaf0" stroke="#b98a5a" stroke-width="4.5"/>
                    <ellipse cx="38" cy="106" rx="6.5" ry="5.5" fill="#ffb3c1"/>
                    <circle cx="31" cy="97.5" r="3.2" fill="#ffb3c1"/>
                    <circle cx="38" cy="94.5" r="3.4" fill="#ffb3c1"/>
                    <circle cx="45" cy="97.5" r="3.2" fill="#ffb3c1"/>
                  </g>
                </g>
              </g>
  
              <!-- 眼泪 -->
              <g class="ct-tear">
                <path d="M150 104 Q156.5 114 150 121 Q143.5 114 150 104 Z" fill="#6ec6ff"/>
              </g>
  
              <!-- 星星 -->
              <g class="ct-sparkles">
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(34 70)" fill="#ffc93c"/>
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(186 50) scale(1.05)" fill="#ffb020"/>
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(26 126) scale(.72)" fill="#ffd977"/>
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(174 92) scale(.82)" fill="#ffc93c"/>
              </g>
  
              <!-- 招财小金币 -->
              <g class="ct-floats">
                <circle cx="30" cy="86" r="7" fill="url(#ctCoin)" stroke="#b57a12" stroke-width="2.5"/>
                <circle cx="188" cy="56" r="6" fill="url(#ctCoin)" stroke="#b57a12" stroke-width="2.5"/>
                <circle cx="158" cy="26" r="5" fill="url(#ctCoin)" stroke="#b57a12" stroke-width="2.5"/>
              </g>
  
              <!-- 爱心 -->
              <g class="ct-hearts">
                <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(42 64) scale(1.5)" fill="#ff5c7a"/>
                <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(174 54) scale(1.1)" fill="#ff8fa2"/>
                <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(160 20) scale(.9)" fill="#ff5c7a"/>
              </g>
            </svg>
      </template>
      <template v-if="kind === 'ticket'">
  <svg class="char-svg" viewBox="0 0 220 220" aria-label="小票卷 票票">
              <defs>
                <linearGradient id="ttPaper" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#fffef9"/><stop offset="1" stop-color="#fff4e2"/>
                </linearGradient>
                <linearGradient id="ttRoll" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#f3e3cb"/><stop offset="1" stop-color="#e2caa8"/>
                </linearGradient>
              </defs>
              <ellipse class="shadow" cx="110" cy="205" rx="54" ry="8" fill="#c79a5b"/>
              <g class="tt-float">
                <g class="tt-body">
                  <!-- 吐出的加长小票（开心时出现） -->
                  <g class="tt-extra">
                    <path d="M52 156 H168 V192 l-9.6 -7 -9.6 7 -9.6 -7 -9.6 7 -9.6 -7 -9.6 7 -9.6 -7 -9.6 7 -9.6 -7 -9.6 7 Z" fill="url(#ttPaper)" stroke="#dfc7a5" stroke-width="3" stroke-linejoin="round"/>
                    <line x1="66" y1="169" x2="132" y2="169" stroke="#d9c5a8" stroke-width="3" stroke-linecap="round"/>
                    <line x1="66" y1="178" x2="114" y2="178" stroke="#e8d8bf" stroke-width="3" stroke-linecap="round"/>
                  </g>
                  <!-- 主票身 -->
                  <path d="M52 40 H168 V156 l-9.6 -7 -9.6 7 -9.6 -7 -9.6 7 -9.6 -7 -9.6 7 -9.6 -7 -9.6 7 -9.6 -7 -9.6 7 -9.6 -7 -9.6 7 Z" fill="url(#ttPaper)" stroke="#dfc7a5" stroke-width="3.2" stroke-linejoin="round"/>
                  <!-- 小票文字与明细 -->
                  <text x="110" y="62" text-anchor="middle" font-size="11" font-weight="800" fill="#d48b45" letter-spacing="2">小账本</text>
                  <line x1="66" y1="70" x2="154" y2="70" stroke="#e6d3b7" stroke-width="2" stroke-dasharray="4 4"/>
                  <line x1="66" y1="82" x2="122" y2="82" stroke="#e2d0b4" stroke-width="3" stroke-linecap="round"/>
                  <line x1="140" y1="82" x2="154" y2="82" stroke="#e2d0b4" stroke-width="3" stroke-linecap="round"/>
                  <line x1="66" y1="92" x2="112" y2="92" stroke="#e2d0b4" stroke-width="3" stroke-linecap="round"/>
                  <line x1="138" y1="92" x2="154" y2="92" stroke="#e2d0b4" stroke-width="3" stroke-linecap="round"/>
                  <line x1="66" y1="102" x2="154" y2="102" stroke="#e6d3b7" stroke-width="2" stroke-dasharray="4 4"/>
                  <!-- 皱折线（超预算） -->
                  <g class="tt-crinkle" stroke="#d9b995" stroke-width="2.4" fill="none" stroke-linecap="round">
                    <path d="M60 74 l12 6 -10 7"/><path d="M160 116 l-12 5 10 8"/><path d="M72 142 l10 -6 -8 -7"/>
                  </g>
                  <!-- 大眼睛 -->
                  <g class="tt-eye-open tt-eye look-eye">
                    <ellipse cx="90" cy="120" rx="8" ry="10" fill="#3d2c1a"/>
                    <ellipse cx="130" cy="120" rx="8" ry="10" fill="#3d2c1a"/>
                    <circle cx="87.5" cy="116.5" r="2.8" fill="#fff"/>
                    <circle cx="127.5" cy="116.5" r="2.8" fill="#fff"/>
                  </g>
                  <g class="tt-eye-happy" fill="none" stroke="#3d2c1a" stroke-width="3.6" stroke-linecap="round">
                    <path d="M82 122 q8 -11 16 0 M122 122 q8 -11 16 0"/>
                  </g>
                  <g class="tt-eye-sad" stroke="#3d2c1a" stroke-width="3.4" stroke-linecap="round" fill="none">
                    <path d="M83 115 l13 10 M96 115 l-13 10"/>
                    <path d="M123 115 l13 10 M136 115 l-13 10"/>
                  </g>
                  <!-- 腮红 -->
                  <ellipse cx="73" cy="131" rx="8" ry="4.5" fill="#ffb6c1" opacity=".85"/>
                  <ellipse cx="147" cy="131" rx="8" ry="4.5" fill="#ffb6c1" opacity=".85"/>
                  <!-- 嘴 -->
                  <path class="tt-mouth-smile" d="M103 135 q7 9 14 0" fill="none" stroke="#3d2c1a" stroke-width="3.2" stroke-linecap="round"/>
                  <path class="tt-mouth-sad" d="M103 142 q7 -8 14 0" fill="none" stroke="#3d2c1a" stroke-width="3.2" stroke-linecap="round"/>
                  <!-- 红章：已记下 / 超支 -->
                  <g transform="translate(136 92)">
                    <g class="tt-stamp">
                      <rect x="-28" y="-11" width="56" height="22" rx="5" fill="#fff8f9" fill-opacity=".9" stroke="#ff2b4e" stroke-width="2.6"/>
                      <text x="0" y="4.5" text-anchor="middle" font-size="11.5" font-weight="800" fill="#ff2b4e">已记下</text>
                    </g>
                  </g>
                  <g transform="translate(150 138)">
                    <g class="tt-stamp-bad">
                      <rect x="-24" y="-10" width="48" height="20" rx="4" fill="#ffe9ec" stroke="#e02424" stroke-width="2.2"/>
                      <text x="0" y="4" text-anchor="middle" font-size="10.5" font-weight="800" fill="#e02424">超支</text>
                    </g>
                  </g>
                  <!-- 眼泪 -->
                  <g class="tt-tear"><path d="M88 132 Q94 143 88 149 Q82 143 88 132 Z" fill="#6ec6ff"/></g>
                  <!-- 小手小脚 -->
                  <g class="tt-arm-l"><path d="M52 112 Q34 108 30 96" fill="none" stroke="#d9b88c" stroke-width="11" stroke-linecap="round"/><circle cx="29" cy="94" r="7" fill="#fff8ea" stroke="#d9b88c" stroke-width="3"/></g>
                  <g class="tt-arm-r"><path d="M168 112 Q186 108 190 96" fill="none" stroke="#d9b88c" stroke-width="11" stroke-linecap="round"/><circle cx="191" cy="94" r="7" fill="#fff8ea" stroke="#d9b88c" stroke-width="3"/></g>
                  <path d="M86 156 v11" stroke="#d9b88c" stroke-width="10" stroke-linecap="round"/>
                  <path d="M134 156 v11" stroke="#d9b88c" stroke-width="10" stroke-linecap="round"/>
                  <ellipse cx="84" cy="170" rx="10" ry="5.5" fill="#efc98f" stroke="#d9b88c" stroke-width="2.5"/>
                  <ellipse cx="136" cy="170" rx="10" ry="5.5" fill="#efc98f" stroke="#d9b88c" stroke-width="2.5"/>
                </g>
                <!-- 顶部卷轴 -->
                <g class="tt-roll">
                  <rect x="38" y="30" width="144" height="18" rx="9" fill="url(#ttRoll)" stroke="#c9a87e" stroke-width="3"/>
                  <ellipse cx="46" cy="39" rx="7" ry="9" fill="#fff4e2" stroke="#c9a87e" stroke-width="3"/>
                  <ellipse cx="46" cy="39" rx="3" ry="4" fill="#e3c8a3"/>
                  <path d="M62 35 H166" stroke="#fff9ef" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
                </g>
                <!-- 星星 -->
                <g class="tt-sparkles fx star">
                  <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(30 64)" fill="#ffc93c"/>
                  <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(192 54) scale(1.1)" fill="#ffb020"/>
                  <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(186 142) scale(.75)" fill="#ffd977"/>
                </g>
                <!-- 爱心 -->
                <g class="tt-hearts fx heart">
                  <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(42 78) scale(1.5)" fill="#ff5c7a"/>
                  <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(176 68) scale(1.15)" fill="#ff8fa2"/>
                </g>
              </g>
            </svg>
      </template>
      <template v-if="kind === 'calc'">
  <svg class="char-svg" viewBox="0 0 220 220" aria-label="计算器 阿算">
              <defs>
                <linearGradient id="acShell" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#8be0c3"/><stop offset="1" stop-color="#57c19f"/>
                </linearGradient>
                <linearGradient id="acLcd" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#28574d"/><stop offset="1" stop-color="#1e443c"/>
                </linearGradient>
              </defs>
              <ellipse class="shadow" cx="110" cy="205" rx="56" ry="8" fill="#5ba88d"/>
              <g class="ac-float">
                <g class="ac-body">
                  <!-- 小手小脚 -->
                  <g class="ac-arm-l"><path d="M50 128 Q32 124 26 110" fill="none" stroke="#48a889" stroke-width="11" stroke-linecap="round"/><circle cx="25" cy="108" r="8" fill="#fff9ec" stroke="#48a889" stroke-width="3"/></g>
                  <g class="ac-arm-r"><path d="M170 128 Q188 124 194 110" fill="none" stroke="#48a889" stroke-width="11" stroke-linecap="round"/><circle cx="195" cy="108" r="8" fill="#fff9ec" stroke="#48a889" stroke-width="3"/></g>
                  <path d="M82 184 v12 M138 184 v12" stroke="#48a889" stroke-width="11" stroke-linecap="round"/>
                  <ellipse cx="80" cy="198" rx="12" ry="6" fill="#fff9ec" stroke="#48a889" stroke-width="3"/>
                  <ellipse cx="140" cy="198" rx="12" ry="6" fill="#fff9ec" stroke="#48a889" stroke-width="3"/>
                  <!-- 机身 -->
                  <rect x="48" y="28" width="124" height="158" rx="24" fill="url(#acShell)" stroke="#3a9b7d" stroke-width="3.5"/>
                  <rect x="55" y="35" width="110" height="144" rx="18" fill="none" stroke="#b9f1dd" stroke-width="2" opacity=".8"/>
                  <!-- 太阳能条 -->
                  <rect x="88" y="34" width="44" height="6" rx="3" fill="#2d7d67"/>
                  <!-- LCD 屏幕 -->
                  <rect x="64" y="48" width="92" height="58" rx="11" fill="url(#acLcd)" stroke="#1d4b41" stroke-width="2.5"/>
                  <!-- 待机眼睛/嘴（LCD 绿） -->
                  <g class="ac-eye-open ac-eye look-eye" fill="#c8ffe9">
                    <ellipse cx="92" cy="72" rx="6" ry="8"/><ellipse cx="128" cy="72" rx="6" ry="8"/>
                    <circle cx="90" cy="69" r="2" fill="#28574d"/><circle cx="126" cy="69" r="2" fill="#28574d"/>
                  </g>
                  <path class="ac-mouth-idle" d="M103 90 q7 6 14 0" fill="none" stroke="#c8ffe9" stroke-width="3" stroke-linecap="round"/>
                  <!-- 开心 LCD -->
                  <g class="ac-lcd-happy">
                    <path d="M84 74 q8 -10 16 0 M120 74 q8 -10 16 0" fill="none" stroke="#c8ffe9" stroke-width="4" stroke-linecap="round"/>
                    <text x="110" y="98" text-anchor="middle" font-size="13" font-weight="800" fill="#c8ffe9">+ ¥ 记下</text>
                  </g>
                  <!-- 难过 LCD -->
                  <g class="ac-lcd-sad">
                    <path d="M86 67 l12 12 M98 67 l-12 12 M122 67 l12 12 M134 67 l-12 12" stroke="#ff8c8c" stroke-width="3.2" stroke-linecap="round"/>
                    <text x="110" y="98" text-anchor="middle" font-size="12" font-weight="800" fill="#ff9a9a">- ¥ 超支</text>
                  </g>
                  <!-- 按键区 -->
                  <g>
                    <rect class="ac-key" x="66" y="116" width="24" height="18" rx="6" fill="#fff9ec" stroke="#3a9b7d" stroke-width="2"/>
                    <rect class="ac-key" x="98" y="116" width="24" height="18" rx="6" fill="#fff9ec" stroke="#3a9b7d" stroke-width="2"/>
                    <rect class="ac-key" x="130" y="116" width="24" height="18" rx="6" fill="#ffd66b" stroke="#3a9b7d" stroke-width="2"/>
                    <rect class="ac-key" x="66" y="140" width="24" height="18" rx="6" fill="#fff9ec" stroke="#3a9b7d" stroke-width="2"/>
                    <rect class="ac-key" x="98" y="140" width="24" height="18" rx="6" fill="#fff9ec" stroke="#3a9b7d" stroke-width="2"/>
                    <rect class="ac-key" x="130" y="140" width="24" height="18" rx="6" fill="#ff9fa8" stroke="#3a9b7d" stroke-width="2"/>
                    <rect class="ac-key" x="66" y="164" width="56" height="12" rx="6" fill="#fff9ec" stroke="#3a9b7d" stroke-width="2"/>
                    <rect class="ac-key" x="130" y="164" width="24" height="12" rx="6" fill="#ff5a72" stroke="#3a9b7d" stroke-width="2"/>
                  </g>
                  <!-- 按键上的小符号 -->
                  <text x="78" y="129" text-anchor="middle" font-size="10" font-weight="800" fill="#3a9b7d">7</text>
                  <text x="110" y="129" text-anchor="middle" font-size="10" font-weight="800" fill="#3a9b7d">8</text>
                  <text x="142" y="129" text-anchor="middle" font-size="10" font-weight="800" fill="#a56b0d">÷</text>
                  <text x="78" y="153" text-anchor="middle" font-size="10" font-weight="800" fill="#3a9b7d">9</text>
                  <text x="110" y="153" text-anchor="middle" font-size="10" font-weight="800" fill="#3a9b7d">¥</text>
                  <text x="142" y="153" text-anchor="middle" font-size="10" font-weight="800" fill="#b53b4a">=</text>
                  <!-- 冒烟 -->
                  <g class="ac-smoke" fill="#9aa9a4" opacity=".7">
                    <circle cx="92" cy="20" r="6"/><circle cx="104" cy="12" r="5"/><circle cx="114" cy="18" r="7"/>
                  </g>
                </g>
                <!-- 星星 -->
                <g class="ac-sparkles fx star">
                  <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(28 60)" fill="#ffc93c"/>
                  <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(192 50) scale(1.1)" fill="#ffb020"/>
                  <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(186 96) scale(.75)" fill="#ffd977"/>
                </g>
                <!-- 爱心 -->
                <g class="ac-hearts fx heart">
                  <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(34 76) scale(1.5)" fill="#ff5c7a"/>
                  <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(184 66) scale(1.1)" fill="#ff8fa2"/>
                </g>
              </g>
            </svg>
      </template>
      <template v-if="kind === 'dino'">
  <svg class="char-svg" viewBox="0 0 220 220" aria-label="零钱包小恐龙 兜兜">
              <defs>
                <linearGradient id="dnSkin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#9bdc78"/><stop offset="1" stop-color="#6fbf57"/>
                </linearGradient>
                <linearGradient id="dnCoin" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#ffe885"/><stop offset="1" stop-color="#f5b52a"/>
                </linearGradient>
              </defs>
              <ellipse class="shadow" cx="110" cy="204" rx="58" ry="8" fill="#70a85a"/>
              <g class="dn-float">
                <g class="dn-body">
                  <!-- 尾巴 -->
                  <g class="dn-tail">
                    <path d="M148 148 Q192 156 196 122 Q198 106 184 104 Q178 118 160 126 Z" fill="url(#dnSkin)" stroke="#4f9c42" stroke-width="3.5" stroke-linejoin="round"/>
                    <path d="M176 114 l10 -8 M186 124 l12 -5" stroke="#5aa84b" stroke-width="4" stroke-linecap="round"/>
                  </g>
                  <!-- 背刺 -->
                  <path d="M126 38 l10 -14 8 15 M144 46 l13 -11 4 16 M156 62 l15 -7 0 16" fill="#ffd66b" stroke="#d9a136" stroke-width="3" stroke-linejoin="round"/>
                  <!-- 身体 -->
                  <path d="M108 36 C70 36 48 66 48 112 C48 158 72 184 110 184 C150 184 172 158 172 112 C172 70 148 36 108 36 Z" fill="url(#dnSkin)" stroke="#4f9c42" stroke-width="3.5"/>
                  <!-- 头顶小角 -->
                  <path d="M84 42 q-4 -15 8 -18 q10 4 6 18" fill="#ffd66b" stroke="#d9a136" stroke-width="3"/>
                  <path d="M124 40 q0 -15 11 -16 q10 5 5 18" fill="#ffd66b" stroke="#d9a136" stroke-width="3"/>
                  <!-- 肚皮 = 零钱包 -->
                  <g class="dn-belly">
                    <ellipse cx="110" cy="136" rx="42" ry="36" fill="#fff6df" stroke="#dfbe84" stroke-width="3"/>
                    <g class="dn-zip">
                      <path d="M74 119 Q110 111 146 119" fill="none" stroke="#d9a136" stroke-width="3.4" stroke-dasharray="4 3" stroke-linecap="round"/>
                      <rect x="128" y="113" width="13" height="10" rx="3" fill="#ffc93c" stroke="#b57a12" stroke-width="2" transform="rotate(14 134 118)"/>
                    </g>
                    <text x="110" y="150" text-anchor="middle" font-size="15" font-weight="800" fill="#e0a94e">¥</text>
                  </g>
                  <!-- 眼睛 -->
                  <g class="dn-eye-open dn-eye look-eye">
                    <ellipse cx="91" cy="86" rx="7.5" ry="9.5" fill="#2e3a24"/>
                    <ellipse cx="129" cy="86" rx="7.5" ry="9.5" fill="#2e3a24"/>
                    <circle cx="88.5" cy="82.5" r="2.6" fill="#fff"/>
                    <circle cx="126.5" cy="82.5" r="2.6" fill="#fff"/>
                  </g>
                  <g class="dn-eye-happy" fill="none" stroke="#2e3a24" stroke-width="3.6" stroke-linecap="round">
                    <path d="M82 88 q9 -12 18 0 M120 88 q9 -12 18 0"/>
                  </g>
                  <g class="dn-eye-sad" stroke="#2e3a24" stroke-width="3.4" stroke-linecap="round" fill="none">
                    <path d="M84 81 l13 10 M97 81 l-13 10 M123 81 l13 10 M136 81 l-13 10"/>
                  </g>
                  <!-- 腮红 -->
                  <ellipse cx="72" cy="99" rx="8" ry="5" fill="#ff9fa8" opacity=".8"/>
                  <ellipse cx="148" cy="99" rx="8" ry="5" fill="#ff9fa8" opacity=".8"/>
                  <!-- 嘴 -->
                  <path class="dn-mouth-idle" d="M102 102 q8 9 16 0" fill="none" stroke="#2e3a24" stroke-width="3.2" stroke-linecap="round"/>
                  <path class="dn-mouth-happy" d="M99 100 q11 15 22 0 z" fill="#ff7a8a" stroke="#2e3a24" stroke-width="3" stroke-linejoin="round"/>
                  <path class="dn-mouth-sad" d="M102 110 q8 -9 16 0" fill="none" stroke="#2e3a24" stroke-width="3.2" stroke-linecap="round"/>
                  <!-- 小手小脚 -->
                  <path d="M56 126 Q36 130 34 116" fill="none" stroke="#5aad4a" stroke-width="12" stroke-linecap="round"/>
                  <circle cx="33" cy="114" r="8" fill="#9bdc78" stroke="#4f9c42" stroke-width="3"/>
                  <path d="M164 126 Q184 130 186 116" fill="none" stroke="#5aad4a" stroke-width="12" stroke-linecap="round"/>
                  <circle cx="187" cy="114" r="8" fill="#9bdc78" stroke="#4f9c42" stroke-width="3"/>
                  <path d="M84 182 v11 M136 182 v11" stroke="#5aad4a" stroke-width="12" stroke-linecap="round"/>
                  <ellipse cx="82" cy="196" rx="13" ry="6.5" fill="#ffd66b" stroke="#d9a136" stroke-width="2.8"/>
                  <ellipse cx="138" cy="196" rx="13" ry="6.5" fill="#ffd66b" stroke="#d9a136" stroke-width="2.8"/>
                  <!-- 飞进来的金币 -->
                  <g class="dn-coin">
                    <circle cx="110" cy="112" r="13" fill="url(#dnCoin)" stroke="#b57a12" stroke-width="3"/>
                    <text x="110" y="117" text-anchor="middle" font-size="13" font-weight="800" fill="#a56b0d">¥</text>
                  </g>
                  <!-- 汗滴 -->
                  <g class="dn-sweat"><path d="M166 72 Q172.5 82 166 89 Q159.5 82 166 72 Z" fill="#6ec6ff"/></g>
                </g>
                <!-- 星星 -->
                <g class="dn-sparkles fx star">
                  <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(30 62)" fill="#ffc93c"/>
                  <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(190 54) scale(1.1)" fill="#ffb020"/>
                  <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(28 140) scale(.75)" fill="#ffd977"/>
                </g>
                <!-- 爱心 -->
                <g class="dn-hearts fx heart">
                  <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(42 66) scale(1.5)" fill="#ff5c7a"/>
                  <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(178 58) scale(1.1)" fill="#ff8fa2"/>
                </g>
              </g>
            </svg>
      </template>
      <template v-if="kind === 'cloud'">
  <svg class="char-svg" viewBox="0 0 220 220" aria-label="云朵储蓄罐 绵绵">
              <defs>
                <linearGradient id="clWhite" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e2f1ff"/>
                </linearGradient>
                <linearGradient id="clGrey" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#b9c9da"/><stop offset="1" stop-color="#93a8bf"/>
                </linearGradient>
                <linearGradient id="clCoin" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#ffe885"/><stop offset="1" stop-color="#f5b52a"/>
                </linearGradient>
              </defs>
              <ellipse class="shadow" cx="110" cy="204" rx="60" ry="8" fill="#88b5dc"/>
              <g class="cl-float">
                <g class="cl-body">
                  <!-- 云朵主体 -->
                  <path d="M62 158 C42 158 30 144 30 128 C30 113 41 101 55 100 C57 75 78 56 104 56 C123 56 139 66 147 82 C152 79 158 78 164 78 C184 78 198 93 198 111 C198 127 187 139 173 140 C170 151 159 158 147 158 Z" fill="url(#clWhite)" stroke="#a9d2f2" stroke-width="3.5"/>
                  <!-- 云朵高光 -->
                  <path d="M64 92 q10 -20 30 -24" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>
                  <!-- 乌云覆盖层（难过时盖住白色云身，表情在其上层） -->
                  <g class="cl-raincloud">
                    <path d="M62 158 C42 158 30 144 30 128 C30 113 41 101 55 100 C57 75 78 56 104 56 C123 56 139 66 147 82 C152 79 158 78 164 78 C184 78 198 93 198 111 C198 127 187 139 173 140 C170 151 159 158 147 158 Z" fill="url(#clGrey)" fill-opacity=".92" stroke="#758ca5" stroke-width="3.5"/>
                  </g>
                  <!-- 投币口 -->
                  <g class="cl-slot">
                    <rect x="86" y="62" width="48" height="9" rx="4.5" fill="#7aaed6" stroke="#5d93bf" stroke-width="2"/>
                    <rect x="92" y="64" width="36" height="3" rx="1.5" fill="#3e6f99"/>
                  </g>
                  <!-- 悬着的金币 -->
                  <g class="cl-coin-top">
                    <circle cx="110" cy="37" r="14" fill="url(#clCoin)" stroke="#b57a12" stroke-width="3"/>
                    <text x="110" y="42" text-anchor="middle" font-size="14" font-weight="800" fill="#a56b0d">¥</text>
                  </g>
                  <!-- 眼睛 -->
                  <g class="cl-eye-open cl-eye look-eye">
                    <ellipse cx="90" cy="112" rx="7.5" ry="9.5" fill="#3a4c5e"/>
                    <ellipse cx="130" cy="112" rx="7.5" ry="9.5" fill="#3a4c5e"/>
                    <circle cx="87.5" cy="108.5" r="2.6" fill="#fff"/>
                    <circle cx="127.5" cy="108.5" r="2.6" fill="#fff"/>
                  </g>
                  <g class="cl-eye-happy" fill="none" stroke="#3a4c5e" stroke-width="3.6" stroke-linecap="round">
                    <path d="M81 114 q9 -12 18 0 M121 114 q9 -12 18 0"/>
                  </g>
                  <g class="cl-eye-sad" stroke="#3a4c5e" stroke-width="3.3" stroke-linecap="round" fill="none">
                    <path d="M83 107 l13 10 M96 107 l-13 10 M123 107 l13 10 M136 107 l-13 10"/>
                  </g>
                  <!-- 腮红 -->
                  <ellipse cx="70" cy="124" rx="8" ry="4.8" fill="#ffb3c1" opacity=".85"/>
                  <ellipse cx="150" cy="124" rx="8" ry="4.8" fill="#ffb3c1" opacity=".85"/>
                  <!-- 嘴 -->
                  <path class="cl-mouth-idle" d="M102 128 q8 9 16 0" fill="none" stroke="#3a4c5e" stroke-width="3.2" stroke-linecap="round"/>
                  <path class="cl-mouth-happy" d="M99 126 q11 15 22 0 z" fill="#ff7a8a" stroke="#3a4c5e" stroke-width="3" stroke-linejoin="round"/>
                  <path class="cl-mouth-sad" d="M102 136 q8 -9 16 0" fill="none" stroke="#3a4c5e" stroke-width="3.2" stroke-linecap="round"/>
                  <!-- 小手小脚 -->
                  <path d="M36 134 Q22 130 20 118" fill="none" stroke="#9ec8ec" stroke-width="11" stroke-linecap="round"/>
                  <circle cx="19" cy="116" r="7.5" fill="#fff" stroke="#9ec8ec" stroke-width="3"/>
                  <path d="M192 134 Q206 130 208 118" fill="none" stroke="#9ec8ec" stroke-width="11" stroke-linecap="round"/>
                  <circle cx="209" cy="116" r="7.5" fill="#fff" stroke="#9ec8ec" stroke-width="3"/>
                  <path d="M86 156 v12 M134 156 v12" stroke="#9ec8ec" stroke-width="11" stroke-linecap="round"/>
                  <ellipse cx="84" cy="171" rx="11" ry="5.5" fill="#d8ecff" stroke="#9ec8ec" stroke-width="2.8"/>
                  <ellipse cx="136" cy="171" rx="11" ry="5.5" fill="#d8ecff" stroke="#9ec8ec" stroke-width="2.8"/>
                  <!-- 乌云雨滴 -->
                  <g class="cl-raindrops" fill="#5eb8f5">
                    <path d="M58 178 Q63 188 58 193 Q53 188 58 178 Z"/>
                    <path d="M92 182 Q97 192 92 197 Q87 192 92 182 Z"/>
                    <path d="M128 182 Q133 192 128 197 Q123 192 128 182 Z"/>
                    <path d="M162 178 Q167 188 162 193 Q157 188 162 178 Z"/>
                  </g>
                </g>
                <!-- 金币雨 -->
                <g class="cl-coins fx star">
                  <circle cx="38" cy="58" r="8" fill="url(#clCoin)" stroke="#b57a12" stroke-width="2.4"/>
                  <circle cx="184" cy="46" r="7" fill="url(#clCoin)" stroke="#b57a12" stroke-width="2.4"/>
                  <circle cx="176" cy="150" r="6" fill="url(#clCoin)" stroke="#b57a12" stroke-width="2.4"/>
                  <circle cx="46" cy="148" r="6.5" fill="url(#clCoin)" stroke="#b57a12" stroke-width="2.4"/>
                </g>
                <!-- 星星 -->
                <g class="cl-sparkles fx star">
                  <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(28 92)" fill="#ffc93c"/>
                  <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" transform="translate(194 84) scale(1.05)" fill="#ffb020"/>
                </g>
                <!-- 爱心 -->
                <g class="cl-hearts fx heart">
                  <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(40 66) scale(1.5)" fill="#ff5c7a"/>
                  <path d="M0 0 C-0.9 -1.8 -3.6 -1.8 -3.6 0.6 C-3.6 2.8 -0.9 4.4 0 5.8 C0.9 4.4 3.6 2.8 3.6 0.6 C3.6 -1.8 0.9 -1.8 0 0 Z" transform="translate(180 58) scale(1.1)" fill="#ff8fa2"/>
                </g>
              </g>
            </svg>
      </template>
      <!-- 通用动作特效层：8 个形象共用 -->
      <div v-if="!still" class="fx-layer" aria-hidden="true">
        <!-- 打瞌睡 / 星星眼：表情覆盖 -->
        <div class="fx-eyes fx-eyes-sleep">
          <svg class="fx-eye fx-eye-l" viewBox="0 0 36 30"><path d="M5 16 Q18 26 31 16" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/></svg>
          <svg class="fx-eye fx-eye-r" viewBox="0 0 36 30"><path d="M5 16 Q18 26 31 16" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/></svg>
        </div>
        <div class="fx-eyes fx-eyes-star">
          <svg class="fx-eye fx-eye-l" viewBox="0 0 40 40"><path d="M20 2 L24.2 15.8 L38 20 L24.2 24.2 L20 38 L15.8 24.2 L2 20 L15.8 15.8 Z" fill="#ffc93c" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>
          <svg class="fx-eye fx-eye-r" viewBox="0 0 40 40"><path d="M20 2 L24.2 15.8 L38 20 L24.2 24.2 L20 38 L15.8 24.2 L2 20 L15.8 15.8 Z" fill="#ffc93c" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>
        </div>
        <!-- 打瞌睡：Zzz + 鼻涕泡 -->
        <div class="fx-zzz"><span class="z z1">z</span><span class="z z2">z</span><span class="z z3">Z</span></div>
        <div class="fx-snot"></div>
        <!-- 达成升级：皇冠 + 彩带 -->
        <svg class="fx-crown" viewBox="0 0 80 56">
          <path d="M8 44 L4 14 L22 28 L40 6 L58 28 L76 14 L72 44 Z" fill="#ffc93c" stroke="#b57a12" stroke-width="3.5" stroke-linejoin="round"/>
          <rect x="8" y="42" width="64" height="9" rx="3" fill="#f0a123" stroke="#b57a12" stroke-width="3"/>
          <circle cx="40" cy="30" r="5.5" fill="#ff2b4e"/>
        </svg>
        <div class="fx-confetti"><i class="cf cf1"></i><i class="cf cf2"></i><i class="cf cf3"></i><i class="cf cf4"></i><i class="cf cf5"></i><i class="cf cf6"></i><i class="cf cf7"></i><i class="cf cf8"></i></div>
        <!-- 摇摆跳舞：音符 -->
        <div class="fx-notes"><span class="note n1">♪</span><span class="note n2">♫</span><span class="note n3">♪</span></div>
        <!-- 星星眼 / 升级 / 吃金币：闪光星星 -->
        <div class="fx-stars">
          <svg class="st s1" viewBox="0 0 20 20"><path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#ffc93c"/></svg>
          <svg class="st s2" viewBox="0 0 20 20"><path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#ff7a8f"/></svg>
          <svg class="st s3" viewBox="0 0 20 20"><path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#ffd977"/></svg>
          <svg class="st s4" viewBox="0 0 20 20"><path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#ffc93c"/></svg>
          <svg class="st s5" viewBox="0 0 20 20"><path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#ffb020"/></svg>
        </div>
        <!-- 吃金币：飞入的小金币 -->
        <div class="fx-snack">
          <svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#ffc93c" stroke="#b57a12" stroke-width="3"/><circle cx="20" cy="20" r="12" fill="none" stroke="#ffe387" stroke-width="2"/><text x="20" y="26" text-anchor="middle" font-size="16" font-weight="800" fill="#b56a0a" font-family="system-ui, sans-serif">¥</text></svg>
        </div>
        <!-- 挥手：光波 -->
        <div class="fx-wave"><i></i><i></i><i></i></div>
      </div>
  </div>
</template>

<style scoped>
  /* ===== 统一容器与静态缩略模式 ===== */
  .mascot-art {
    display: block;
    width: 100%;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transform-origin: 50% 100%;
  }
  .mascot-art > svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
    transform-origin: 50% 100%;
    filter: drop-shadow(0 8px 12px rgba(226, 150, 20, .14));
  }
  .mascot-art.m-coin > svg {
    transform-origin: 50% 92%;
  }
  .mascot-art:focus-visible {
    outline: 2px solid #ff2b4e;
    outline-offset: 4px;
    border-radius: 12px;
  }
  .mascot-art.is-still * {
    animation: none !important;
    transition: none !important;
  }
  @media (prefers-reduced-motion: reduce) {
    .mascot-art * { animation: none !important; }
  }

  /* ===== 小金币精灵 · 小金 ===== */
  /* ===== 吉祥物 SVG 与动效 ===== */
  .mascot-art { position: relative; width: 168px; }
  .mascot-art > svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
    cursor: pointer;
    transform-origin: 50% 92%;
    transition: transform .22s ease-out;
    filter: drop-shadow(0 12px 16px rgba(226, 150, 20, .16));
    -webkit-tap-highlight-color: transparent;
    user-select: none;
  }
  .mascot-art:focus-visible { outline: none; }
  .mascot-art:focus-visible > svg { filter: drop-shadow(0 0 0 #fff) drop-shadow(0 0 8px rgba(255, 43, 78, .55)); }

  .m-jump {
    transform-box: fill-box;
    transform-origin: 50% 100%;
    transition: transform .28s ease;
    will-change: transform;
  }
  .m-bob { animation: m-breathe 2.9s ease-in-out infinite; }

  .eye { transform-box: fill-box; transform-origin: center; transition: transform .085s ease; }
  .is-blink .eye { transform: scaleY(.08); }
  .pupil { transition: transform .12s ease-out; }

  .eyes-happy, .eyes-sad, .mouth-open, .mouth-sad, .sweat, .sparkles, .hearts { display: none; }
  .sweat { opacity: 0; }
  .sparkles, .hearts { opacity: 0; transform-box: fill-box; transform-origin: center; }

  /* 开心：起跳 + 笑眼张嘴 + 星星 */
  .is-happy .eyes-open { display: none; }
  .is-happy .eyes-happy { display: block; }
  .is-happy .mouth-smile { display: none; }
  .is-happy .mouth-open { display: block; }
  .is-happy .m-jump { animation: m-jump 1.25s cubic-bezier(.3, .9, .35, 1.15) infinite; }
  .is-happy .sparkles { display: block; animation: m-pop-fade 1.6s ease infinite; }

  /* 难过：> < 眼、下弯嘴、下沉、汗滴 */
  .is-sad .eyes-open { display: none; }
  .is-sad .eyes-sad { display: block; }
  .is-sad .mouth-smile { display: none; }
  .is-sad .mouth-sad { display: block; }
  .is-sad .m-bob { animation: none; }
  .is-sad .m-jump { transform: translateY(4px) scale(.94, .96); }
  .is-sad .sweat { display: block; animation: m-drip 1.5s ease-in-out infinite; }

  /* 被戳：果冻回弹 + 爱心 */
  .is-poke .m-jump { animation: m-poke .72s ease 2; }
  .is-poke .hearts { display: block; animation: m-pop-fade 1.1s ease infinite; }

  @keyframes m-breathe {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-3.6px); }
  }
  @keyframes m-jump {
    0%   { transform: translateY(0) scale(1, 1); }
    16%  { transform: translateY(3px) scale(1.05, .94); }
    44%  { transform: translateY(-20px) scale(.97, 1.04); }
    68%  { transform: translateY(0) scale(1.045, .955); }
    84%  { transform: translateY(0) scale(.99, 1.015); }
    100% { transform: translateY(0) scale(1, 1); }
  }
  @keyframes m-poke {
    0%   { transform: scale(1, 1); }
    28%  { transform: translateY(2px) scale(1.13, .84); }
    58%  { transform: translateY(-4px) scale(.94, 1.08); }
    82%  { transform: translateY(0) scale(1.03, .97); }
    100% { transform: scale(1, 1); }
  }
  @keyframes m-drip {
    0%   { opacity: 0; transform: translateY(-3px); }
    25%  { opacity: 1; }
    100% { opacity: 0; transform: translateY(8px); }
  }
  @keyframes m-pop-fade {
    0%   { opacity: 0; transform: scale(.5) translateY(8px); }
    25%  { opacity: 1; transform: scale(1.08) translateY(0); }
    65%  { opacity: 1; }
    100% { opacity: 0; transform: scale(1) translateY(-10px); }
  }

  /* ===== 阿满 / 本本 / 元宝 ===== */
  /* =====================================================
     A. 存钱罐小猪 · 阿满
     ===================================================== */
  .pg-bob { animation: pg-breathe 2.9s ease-in-out infinite; }
  @keyframes pg-breathe { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3.5px); } }
  .pg-jump { transform-box: fill-box; transform-origin: 50% 100%; transition: transform .25s ease; }
  .pg-eye { transform-box: fill-box; transform-origin: center; animation: pg-blink 4.8s ease-in-out infinite; }
  @keyframes pg-blink { 0%, 92%, 100% { transform: scaleY(1); } 94.5%, 96% { transform: scaleY(.08); } }
  .pg-ear { transform-box: fill-box; transform-origin: 50% 100%; animation: pg-ear-l 2.9s ease-in-out infinite; }
  .pg-ear-r { animation-name: pg-ear-r; }
  @keyframes pg-ear-l { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-4deg); } }
  @keyframes pg-ear-r { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(4deg); } }
  .pg-tail { transform-box: fill-box; transform-origin: 0% 100%; animation: pg-tail 1.6s ease-in-out infinite alternate; }
  @keyframes pg-tail { from { transform: rotate(-6deg); } to { transform: rotate(9deg); } }
  .pg-arm { transition: transform .25s ease; }
  .pg-coin { transform-box: fill-box; transform-origin: center; }
  .pg-hearts, .pg-sparkles { transform-box: fill-box; transform-origin: center; }

  .pg-eyes-happy, .pg-eyes-sad, .pg-mouth-open, .pg-mouth-sad,
  .pg-coin, .pg-tear, .pg-hearts, .pg-sparkles { display: none; }
  .pg-coin, .pg-tear, .pg-hearts, .pg-sparkles { opacity: 0; }

  .c-pig.is-happy .pg-eyes-open, .c-pig.is-sad .pg-eyes-open { display: none; }
  .c-pig.is-happy .pg-eyes-happy { display: block; }
  .c-pig.is-sad .pg-eyes-sad { display: block; }
  .c-pig.is-happy .pg-mouth-smile, .c-pig.is-sad .pg-mouth-smile { display: none; }
  .c-pig.is-happy .pg-mouth-open { display: block; }
  .c-pig.is-sad .pg-mouth-sad { display: block; }

  .c-pig.is-happy .pg-jump { animation: pg-jump 1.2s cubic-bezier(.3, .9, .35, 1.15) infinite; }
  .c-pig.is-happy .pg-coin { display: block; animation: pg-coin-drop 1.3s ease-in infinite; }
  .c-pig.is-happy .pg-sparkles { display: block; animation: pg-spark 1.5s ease infinite; }
  .c-pig.is-happy .pg-arm-l { transform: translate(4px, -13px) rotate(-20deg); }
  .c-pig.is-happy .pg-arm-r { transform: translate(-4px, -13px) rotate(20deg); }

  .c-pig.is-sad .pg-jump { transform: translateY(4px) scale(.95, .96); }
  .c-pig.is-sad .pg-bob { animation: pg-sad-sway 1.7s ease-in-out infinite; }
  .c-pig.is-sad .pg-tear { display: block; animation: pg-tear 1.4s ease-in-out infinite; }
  .c-pig.is-sad .pg-tail { animation-duration: 2.8s; }
  .c-pig.is-sad .pg-ear { animation: none; }
  .c-pig.is-sad .pg-ear-l { transform: rotate(-14deg); }
  .c-pig.is-sad .pg-ear-r { transform: rotate(14deg); }

  .c-pig.is-poke .pg-jump { animation: pg-jelly .72s ease 2; }
  .c-pig.is-poke .pg-hearts { display: block; animation: pg-heart 1.1s ease infinite; }

  @keyframes pg-jump {
    0%   { transform: translateY(0) scale(1, 1); }
    18%  { transform: translateY(3px) scale(1.05, .94); }
    45%  { transform: translateY(-18px) scale(.97, 1.04); }
    68%  { transform: translateY(0) scale(1.045, .955); }
    84%  { transform: translateY(0) scale(.99, 1.015); }
    100% { transform: translateY(0) scale(1, 1); }
  }
  @keyframes pg-coin-drop {
    0%   { opacity: 0; transform: translateY(-4px) scale(1.1) rotate(-20deg); }
    15%  { opacity: 1; transform: translateY(0) scale(1.1) rotate(0deg); }
    45%  { opacity: 1; transform: translateY(2px) scale(1) rotate(0deg); }
    70%  { opacity: 1; transform: translateY(34px) scale(.45) rotate(90deg); }
    82%, 100% { opacity: 0; transform: translateY(40px) scale(.2) rotate(120deg); }
  }
  @keyframes pg-spark {
    0%   { opacity: 0; transform: scale(.5) translateY(6px); }
    25%  { opacity: 1; transform: scale(1.08) translateY(0); }
    65%  { opacity: 1; }
    100% { opacity: 0; transform: scale(1) translateY(-10px); }
  }
  @keyframes pg-sad-sway { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(2px); } }
  @keyframes pg-tear {
    0%   { opacity: 0; transform: translateY(-2px); }
    25%  { opacity: 1; }
    100% { opacity: 0; transform: translateY(9px); }
  }
  @keyframes pg-jelly {
    0%   { transform: scale(1, 1); }
    25%  { transform: translateY(2px) scale(1.12, .85); }
    50%  { transform: translateY(-3px) scale(.94, 1.07); }
    72%  { transform: scale(1.04, .97); }
    100% { transform: scale(1, 1); }
  }
  @keyframes pg-heart {
    0%, 8% { opacity: 0; transform: scale(.5) translateY(6px); }
    25%    { opacity: 1; transform: scale(1.1) translateY(0); }
    70%    { opacity: 1; transform: scale(1) translateY(-6px); }
    100%   { opacity: 0; transform: scale(1) translateY(-15px); }
  }

  /* =====================================================
     B. 账本小怪兽 · 本本
     ===================================================== */
  .bk-bob { animation: bk-breathe 2.9s ease-in-out infinite; }
  @keyframes bk-breathe { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3.5px); } }
  .bk-jump { transform-box: fill-box; transform-origin: 50% 100%; transition: transform .25s ease; }
  .bk-eye { transform-box: fill-box; transform-origin: center; animation: bk-blink 4.4s ease-in-out infinite; }
  @keyframes bk-blink { 0%, 92%, 100% { transform: scaleY(1); } 94.5%, 96% { transform: scaleY(.08); } }
  .bk-ribbon { transform-box: fill-box; transform-origin: 50% 0%; animation: bk-ribbon 2.8s ease-in-out infinite alternate; }
  @keyframes bk-ribbon { from { transform: rotate(-5deg); } to { transform: rotate(6deg); } }
  .bk-hearts, .bk-sparkles { transform-box: fill-box; transform-origin: center; }

  .bk-eyes-happy, .bk-eyes-sad, .bk-mouth-open, .bk-mouth-sad,
  .bk-tear, .bk-hearts, .bk-sparkles { display: none; }
  .bk-tear, .bk-hearts, .bk-sparkles { opacity: 0; }

  .c-book.is-happy .bk-eyes-open, .c-book.is-sad .bk-eyes-open { display: none; }
  .c-book.is-happy .bk-eyes-happy { display: block; }
  .c-book.is-sad .bk-eyes-sad { display: block; }
  .c-book.is-happy .bk-mouth-smile, .c-book.is-sad .bk-mouth-smile { display: none; }
  .c-book.is-happy .bk-mouth-open { display: block; }
  .c-book.is-sad .bk-mouth-sad { display: block; }

  .c-book.is-happy .bk-jump { animation: bk-jump 1.2s cubic-bezier(.3, .9, .35, 1.15) infinite; }
  .c-book.is-happy .bk-ribbon { animation: bk-ribbon .35s ease-in-out infinite alternate; }
  .c-book.is-happy .bk-sparkles { display: block; animation: bk-spark 1.5s ease infinite; }

  .c-book.is-sad .bk-jump { transform: translateY(4px) scale(.95, .96) rotate(-2deg); }
  .c-book.is-sad .bk-bob { animation: bk-sad-sway 1.7s ease-in-out infinite; }
  .c-book.is-sad .bk-ribbon { animation: none; transform: rotate(10deg); }
  .c-book.is-sad .bk-tear { display: block; animation: bk-tear 1.4s ease-in-out infinite; }

  .c-book.is-poke .bk-jump { animation: bk-jelly .72s ease 2; }
  .c-book.is-poke .bk-hearts { display: block; animation: bk-heart 1.1s ease infinite; }
  .c-book.is-poke .bk-ribbon { animation: bk-ribbon .22s ease-in-out infinite alternate; }

  @keyframes bk-jump {
    0%   { transform: translateY(0) scale(1, 1) rotate(0deg); }
    18%  { transform: translateY(3px) scale(1.05, .94) rotate(0deg); }
    45%  { transform: translateY(-18px) scale(.97, 1.04) rotate(4deg); }
    68%  { transform: translateY(0) scale(1.045, .955) rotate(-2deg); }
    84%  { transform: translateY(0) scale(.99, 1.015) rotate(0deg); }
    100% { transform: translateY(0) scale(1, 1) rotate(0deg); }
  }
  @keyframes bk-spark {
    0%   { opacity: 0; transform: scale(.5) translateY(6px); }
    25%  { opacity: 1; transform: scale(1.08) translateY(0); }
    65%  { opacity: 1; }
    100% { opacity: 0; transform: scale(1) translateY(-10px); }
  }
  @keyframes bk-sad-sway { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(2px); } }
  @keyframes bk-tear {
    0%   { opacity: 0; transform: translateY(-2px); }
    25%  { opacity: 1; }
    100% { opacity: 0; transform: translateY(9px); }
  }
  @keyframes bk-jelly {
    0%   { transform: scale(1, 1); }
    25%  { transform: translateY(2px) scale(1.09, .87); }
    50%  { transform: translateY(-3px) scale(.95, 1.06); }
    72%  { transform: scale(1.03, .97); }
    100% { transform: scale(1, 1); }
  }
  @keyframes bk-heart {
    0%, 8% { opacity: 0; transform: scale(.5) translateY(6px); }
    25%    { opacity: 1; transform: scale(1.1) translateY(0); }
    70%    { opacity: 1; transform: scale(1) translateY(-6px); }
    100%   { opacity: 0; transform: scale(1) translateY(-15px); }
  }

  /* =====================================================
     C. 招财猫 · 元宝
     ===================================================== */
  .ct-bob { animation: ct-breathe 3s ease-in-out infinite; }
  @keyframes ct-breathe { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3.2px); } }
  .ct-jump { transform-box: fill-box; transform-origin: 50% 100%; transition: transform .25s ease; }
  .ct-eye { transform-box: fill-box; transform-origin: center; animation: ct-blink 4.6s ease-in-out infinite; }
  @keyframes ct-blink { 0%, 92%, 100% { transform: scaleY(1); } 94.5%, 96% { transform: scaleY(.08); } }
  .ct-tail { transform-box: fill-box; transform-origin: 6% 100%; animation: ct-tail 1.8s ease-in-out infinite alternate; }
  @keyframes ct-tail { from { transform: rotate(-5deg); } to { transform: rotate(7deg); } }
  .ct-paw { transform-box: fill-box; transform-origin: 100% 100%; animation: ct-wave 1.7s ease-in-out infinite alternate; }
  @keyframes ct-wave { from { transform: rotate(-4deg); } to { transform: rotate(8deg); } }
  @keyframes ct-wave-big { from { transform: rotate(-14deg); } to { transform: rotate(22deg); } }
  .ct-bell { transform-box: fill-box; transform-origin: 50% 0%; animation: ct-bell 2.4s ease-in-out infinite alternate; }
  @keyframes ct-bell { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
  .ct-ear { transform-box: fill-box; transform-origin: 50% 100%; transition: transform .3s ease; }
  .ct-hearts, .ct-sparkles, .ct-floats { transform-box: fill-box; transform-origin: center; }

  .ct-eyes-happy, .ct-eyes-sad, .ct-mouth-open, .ct-mouth-sad,
  .ct-tear, .ct-hearts, .ct-sparkles, .ct-floats { display: none; }
  .ct-tear, .ct-hearts, .ct-sparkles, .ct-floats { opacity: 0; }

  .c-cat.is-happy .ct-eyes-open, .c-cat.is-sad .ct-eyes-open { display: none; }
  .c-cat.is-happy .ct-eyes-happy { display: block; }
  .c-cat.is-sad .ct-eyes-sad { display: block; }
  .c-cat.is-happy .ct-mouth-smile, .c-cat.is-sad .ct-mouth-smile { display: none; }
  .c-cat.is-happy .ct-mouth-open { display: block; }
  .c-cat.is-sad .ct-mouth-sad { display: block; }

  .c-cat.is-happy .ct-jump { animation: ct-jump 1.25s cubic-bezier(.3, .9, .35, 1.15) infinite; }
  .c-cat.is-happy .ct-paw { animation: ct-wave-big .32s ease-in-out infinite alternate; }
  .c-cat.is-happy .ct-tail { animation-duration: .5s; }
  .c-cat.is-happy .ct-bell { animation-duration: .28s; }
  .c-cat.is-happy .ct-sparkles { display: block; animation: ct-spark 1.5s ease infinite; }
  .c-cat.is-happy .ct-floats { display: block; animation: ct-float 1.5s ease infinite; }

  .c-cat.is-sad .ct-jump { transform: translateY(4px) scale(.95, .96); }
  .c-cat.is-sad .ct-bob { animation: ct-sad-sway 1.8s ease-in-out infinite; }
  .c-cat.is-sad .ct-ear-l { transform: rotate(-20deg); }
  .c-cat.is-sad .ct-ear-r { transform: rotate(20deg); }
  .c-cat.is-sad .ct-paw { animation: none; transform: rotate(-42deg); }
  .c-cat.is-sad .ct-tail { animation-duration: 2.8s; }
  .c-cat.is-sad .ct-bell { animation: none; }
  .c-cat.is-sad .ct-tear { display: block; animation: ct-tear 1.5s ease-in-out infinite; }

  .c-cat.is-poke .ct-jump { animation: ct-jelly .72s ease 2; }
  .c-cat.is-poke .ct-hearts { display: block; animation: ct-heart 1.1s ease infinite; }
  .c-cat.is-poke .ct-tail { animation-duration: .35s; }

  @keyframes ct-jump {
    0%   { transform: translateY(0) scale(1, 1); }
    18%  { transform: translateY(3px) scale(1.05, .94); }
    45%  { transform: translateY(-19px) scale(.97, 1.04); }
    68%  { transform: translateY(0) scale(1.045, .955); }
    84%  { transform: translateY(0) scale(.99, 1.015); }
    100% { transform: translateY(0) scale(1, 1); }
  }
  @keyframes ct-spark {
    0%   { opacity: 0; transform: scale(.5) translateY(6px); }
    25%  { opacity: 1; transform: scale(1.08) translateY(0); }
    65%  { opacity: 1; }
    100% { opacity: 0; transform: scale(1) translateY(-10px); }
  }
  @keyframes ct-float {
    0%   { opacity: 0; transform: translateY(10px) scale(.6); }
    28%  { opacity: 1; transform: translateY(0) scale(1); }
    70%  { opacity: 1; }
    100% { opacity: 0; transform: translateY(-30px) scale(1.04); }
  }
  @keyframes ct-sad-sway { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(2px); } }
  @keyframes ct-tear {
    0%   { opacity: 0; transform: translateY(-2px); }
    25%  { opacity: 1; }
    100% { opacity: 0; transform: translateY(9px); }
  }
  @keyframes ct-jelly {
    0%   { transform: scale(1, 1); }
    25%  { transform: translateY(2px) scale(1.1, .86); }
    50%  { transform: translateY(-3px) scale(.95, 1.06); }
    72%  { transform: scale(1.03, .97); }
    100% { transform: scale(1, 1); }
  }
  @keyframes ct-heart {
    0%, 8% { opacity: 0; transform: scale(.5) translateY(6px); }
    25%    { opacity: 1; transform: scale(1.1) translateY(0); }
    70%    { opacity: 1; transform: scale(1) translateY(-6px); }
    100%   { opacity: 0; transform: scale(1) translateY(-15px); }
  }


  /* ===== 票票 / 阿算 / 兜兜 / 绵绵 ===== */
  /* 通用特效与默认隐藏的表情层 */
  .fx { opacity: 0; pointer-events: none; }
  .tt-stamp-bad { opacity: 0; }
  .tt-eye-sad, .tt-mouth-sad, .tt-eye-happy,
  .ac-eye-happy, .ac-mouth-happy, .ac-eye-sad, .ac-mouth-sad,
  .dn-eye-happy, .dn-mouth-happy, .dn-eye-sad, .dn-mouth-sad, .dn-sweat,
  .cl-eye-happy, .cl-mouth-happy, .cl-eye-sad, .cl-mouth-sad { display: none; }
  .eye-blink { transform-box: fill-box; transform-origin: center; animation: blink 4.6s ease-in-out infinite; }
  @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 94.5%, 96% { transform: scaleY(.08); } }
  .bob { animation: bob 3s ease-in-out infinite; }
  @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3.5px); } }
  .shadow { transform-box: fill-box; transform-origin: center; animation: shadow 3s ease-in-out infinite; }
  @keyframes shadow { 0%, 100% { transform: scaleX(1); opacity: .22; } 50% { transform: scaleX(.88); opacity: .16; } }
  .star { transform-box: fill-box; transform-origin: center; }
  .heart { transform-box: fill-box; transform-origin: center; }

  /* =====================================================
     A. 小票卷 · 票票
     ===================================================== */
  .tt-body { transform-box: fill-box; transform-origin: 50% 100%; }
  .tt-roll { transform-box: fill-box; transform-origin: center; }
  .tt-arm-l { transform-box: fill-box; transform-origin: 100% 50%; }
  .tt-arm-r { transform-box: fill-box; transform-origin: 0% 50%; }
  .tt-eye  { transform-box: fill-box; transform-origin: center; animation: blink 4.2s ease-in-out infinite; }
  .tt-float { animation: bob 3.1s ease-in-out infinite; }
  .tt-extra {
    opacity: 0; transform-box: fill-box; transform-origin: 50% 0;
    transform: translateY(-12px);
    transition: transform .36s cubic-bezier(.25, 1.2, .4, 1), opacity .25s ease;
  }
  .tt-stamp {
    opacity: 0; transform-box: fill-box; transform-origin: center;
    transform: scale(1.8) rotate(-18deg);
    transition: transform .32s cubic-bezier(.2, 1.6, .4, 1), opacity .2s ease;
  }
  .tt-tear { opacity: 0; }
  .tt-crinkle { opacity: 0; }

  .is-happy.tt .tt-body { animation: tt-happy 1.15s cubic-bezier(.3, 1.4, .5, 1) infinite; }
  @keyframes tt-happy {
    0% { transform: translateY(0) scale(1, 1); }
    24% { transform: translateY(-14px) scale(.97, 1.04); }
    55% { transform: translateY(0) scale(1.03, .96); }
    78% { transform: translateY(-4px) scale(.99, 1.02); }
    100% { transform: translateY(0) scale(1, 1); }
  }
  .is-happy.tt .tt-extra { opacity: 1; transform: translateY(16px); }
  .is-happy.tt .tt-stamp { opacity: 1; transform: scale(1) rotate(-12deg); }
  .is-happy.tt .tt-eye-open, .is-happy.tt .tt-mouth-smile { display: none; }
  .is-happy.tt .tt-eye-happy { display: block; }
  .is-happy.tt .tt-roll { animation: tt-roll-spin 1s ease-in-out infinite; }
  @keyframes tt-roll-spin { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(-16deg); } }
  .is-happy.tt .tt-sparkles { animation: fx-star 1.5s ease-out infinite; }
  .is-happy.tt .tt-arm-l { animation: tt-arm-l 1s ease-in-out infinite; }
  .is-happy.tt .tt-arm-r { animation: tt-arm-r 1s ease-in-out infinite; }

  .is-sad.tt .tt-body { transform: scale(.9, .93) rotate(-5deg) translateY(6px); }
  .is-sad.tt .tt-roll { transform: rotate(-12deg); }
  .is-sad.tt .tt-crinkle { opacity: 1; }
  .is-sad.tt .tt-tear { opacity: 1; animation: tear-fall 1.2s ease-in infinite; }
  .is-sad.tt .tt-eye-open, .is-sad.tt .tt-mouth-smile { display: none; }
  .is-sad.tt .tt-eye-sad, .is-sad.tt .tt-mouth-sad { display: block; }
  .is-sad.tt .tt-stamp-bad { opacity: 1; transform: scale(1) rotate(14deg); }

  .is-poke.tt .tt-body { animation: tt-poke .72s cubic-bezier(.25, 1.5, .4, 1) 2; }
  @keyframes tt-poke {
    0% { transform: scale(1, 1); }
    24% { transform: scale(1.16, .84) translateY(9px); }
    55% { transform: scale(.93, 1.08) translateY(-6px); }
    78% { transform: scale(1.03, .97); }
    100% { transform: scale(1, 1); }
  }
  .is-poke.tt .tt-hearts { animation: fx-heart 1.1s ease-out infinite; }

  /* =====================================================
     B. 计算器小精灵 · 阿算
     ===================================================== */
  .ac-body { transform-box: fill-box; transform-origin: 50% 100%; }
  .ac-float { animation: bob 2.9s ease-in-out infinite; }
  .ac-eye { transform-box: fill-box; transform-origin: center; animation: blink 5.1s ease-in-out infinite; }
  .ac-key { transform-box: fill-box; transform-origin: center; transition: transform .18s ease; }
  .ac-arm-l { transform-box: fill-box; transform-origin: 100% 50%; }
  .ac-arm-r { transform-box: fill-box; transform-origin: 0% 50%; }
  .ac-lcd-happy, .ac-lcd-sad, .ac-smoke { display: none; }
  .ac-sparkles { opacity: 0; }

  .is-happy.ac .ac-body { animation: ac-happy 1.15s cubic-bezier(.3, 1.4, .5, 1) infinite; }
  @keyframes ac-happy {
    0% { transform: translateY(0) rotate(0); }
    26% { transform: translateY(-13px) rotate(-4deg); }
    54% { transform: translateY(0) rotate(3deg); }
    78% { transform: translateY(-3px) rotate(-1deg); }
    100% { transform: translateY(0) rotate(0); }
  }
  .is-happy.ac .ac-eye-open, .is-happy.ac .ac-mouth-idle { display: none; }
  .is-happy.ac .ac-eye-happy, .is-happy.ac .ac-mouth-happy, .is-happy.ac .ac-lcd-happy { display: block; }
  .is-happy.ac .ac-key:nth-child(odd) { animation: key-press .45s ease-in-out infinite; }
  .is-happy.ac .ac-key:nth-child(even) { animation: key-press .45s ease-in-out .14s infinite; }
  @keyframes key-press { 0%, 100% { transform: translateY(0); } 45% { transform: translateY(3px) scale(.92); } }
  .is-happy.ac .ac-arm-l { animation: ac-arm-l 1s ease-in-out infinite; }
  .is-happy.ac .ac-arm-r { animation: ac-arm-r 1s ease-in-out infinite; }
  .is-happy.ac .ac-sparkles { animation: fx-star 1.5s ease-out infinite; }

  .is-sad.ac .ac-body { transform: rotate(-4deg) translateY(5px); }
  .is-sad.ac .ac-eye-open, .is-sad.ac .ac-mouth-idle { display: none; }
  .is-sad.ac .ac-eye-sad, .is-sad.ac .ac-mouth-sad, .is-sad.ac .ac-lcd-sad, .is-sad.ac .ac-smoke { display: block; }
  .is-sad.ac .ac-smoke { opacity: .65; animation: smoke-up 1.5s ease-in-out infinite; }
  @keyframes smoke-up {
    0%, 100% { transform: translateY(3px) scale(.92); opacity: .45; }
    50% { transform: translateY(-8px) scale(1.12); opacity: .8; }
  }

  .is-poke.ac .ac-body { animation: ac-poke .72s cubic-bezier(.25, 1.5, .4, 1) 2; }
  @keyframes ac-poke {
    0% { transform: scale(1, 1); }
    24% { transform: scale(1.12, .86) translateY(8px); }
    55% { transform: scale(.95, 1.06) translateY(-5px); }
    100% { transform: scale(1, 1); }
  }
  .is-poke.ac .ac-hearts { animation: fx-heart 1.1s ease-out infinite; }

  /* =====================================================
     C. 零钱包小恐龙 · 兜兜
     ===================================================== */
  .dn-body { transform-box: fill-box; transform-origin: 50% 100%; }
  .dn-float { animation: bob 3.2s ease-in-out infinite; }
  .dn-eye { transform-box: fill-box; transform-origin: center; animation: blink 4.7s ease-in-out infinite; }
  .dn-tail { transform-box: fill-box; transform-origin: 15% 85%; animation: dn-tail 2.6s ease-in-out infinite; }
  @keyframes dn-tail { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(-9deg); } }
  .dn-belly { transform-box: fill-box; transform-origin: center; transition: transform .3s ease; }
  .dn-zip { transform-box: fill-box; transform-origin: center; transition: transform .3s ease; }
  .dn-coin { opacity: 0; transform-box: fill-box; transform-origin: center; }
  .dn-sweat { opacity: 0; }
  .dn-sparkles { opacity: 0; }

  .is-happy.dn .dn-body { animation: dn-happy 1.15s cubic-bezier(.3, 1.4, .5, 1) infinite; }
  @keyframes dn-happy {
    0% { transform: translateY(0) scale(1); }
    28% { transform: translateY(-13px) scale(1.02, .98); }
    58% { transform: translateY(0) scale(.97, 1.04); }
    100% { transform: translateY(0) scale(1); }
  }
  .is-happy.dn .dn-eye-open, .is-happy.dn .dn-mouth-idle { display: none; }
  .is-happy.dn .dn-eye-happy, .is-happy.dn .dn-mouth-happy { display: block; }
  .is-happy.dn .dn-zip { transform: scaleY(1.55); }
  .is-happy.dn .dn-coin { animation: coin-drop 1.2s ease-in infinite; }
  @keyframes coin-drop {
    0% { opacity: 1; transform: translate(34px, -46px) scale(1) rotate(0); }
    62% { opacity: 1; transform: translate(0, 0) scale(1) rotate(180deg); }
    100% { opacity: 0; transform: translate(-4px, 14px) scale(.4) rotate(240deg); }
  }
  .is-happy.dn .dn-tail { animation: dn-tail-fast .32s ease-in-out infinite; }
  @keyframes dn-tail-fast { 0%, 100% { transform: rotate(-14deg); } 50% { transform: rotate(14deg); } }
  .is-happy.dn .dn-sparkles { animation: fx-star 1.5s ease-out infinite; }

  .is-sad.dn .dn-body { transform: rotate(-4deg) translateY(5px); }
  .is-sad.dn .dn-belly { transform: scale(1.13, 1.15); }
  .is-sad.dn .dn-zip { transform: scale(1.12, 2.1); }
  .is-sad.dn .dn-eye-open, .is-sad.dn .dn-mouth-idle { display: none; }
  .is-sad.dn .dn-eye-sad, .is-sad.dn .dn-mouth-sad, .is-sad.dn .dn-sweat { display: block; }

  .is-poke.dn .dn-body { animation: dn-poke .72s cubic-bezier(.25, 1.5, .4, 1) 2; }
  @keyframes dn-poke {
    0% { transform: scale(1, 1); }
    24% { transform: scale(1.14, .84) translateY(9px); }
    55% { transform: scale(.94, 1.08) translateY(-5px); }
    100% { transform: scale(1, 1); }
  }
  .is-poke.dn .dn-tail { animation: dn-tail-fast .28s ease-in-out infinite; }
  .is-poke.dn .dn-hearts { animation: fx-heart 1.1s ease-out infinite; }

  /* =====================================================
     D. 云朵储蓄罐 · 绵绵
     ===================================================== */
  .cl-body { transform-box: fill-box; transform-origin: 50% 100%; }
  .cl-float { animation: cl-breathe 3.4s ease-in-out infinite; }
  @keyframes cl-breathe { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-4px) scale(1.02, .98); } }
  .cl-eye { transform-box: fill-box; transform-origin: center; animation: blink 4.9s ease-in-out infinite; }
  .cl-slot { transform-box: fill-box; transform-origin: center; }
  .cl-coin-top { transform-box: fill-box; transform-origin: center; animation: coin-wait 2.4s ease-in-out infinite; }
  @keyframes coin-wait { 0%, 100% { transform: translateY(0) rotate(-8deg); } 50% { transform: translateY(-4px) rotate(8deg); } }
  .cl-raincloud { opacity: 0; transition: opacity .3s ease; }
  .cl-raindrops { opacity: 0; }
  .cl-coins { opacity: 0; }
  .cl-sparkles { opacity: 0; }

  .is-happy.cl .cl-body { animation: cl-happy 1.2s cubic-bezier(.3, 1.4, .5, 1) infinite; }
  @keyframes cl-happy {
    0% { transform: translateY(0) scale(1); }
    28% { transform: translateY(-14px) scale(1.06, .95); }
    58% { transform: translateY(2px) scale(.96, 1.05); }
    100% { transform: translateY(0) scale(1); }
  }
  .is-happy.cl .cl-eye-open, .is-happy.cl .cl-mouth-idle { display: none; }
  .is-happy.cl .cl-eye-happy, .is-happy.cl .cl-mouth-happy { display: block; }
  .is-happy.cl .cl-slot { transform: scaleX(1.18); }
  .is-happy.cl .cl-coin-top { animation: cl-coin-in 1s ease-in infinite; }
  @keyframes cl-coin-in {
    0% { transform: translateY(0) scale(1) rotate(0); opacity: 1; }
    65% { transform: translateY(18px) scale(.8) rotate(180deg); opacity: 1; }
    100% { transform: translateY(26px) scale(.2) rotate(240deg); opacity: 0; }
  }
  .is-happy.cl .cl-coins { animation: fx-star 1.5s ease-out infinite; }
  .is-happy.cl .cl-sparkles { animation: fx-star 1.5s ease-out infinite; }

  .is-sad.cl .cl-raincloud { opacity: 1; }
  .is-sad.cl .cl-raindrops { opacity: 1; animation: rain-fall .9s ease-in-out infinite; }
  @keyframes rain-fall {
    0%, 100% { transform: translateY(-3px); }
    50% { transform: translateY(5px); }
  }
  .is-sad.cl .cl-eye-open, .is-sad.cl .cl-mouth-idle { display: none; }
  .is-sad.cl .cl-eye-sad, .is-sad.cl .cl-mouth-sad { display: block; }
  .is-sad.cl .cl-body { transform: translateY(5px) scale(.97); }
  .is-sad.cl .cl-coin-top { display: none; }

  .is-poke.cl .cl-body { animation: cl-poke .72s cubic-bezier(.25, 1.5, .4, 1) 2; }
  @keyframes cl-poke {
    0% { transform: scale(1, 1); }
    24% { transform: scale(1.18, .78) translateY(14px); }
    56% { transform: scale(.93, 1.1) translateY(-6px); }
    80% { transform: scale(1.03, .98); }
    100% { transform: scale(1, 1); }
  }
  .is-poke.cl .cl-hearts { animation: fx-heart 1.1s ease-out infinite; }

  /* 通用粒子动画 */
  @keyframes fx-star {
    0% { opacity: 0; transform: scale(.4); }
    24% { opacity: 1; transform: scale(1.1); }
    100% { opacity: 0; transform: scale(1.3) translateY(-10px); }
  }
  @keyframes fx-heart {
    0% { opacity: 0; transform: translateY(6px) scale(.5); }
    30% { opacity: 1; transform: translateY(-3px) scale(1.1); }
    100% { opacity: 0; transform: translateY(-26px) scale(1); }
  }
  @keyframes tear-fall {
    0% { opacity: 0; transform: translateY(0); }
    20% { opacity: 1; }
    100% { opacity: 0; transform: translateY(18px); }
  }
  .is-sad .dn-sweat { animation: tear-fall 1.3s ease-in infinite; }

  /* ===== 视线跟随：8 个形象的瞳孔 / 眼球跟随指针 ===== */
  .look-eye { transform-box: fill-box; transform-origin: center; transition: transform .14s ease-out; }
  .mascot-art:not(.is-still) .look-eye {
    transform: translate(calc(var(--look-x, 0) * 4px), calc(var(--look-y, 0) * 3.2px));
  }
  .mascot-art:not(.is-still).tt .look-eye,
  .mascot-art:not(.is-still).ac .look-eye,
  .mascot-art:not(.is-still).dn .look-eye,
  .mascot-art:not(.is-still).cl .look-eye {
    transform: translate(calc(var(--look-x, 0) * 2.6px), calc(var(--look-y, 0) * 2.1px));
  }
  /* 身体随视线轻微转向（3D 翻转 / 探头时让位给专属动画） */
  .mascot-art:not(.is-still):not(.is-flip):not(.is-peek) > svg {
    transform: rotate(calc(var(--look-x, 0) * 2.2deg)) translateX(calc(var(--look-x, 0) * 2.4px));
  }

  /* ===== 9 个扩展动作的通用身体动画（作用于 8 个形象） ===== */
  .is-walk > svg   { animation: xa-walk 1.05s ease-in-out infinite; }
  .is-sleep > svg  { animation: xa-sleep 3.6s ease-in-out infinite; transform-origin: 50% 100%; }
  .is-upgrade > svg { animation: xa-upgrade 2.8s ease-in-out infinite; }
  .is-flip { perspective: 700px; }
  .is-flip > svg   { animation: xa-flip 2.6s cubic-bezier(.45, .05, .4, .95) infinite; transform-origin: 50% 46%; }
  .is-wave > svg   { animation: xa-wave 1.5s ease-in-out infinite; transform-origin: 50% 100%; }
  .is-eat > svg    { animation: xa-chew 3s ease-in-out infinite; transform-origin: 50% 50%; }
  .is-star > svg   { animation: xa-star 1.8s ease-in-out infinite; }
  .is-dance > svg  { animation: xa-dance 1s ease-in-out infinite; transform-origin: 50% 100%; }
  .is-peek { clip-path: inset(0 -14% 0 -14%); }
  .is-peek > svg   { animation: xa-peek 3.6s cubic-bezier(.3, .8, .4, 1) infinite; transform-origin: 50% 100%; }
  /* 翻转时停掉内部呼吸，让 3D 轮廓更干净 */
  .is-flip .m-bob, .is-flip .pg-bob, .is-flip .ct-bob, .is-flip .cl-bob,
  .is-flip .pg-ear, .is-flip .pg-tail, .is-flip .bk-ribbon,
  .is-flip .ct-tail, .is-flip .ct-wave, .is-flip .dn-tail,
  .is-flip .cl-coin-top, .is-flip .tt-roll { animation: none; }

  @keyframes xa-walk {
    0%, 100% { transform: translateX(-9px) translateY(0) rotate(0deg); }
    25%      { transform: translateX(-4px) translateY(-8px) rotate(-3deg); }
    50%      { transform: translateX(9px) translateY(0) rotate(0deg); }
    75%      { transform: translateX(4px) translateY(-8px) rotate(3deg); }
  }
  @keyframes xa-sleep {
    0%, 100% { transform: rotate(-2.8deg) translateY(2px); }
    50%      { transform: rotate(2.8deg) translateY(3px); }
  }
  @keyframes xa-upgrade {
    0%, 20%, 100% { transform: translateY(0) scale(1, 1) rotate(0deg); }
    26% { transform: translateY(3px) scale(1.05, .94) rotate(0deg); }
    34% { transform: translateY(-16px) scale(.97, 1.04) rotate(-4deg); }
    42% { transform: translateY(0) scale(1.05, .95) rotate(0deg); }
    50% { transform: translateY(-10px) scale(.98, 1.02) rotate(4deg); }
    58% { transform: translateY(0) scale(1.03, .97) rotate(0deg); }
    64%, 100% { transform: translateY(0) scale(1, 1) rotate(0deg); }
  }
  @keyframes xa-flip {
    0%, 6%   { transform: translateY(0) rotateY(0deg); }
    12%      { transform: translateY(-6px) rotateY(0deg); }
    46%      { transform: translateY(-16px) rotateY(180deg); }
    82%      { transform: translateY(-5px) rotateY(360deg); }
    90%, 100%{ transform: translateY(0) rotateY(360deg); }
  }
  @keyframes xa-wave {
    0%, 100% { transform: rotate(-1.8deg) translateY(0); }
    50%      { transform: rotate(1.8deg) translateY(-2px); }
  }
  @keyframes xa-chew {
    0%, 38% { transform: scale(1, 1); }
    46%     { transform: scale(1.045, .975); }
    52%     { transform: scale(1.008, .995); }
    58%     { transform: scale(1.045, .975); }
    64%     { transform: scale(1.008, .995); }
    72%, 100% { transform: scale(1, 1); }
  }
  @keyframes xa-star {
    0%, 100% { transform: translateY(0); }
    50%      { transform: translateY(-6px); }
  }
  @keyframes xa-dance {
    0%, 100% { transform: translateY(0) rotate(-6deg); }
    25%      { transform: translateY(-5px) rotate(0deg); }
    50%      { transform: translateY(0) rotate(6deg); }
    75%      { transform: translateY(-5px) rotate(0deg); }
  }
  @keyframes xa-peek {
    0%, 6%   { transform: translateY(120px) rotate(0deg); }
    16%      { transform: translateY(-7px) rotate(0deg); }
    22%      { transform: translateY(0) rotate(0deg); }
    32%, 44% { transform: translateY(0) rotate(-5deg); }
    54%, 66% { transform: translateY(0) rotate(5deg); }
    72%      { transform: translateY(0) rotate(0deg); }
    80%, 100%{ transform: translateY(120px) rotate(0deg); }
  }

  /* ===== 通用特效层：按 8 个角色眼睛位置对齐 ===== */
  .m-coin { --eye-y: 48.6%; --eye-gap: 19%;   --eye-ink: #5a3305; }
  .c-pig  { --eye-y: 50%;   --eye-gap: 23.6%; --eye-ink: #6b2a3a; }
  .c-book { --eye-y: 47.3%; --eye-gap: 20.9%; --eye-ink: #5c1020; }
  .c-cat  { --eye-y: 44.5%; --eye-gap: 23.6%; --eye-ink: #5a3a2a; }
  .tt     { --eye-y: 54.5%; --eye-gap: 18.2%; --eye-ink: #3d2c1a; }
  .ac     { --eye-y: 32.7%; --eye-gap: 16.4%; --eye-ink: #c8ffe9; --eye-scale: .62; }
  .dn     { --eye-y: 39.1%; --eye-gap: 17.3%; --eye-ink: #2e3a24; }
  .cl     { --eye-y: 50.9%; --eye-gap: 18.2%; --eye-ink: #3a4c5e; }

  .fx-layer { position: absolute; inset: 0; pointer-events: none; overflow: visible; }
  .mascot-art .fx-layer > * { display: none; }
  /* 瞌睡 / 星星眼 / 升级时隐藏原睁眼，改用覆盖表情 */
  .is-sleep :is(.eyes-open, .pg-eyes-open, .bk-eyes-open, .ct-eyes-open, .tt-eye-open, .ac-eye-open, .dn-eye-open, .cl-eye-open),
  .is-star  :is(.eyes-open, .pg-eyes-open, .bk-eyes-open, .ct-eyes-open, .tt-eye-open, .ac-eye-open, .dn-eye-open, .cl-eye-open),
  .is-upgrade :is(.eyes-open, .pg-eyes-open, .bk-eyes-open, .ct-eyes-open, .tt-eye-open, .ac-eye-open, .dn-eye-open, .cl-eye-open) {
    display: none !important;
  }
  .fx-eyes { position: absolute; inset: 0; }
  .mascot-art.is-sleep .fx-eyes-sleep,
  .mascot-art.is-star .fx-eyes-star,
  .mascot-art.is-upgrade .fx-eyes-star { display: block; }
  .mascot-art .fx-eye {
    position: absolute;
    top: var(--eye-y);
    width: calc(15% * var(--eye-scale, 1));
    height: calc(13.5% * var(--eye-scale, 1));
    transform: translate(-50%, -50%);
    color: var(--eye-ink, #5a3305);
  }
  .fx-eye-l { left: calc(50% - var(--eye-gap, 20%) / 2); }
  .fx-eye-r { left: calc(50% + var(--eye-gap, 20%) / 2); }
  .is-star .fx-eye, .is-upgrade .fx-eye { animation: xa-eye-shine 1.8s ease-in-out infinite; }
  @keyframes xa-eye-shine { 0%, 100% { transform: translate(-50%, -50%) scale(1); } 50% { transform: translate(-50%, -50%) scale(1.18); } }

  /* Zzz + 鼻涕泡 */
  .mascot-art.is-sleep .fx-zzz, .mascot-art.is-sleep .fx-snot { display: block; }
  .fx-zzz { position: absolute; right: 2%; top: 6%; width: 34%; height: 42%; }
  .fx-zzz .z {
    position: absolute; right: 0; font-size: 16px; font-weight: 900; color: #7b9cd6;
    animation: xa-z 2.4s ease-in-out infinite;
  }
  .fx-zzz .z2 { right: 28%; top: 22%; font-size: 13px; animation-delay: .5s; }
  .fx-zzz .z3 { right: 52%; top: 46%; font-size: 11px; animation-delay: 1s; }
  @keyframes xa-z {
    0%   { opacity: 0; transform: translateY(6px) scale(.8); }
    30%  { opacity: 1; transform: translateY(0) scale(1); }
    100% { opacity: 0; transform: translateY(-14px) scale(1.15); }
  }
  .fx-snot {
    position: absolute; left: calc(50% - 4px); top: calc(var(--eye-y) + 11%);
    width: 13px; height: 13px; border-radius: 50%;
    background: radial-gradient(circle at 32% 30%, #fff, #d9eeff 62%, #96c9f5);
    border: 1px solid #a9d6f7;
    animation: xa-snot 3.6s ease-in-out infinite;
  }
  @keyframes xa-snot { 0%, 100% { transform: scale(.55); opacity: .5; } 50% { transform: scale(1.18); opacity: 1; } }

  /* 皇冠 + 彩带 */
  .mascot-art.is-upgrade .fx-crown, .mascot-art.is-upgrade .fx-confetti { display: block; }
  .mascot-art .fx-crown {
    position: absolute; left: 50%; top: 1%; width: 34%; height: 24%;
    transform-origin: 50% 100%; animation: xa-crown 2.8s ease-in-out infinite;
    filter: drop-shadow(0 3px 5px rgba(181, 122, 18, .25));
  }
  @keyframes xa-crown {
    0%       { opacity: 0; transform: translate(-50%, -28px) scale(.85) rotate(-12deg); }
    10%      { opacity: 1; transform: translate(-50%, 3px) scale(1.08) rotate(0deg); }
    16%, 84% { opacity: 1; transform: translate(-50%, 0) scale(1) rotate(0deg); }
    92%, 100%{ opacity: 0; transform: translate(-50%, -14px) scale(1); }
  }
  .fx-confetti { position: absolute; inset: 0; }
  .fx-confetti .cf {
    position: absolute; top: 0; width: 7px; height: 11px; border-radius: 2px;
    animation: xa-confetti 2.8s linear infinite;
  }
  .cf1 { left: 8%; background: #ff5c7a; animation-delay: -.1s; }
  .cf2 { left: 22%; background: #ffc93c; animation-delay: -.4s; }
  .cf3 { left: 36%; background: #6ec6ff; animation-delay: -.7s; }
  .cf4 { left: 52%; background: #8be0c3; animation-delay: -1s; }
  .cf5 { left: 66%; background: #ff2b4e; animation-delay: -1.3s; }
  .cf6 { left: 80%; background: #ffc93c; animation-delay: -1.6s; }
  .cf7 { left: 92%; background: #a9d2f2; animation-delay: -1.9s; }
  .cf8 { left: 15%; background: #ffd977; animation-delay: -2.2s; }
  @keyframes xa-confetti {
    0%   { opacity: 0; transform: translateY(-14px) rotate(0deg); }
    12%  { opacity: 1; }
    100% { opacity: 0; transform: translateY(96px) rotate(220deg); }
  }

  /* 跳舞：音符 */
  .mascot-art.is-dance .fx-notes { display: block; }
  .fx-notes { position: absolute; right: 0; top: 12%; width: 30%; height: 50%; }
  .fx-notes .note {
    position: absolute; font-size: 18px; font-weight: 800; color: #ff5c7a;
    animation: xa-note 1.8s ease-in-out infinite;
  }
  .fx-notes .n2 { left: 40%; top: 28%; font-size: 15px; color: #ffb020; animation-delay: .5s; }
  .fx-notes .n3 { left: 70%; top: 58%; font-size: 13px; color: #a06bff; animation-delay: 1s; }
  @keyframes xa-note {
    0%   { opacity: 0; transform: translateY(8px) scale(.7); }
    25%  { opacity: 1; transform: translateY(0) scale(1); }
    100% { opacity: 0; transform: translateY(-18px) scale(1.15); }
  }

  /* 星星眼 / 升级 / 吃金币：闪光星星 */
  .mascot-art.is-star .fx-stars, .mascot-art.is-upgrade .fx-stars, .mascot-art.is-eat .fx-stars { display: block; }
  .fx-stars { position: absolute; inset: 0; }
  .fx-stars .st { position: absolute; width: 13px; height: 13px; animation: xa-twinkle 1.8s ease-in-out infinite; }
  .fx-stars .s1 { left: 7%; top: 16%; }
  .fx-stars .s2 { right: 6%; top: 24%; animation-delay: .3s; }
  .fx-stars .s3 { left: 14%; top: 62%; animation-delay: .6s; }
  .fx-stars .s4 { right: 12%; top: 68%; animation-delay: .9s; }
  .fx-stars .s5 { left: 50%; top: 2%; animation-delay: 1.2s; }
  .is-eat .fx-stars .st { animation: xa-twinkle 3s ease-in-out infinite; animation-delay: 2.1s; }
  @keyframes xa-twinkle {
    0%, 100% { opacity: .3; transform: scale(.7); }
    50%      { opacity: 1; transform: scale(1.2); }
  }

  /* 吃金币：飞入的小金币 */
  .mascot-art.is-eat .fx-snack { display: block; }
  .mascot-art .fx-snack { position: absolute; right: 6%; top: 12%; width: 22%; height: 22%; animation: xa-snack 3s ease-in-out infinite; }
  @keyframes xa-snack {
    0%, 10%   { opacity: 0; transform: translate(0, 0) scale(1) rotate(0deg); }
    16%       { opacity: 1; transform: translate(-5px, -4px) scale(1) rotate(20deg); }
    30%       { opacity: 1; transform: translate(-40px, 44px) scale(.42) rotate(180deg); }
    36%, 100% { opacity: 0; transform: translate(-44px, 48px) scale(.15) rotate(220deg); }
  }

  /* 挥手：右侧光波 */
  .mascot-art.is-wave .fx-wave { display: block; }
  .fx-wave { position: absolute; right: 2%; top: 30%; width: 18%; height: 30%; }
  .fx-wave i {
    position: absolute; right: 0; width: 13px; height: 13px;
    border: 2.5px solid #ffc93c; border-left: 0; border-bottom: 0;
    border-radius: 50%; transform: rotate(32deg);
    animation: xa-wave-ray 1.5s ease-in-out infinite;
  }
  .fx-wave i:nth-child(2) { right: 9px; top: 8px; animation-delay: .25s; }
  .fx-wave i:nth-child(3) { right: 17px; top: 16px; animation-delay: .5s; }
  @keyframes xa-wave-ray {
    0%, 100% { opacity: 0; transform: rotate(32deg) scale(.7); }
    40%      { opacity: 1; transform: rotate(32deg) scale(1); }
  }

</style>
