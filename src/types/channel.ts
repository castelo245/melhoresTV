export type PlaylistSource =
  | 'mega'
  | 'br'
  | 'por'
  | 'all'
  | 'freetv'
  | 'freeiptv'
  | 'custom';

export type GroupingMode = 'country' | 'category';

export interface PlaylistPortalInfo {
  id: PlaylistSource;
  name: string;
  shortName: string;
  description: string;
  url: string;
}

export interface Channel {
  id: string;
  name: string;
  logo: string;
  group: string;
  country: string;
  rawGroup: string;
  url: string;
  tvgId?: string;
  initials: string;
  portal?: string;
}

export interface GroupCount {
  name: string;
  count: number;
}
