import { createContext, useContext } from 'react';
import type { Mood } from './Ember';
export type AppTools = {
  askProfile: (then?: () => void) => void;               // "Who is learning?"; `then` runs once there is a name
  askJoin: (then?: () => void) => void;                  // the free Unlock step
  askPlan: () => void;                                   // Full practice, only while PAID_PRACTICE is on
  say: (text: string, mood?: Mood) => void;              // Ember pops up in the corner of a page; inside a dialog, show words in place instead
};
export const AppContext = createContext<AppTools>({ askProfile() {}, askJoin() {}, askPlan() {}, say() {} });
export const useApp = () => useContext(AppContext);
