export interface ServerConfig {
  name: string;
  edition: string;
  address: string;
  statusAddress?: string;
  port: number;
  mode: 'live' | 'planned';
  type: 'modded' | 'vanilla';
  notice?: string;
}

export const SERVERS: ServerConfig[] = [
  {
    name: 'Survival',
    edition: 'Netherite Edition',
    // Cambiar a 'netherite.dgk.he4d.net' (o 'survival.dgk.he4d.net')
    // cuando el registro A en Cloudflare DNS apunte a 82.22.77.171.
    address: '82.22.77.171',
    statusAddress: '82.22.77.171',
    port: 25565,
    mode: 'live',
    type: 'modded',
  },
];

export function getSelectedServer(): ServerConfig {
  return SERVERS[0];
}
