// Summary Bell for SillyTavern
// Bell shows up every X messages. Press it to send your summary prompt,
// the char replies, you check it in a popup, then it saves + hides automatically.

import { getContext, extension_settings } from '../../../extensions.js';

const MODULE = 'summary_bell';
const PROMPT_KEY = 'summary_bell_memory';

const DEFAULT_PROMPT = `Pause the roleplay, then extract and summarize the key events in the role-play into a timeline summary, following this template:

<summary>

### [Date (MM-DD-YYYY), Location]:

   - Major Events:
     - List 3-5 key events that significantly advanced the plot or narrative.
     - Focus on impactful actions, decisions, or moments of tension.
   - Minor Details & Character Moments:
     - Include 2-3 subtle character interactions, environmental descriptions, or minor choices that added depth or foreshadowed future developments.
   - Outcome:
     - Summarize the session's resolution and the current state of the narrative in 1-2 concise sentences.

### [Date (MM-DD-YYYY), Location]: (Repeat for additional entries)

</summary>

---

Focus:
- Brevity: Keep each section concise and to the point.
- Impactful Events: Highlight key plot points driving the story forward.
- Subtle Nuances: Mention smaller details or moments enriching character development or atmosphere.
- Clear Progression: Ensure each "Outcome" reflects the story's forward movement.`;

const NO_REPEAT = `- DO NOT REPEAT story beats already existing in LONG-TERM MEMORIES/SUMMARY. You must CONTINUE where you last left off if there's already existing one.`;

const defaults = {
    interval: 25,
    keepVisible: 2,
    prompt: DEFAULT_PROMPT,
};

let pending = null; // { idx, time, sig, shown }
let busy = false;

/* ---------- styles (inlined, no separate css file) ---------- */

const STYLE = `
#sb_bell {
    display: none;
    position: fixed;
    right: 14px;
    bottom: 120px;
    z-index: 3000;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    align-items: center;
    justify-content: center;
    background: var(--SmartThemeBlurTintColor, #222);
    border: 1px solid var(--SmartThemeBorderColor, #888);
    color: var(--SmartThemeBodyColor, #eee);
    font-size: 20px;
    cursor: pointer;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
}

#sb_bell.sb-due {
    display: flex;
    animation: sb-ring 2s ease-in-out infinite;
}

#sb_bell .sb-badge {
    position: absolute;
    top: -5px;
    right: -5px;
    min-width: 20px;
    height: 20px;
    padding: 0 4px;
    box-sizing: border-box;
    border-radius: 10px;
    background: #c0556e;
    color: #fff;
    font-size: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
}

@keyframes sb-ring {
    0%, 60%, 100% { transform: rotate(0deg); }
    10% { transform: rotate(16deg); }
    20% { transform: rotate(-14deg); }
    30% { transform: rotate(10deg); }
    40% { transform: rotate(-8deg); }
    50% { transform: rotate(4deg); }
}

#sb_modal {
    position: fixed;
    inset: 0;
    z-index: 99999;
    background: rgba(0, 0, 0, 0.65);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px;
    box-sizing: border-box;
}

#sb_modal .sb-box {
    width: 100%;
    max-width: 560px;
    max-height: 92vh;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 14px;
    box-sizing: border-box;
    border-radius: 14px;
    background: var(--SmartThemeBlurTintColor, #1c1c1c);
    border: 1px solid var(--SmartThemeBorderColor, #777);
    color: var(--SmartThemeBodyColor, #eee);
}

#sb_modal h3 {
    margin: 0;
}

#sb_modal textarea {
    flex: 1;
    min-height: 40vh;
    resize: none;
}

#sb_modal .sb-buttons,
#sb_settings .sb-row {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    flex-wrap: wrap;
}

#sb_settings label {
    display: block;
    margin-top: 10px;
}
`;

function injectStyle() {
    if (document.getElementById('sb_style')) return;
    const el = document.createElement('style');
    el.id = 'sb_style';
    el.textContent = STYLE;
    document.head.appendChild(el);
}

/* ---------- settings + per-chat state ---------- */

