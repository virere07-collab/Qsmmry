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

function createBell() {
    if (document.getElementById('sb_bell')) return;
    const bell = document.createElement('div');
    bell.id = 'sb_bell';
    bell.title = 'Waktunya bikin summary';
    bell.innerHTML = '<i class="fa-solid fa-bell"></i><span class="sb-badge">0</span>';
    bell.addEventListener('click', startSummary);
    document.body.appendChild(bell);
}

function updateBell() {
    const bell = document.getElementById('sb_bell');
    if (!bell) return;
    const ctx = getContext();
    const s = getSettings();
    const st = getState();
    const last = typeof st.lastIndex === 'number' ? st.lastIndex : -1;
    const count = Math.max(0, ctx.chat.length - 1 - last);
    const due = ctx.chat.length > 0 && count >= Number(s.interval) && !busy && !pending;
    bell.classList.toggle('sb-due', due);
    const badge = bell.querySelector('.sb-badge');
    if (badge) badge.textContent = String(count);
}

/* ---------- step 1: send the summary prompt ---------- */

function startSummary() {
    const ctx = getContext();
    const s = getSettings();
    const st = getState();

    if (!ctx.chat.length) {
        toastr.warning('Belum ada chat.');
        return;
    }
    if (pending && Date.now() - pending.time < 300000) {
        toastr.info('Masih nunggu balasan summary dari char...');
        return;
    }

    let p = String(s.prompt || DEFAULT_PROMPT).trim();
    if ((st.memory || '').trim()) p += '\n' + NO_REPEAT;

    const ta = document.getElementById('send_textarea');
    const send = document.getElementById('send_but');
    if (!ta || !send) {
        toastr.error('Kolom chat tidak ketemu.');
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
    if (!String(chat[P].mes || '').startsWith(pending.sig)) return;
    if (chat.length - 1 !== P + 1) return;
    if (chat[P + 1].is_user) return;

    pending.shown = true;
    setTimeout(() => openModal(P), 400);
}

function onGenerationStopped() {
    if (pending && !pending.shown) {
        pending = null;
        toastr.warning('Summary dibatalkan. Pesan prompt masih ada di chat, hapus manual kalau perlu.');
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
            <h3>Cek summary dulu</h3>
            <small>Boleh kamu edit. Simpan = prompt kamu dihapus, summary di-hide, chat lama di-hide. Batal = tidak ada yang berubah.</small>
            <textarea id="sb_modal_text" class="text_pole"></textarea>
            <div class="sb-buttons">
                <div id="sb_modal_cancel" class="menu_button">Batal</div>
                <div id="sb_modal_save" class="menu_button">Simpan</div>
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
            toastr.error('Summary kosong, tidak disimpan.');
            return;
        }
        if (!chat[P] || !chat[P].is_user || !chat[P + 1]) {
            toastr.error('Pesan summary tidak ketemu. Tidak ada yang diubah.');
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
        toastr.success('Summary tersimpan.');
    } catch (e) {
        console.error('[Summary Bell]', e);
        toastr.error('Ada error waktu menyimpan. Cek console.');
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
            <label for="sb_interval">Ingatkan tiap berapa pesan</label>
            <input id="sb_interval" type="number" min="2" class="text_pole" />

            <label for="sb_keep">Pesan terakhir yang tetap kelihatan</label>
            <input id="sb_keep" type="number" min="0" class="text_pole" />

            <label for="sb_prompt">Summary prompt</label>
            <textarea id="sb_prompt" class="text_pole" rows="8"></textarea>
            <div id="sb_reset_prompt" class="menu_button">Balikin prompt ke default</div>

            <label for="sb_memory">Summary tersimpan (chat ini, boleh diedit)</label>
            <textarea id="sb_memory" class="text_pole" rows="8"></textarea>

            <div class="sb-row">
                <div id="sb_now" class="menu_button">Bikin summary sekarang</div>
                <div id="sb_clear" class="menu_button">Hapus summary tersimpan</div>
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
    $('#sb_clear').on('click', async () => {
        if (!window.confirm('Hapus semua summary tersimpan di chat ini?')) return;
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
    getSettings();
    createBell();
    addSettingsUI();

    const { eventSource, event_types } = getContext();
    eventSource.on(event_types.MESSAGE_RECEIVED, onMessageReceived);
    eventSource.on(event_types.MESSAGE_SENT, updateBell);
    eventSource.on(event_types.MESSAGE_DELETED, updateBell);
    eventSource.on(event_types.CHAT_CHANGED, onChatChanged);
    if (event_types.GENERATION_STOPPED) {
        eventSource.on(event_types.GENERATION_STOPPED, onGenerationStopped);
    }

    onChatChanged();
});
