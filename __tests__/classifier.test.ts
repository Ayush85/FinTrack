import {FEATURE_DIM, featurize, normalize} from '../src/services/classifier/features';
import {decodeBase64, encodeBase64, loadModel, predict} from '../src/services/classifier/model';
import modelFile from '../src/services/classifier/model.json';

describe('classifier features', () => {
  it('masks digits and is deterministic', () => {
    expect(normalize('Rs 1,250.00 debited at DARAZ!')).toBe('rs 0 debited at daraz');
    const a = featurize('NPR 500 debited');
    expect([...a.keys()].every(k => k >= 0 && k < FEATURE_DIM)).toBe(true);
    expect([...featurize('NPR 900 debited').entries()]).toEqual([...a.entries()]);
  });

  it('round-trips base64', () => {
    const bytes = new Uint8Array([0, 1, 127, 128, 255, 7, 9]);
    expect(Array.from(decodeBase64(encodeBase64(bytes)))).toEqual(Array.from(bytes));
  });
});

describe('bundled model', () => {
  // The bundled model is trained on made-up SMS; this checks it loads and answers, not accuracy.
  it('loads and gives a known label with a confidence', () => {
    const model = loadModel(modelFile);
    const p = predict(model, 'Your A/c XXXX1234 has been debited by NPR 5,000.00 for ATM WDL');
    expect(modelFile.labels).toContain(p.label);
    expect(p.confidence).toBeGreaterThan(0);
    expect(modelFile.trainedOn).toBe('made-up');
  });
});
