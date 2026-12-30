import { createContext, useContext } from 'react';
import type { Mood } from './Ember';
export type AppTools = {
  askProfile: () => void;                                // open "Who is learning?"
  pickColour: () => void;
  askJoin: (then?: () => void) => void;                  // the free Subscribe step
  askPlan: () => void;                                   // Full practice
  say: (text: string, mood?: Mood) => void;              // Ember pops up in the corner
};
export const AppContext = createContext<AppTools>({ askProfile() {}, pickColour() {}, askJoin() {}, askPlan() {}, say() {} });
export const useApp = () => useContext(AppContext);
