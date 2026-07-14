// servers.js — active server configuration.
//
// Edit this file to change the active server address or settings.
//
//   name:    display name (Spanish OK)
//   address: hostname the player adds in Minecraft
//   mode:    'live' shows normally; 'planned' shows muted with a "Pronto" badge
//   type:    'modded' shows mods + CurseForge steps
//   notice:  optional message shown in the hero notice area (e.g. maintenance)
//
// To add a new mode (e.g. Hardcore):
//   1. Create the SRV record on Cloudflare DNS:
//        _minecraft._tcp.hardcore.dgk.he4d.net  SRV  ...
//   2. Add an entry below:
//        { name: 'Hardcore', address: 'hardcore.dgk.he4d.net', mode: 'live', type: 'modded' },
//   3. Push. Page picks it up next refresh.

export const SERVERS = [
  { name: 'Survival', address: 'survival.dgk.he4d.net', mode: 'live', type: 'modded' },
];

export function getSelectedServer() {
  return SERVERS[0];
}
