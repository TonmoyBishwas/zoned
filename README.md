# Zoned

A Chromium extension (Thorium, Chrome, Brave, Edge) that lets you open chosen websites only during
the times you set. Outside those times, the site's tab is closed automatically.

## Install

1. Download this repository (**Code → Download ZIP**, then unzip) or clone it.
2. Open `chrome://extensions` (Thorium uses the same address).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the folder that contains `manifest.json`.

Keep that folder where it is: the browser loads the extension from it.

## Use

1. Click the Zoned icon, then **Manage sites**.
2. Paste a link, for example `https://www.instagram.com`.
3. Choose **From** 1:00 PM and **To** 2:00 PM, then click **Add**.

Instagram now opens only between 1 PM and 2 PM.

## Pause

Click the Zoned icon and pick 1, 3, 5, 10 or 30 minutes. Blocking is off for every listed site until
the countdown ends, then tabs that are outside their time are closed. **Resume blocking** ends the pause early.

## How it behaves

- A rule covers the whole site, including subdomains such as `www.` and `help.`.
- Add the same site again to give it more than one time slot.
- To change a slot, click **Edit** next to it, set the new times and click **Save**.
- Times are daily, in your computer's local time. A slot such as 11 PM to 1 AM runs past midnight.
- The end time is exclusive: a 1–2 PM slot closes at 2:00. Tabs already open are closed within about a minute.
- If the closed tab was the only one in its window, a new empty tab replaces it so the window stays open.
- Removing a site's last time slot removes the site.

## Limits

- Private/incognito windows are covered only if you turn on **Allow in Incognito** in the extension's details.
- This is a self-discipline tool, not a lock: you can still edit the rules or turn the extension off.

## Develop

```
npm test
```

After changing code, click the reload button on the extension's card in `chrome://extensions`.
