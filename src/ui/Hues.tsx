import { HUES, setHue, useHue } from '../lib/theme';
import { Sheet } from './Modal';

/** The learner's own colour for everything they can press. */
export function Hues() {
  const hue = useHue();
  return <div className="hues" role="radiogroup" aria-label="Colour">{HUES.map(([id, name, hex]) => <label key={id} title={name}><input type="radio" name="hue" value={id} checked={hue[0] === id} onChange={() => setHue(id)} /><i style={{ '--it': hex } as React.CSSProperties} /><span className="sr">{name}</span></label>)}</div>;
}
export const HuesSheet = ({ onClose }: { onClose: () => void }) => <Sheet label="Colour" title="Colour" onClose={onClose}><Hues /></Sheet>;
