// main.js - app bootstrapper that calls App.init and App.render

$(function(){
  try {
    if (!window.App || typeof App.init !== 'function' || typeof App.render !== 'function') {
      console.error('[Contract] Missing App.init/App.render');
      return;
    }
    App.init();
    App.render();
  } catch (e) {
    console.error('Initialization failed', e);
  }
});
