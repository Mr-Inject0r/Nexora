# Web Z interface for Element Web

Copyright 2026 MatrixChat contributors

SPDX-License-Identifier: AGPL-3.0-only

The presentation layer uses [Telegram Web Z](https://github.com/TelegramOrg/Telegram-web-z/tree/96f6294763b298709e38d83ddd02874a89fff730)
at revision `96f6294763b298709e38d83ddd02874a89fff730` (Telegram Web Z contributors, GPL v3).
See [the GPL text](../LICENSE-GPL-3.0).

- `apps/web/res/img/webz-pattern.svg` comes from `src/assets/pattern.svg`.
- `apps/web/res/css/structures/_Messenger.pcss` adapts the column geometry and colors from
  `src/components/main/Main.scss`, `src/components/middle/MessageList.scss`,
  `src/components/left/main/LeftMainHeader.scss`, `src/styles/_variables.scss` and `src/styles/themes.json` to Element and Compound.
  The active row and outgoing dark bubbles are darker for text contrast.
- `apps/web/res/css/structures/auth/_MessengerAuth.pcss` adapts the responsive form and logo geometry from
  `src/components/auth/Auth.scss` to the Matrix sign-in and registration flows.
- Matrix accounts, spaces, event rendering, encryption, calls and room state stay in Element.
  There is no Telegram connection or Telegram account requirement.
- The wallpaper is specific to the bubble timeline. Explicit layout preferences take precedence.

Persian forms use the self-hosted Vazir 30.1.0 variable font from the vazir-font package.
See [the SIL Open Font License](../apps/web/res/fonts/Vazir/OFL.txt).

Keep the GPL notices with these files. The upstream Element commercial license does not cover the Telegram files.
