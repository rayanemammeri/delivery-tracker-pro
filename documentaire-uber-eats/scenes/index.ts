import React from 'react';
import { S01Order } from './S01Order';
import { S02Servers } from './S02Servers';
import { S03H3 } from './S03H3';
import { S04Dispatch } from './S04Dispatch';
import { S05Offer } from './S05Offer';
import { S06Kitchen } from './S06Kitchen';
import { S07ToRestaurant } from './S07ToRestaurant';
import { S08Pickup } from './S08Pickup';
import { S09ToClient } from './S09ToClient';
import { S10Finale } from './S10Finale';

export const SCENES: Record<string, React.FC> = {
  s01: S01Order,
  s02: S02Servers,
  s03: S03H3,
  s04: S04Dispatch,
  s05: S05Offer,
  s06: S06Kitchen,
  s07: S07ToRestaurant,
  s08: S08Pickup,
  s09: S09ToClient,
  s10: S10Finale,
};
