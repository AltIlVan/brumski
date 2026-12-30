import { sfx } from './audio.js';

export function runPhoneScene(story, onFinish) {
  const home = document.getElementById('phone-home');
  const chat = document.getElementById('phone-chat');
  const notif = document.getElementById('notif-banner');
  const notifText = document.getElementById('notif-text');
  const homeHint = document.getElementById('home-hint');
  const msgList = document.getElementById('chat-messages');
  const typingEl = document.getElementById('chat-typing');
  const choicesEl = document.getElementById('chat-choices');
  const footerAction = document.getElementById('chat-footer-action');
  const leaveBtn = document.getElementById('btn-leave-house');

  home.classList.remove('hidden');
  chat.classList.add('hidden');
  notif.classList.add('hidden');
  msgList.innerHTML = '';
  choicesEl.innerHTML = '';
  choicesEl.classList.add('hidden');
  footerAction.classList.add('hidden');
  typingEl.classList.add('hidden');

  notifText.textContent = story.chat.notification;
  homeHint.textContent = 'tunggu bentar...';

  // Show notification after short delay
  const notifTimer = setTimeout(() => {
    notif.classList.remove('hidden');
    homeHint.textContent = 'ketuk notifikasi untuk membuka chat';
    sfx.notif();
  }, 650);

  const openChat = () => {
    clearTimeout(notifTimer);
    sfx.tap();
    home.classList.add('hidden');
    chat.classList.remove('hidden');
    playSteps(0);
  };

  notif.onclick = openChat;

  function addBubble(text, side = 'in', deleted = false) {
    const div = document.createElement('div');
    div.className = `bubble ${side}${deleted ? ' deleted' : ''}`;
    div.textContent = text;
    msgList.appendChild(div);
    msgList.scrollTop = msgList.scrollHeight;
    return div;
  }

  function showTyping(ms, cb) {
    typingEl.classList.remove('hidden');
    msgList.scrollTop = msgList.scrollHeight;
    setTimeout(() => {
      typingEl.classList.add('hidden');
      cb();
    }, ms);
  }

  function playSteps(idx) {
    const steps = story.chat.steps;
    if (idx >= steps.length) {
      footerAction.classList.remove('hidden');
      leaveBtn.onclick = () => {
        sfx.tap();
        onFinish();
      };
      return;
    }

    const step = steps[idx];
    if (step.choices) {
      choicesEl.innerHTML = '';
      choicesEl.classList.remove('hidden');
      step.choices.forEach((c) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.textContent = c.text;
        btn.onclick = () => {
          sfx.tap();
          choicesEl.classList.add('hidden');
          addBubble(c.reply, 'out');
          showTyping(650, () => {
            addBubble(c.reaction, 'in');
            sfx.notif();
            setTimeout(() => playSteps(idx + 1), 350);
          });
        };
        choicesEl.appendChild(btn);
      });
      return;
    }

    showTyping(step.delay || 600, () => {
      const b = addBubble(step.text, 'in');
      sfx.notif();
      if (step.deleteAfter) {
        setTimeout(() => {
          b.textContent = '🚫 Pesan ini telah dihapus';
          b.classList.add('deleted');
          setTimeout(() => playSteps(idx + 1), 350);
        }, step.deleteAfter);
      } else {
        setTimeout(() => playSteps(idx + 1), 280);
      }
    });
  }
}
