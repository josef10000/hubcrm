import { forecast } from './model';
self.onmessage = (e) => {
  try {
    self.postMessage(forecast(e.data.plan, e.data.settings));
  } catch {
    self.postMessage(null);
  }
};
