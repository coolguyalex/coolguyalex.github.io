// Extras only: the page reads and links work without this file.
(function () {
  var root = document.querySelector('.proj');
  if (!root) return;

  // Highlight the current section in the index
  var links = [].slice.call(root.querySelectorAll('.proj-index a'));
  var bar = root.querySelector('.proj-index ul');
  if ('IntersectionObserver' in window && links.length) {
    var seen = {};
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
      var current = links.filter(function (a) { return seen[a.hash.slice(1)]; })[0];
      links.forEach(function (a) {
        if (a === current) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      // keep the highlighted link in view on narrow screens, without moving the page
      if (current) bar.scrollLeft = current.offsetLeft - bar.clientWidth / 2 + current.offsetWidth / 2;
    }, { rootMargin: '-20% 0px -70% 0px' });
    links.forEach(function (a) {
      var section = document.getElementById(a.hash.slice(1));
      if (section) observer.observe(section);
    });
  }

  // Capabilities become tabs on wide screens
  var box = root.querySelector('[data-tabs]');
  if (box && window.matchMedia) {
    var panels = [].slice.call(box.querySelectorAll('.proj-cap'));
    var list = document.createElement('div');
    list.className = 'proj-tablist';
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', 'Capability paths');
    var tabs = panels.map(function (panel, i) {
      var tab = document.createElement('button');
      tab.type = 'button';
      tab.id = 'tab-' + panel.id;
      tab.textContent = panel.getAttribute('data-title');
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      tab.addEventListener('click', function () { select(i); });
      tab.addEventListener('keydown', function (e) {
        var n = panels.length, to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        select(to);
        tabs[to].focus();
      });
      list.appendChild(tab);
      return tab;
    });
    var chosen = 0;
    function select(i) {
      chosen = i;
      tabs.forEach(function (tab, j) {
        tab.setAttribute('aria-selected', j === i);
        tab.tabIndex = j === i ? 0 : -1;
        panels[j].hidden = j !== i;
      });
    }
    var wide = window.matchMedia('(min-width: 900px)');
    function arrange() {
      if (wide.matches) {
        box.insertBefore(list, box.firstChild);
        box.classList.add('is-tabbed');
        panels.forEach(function (p, i) {
          p.setAttribute('role', 'tabpanel');
          p.setAttribute('aria-labelledby', tabs[i].id);
          p.tabIndex = 0;
        });
        select(chosen);
      } else {
        if (list.parentNode) box.removeChild(list);
        box.classList.remove('is-tabbed');
        panels.forEach(function (p) {
          p.hidden = false;
          p.removeAttribute('role');
          p.removeAttribute('aria-labelledby');
          p.removeAttribute('tabindex');
        });
      }
    }
    if (wide.addEventListener) wide.addEventListener('change', arrange);
    arrange();
  }

  // Photo lightbox (native <dialog>)
  var dialog = root.querySelector('.proj-lightbox');
  if (dialog && dialog.showModal) {
    root.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-lightbox]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      var img = dialog.querySelector('img');
      img.src = a.href;
      img.alt = a.querySelector('img').alt;
      dialog.querySelector('p').textContent = a.parentNode.querySelector('figcaption').textContent;
      dialog.showModal();
    });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
  }

  // Copy buttons on code blocks
  if (navigator.clipboard) {
    [].forEach.call(root.querySelectorAll('pre.proj-code'), function (pre) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'proj-copy';
      button.textContent = 'Copy';
      button.addEventListener('click', function () {
        navigator.clipboard.writeText(pre.querySelector('code').textContent).then(function () {
          button.textContent = 'Copied';
          setTimeout(function () { button.textContent = 'Copy'; }, 1500);
        }, function () { button.textContent = 'Select and copy'; });
      });
      pre.parentNode.insertBefore(button, pre);
    });
  }
})();
