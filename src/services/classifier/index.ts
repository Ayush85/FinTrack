import modelFile from './model.json';
import {LoadedModel, ModelFile, Prediction, loadModel, predict} from './model';

/**
 * The small SMS classifier. For now it only gives a second opinion in the labelling export:
 * it was trained on made-up SMS (model.json says what it was trained on), so it does not
 * sort transactions in the app until it is retrained on real labelled SMS and beats the rules.
 */
let loaded: LoadedModel | null = null;

export const modelInfo = (): {trainedOn: string} => ({
  trainedOn: (modelFile as ModelFile).trainedOn,
});

export const classifySms = (text: string): Prediction => {
  loaded = loaded ?? loadModel(modelFile as ModelFile);
  return predict(loaded, text);
};
