// Runs the sculpt modeler off the main thread so the UI stays responsive.
import { buildModel } from './modeler.js';
self.onmessage = (e) => {
  const { id, model, only, layersOnly } = e.data;
  try {
    const m = { ...model };
    m.meshes = only ? model.meshes.filter(x => only.includes(x.name)) : model.meshes;
    if (!layersOnly) m.layers = [];
    const res = buildModel(m, layersOnly || null);
    const transfer = [];
    for (const k of res.meshes) transfer.push(k.pos.buffer, k.nor.buffer, k.idx.buffer, k.col.buffer, k.si.buffer, k.sw.buffer);
    self.postMessage({ id, res }, transfer);
  } catch (err) { self.postMessage({ id, error: String(err && err.stack || err) }); }
};
