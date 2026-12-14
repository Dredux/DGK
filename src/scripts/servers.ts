export interface ServerConfig {
  name: string;
  edition: string;
  address: string;
  port: number;
  mode: 'live' | 'planned';
  type: 'modded' | 'vanilla';
  notice?: string;
}

export const SERVERS: ServerConfig[] = [
  {
    name: 'Survival',
    edition: 'Netherite Edition',
    address: 'survival.dgk.he4d.net',
    port: 25565,
    mode: 'live',
    type: 'modded',
  },
];

export function getSelectedServer(): ServerConfig {
  return SERVERS[0];
}
