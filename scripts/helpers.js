// helpers.js - storage and utility helpers
// Uses window.App namespace for safe integration

window.App = window.App || {};

(function(ns){
  'use strict';

  const STORAGE_KEY = 'movieWatchlist.v1';

  // Basic in-memory cache to avoid repeated serialization
  let cache = null;

  function safeParse(str){
    try{
      return JSON.parse(str);
    }catch(e){
      console.error('Failed to parse JSON', e);
      return null;
    }
  }

  function load(){
    if(cache) return cache;
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? safeParse(raw) : null;
      cache = Array.isArray(parsed) ? parsed : [];
      return cache;
    }catch(e){
      console.error('Load error', e);
      cache = [];
      return cache;
    }
  }

  function save(list){
    try{
      cache = Array.isArray(list) ? list : [];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
      return true;
    }catch(e){
      console.error('Save error', e);
      return false;
    }
  }

  function clear(){
    try{
      localStorage.removeItem(STORAGE_KEY);
      cache = [];
      return true;
    }catch(e){
      console.error('Clear error', e);
      return false;
    }
  }

  function generateId(){
    // Compact unique id using timestamp and random suffix
    return 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
  }

  function findById(id){
    const list = load();
    return list.find(item => item.id === id) || null;
  }

  function upsert(movie){
    if(!movie || typeof movie !== 'object') return false;
    const list = load();
    if(movie.id){
      const idx = list.findIndex(m => m.id === movie.id);
      if(idx >= 0){
        list[idx] = Object.assign({}, list[idx], movie, {updatedAt: Date.now()});
      }else{
        list.push(Object.assign({createdAt: Date.now(), updatedAt: Date.now()}, movie));
      }
    }else{
      movie.id = generateId();
      movie.createdAt = Date.now();
      movie.updatedAt = Date.now();
      list.push(movie);
    }
    save(list);
    return movie;
  }

  function remove(id){
    if(!id) return false;
    const list = load();
    const next = list.filter(m => m.id !== id);
    save(next);
    return true;
  }

  function importList(json){
    if(!Array.isArray(json)) return false;
    // sanitize basic fields
    const sanitized = json.map(item => ({
      id: item.id || generateId(),
      title: String(item.title || '').trim(),
      year: item.year ? Number(item.year) : null,
      status: item.status || 'to-watch',
      rating: Number(item.rating || 0) || 0,
      review: String(item.review || '').trim(),
      createdAt: item.createdAt || Date.now(),
      updatedAt: Date.now()
    })).filter(m => m.title.length > 0);
    save(sanitized);
    return sanitized;
  }

  function exportList(){
    return JSON.stringify(load(), null, 2);
  }

  // Sample seed
  const sample = [
    { id: generateId(), title: 'Everything Everywhere All at Once', year: 2022, status: 'watched', rating: 5, review: 'A joyful, chaotic masterpiece.' , createdAt: Date.now(), updatedAt: Date.now()},
    { id: generateId(), title: 'Dune', year: 2021, status: 'to-watch', rating: 0, review: '', createdAt: Date.now(), updatedAt: Date.now()},
    { id: generateId(), title: 'Parasite', year: 2019, status: 'watched', rating: 5, review: 'Brilliant social satire.', createdAt: Date.now(), updatedAt: Date.now()}
  ];

  ns.Storage = {
    load,
    save,
    clear,
    upsert,
    remove,
    findById,
    importList,
    exportList,
    seedSample: function(){ save(sample); return sample; }
  };

  ns.Utils = {
    generateId,
    safeParse,
    formatYear: function(y){ return y ? String(y) : '—'; },
    statusLabel: function(status){
      switch(status){
        case 'to-watch': return 'To Watch';
        case 'watching': return 'Watching';
        case 'watched': return 'Watched';
        case 'dropped': return 'Dropped';
        default: return 'To Watch';
      }
    }
  };

})(window.App);
