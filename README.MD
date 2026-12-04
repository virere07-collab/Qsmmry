# Summary Bell

A SillyTavern extension for manual summaries with a reminder. A bell shows up every X messages, you tap it, the character writes the summary, and everything is saved and hidden automatically. There are no sneaky AI calls in the background. The extension only does something when you press a button.

(Versi Bahasa Indonesia: see `README.id.md`.)

## How it works

1. A 🔔 floats on your screen. Drag it anywhere you like (or put it in the bottom bar, see Settings).
2. Once your chat reaches the message count you set (default 25), the bell turns gold, rings, glows, and shows a red count badge.
3. Tap the bell. A small panel opens. Press **Summarize now**.
4. Your summary prompt is sent automatically, and the character replies with the summary.
5. A popup shows the summary. You can edit it, then choose **Save** or **Cancel**.
6. If you choose **Save**:
   - Your "Pause the roleplay" prompt message is deleted.
   - The character's summary message stays in the chat, but is hidden.
   - The older chat above it is hidden too, except for the last few messages (default 2).
   - The summary text is stored in the chat's data and injected into the prompt as long-term memory, so the character still remembers it even though the message is hidden.
7. If you choose **Cancel**, nothing is deleted or hidden.

From the second summary onward, the "DO NOT REPEAT story beats..." line is added to the prompt automatically. You no longer need to drag old summaries up or down by hand.

## The bell panel

Tap the bell to open or close the panel. It has:

- A status line, like "11 of 25 messages since the last summary".
- **Summarize now**: sends the summary prompt, even before the bell is due.
- **Finish last summary**: use this if the popup did not appear. After the character has written a summary, it opens the popup using the last two messages (your prompt, then the summary).
- **Remind every N messages** and **Messages to keep visible**.
- **Saved summaries** for the current chat. You can read and edit them. Tap outside the box to save your edit.
- **Clear saved summaries**.

## Installation

### Manual

1. Put all the files (`manifest.json`, `index.js`, `style.css`, `README.md`) in a folder named `summary-bell`.
2. Place that folder in: `SillyTavern/public/scripts/extensions/third-party/`
3. Restart SillyTavern and refresh the page.
4. The bell appears on screen. The **Summary Bell** panel is also in the Extensions menu.

### Via GitHub

1. Upload this folder to a GitHub repository.
2. In SillyTavern: Extensions menu, then **Install extension**, then paste the repo link.

### Updating

Replace the old files with the new ones (`index.js` and `style.css` are the ones that usually change), restart SillyTavern, and refresh the page. Your settings and saved summaries are kept.

## Settings (Extensions menu, then Summary Bell)

| Setting                                                     | What it does                                                                                                                             |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Remind every N messages                                     | How many messages before the bell turns on. Counts all messages (yours and the character's) and restarts after each summary. Default 25. |
| Messages to keep visible                                    | How many messages right before the summary are not hidden. Default 2.                                                                    |
| Bar side                                                    | **Right** (next to the send button) or **Left**. Only used when Bell location is set to Bottom bar. Ignored in Floating mode.            |
| Bell location                                               | **Floating** (drag it anywhere) or **Bottom bar** (next to the other icons, only works if your theme has the standard bar).              |
| Reset bell position                                         | Puts the floating bell back in its default spot.                                                                                         |
| Summary prompt                                              | The prompt that gets sent. You can edit it, and there is a button to restore the default.                                                |
| Saved summaries                                             | All summaries stored for the current chat. You can read and edit them directly.                                                          |
| Summarize now / Finish last summary / Clear saved summaries | Same buttons as in the bell panel.                                                                                                       |

## Notes

- Summaries are stored **per chat**. Another chat or character has its own summaries, and a new chat starts empty. The message counter and the bell are per chat too.
- A branch or copy of a chat usually brings its summaries along.
- Saved summaries count toward your context size, and they are sent with every message. Hidden chat messages are not sent. If the saved summaries get too long, edit and shorten the old parts.
- Hiding and deleting use SillyTavern's built-in commands (`/hide` and `/cut`), so the result is the same as doing it by hand. To bring back hidden messages, use `/unhide`.
- Hidden messages show a small ghost icon next to the date.
- If generation is stopped or fails midway, the prompt message stays in the chat and you need to delete it manually.
- If you add a summary to the box by hand and then use **Finish last summary** for the same text, it will be saved twice. Clear the box first.
- Single character chats only. Group chats are not supported yet.
- Requires a fairly recent SillyTavern version (one that has `executeSlashCommandsWithOptions`). If the bell or popup does not show up, try updating SillyTavern first.

## Troubleshooting

- **Bell is hidden behind another extension:** drag it somewhere else, or use **Reset bell position**.
- **Bell does not show in the bottom bar:** your theme may not use the standard `#leftSendForm` / `#rightSendForm` bar. Switch Bell location to Floating.
- **Bell stays on the wrong side of the bottom bar:** check whether your theme reorders the bar with CSS (`order` or `flex-direction`).
- **Popup did not appear after the summary:** open the bell panel and press **Finish last summary**.
- **Anything else:** open the browser console (or send a screenshot of the error) and look for lines starting with `[Summary Bell]`.
