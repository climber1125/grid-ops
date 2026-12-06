// Guided tour / preview mode: the NLC yard and Texas Ops stay out of sight.
import { isYardFeeder } from '../sim/texasYard';

const params = new URLSearchParams(window.location.search);
export const TOUR = /^\/tour\/?$/.test(window.location.pathname) || params.has('tour');
/** Video capture run: no live audio, steps paced by clip length, timing logged for the soundtrack. */
export const CAPTURE = TOUR && params.has('capture');
export const hideYard = (feeder: string | undefined) => TOUR && isYardFeeder(feeder);
