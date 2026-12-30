import extra from './auction-extra.json';
import {realPlayers,type RealPlayer} from './manager';
export const auctionPlayers: RealPlayer[]=[...realPlayers,...extra];
export const auctionClubs=[...new Set(auctionPlayers.map(p=>p.club))];
