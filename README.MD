# Summary Bell

A SillyTavern extension for manual summaries with a reminder. A 🔔 shows up every X messages, you press it, the character writes the summary, and everything is saved and hidden automatically. There are no sneaky AI calls in the background. The extension only does something when you press the bell.



## How it works

1. Once your chat reaches the message count you set (default 25), a 🔔 appears and wiggles in the bottom right corner, with the message count on it.
2. You press the bell. Your summary prompt is sent automatically as your message.
3. The character replies with the summary.
4. A popup shows the summary. You can edit it, then choose **Save** or **Cancel**.
5. If you choose **Save**:
   - Your "Pause the roleplay" prompt message is deleted.
   - The character's summary message stays in the chat, but is hidden.
   - The older chat above it is hidden too, except for the last few messages (default 2).
   - The summary text is stored in the chat's data and injected into the prompt as long-term memory, so the character still remembers it even though the message is hidden.
6. If you choose **Cancel**, nothing is deleted or hidden.

From the second summary onward, the "DO NOT REPEAT story beats..." line is added to the prompt automatically. You no longer need to drag old summaries up or down by hand.

## Installation

### Manual
1. Put all the files (`manifest.json`, `index.js`, `style.css`, `README.md`) in a folder named `summary-bell`.
2. Place that folder in:
   `SillyTavern/public/scripts/extensions/third-party/`
3. Restart SillyTavern and refresh the page.
4. Open the Extensions menu. The **Summary Bell** panel should be there.

### Via GitHub
1. Upload this folder to a GitHub repository.
2. In SillyTavern: Extensions menu, then **Install extension**, then paste the repo link.

## Settings

Open the Extensions menu, then **Summary Bell**.

| Setting | What it does |
|---|---|
| Remind every N messages | How many messages before the bell appears. Counts all messages (yours and the character's) and restarts after each summary. Default 25. |
| Messages to keep visible | How many messages right before the summary are not hidden. Default 2. |
| Summary prompt | The prompt that gets sent. You can edit it, and there is a button to restore the default. |
| Saved summaries | All summaries stored for the current chat. You can read and edit them directly. |
| Summarize now | Same as pressing the bell, without waiting for the count. |
| Clear saved summaries | Empties the summary memory for the current chat. |

## Notes

- Summaries are stored **per chat**. Other chats have their own.
- Hiding and deleting use SillyTavern's built-in commands (`/hide` and `/cut`), so the result is the same as doing it by hand. To bring back hidden messages, use `/unhide`.
- If generation is stopped or fails midway, the prompt message stays in the chat and you need to delete it manually.
- Single character chats only. Group chats are not supported yet.
- Requires a fairly recent SillyTavern version (one that has `executeSlashCommandsWithOptions`). If the bell or popup does not show up, try updating SillyTavern first.

## Troubleshooting

Open the browser console (or send a screenshot of the error) and look for lines starting with `[Summary Bell]`.
                                                                                            
