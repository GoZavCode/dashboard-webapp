# Sådan ser algoritmen dig: webapp til brugertest

Statisk side i ren HTML, CSS og JavaScript. Ingen server, ingen biblioteker, ingen build.

- **Kør lokalt:** åbn `index.html` i en browser, eller kør `python3 -m http.server` i mappen.
- **GitHub Pages:** læg `index.html`, `css/` og `js/` i repoet, og slå Pages til for `main`/rod.
- **Data:** filerne læses kun i browseren. En CSP i `index.html` (`connect-src 'none'`) forhindrer, at siden kan sende noget ud.
- **Filer:** ZIP eller JSON fra Instagram/TikTok. Beskeds- og lokationsfiler i en ZIP læses ikke.
- **Interesselisten** og vægtene i estimatet ligger i `js/interests.js`.
- **Styrke:** hver interesse får point (antal handlinger gange vægten for handlingstypen) og et niveau (svagt under 40, middel 40 til 119, stærkt fra 120). Udregningen kan foldes ud på hvert kort.
- **Slideren** under Indstillinger viser et simuleret feed med 10 opslag. Andelen fra profilen følger slideren, og de stærkeste interesser fylder mest. Den ændrer ikke noget på platformene.
