# Portal Browser V 0.1
A browser extension that creates a popup window to isolate from other extension contexts.

## Description
The extension uses the iframe src tag to embed remote web pages from the internet while having a full fledged tab interface like on a ordinary browser.
The main issue was and still is getting around X-frame/same origin restrictions. For this it uses a vibe coded algorithm that dynamically parses the 
headers and inject content scripts to spoof it as a ordinary browser frame. Currently several websites fail to work with zero support for logged in Oauth
sessions.

## Installing
You may download the extension folder, Portal Browser directly from source and use browser extension developer options and then use the 'load unpacked'
button to install the extension from the folder. 


## Authors
Me and vibe coders like Claude, Gemini, Grok, ChatGPT.

## License 
Open to use any way you choose to(No restrictions).

## Issues

There are various incompatibilities all across the web. Like on gmail
it indicates same origin issues. If you used it, you can report issues 
on the issues tab. 


## Version
V 0.1 (Alpha)
