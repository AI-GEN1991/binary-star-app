import { HUES, setHue, useHue } from '../lib/theme';
import { Modal } from './Modal';
export function ColourPicker({ onClose }: { onClose: () => void }) {
  const hue = useHue();
  return (
    <Modal className="hues" label="Pick your colour" onClose={onClose}>
      <h2>Pick your colour</h2>
      <div className="hues-g" role="radiogroup" aria-label="Colour">
        {HUES.map(([id, name, hex]) => <label key={id}><input type="radio" name="hue" value={id} checked={hue[0] === id} autoFocus={hue[0] === id} onChange={() => setHue(id)} /><i style={{ background: hex }} />{name}</label>)}
      </div>
      <button type="button" className="hues-ok" onClick={onClose}>Done</button>
    </Modal>
  );
}
