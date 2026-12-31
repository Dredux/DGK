export type EditionId = 'netherite' | 'iron' | 'emerald';

export interface ServerConfig {
  id: EditionId;
  name: string;
  edition: string;
  shortLabel: string;
  loader: string;
  address: string;
  statusAddress?: string;
  port: number;
  mode: 'live' | 'planned';
  type: 'modded' | 'vanilla';
  releasePrefixes: string[];
  taglines: string[];
  notice?: string;
}

export const SERVERS_BY_EDITION: Record<EditionId, ServerConfig> = {
  netherite: {
    id: 'netherite',
    name: 'Survival',
    edition: 'Netherite Edition',
    shortLabel: 'Netherite',
    loader: 'NeoForge 1.21.1',
    // Cambiar a 'netherite.dgk.he4d.net' (o 'survival.dgk.he4d.net')
    // cuando el registro A en Cloudflare DNS apunte a 82.22.77.171.
    address: '82.22.77.171',
    statusAddress: '82.22.77.171:25565',
    port: 25565,
    mode: 'live',
    type: 'modded',
    releasePrefixes: ['N-', 'netherite-', 'v'],
    taglines: [
      'NETHERITE EDITION · NEOFORGE 1.21.1',
      'CURATED BY DREDUX & GHOSTKAGE · HE4D GAMING',
      'CREATE 6 · AERONAUTICS · SUBMARINE · HYPERTUBE',
      'BOOK OF DRAGONS · ALEXS MOBS & CAVES · TIDE 2',
      'TERRALITH · CONTINENTS · HOLLOWMARCH · DISTANT HORIZONS',
      'RPG SERIES · SKILL TREE · BETTER COMBAT · SPELL ENGINE',
      'CATACLYSM · MOWZIES MOBS · DUNGEONS ARISE · YUNGS',
      'MCA REBORN · FARMERS DELIGHT · SOPHISTICATED STORAGE',
    ],
  },
  iron: {
    id: 'iron',
    name: 'Apocalipsis',
    edition: 'Iron Edition',
    shortLabel: 'Iron',
    loader: 'NeoForge 1.21.1',
    address: '82.22.77.171:25566',
    statusAddress: '82.22.77.171:25566',
    port: 25566,
    mode: 'live',
    type: 'modded',
    releasePrefixes: ['I-', 'iron-'],
    taglines: [
      'IRON EDITION · HARDCORE APOCALIPSIS · NEOFORGE 1.21.1',
      'SIN NETHER · SIN END · SIN MAGIA NI ENCANTAMIENTOS',
      'VIDAS DE COMUNIDAD 8/8 · TEMPORADA HARDCORE',
      'THE LOST CITIES · CONTINENTS · TERRALITH',
      'THE HORDES · ZOMBIE AWARENESS · ENHANCED AI',
      'TACZ · LESRAISINS TACTICAL · PARCOOL! · BETTER COMBAT',
      'LEGENDARY SURVIVAL OVERHAUL · HARDCORE REVIVAL',
      'CREATE 6 · AERONAUTICS · SUBMARINE · INGENIERÍA DE SUPERVIVENCIA',
    ],
  },
  emerald: {
    id: 'emerald',
    name: 'Clásico',
    edition: 'Emerald Edition',
    shortLabel: 'Emerald',
    loader: 'Forge 1.7.10',
    address: '132.145.58.0:25566',
    statusAddress: '132.145.58.0:25566',
    port: 25566,
    mode: 'live',
    type: 'modded',
    releasePrefixes: ['E-', 'emerald-'],
    taglines: [
      'EMERALD EDITION · VANILLA+ CLÁSICO · FORGE 1.7.10',
      'COMBATE Y PROGRESIÓN 100% ORIGINALES DE 1.7.10',
      'ET FUTURUM REQUIEM · CHISEL GTNH · BIBLIOCRAFT',
      'ARCHAICFIX · HODGEPODGE · BUGTORCH · ANGELICA',
      'DYNAMIC SURROUNDINGS · MORPHEUS · ULTRA LIGERO',
      'SOLO 10 MODS EN CLIENTE · OPTIMIZADO PARA CUALQUIER EQUIPO',
    ],
  },
};

export const SERVERS: ServerConfig[] = Object.values(SERVERS_BY_EDITION);

export function getEditionFromDocument(): EditionId {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.dataset.edition;
    if (attr === 'iron' || attr === 'emerald' || attr === 'netherite') {
      return attr;
    }
  }
  return 'netherite';
}

export function getServerByEdition(edition: EditionId = 'netherite'): ServerConfig {
  return SERVERS_BY_EDITION[edition] || SERVERS_BY_EDITION.netherite;
}

export function getSelectedServer(): ServerConfig {
  return getServerByEdition(getEditionFromDocument());
}