function getSettings() {
    if (!extension_settings[MODULE]) extension_settings[MODULE] = {};
    const s = extension_settings[MODULE];
    for (const k of Object.keys(defaults)) {
        if (s[k] === undefined) s[k] = defaults[k];
    }
    return s;
}

function saveSettings() {
    getContext().saveSettingsDebounced();
}

function getState(create = false) {
    const md = getContext().chatMetadata;
    if (!md) return { memory: '', lastIndex: -1 };
    if (!md[MODULE]) {
        if (!create) return { memory: '', lastIndex: -1 };
        md[MODULE] = { memory: '', lastIndex: -1 };
    }
    return md[MODULE];
}

/* ---------- long-term memory injection ---------- */

function applyInjection() {
    const ctx = getContext();
    const mem = (getState().memory || '').trim();
    const text = mem
        ? `[Long-term memory: timeline summary of earlier events in this roleplay. Treat it as established canon and continue from it.]\n${mem}`
        : '';
    // position 0 = in prompt, depth 0, no scan, role 0 = system
    ctx.setExtensionPrompt(PROMPT_KEY, text, 0, 0, false, 0);
}

/* ---------- bell ---------- */

function getCount() {
    const ctx = getContext();
    const st = getState();
    const last = typeof st.lastIndex === 'number' ? st.lastIndex : -1;
    return Math.max(0, ctx.chat.length - 1 - last);
}

function createBell() {
    if (document.getElementById('sb_bell')) return;
    const bell = document.createElement('div');
    bell.id = 'sb_bell';
    bell.className = 'interactable';
    bell.setAttribute('tabindex', '0');
    bell.innerHTML = '<i class="fa-solid fa-bell"></i><span class="sb-badge">0</span>';
    bell.addEventListener('click', onBellClick);

    // Put the bell in the bottom bar next to the other icons.
    // If that bar is not found (custom theme), fall back to a floating bell.
    const bar = document.getElementById('leftSendForm');
    if (bar) {
        bell.classList.add('sb-inbar');
        bar.appendChild(bell);
    } else {
        bell.classList.add('sb-float');
        document.body.appendChild(bell);
    }
}

function onBellClick() {
    const s = getSettings();
    const count = getCount();
    if (count < Number(s.interval)) {
        const ok = window.confirm(`Only ${count} of ${s.interval} messages so far. Summarize anyway?`);
        if (!ok) return;
    }
    startSummary();
}

function updateBell() {
    const bell = document.getElementById('sb_bell');
    if (!bell) return;
    const ctx = getContext();
    const s = getSettings();
    const count = getCount();
    const due = ctx.chat.length > 0 && count >= Number(s.interval) && !busy && !pending;
    bell.classList.toggle('sb-due', due);
    bell.classList.toggle('sb-wait', !!pending);
    bell.title = due
        ? `Time to summarize (${count} messages)`
        : `Summary Bell: ${count}/${s.interval} messages`;
    const badge = bell.querySelector('.sb-badge');
    if (badge) badge.textContent = String(count);
}

/* ---------- step 1: send the summary prompt ---------- */

function startSummary() {
    const ctx = getContext();
    const s = getSettings();
    const st = getState();

    if (!ctx.chat.length) {
        toastr.warning('No chat yet.');
        return;
    }
    if (pending && Date.now() - pending.time < 300000) {
        toastr.info('Still waiting for the character\'s summary...');
        return;
    }

    let p = String(s.prompt || DEFAULT_PROMPT).trim();
    if ((st.memory || '').trim()) p += '\n' + NO_REPEAT;

    const ta = document.getElementById('send_textarea');
    const send = document.getElementById('send_but');
    if (!ta || !send) {
        toastr.error('Could not find the chat input box.');
        return;
    }

    const draft = ta.value;
    pending = { idx: ctx.chat.length, time: Date.now(), sig: p.slice(0, 30), shown: false };
    updateBell();

    ta.value = p;
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    send.click();

    if (draft) {
        setTimeout(() => {
            ta.value = draft;
            ta.dispatchEvent(new Event('input', { bubbles: true }));
        }, 800);
    }
}

/* ---------- step 2: wait for the char reply, then show popup ---------- */

