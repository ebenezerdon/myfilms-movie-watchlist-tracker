// ui.js - rendering, UI interactions and event wiring
// Defines window.App.init and window.App.render per contract

(function(){
  'use strict';

  window.App = window.App || {};

  // Local references
  const $ = window.jQuery;
  const Storage = window.App.Storage;
  const Utils = window.App.Utils;

  // Small accessibility helper
  function trapFocus($modal){
    const focusable = $modal.find('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])').filter(':visible');
    const first = focusable.first();
    const last = focusable.last();
    $modal.off('keydown.appTrap').on('keydown.appTrap', function(e){
      if(e.key === 'Tab'){
        if(e.shiftKey && document.activeElement === first[0]){
          e.preventDefault(); last.focus();
        }else if(!e.shiftKey && document.activeElement === last[0]){
          e.preventDefault(); first.focus();
        }
      }
      if(e.key === 'Escape'){
        closeModal();
      }
    });
  }

  // Modal controls
  function openModal(editing){
    const $root = $('#modal-root');
    $root.attr('aria-hidden','false').show();
    $root.find('input, textarea, select').first().focus();
    trapFocus($root);
  }

  function closeModal(){
    const $root = $('#modal-root');
    $root.attr('aria-hidden','true').hide();
    $('#add-movie-btn').focus();
  }

  // Render a single movie card
  function renderMovieCard(movie){
    const rating = Number(movie.rating || 0);
    const statusLabel = Utils.statusLabel(movie.status);

    const $card = $(
      `
      <article class="movie-card bg-white rounded-xl p-4 border border-gray-100 shadow-sm" tabindex="0" role="article" aria-labelledby="title-${movie.id}">
        <div class="flex items-start gap-3">
          <div class="flex-none w-2.5 h-12 rounded-full ${movie.status === 'watched' ? 'bg-green-400' : movie.status === 'watching' ? 'bg-yellow-400' : movie.status === 'dropped' ? 'bg-red-300' : 'bg-indigo-300'}" aria-hidden="true"></div>
          <div class="flex-1">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h3 id="title-${movie.id}" class="text-sm font-semibold text-gray-800">${escapeHtml(movie.title)}</h3>
                <div class="text-xs text-gray-400">${Utils.formatYear(movie.year)} • <span class="status-label text-xs text-gray-500">${escapeHtml(statusLabel)}</span></div>
              </div>
              <div class="text-right flex flex-col items-end gap-2">
                <div class="text-sm font-medium text-indigo-600">${rating > 0 ? starText(rating) : '—'}</div>
                <div class="flex items-center gap-1">
                  <button class="edit-btn px-2 py-1 rounded-md text-xs text-indigo-600 hover:bg-indigo-50" data-id="${movie.id}">Edit</button>
                  <button class="delete-btn px-2 py-1 rounded-md text-xs text-red-600 hover:bg-red-50" data-id="${movie.id}">Delete</button>
                </div>
              </div>
            </div>

            <p class="mt-3 text-sm text-gray-600 break-words">${escapeHtml(movie.review || '') || '<span class="text-gray-400">No review</span>'}</p>

            <div class="mt-3 flex items-center justify-between text-xs text-gray-400">
              <div>Added ${timeAgo(movie.createdAt)}</div>
              <div>
                <label class="sr-only">Change status</label>
                <select class="status-select rounded-md border border-gray-200 py-1 px-2 text-xs" data-id="${movie.id}" aria-label="Change status for ${escapeHtml(movie.title)}">
                  <option value="to-watch" ${movie.status === 'to-watch' ? 'selected' : ''}>To Watch</option>
                  <option value="watching" ${movie.status === 'watching' ? 'selected' : ''}>Watching</option>
                  <option value="watched" ${movie.status === 'watched' ? 'selected' : ''}>Watched</option>
                  <option value="dropped" ${movie.status === 'dropped' ? 'selected' : ''}>Dropped</option>
                </select>
              </div>
            </div>

          </div>
        </div>
      </article>
      `
    );

    // wire events
    $card.find('.edit-btn').on('click', function(){ openEditMovie($(this).data('id')); });
    $card.find('.delete-btn').on('click', function(){
      const id = $(this).data('id');
      if(confirm('Delete this movie?')){
        Storage.remove(id);
        renderAll();
      }
    });
    $card.find('.status-select').on('change', function(){
      const id = $(this).data('id');
      const status = $(this).val();
      const movie = Storage.findById(id);
      if(movie){
        movie.status = status;
        Storage.upsert(movie);
        renderAll();
      }
    });

    return $card;
  }

  // Utility small helpers used in templates
  function escapeHtml(s){
    if(!s && s !== 0) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function starText(n){
    return '★'.repeat(Math.max(0, Math.min(5, Math.round(n))));
  }

  function timeAgo(ts){
    if(!ts) return 'just now';
    const sec = Math.floor((Date.now() - ts) / 1000);
    if(sec < 60) return 'just now';
    if(sec < 3600) return Math.floor(sec/60) + 'm ago';
    if(sec < 86400) return Math.floor(sec/3600) + 'h ago';
    return Math.floor(sec/86400) + 'd ago';
  }

  // Render list with filters, sort and search
  function renderAll(){
    try{
      const all = Storage.load();
      const q = ($('#global-search').val() || '').toLowerCase().trim();
      const statusFilter = $('#filter-status').val();
      const minRating = Number($('#filter-rating').val() || 0);
      const sortBy = $('#sort-by').val();

      let list = all.slice();

      if(statusFilter && statusFilter !== 'all'){
        list = list.filter(m => (m.status || 'to-watch') === statusFilter);
      }

      if(minRating > 0){
        list = list.filter(m => Number(m.rating || 0) >= minRating);
      }

      if(q){
        list = list.filter(m => (m.title || '').toLowerCase().includes(q) || (m.review || '').toLowerCase().includes(q));
      }

      switch(sortBy){
        case 'rating-desc': list.sort((a,b)=> (b.rating||0)-(a.rating||0)); break;
        case 'rating-asc': list.sort((a,b)=> (a.rating||0)-(b.rating||0)); break;
        case 'title': list.sort((a,b)=> String(a.title||'').localeCompare(String(b.title||''))); break;
        default: list.sort((a,b)=> (b.createdAt||0)-(a.createdAt||0));
      }

      const $container = $('#movies-list');
      $container.empty();

      if(list.length === 0){
        $('#empty-state').removeClass('hidden');
      }else{
        $('#empty-state').addClass('hidden');
      }

      list.forEach(movie => {
        $container.append(renderMovieCard(movie));
      });

      $('#movie-count').text(list.length);

    }catch(e){
      console.error('Render failed', e);
      $('#movies-list').text('Failed to render movies');
    }
  }

  // Open modal to edit existing movie
  function openEditMovie(id){
    const movie = Storage.findById(id);
    if(!movie) return;
    $('#movie-id').val(movie.id);
    $('#movie-title').val(movie.title);
    $('#movie-year').val(movie.year || '');
    $('#movie-status').val(movie.status || 'to-watch');
    $('#movie-review').val(movie.review || '');
    $('#review-count').text(((movie.review||'').length) + ' / 400');
    renderRatingInput(Number(movie.rating || 0));
    openModal(true);
  }

  // Render rating stars in the modal for selection
  function renderRatingInput(current){
    const $wrap = $('#rating-input');
    $wrap.empty();
    for(let i=1;i<=5;i++){
      const $btn = $(`<button type="button" class="star-btn p-1 rounded-md" data-value="${i}" aria-pressed="${i<=current}" aria-label="${i} star(s)">
        <svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .587l3.668 7.431 8.2 1.192-5.934 5.787 1.402 8.18L12 18.896 4.664 23.177l1.402-8.18L.132 9.21l8.2-1.192z"></path></svg>
      </button>`);
      if(i <= current) $btn.addClass('active');
      $btn.on('click', function(){
        const val = Number($(this).data('value'));
        $('#rating-input').find('.star-btn').each(function(){
          const v = Number($(this).data('value'));
          $(this).toggleClass('active', v <= val).attr('aria-pressed', v <= val);
        });
      });
      $wrap.append($btn);
    }

    // allow clearing by double-click on container
    $wrap.off('dblclick').on('dblclick', function(){
      $('#rating-input').find('.star-btn').removeClass('active').attr('aria-pressed','false');
    });
  }

  // Handle form submit for add/edit
  function handleFormSubmit(e){
    e.preventDefault();
    const id = $('#movie-id').val() || null;
    const title = $('#movie-title').val() ? $('#movie-title').val().trim() : '';
    const year = Number($('#movie-year').val()) || null;
    const status = $('#movie-status').val() || 'to-watch';
    const review = $('#movie-review').val() ? $('#movie-review').val().trim() : '';
    const rating = Number($('#rating-input').find('.star-btn.active').last().data('value')) || 0;

    // validation
    if(!title){
      alert('Please enter a movie title.');
      $('#movie-title').focus();
      return;
    }

    const payload = { id: id || undefined, title, year, status, rating, review };
    try{
      Storage.upsert(payload);
      closeModal();
      renderAll();
    }catch(err){
      console.error('Save failed', err);
      alert('Failed to save movie.');
    }
  }

  // Wire up interactions
  function wireEvents(){
    // open modal
    $('#add-movie-btn').off('click').on('click', function(){
      // reset form
      $('#movie-form')[0].reset();
      $('#movie-id').val('');
      $('#review-count').text('0 / 400');
      renderRatingInput(0);
      openModal(false);
    });

    // cancel modal
    $('#cancel-modal').off('click').on('click', function(){ closeModal(); });

    // hide modal on backdrop click
    $('#modal-root').off('click.modal').on('click.modal', function(e){
      if($(e.target).is('#modal-root') || $(e.target).hasClass('modal-backdrop')){
        closeModal();
      }
    });

    // form submit
    $('#movie-form').off('submit').on('submit', handleFormSubmit);

    // review counter
    $('#movie-review').off('input').on('input', function(){
      const len = $(this).val().length;
      $('#review-count').text(len + ' / 400');
    });

    // search and filters
    $('#global-search').off('input').on('input', debounce(renderAll, 220));
    $('#filter-status, #filter-rating, #sort-by').off('change').on('change', renderAll);
    $('#clear-filters').off('click').on('click', function(){
      $('#filter-status').val('all');
      $('#filter-rating').val('0');
      $('#sort-by').val('recent');
      $('#global-search').val('');
      renderAll();
    });

    // seed sample
    $('#seed-sample').off('click').on('click', function(){
      if(confirm('Replace your current list with a sample list?')){
        Storage.seedSample();
        renderAll();
      }
    });

    // export
    $('#export-list').off('click').on('click', function(){
      const data = Storage.exportList();
      const blob = new Blob([data], {type:'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'myfilms.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });

    // import
    $('#import-list').off('click').on('click', function(){ $('#import-file').trigger('click'); });
    $('#import-file').off('change').on('change', function(e){
      const file = e.target.files && e.target.files[0];
      if(!file) return;
      const reader = new FileReader();
      reader.onload = function(ev){
        try{
          const parsed = JSON.parse(ev.target.result);
          Storage.importList(parsed);
          renderAll();
          alert('Import successful');
        }catch(err){
          alert('Invalid JSON file');
        }
      };
      reader.readAsText(file);
      $(this).val('');
    });

  }

  // small debounce util
  function debounce(fn, wait){
    let t;
    return function(){
      const args = arguments;
      clearTimeout(t);
      t = setTimeout(function(){ fn.apply(null, args); }, wait);
    };
  }

  // Public API required
  window.App.init = function(){
    // initialization
    try{
      // Ensure default storage exists
      Storage.load();
      wireEvents();

      // pre-render rating input
      renderRatingInput(0);

      // keyboard accessibility enhancements
      $(document).on('keyup', function(e){
        if(e.key === 'k' && (e.ctrlKey || e.metaKey)){
          $('#global-search').focus();
        }
      });

    }catch(e){
      console.error('App.init failed', e);
    }
  };

  window.App.render = function(){
    renderAll();
  };

})();
