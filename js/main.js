// JackBetPot - Main JavaScript

document.addEventListener('DOMContentLoaded', function() {
  // Mobile Navigation
  const hamburger = document.querySelector('.hamburger');
  const navLinks = document.querySelector('.nav-links');
  
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', function() {
      hamburger.classList.toggle('active');
      navLinks.classList.toggle('active');
    });
    
    // Close menu when clicking a link
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('active');
        navLinks.classList.remove('active');
      });
    });
  }
  
  // Back to Top Button
  const backToTop = document.querySelector('.back-to-top');

  if (backToTop) {
    backToTop.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  
  // Animate on Scroll
  const animateElements = document.querySelectorAll('.animate-on-scroll');
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animated');
      }
    });
  }, { threshold: 0.1 });
  
  animateElements.forEach(el => observer.observe(el));
  
  // FAQ Accordion
  const faqItems = document.querySelectorAll('.faq-item');
  
  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    if (question) {
      question.addEventListener('click', () => {
        const isActive = item.classList.contains('active');
        const currentActive = document.querySelector('.faq-item.active');
        if (currentActive) currentActive.classList.remove('active');
        if (!isActive) item.classList.add('active');
      });
    }
  });
  
  // Copy to Clipboard for Bonus Codes
  const copyButtons = document.querySelectorAll('.copy-btn');
  
  copyButtons.forEach(btn => {
    btn.addEventListener('click', function() {
      const codeElement = this.previousElementSibling;
      if (codeElement) {
        const code = codeElement.textContent;
        navigator.clipboard.writeText(code).then(() => {
          const originalText = this.textContent;
          this.textContent = 'Copied!';
          this.style.background = '#28a745';
          setTimeout(() => {
            this.textContent = originalText;
            this.style.background = '';
          }, 2000);
        }).catch(err => {
          console.error('Failed to copy:', err);
        });
      }
    });
  });
  
  // Filter Functionality
  const filterButtons = document.querySelectorAll('.filter-btn');
  const filterableItems = document.querySelectorAll('[data-category]');
  
  filterButtons.forEach(btn => {
    btn.addEventListener('click', function() {
      const filter = this.getAttribute('data-filter');
      
      // Update active button
      filterButtons.forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      
      // Filter items
      filterableItems.forEach(item => {
        if (filter === 'all' || item.getAttribute('data-category') === filter) {
          item.style.display = '';
          setTimeout(() => item.style.opacity = '1', 10);
        } else {
          item.style.opacity = '0';
          setTimeout(() => item.style.display = 'none', 300);
        }
      });
    });
  });
  
  // Betting School Level Tabs
  const levelTabs = document.querySelectorAll('.level-tab');
  const levelContents = document.querySelectorAll('.level-content');
  
  levelTabs.forEach(tab => {
    tab.addEventListener('click', function() {
      const level = this.getAttribute('data-level');
      
      // Update active tab
      levelTabs.forEach(t => t.classList.remove('active'));
      this.classList.add('active');
      
      levelContents.forEach(content => {
        content.classList.toggle('active', content.getAttribute('data-level') === level);
      });
    });
  });
  
  // Smooth Scroll for Anchor Links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId !== '#') {
        e.preventDefault();
        const target = document.getElementById(targetId.slice(1));
        if (target) {
          const headerOffset = document.querySelector(".jb-shortcuts") ? 125 : 100;
          const elementPosition = target.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
          
          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        }
      }
    });
  });
  
  // Active Navigation Link Highlighting
  const navLinksAll = document.querySelectorAll('.nav-links a');
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  
  navLinksAll.forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage || (currentPage === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });
  
  // Navbar Background on Scroll + Back to Top visibility — single listener
  const navbar = document.querySelector('.navbar');

  window.addEventListener('scroll', function() {
    const y = window.scrollY;
    if (navbar) {
      navbar.style.boxShadow = y > 50
        ? '0 2px 30px rgba(0,0,0,0.4)'
        : '0 2px 20px rgba(0,0,0,0.3)';
    }
    if (backToTop) {
      backToTop.classList.toggle('visible', y > 300);
    }
  });

  // Bottom Banner Close Functionality
  const bottomBanner = document.getElementById('bottomBanner');
  const closeBannerBtn = document.getElementById('closeBanner');
  
  if (bottomBanner && closeBannerBtn) {
    // Check if banner was previously closed
    const bannerClosed = sessionStorage.getItem('bottomBannerClosed');
    
    if (bannerClosed === 'true') {
      bottomBanner.classList.add('hidden');
    }
    
    closeBannerBtn.addEventListener('click', function() {
      bottomBanner.classList.add('hidden');
      sessionStorage.setItem('bottomBannerClosed', 'true');
      
      // Remove banner from DOM after animation
      setTimeout(() => {
        bottomBanner.style.display = 'none';
      }, 400);
    });
  }

  // Accordion Functionality
  const accordionHeaders = document.querySelectorAll('.accordion-header');
  
  accordionHeaders.forEach(header => {
    header.addEventListener('click', function() {
      const accordionItem = this.parentElement;
      const isActive = accordionItem.classList.contains('active');
      
      // Close all accordion items
      document.querySelectorAll('.accordion-item').forEach(item => {
        item.classList.remove('active');
      });
      
      // Toggle current item
      if (!isActive) {
        accordionItem.classList.add('active');
      }
    });
  });
});

// Utility function for external links (affiliate)
function trackClick(operator) {
  console.log('Affiliate click:', operator);
  // Add your tracking code here
}

const menuButton = document.querySelector('.hamburger');
if (menuButton) {
  menuButton.setAttribute('aria-expanded','false');
  menuButton.addEventListener('keydown', e => {
    if (['Enter',' '].includes(e.key)) { e.preventDefault(); menuButton.click(); }
  });
  new MutationObserver(() => menuButton.setAttribute('aria-expanded',menuButton.classList.contains('active'))).observe(menuButton,{attributes:true,attributeFilter:['class']});
}

// Compact navigation. Direct visits always have a local return destination.
(() => {
  const header = document.querySelector('.navbar');
  const path = location.pathname.replace(/(index)?\.html$/, '');
  if (!header || path === '/') return;
  const school = path.startsWith('/learn/');
  const fallback = school ? '/betting-school' : path === '/kenya' ? '/predictions' : path === '/galozzo' ? '/sportsbooks' : '/';
  const previous = document.referrer && new URL(document.referrer);
  const local = previous && previous.origin === location.origin && previous.pathname !== location.pathname;
  const nav = document.createElement('nav');
  nav.className = 'jb-shortcuts';
  nav.setAttribute('aria-label','Quick navigation');
  const row = document.createElement('div');
  nav.append(row);
  const items = [[local ? previous.pathname + previous.search + previous.hash : fallback, 'Back'],
                 ['/','Home'], ['/predictions','Predictions'], ['/football/','Football'], ['/betting-school','School']];
  items.forEach(([url,label],i) => {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = label;
    if (i === 0) {
      link.setAttribute('aria-label',local ? 'Back to previous page' : 'Back to '+(fallback === '/' ? 'Home' : fallback.slice(1).replace('-', ' ')));
      link.addEventListener('click', e => {
        if (!local || e.button || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        const api = window.navigation;
        const index = api?.currentEntry?.index;
        const prior = index > 0 && api.entries()[index-1]?.url;
        if (prior && new URL(prior).pathname === previous.pathname) {
          e.preventDefault();
          history.back();
        }
      });
    } else if (url === path || (school && url === '/betting-school')) {
      link.setAttribute('aria-current',school ? 'location' : 'page');
    }
    row.append(link);
  });
  header.after(nav);
})();
