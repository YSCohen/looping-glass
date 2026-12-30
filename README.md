# Through the Looping-Glass

https://yscohen.github.io/looping-glass/

Step-through visualizations of algorithms, with the code that runs them alongside.
The Java shown is from Sedgewick and Wayne's [algs4](https://algs4.cs.princeton.edu/).

Plain HTML, CSS and JavaScript modules. There is nothing to install or build.

    python3 -m http.server -d docs    # then open http://localhost:8000
    node --test                       # run the tests

GitHub Pages serves `docs/` as the site. Each algorithm's folder there is a small page that loads its module.

- `docs/js/trace.js` records a run. `docs/js/player.js` is the page. `docs/js/views/` holds the drawings.
- `docs/js/algorithms/` has one module per algorithm. Its listings tag lines with `//@name`,
  which ties together the Java, the pseudocode, the line help and the recorded steps.
- `reference/algs4/` holds the original files. The tests check the displayed Java against them.

Licensed under the GPLv3, like the algs4 code.
