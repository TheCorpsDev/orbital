// Applica il tema salvato prima del primo render, per evitare il flash chiaro/scuro.
try {
  var pref = localStorage.getItem('orbital-theme') || 'system'
  var dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  if (dark) document.documentElement.classList.add('dark')
  // Colore della status bar e del bordo superiore uguale allo sfondo della pagina (anche nell'app installata).
  var meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', dark ? '#07090E' : '#EEF1F6')
  // App installata su iPhone. Col tema scuro la pagina scorre sotto la status bar (black-translucent): sotto l'ora
  // c'è il gradiente dell'app e non un colore pieno. Col chiaro resta la status bar di sistema, perché l'ora
  // bianca sparirebbe sullo sfondo chiaro.
  if (!dark) {
    var bar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
    if (bar) bar.setAttribute('content', 'default')
  } else if (window.navigator.standalone === true) {
    // In quella modalità iOS calcola 100% e 100dvh più corti dell'altezza della status bar e in fondo resterebbe
    // una fascia scura: l'app installata occupa tutto lo schermo, quindi si usa l'altezza dello schermo.
    var fit = function () {
      var landscape = window.matchMedia('(orientation: landscape)').matches
      var h = landscape ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height)
      document.documentElement.style.setProperty('--app-h', h + 'px')
    }
    fit()
    window.addEventListener('resize', fit)
    window.addEventListener('orientationchange', fit)
  }
} catch {}
