<script setup>
import { computed, nextTick, ref } from 'vue';
import {
  Bot,
  CheckCircle2,
  Loader2,
  Rocket,
  Send,
  ServerCog,
  Sparkles,
  TerminalSquare,
} from '@lucide/vue';

const deployStatus = ref('idle');
const deployMessage = ref('Netlify Function 연결을 아직 확인하지 않았습니다.');
const deployCheckedAt = ref('');
const input = ref('');
const isSending = ref(false);
const messages = ref([
  {
    role: 'assistant',
    content:
      '안녕하세요. 이 화면은 Vue 3 프론트와 Netlify Functions 기반 LLM 챗봇 연결 테스트용입니다.',
  },
]);
const chatLog = ref(null);

const statusLabel = computed(() => {
  if (deployStatus.value === 'checking') return '확인 중';
  if (deployStatus.value === 'online') return '연결됨';
  if (deployStatus.value === 'error') return '오류';
  return '대기';
});

async function checkDeploy() {
  deployStatus.value = 'checking';
  deployMessage.value = 'Netlify Function 응답을 확인하고 있습니다.';

  try {
    const response = await fetch('/.netlify/functions/health');
    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(data.error || 'Function 응답이 올바르지 않습니다.');
    }

    deployStatus.value = 'online';
    deployMessage.value = `${data.service} 응답이 정상입니다.`;
    deployCheckedAt.value = new Intl.DateTimeFormat('ko-KR', {
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(new Date(data.checkedAt));
  } catch (error) {
    deployStatus.value = 'error';
    deployMessage.value =
      error instanceof Error ? error.message : 'Function 확인에 실패했습니다.';
    deployCheckedAt.value = '';
  }
}

async function sendMessage() {
  const content = input.value.trim();

  if (!content || isSending.value) return;

  messages.value.push({ role: 'user', content });
  input.value = '';
  isSending.value = true;
  await scrollToBottom();

  try {
    const response = await fetch('/.netlify/functions/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: messages.value.slice(-8) }),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || '챗봇 응답을 가져오지 못했습니다.');
    }

    messages.value.push({
      role: 'assistant',
      content: data.reply,
      model: data.model,
    });
  } catch (error) {
    messages.value.push({
      role: 'assistant',
      content:
        error instanceof Error
          ? error.message
          : '알 수 없는 오류가 발생했습니다.',
    });
  } finally {
    isSending.value = false;
    await scrollToBottom();
  }
}

async function scrollToBottom() {
  await nextTick();
  chatLog.value?.scrollTo({
    top: chatLog.value.scrollHeight,
    behavior: 'smooth',
  });
}
</script>

<template>
  <main class="app-shell">
    <section class="status-band" aria-label="배포 상태">
      <div class="brand-lockup">
        <div class="brand-mark" aria-hidden="true">
          <Rocket :size="24" />
        </div>
        <div>
          <p class="eyebrow">Vue 3 + Netlify Functions</p>
          <h1>배포 테스트와 LLM 챗봇</h1>
        </div>
      </div>

      <div class="status-actions">
        <div class="status-pill" :data-status="deployStatus">
          <span class="pulse" aria-hidden="true"></span>
          {{ statusLabel }}
        </div>
        <button class="icon-button" type="button" @click="checkDeploy">
          <Loader2 v-if="deployStatus === 'checking'" class="spin" :size="18" />
          <CheckCircle2 v-else :size="18" />
          <span>배포 확인</span>
        </button>
      </div>
    </section>

    <section class="workspace-grid">
      <aside class="deploy-panel" aria-label="Netlify 배포 테스트">
        <div class="panel-heading">
          <ServerCog :size="22" />
          <div>
            <p class="eyebrow">Deploy Probe</p>
            <h2>Netlify Function 상태</h2>
          </div>
        </div>

        <div class="terminal-art" aria-hidden="true">
          <div class="terminal-bar">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <div class="terminal-lines">
            <i></i>
            <i></i>
            <i></i>
            <i></i>
          </div>
        </div>

        <p class="status-copy">{{ deployMessage }}</p>
        <p v-if="deployCheckedAt" class="timestamp">마지막 확인: {{ deployCheckedAt }}</p>

        <div class="config-list">
          <div>
            <TerminalSquare :size="18" />
            <span>Build</span>
            <strong>npm run build</strong>
          </div>
          <div>
            <Sparkles :size="18" />
            <span>Secret</span>
            <strong>OPENAI_API_KEY</strong>
          </div>
        </div>
      </aside>

      <section class="chat-panel" aria-label="LLM 챗봇">
        <div class="panel-heading chat-heading">
          <Bot :size="22" />
          <div>
            <p class="eyebrow">Server-Side LLM</p>
            <h2>LLM 챗봇</h2>
          </div>
        </div>

        <div ref="chatLog" class="chat-log">
          <article
            v-for="(message, index) in messages"
            :key="`${message.role}-${index}`"
            class="message"
            :class="message.role"
          >
            <p>{{ message.content }}</p>
            <small v-if="message.model">{{ message.model }}</small>
          </article>
          <article v-if="isSending" class="message assistant pending">
            <Loader2 class="spin" :size="16" />
            <p>응답을 생성하고 있습니다.</p>
          </article>
        </div>

        <form class="composer" @submit.prevent="sendMessage">
          <label class="sr-only" for="chat-input">챗봇 메시지</label>
          <textarea
            id="chat-input"
            v-model="input"
            rows="2"
            placeholder="Netlify Function을 통해 LLM에게 보낼 메시지"
            @keydown.enter.exact.prevent="sendMessage"
          ></textarea>
          <button class="send-button" type="submit" :disabled="!input.trim() || isSending">
            <Loader2 v-if="isSending" class="spin" :size="18" />
            <Send v-else :size="18" />
            <span>전송</span>
          </button>
        </form>
      </section>
    </section>
  </main>
</template>