function onMessageReceived() {
    updateBell();
    if (!pending || pending.shown) return;

    const chat = getContext().chat;
    const P = pending.idx;
    if (chat.length < P + 2) return;
    if (!chat[P] || !chat[P].is_user) return;
    if (chat[chat.length - 1].is_user) return;

    pending.shown = true;
    setTimeout(() => openModal(P), 400);
}

// Fallback: finish a summary by hand using the last two messages
// (second to last = your prompt, last = the character's summary).
function finishLast() {
    const chat = getContext().chat;
    const P = chat.length - 2;
    if (P < 0 || !chat[P].is_user || chat[chat.length - 1].is_user) {
        toastr.error('The last two messages should be your prompt and the character\'s summary.');
        return;
    }
    const sig = String(getSettings().prompt || '').trim().slice(0, 20);
    if (!String(chat[P].mes || '').startsWith(sig)) {
        toastr.error('The second to last message is not the summary prompt.');
        return;
    }
    pending = { idx: P, time: Date.now(), sig: sig, shown: true };
    openModal(P);
}

function onGenerationStopped() {
    if (pending && !pending.shown) {
        pending = null;
        toastr.warning('Summary cancelled. The prompt message is still in the chat, delete it manually if needed.');
        updateBell();
    }
}

/* ---------- popup ---------- */

function closeModal() {
    const m = document.getElementById('sb_modal');
    if (m) m.remove();
}

