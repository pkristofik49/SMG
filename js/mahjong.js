/* Layered Mahjong Solitaire rules, independent of Vue and the selected tile art. */
(function (root) {
  'use strict';
  const layout = [];
  for (let z = 0; z < 3; z++) for (let y = z; y < 6-z; y++) for (let x = z; x < 8-z; x++) layout.push(Object.freeze({ id:layout.length, x, y, z }));
  Object.freeze(layout);
  function free(id, removed) {
    const tile = layout[id];
    if (!tile || removed.has(id)) return false;
    const present = layout.filter(other => !removed.has(other.id));
    return !present.some(other => other.z > tile.z && other.x === tile.x && other.y === tile.y) &&
      (!present.some(other => other.z === tile.z && other.y === tile.y && other.x === tile.x-1) ||
       !present.some(other => other.z === tile.z && other.y === tile.y && other.x === tile.x+1));
  }
  function pairs(types, removed) {
    const available = layout.filter(tile => free(tile.id, removed)), result = [];
    for (let i=0; i<available.length; i++) for (let j=i+1; j<available.length; j++) if (types[available[i].id] === types[available[j].id]) result.push([available[i].id,available[j].id]);
    return result;
  }
  function generate(random = Math.random) {
    const removed = new Set(), types = Array(layout.length), solution = [];
    // Pair free ends within a row. Each row stays even, guaranteeing a removal order.
    while (removed.size < layout.length) {
      const rows = new Map();
      for (const tile of layout) if (free(tile.id, removed)) {
        const key = `${tile.z}:${tile.y}`;
        if (!rows.has(key)) rows.set(key, []);
        rows.get(key).push(tile.id);
      }
      const options = [...rows.values()].filter(row => row.length >= 2);
      const row = options[Math.floor(random()*options.length)];
      const pair = [row[0], row[row.length-1]], type = Math.floor(random()*18);
      pair.forEach(id => { types[id] = type; removed.add(id); }); solution.push(pair);
    }
    return { types, solution };
  }
  function validState(state) {
    if (!state || !Array.isArray(state.types) || state.types.length !== layout.length ||
        !state.types.every(type => Number.isInteger(type) && type >= 0 && type < 18) ||
        !['classic','symbols','garden'].includes(state.set) || !Array.isArray(state.history) || state.history.length > layout.length/2) return false;
    const removed = new Set();
    for (const pair of state.history) {
      if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isInteger) || pair[0] === pair[1] ||
          !pair.every(id => free(id,removed)) || state.types[pair[0]] !== state.types[pair[1]]) return false;
      pair.forEach(id => removed.add(id));
    }
    return Array.from({length:18}, (_,type) => state.types.filter(value => value === type).length).every(count => count % 2 === 0);
  }
  root.MahjongRules = { layout, free, pairs, generate, validState };
})(globalThis);