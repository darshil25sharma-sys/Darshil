# fx/ folder - what each file does

fx-intro.css / fx-intro.js   Cinematic intro (boot console -> glitch name -> diagonal slash). Texts: CONFIG at top of fx-intro.js
fx.css / fx.js               First-screen float + particles, scroll progress bar, eye-opening band
fx-burn.css / fx-burn.js     Flames + embers (contact boy, services, "Full stack" band)
fx-extra.css / fx-extra.js   Project-card entrance, heroic exit scene before the footer, back-to-top button

Order in index.html:
  <head>  ... <meta charSet="utf-8"/>
          <link rel="stylesheet" href="fx/fx-intro.css"/>      (must be first)
          <script src="fx/fx-intro.js"></script>               (normal script, NOT defer)
          ... (site's own scripts) ...
          <link rel="stylesheet" href="fx/fx.css"/>
          <link rel="stylesheet" href="fx/fx-burn.css"/>
          <link rel="stylesheet" href="fx/fx-extra.css"/>
  </head>
  <body> ... <script src="fx/fx.js" defer></script>
             <script src="fx/fx-burn.js" defer></script>
             <script src="fx/fx-extra.js" defer></script> </body>

Turn the intro off:   delete the two fx-intro lines in <head>.
See it once per browser session only:   fx-intro.js -> showEveryTime: false
Force it again:  open  http://localhost:8000/index.html?intro=1
