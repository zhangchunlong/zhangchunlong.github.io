/*!
 * Tralon's Blog interactions
 * - category switcher, client-side search, sidebar toggle
 * - post table of contents & smooth scrolling
 * (inspired by 3-Jekyll)
 */
(function ($) {
  'use strict';

  function init() {
    var sidebar = $('#sidebar'),
        container = $('#post'),
        posts = $('#pl__container .pl__all'),
        categoryButtons = $('#tags__ul .tags__li'),
        searchInput = $('#search-input'),
        emptyHint = $('#search-empty'),
        arrowIcon = $('#icon-arrow'),
        activeCategory = 'all',
        query = '';

    function isNarrow() {
      var width = window.innerWidth || document.documentElement.clientWidth || $(window).width();
      return width <= 1280;
    }

    function setSidebarHidden(hidden) {
      var $targets = $('#sidebar, #pjax, #post__toc-trigger, #icon-arrow');
      if (hidden) {
        $targets.addClass('fullscreen');
      } else {
        $targets.removeClass('fullscreen');
      }
    }

    function isSidebarHidden() {
      return arrowIcon.hasClass('fullscreen');
    }

    /* Filter posts by category and search query */
    function applyFilter() {
      var shown = 0;

      posts.each(function () {
        var $link = $(this),
            cats = ($link.attr('data-cat') || '').split(/\s+/),
            title = $.trim($link.find('.pl__title').text()).toLowerCase(),
            matchCategory = activeCategory === 'all' || $.inArray(activeCategory, cats) !== -1,
            matchQuery = !query || title.indexOf(query) !== -1;

        if (matchCategory && matchQuery) {
          $link.show();
          shown += 1;
        } else {
          $link.hide();
        }
      });

      if (emptyHint.length) {
        if (shown === 0) {
          emptyHint.show();
        } else {
          emptyHint.hide();
        }
      }
    }

    /* Category tabs */
    categoryButtons.on('click', function () {
      var $btn = $(this);
      activeCategory = $btn.attr('data-cat') || 'all';
      categoryButtons.removeClass('active');
      $btn.addClass('active');
      applyFilter();
    });

    /* Search box */
    searchInput.on('keyup input change', function () {
      query = $.trim(searchInput.val()).toLowerCase();
      applyFilter();
    });

    $('#search-form').on('submit', function (event) {
      event.preventDefault();
    });

    /* Highlight the current article in the list */
    var currentPath = decodeURIComponent(window.location.pathname).replace(/\/+$/, '');
    posts.each(function () {
      var href = decodeURIComponent($(this).attr('href') || '').replace(/\/+$/, '');
      if (href && href === currentPath) {
        $(this).addClass('active');
      }
    });

    /* Clicking a post marks it active; on narrow screens hide the sidebar */
    posts.on('click', function () {
      posts.removeClass('active');
      $(this).addClass('active');
      if (isNarrow()) {
        setSidebarHidden(true);
      }
    });

    /* Sidebar toggle button */
    $('#js-fullscreen').on('click', function () {
      setSidebarHidden(!isSidebarHidden());
    });

    /* Back to top */
    $('#scroll-top').on('click', function () {
      container.animate({ scrollTop: 0 }, 200);
    });

    /* Responsive sidebar state */
    function initResponsive() {
      if (isNarrow()) {
        sidebar.addClass('mobile');
        setSidebarHidden(true);
      } else {
        sidebar.removeClass('mobile');
        setSidebarHidden(false);
      }
    }

    var lastNarrow = isNarrow();
    $(window).on('resize', function () {
      var narrow = isNarrow();
      if (narrow !== lastNarrow) {
        lastNarrow = narrow;
        initResponsive();
      }
    });
    initResponsive();

    /* Open external links in the article in a new tab */
    $('#post__content a').each(function () {
      var href = $(this).attr('href') || '';
      if (/^https?:\/\//i.test(href) || /^\/\//.test(href)) {
        $(this).attr('target', '_blank').attr('rel', 'noopener');
      }
    });

    /* Generate table of contents from h1/h2/h3 */
    function initToc() {
      var toc = $('#post__toc-ul'),
          article = $('#post__content'),
          sectionIndex = 0;

      if (!toc.length || !article.length) {
        return;
      }

      toc.empty();

      var $title = $('#post__title');
      if ($title.length) {
        var titleLi = $('<li class="post__toc-li post__toc-h1"></li>');
        $('<a class="js-anchor-link"></a>')
          .attr('href', '#post__title')
          .text($.trim($title.text()))
          .appendTo(titleLi);
        toc.append(titleLi);
      }

      article.children('h1, h2, h3').each(function () {
        var $heading = $(this);
        if (this.id === 'post__title') {
          return;
        }

        var id = $heading.attr('id');
        if (!id) {
          sectionIndex += 1;
          id = 'section-' + sectionIndex;
          $heading.attr('id', id);
        }

        var tag = this.tagName.toLowerCase(),
            cls = 'post__toc-h3';
        if (tag === 'h1') {
          cls = 'post__toc-h1';
        } else if (tag === 'h2') {
          cls = 'post__toc-h2';
        }

        var li = $('<li class="post__toc-li ' + cls + '"></li>');
        $('<a class="js-anchor-link"></a>')
          .attr('href', '#' + id)
          .text($.trim($heading.text()))
          .appendTo(li);
        toc.append(li);
      });

      $('.js-anchor-link').on('click', function (event) {
        var id = this.hash ? this.hash.slice(1) : '';
        try {
          id = decodeURIComponent(id);
        } catch (e) {
          /* keep the raw id */
        }
        var target = $(document.getElementById(id));
        if (!target.length) {
          return;
        }
        event.preventDefault();
        var offset = target.offset().top + container.scrollTop() - 70;
        container.animate({ scrollTop: offset }, 400, function () {
          target.addClass('flash');
          setTimeout(function () {
            target.removeClass('flash');
          }, 900);
        });
      });
    }

    initToc();
  }

  $(document).ready(init);
})(jQuery);