function openModal(P) {
    closeModal();
    const ctx = getContext();
    const msg = ctx.chat[P + 1];
    if (!msg) {
        pending = null;
        return;
    }

    const overlay = document.createElement('div');
    overlay.id = 'sb_modal';
    overlay.innerHTML = `
        <div class="sb-box">
            <h3>Check the summary first</h3>
            <small>You can edit it. Save = your prompt message is deleted, the summary is hidden, and the old chat is hidden. Cancel = nothing changes.</small>
            <textarea id="sb_modal_text" class="text_pole"></textarea>
            <div class="sb-buttons">
                <div id="sb_modal_cancel" class="menu_button">Cancel</div>
                <div id="sb_modal_save" class="menu_button">Save</div>
            </div>
        </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#sb_modal_text').value = msg.mes;

    overlay.querySelector('#sb_modal_cancel').addEventListener('click', () => {
        closeModal();
        pending = null;
        updateBell();
    });
    overlay.querySelector('#sb_modal_save').addEventListener('click', async () => {
        const text = overlay.querySelector('#sb_modal_text').value.trim();
        closeModal();
        await commit(P, text);
    });
}

/* ---------- step 3: save, delete prompt, hide ---------- */

async function runSlash(cmd) {
    const ctx = getContext();
    if (typeof ctx.executeSlashCommandsWithOptions === 'function') {
        return await ctx.executeSlashCommandsWithOptions(cmd);
    }
    return await ctx.executeSlashCommands(cmd);
}

async function commit(P, text) {
    if (busy) return;
    busy = true;
    try {
        const ctx = getContext();
        const s = getSettings();
        const chat = ctx.chat;

        if (!text) {
            toastr.error('The summary is empty, nothing was saved.');
            return;
        }
        if (!chat[P] || !chat[P].is_user || !chat[P + 1]) {
            toastr.error('Could not find the summary message. Nothing was changed.');
            return;
        }

        // apply edits to the summary message itself
        if (chat[P + 1].mes !== text) {
            chat[P + 1].mes = text;
            if (typeof ctx.updateMessageBlock === 'function') {
                ctx.updateMessageBlock(P + 1, chat[P + 1]);
            }
        }

        // save to chat metadata (this is what the char remembers)
        const st = getState(true);
        st.memory = (st.memory || '').trim() ? st.memory.trim() + '\n\n' + text : text;
        st.lastIndex = P; // summary message index after the prompt is deleted
        await ctx.saveMetadata();
        applyInjection();

        // delete the "Pause the roleplay" message
        await runSlash(`/cut ${P}`);

        // hide old chat, keep the last N messages before the summary visible
        const keep = Math.max(0, Number(s.keepVisible) || 0);
        const upto = P - 1 - keep;
        if (upto >= 0) {
            await runSlash(upto === 0 ? '/hide 0' : `/hide 0-${upto}`);
        }
        // hide the summary message itself
        await runSlash(`/hide ${P}`);

        await getContext().saveChat();
        toastr.success('Summary saved.');
    } catch (e) {
        console.error('[Summary Bell]', e);
        toastr.error('Something went wrong while saving. Check the console.');
    } finally {
        busy = false;
        pending = null;
        refreshSettingsUI();
        updateBell();
    }
}

/* ---------- settings panel ---------- */

function addSettingsUI() {
    const s = getSettings();
    const html = `
    <div id="sb_settings" class="inline-drawer">
        <div class="inline-drawer-toggle inline-drawer-header">
            <b>Summary Bell</b>
            <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
        </div>
        <div class="inline-drawer-content">
            <label for="sb_interval">Remind every N messages</label>
            <input id="sb_interval" type="number" min="2" class="text_pole" />

            <label for="sb_keep">Messages to keep visible</label>
            <input id="sb_keep" type="number" min="0" class="text_pole" />

            <label for="sb_prompt">Summary prompt</label>
            <textarea id="sb_prompt" class="text_pole" rows="8"></textarea>
            <div id="sb_reset_prompt" class="menu_button">Restore default prompt</div>

            <label for="sb_memory">Saved summaries (this chat, editable)</label>
            <textarea id="sb_memory" class="text_pole" rows="8"></textarea>

            <div class="sb-row">
                <div id="sb_now" class="menu_button">Summarize now</div>
                <div id="sb_finish" class="menu_button">Finish last summary</div>
                <div id="sb_clear" class="menu_button">Clear saved summaries</div>
            </div>
        </div>
    </div>`;
    $('#extensions_settings2').append(html);

    $('#sb_interval').val(s.interval).on('input', function () {
        const v = parseInt($(this).val(), 10);
        if (v >= 2) {
            getSettings().interval = v;
            saveSettings();
            updateBell();
        }
    });
    $('#sb_keep').val(s.keepVisible).on('input', function () {
        const v = parseInt($(this).val(), 10);
        if (v >= 0) {
            getSettings().keepVisible = v;
            saveSettings();
        }
    });
    $('#sb_prompt').val(s.prompt).on('input', function () {
        getSettings().prompt = String($(this).val());
        saveSettings();
    });
    $('#sb_reset_prompt').on('click', () => {
        getSettings().prompt = DEFAULT_PROMPT;
        $('#sb_prompt').val(DEFAULT_PROMPT);
        saveSettings();
    });
    $('#sb_memory').on('change', async function () {
        getState(true).memory = String($(this).val());
        await getContext().saveMetadata();
        applyInjection();
    });
    $('#sb_now').on('click', startSummary);
    $('#sb_finish').on('click', finishLast);
    $('#sb_clear').on('click', async () => {
        if (!window.confirm('Delete all saved summaries in this chat?')) return;
        getState(true).memory = '';
        await getContext().saveMetadata();
        applyInjection();
        refreshSettingsUI();
    });
}

function refreshSettingsUI() {
    $('#sb_memory').val(getState().memory || '');
}

/* ---------- init ---------- */

function onChatChanged() {
    pending = null;
    busy = false;
    closeModal();
    applyInjection();
    refreshSettingsUI();
    updateBell();
}

jQuery(() => {
    injectStyle();
    getSettings();
    createBell();
    addSettingsUI();

    const { eventSource, event_types } = getContext();
    eventSource.on(event_types.MESSAGE_RECEIVED, onMessageReceived);
    if (event_types.CHARACTER_MESSAGE_RENDERED) {
        eventSource.on(event_types.CHARACTER_MESSAGE_RENDERED, onMessageReceived);
    }
    eventSource.on(event_types.MESSAGE_SENT, updateBell);
    eventSource.on(event_types.MESSAGE_DELETED, updateBell);
    eventSource.on(event_types.CHAT_CHANGED, onChatChanged);
    if (event_types.GENERATION_STOPPED) {
        eventSource.on(event_types.GENERATION_STOPPED, onGenerationStopped);
    }

    onChatChanged();
});
       
