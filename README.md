# Jini

A lightweight web browser app for Samsung Tizen smart TVs, built as a Tizen web application and designed for the TV remote.

## Features
- Address/search bar (non-URLs go to DuckDuckGo) using the TV's on-screen keyboard
- Bookmarks and recent pages on a home screen (saved in local storage)
- D-pad navigation; remote colour keys: **Red** bookmark, **Green** full page, **Yellow** home, **Blue** address bar; **Return** goes back
- Three ways to open a page (button **Open as:** cycles the default; each bookmark remembers its own):
  - **Full page** (default): navigates the app window to the site, so every site works
  - **TV browser**: hands the URL to Samsung's built-in browser via an app control (model/firmware dependent; falls back to full page)
  - **Embedded**: iframe inside Jini's toolbar, only for sites that allow framing

## Limitations
Tizen web apps have no embeddable web view, so Jini shows pages in an iframe. Many sites (Google login, banks, some video sites) forbid this; use **Full page**, which navigates the app window to the site (the Jini toolbar is then gone until you press Return/relaunch). This is untested on real hardware so far.

## Install on your TV
1. Install [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download) with the *TV Extensions*.
2. On the TV: Apps → press `1 2 3 4 5` on the remote → turn **Developer mode** on and enter your computer's IP. Reboot the TV.
3. In Tizen Studio: Device Manager → connect to the TV's IP. Create a Samsung certificate profile (Certificate Manager).
4. File → Import → *Tizen project* → select this folder. Right-click the project → **Run As → Tizen Web Application**.

Or via CLI: `tizen package -t wgt -s <profile> -- .` then `tizen install -n Jini.wgt -t <tv-name>`.

## Layout
`config.xml` app manifest · `index.html` · `css/style.css` · `js/app.js` · `icon.png`
